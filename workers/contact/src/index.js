const ALLOWED_ORIGINS = new Set([
  "https://marinobicycleclinic.com",
  "https://www.marinobicycleclinic.com",
]);

const RECIPIENT_EMAIL = "tanbri53@gmail.com";
const SENDER_EMAIL = "contact@marinobicycleclinic.com";
const SENDER_NAME = "Marino Bicycle Clinic";
const REDIRECT_OK = "https://marinobicycleclinic.com/?sent=1#contact";
const MAX_BODY_BYTES = 16384;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EXPECTED_TURNSTILE_ACTION = "contact";
const DEFAULT_TURNSTILE_HOSTNAMES = "marinobicycleclinic.com,www.marinobicycleclinic.com";
const TURNSTILE_SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

function corsHeaders(origin) {
  const headers = new Headers();
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Accept");
    headers.set("Access-Control-Max-Age", "86400");
  }
  return headers;
}

function jsonResponse(payload, status, origin, extraHeaders) {
  const headers = corsHeaders(origin);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

function cleanHeader(value) {
  return String(value ?? "").replace(/[\r\n]+/g, " ").trim();
}

function cleanText(value, maxLen) {
  return String(value ?? "").trim().slice(0, maxLen);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function readPayload(request) {
  const contentType = (request.headers.get("Content-Type") || "").toLowerCase();

  if (contentType.includes("application/json")) {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
      return { tooLarge: true };
    }
    try {
      const data = JSON.parse(raw || "{}");
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return { invalid: true };
      }
      return { data };
    } catch {
      return { invalid: true };
    }
  }

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const data = {};
    let approxBytes = 0;
    for (const [k, v] of form.entries()) {
      if (typeof v !== "string") continue;
      approxBytes += k.length + v.length;
      if (approxBytes > MAX_BODY_BYTES) return { tooLarge: true };
      data[k] = v;
    }
    return { data };
  }

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
      return { tooLarge: true };
    }
    const params = new URLSearchParams(raw);
    const data = {};
    for (const [k, v] of params.entries()) {
      data[k] = v;
    }
    return { data };
  }

  return { invalid: true };
}

function buildEmailContent(fields) {
  const rows = [
    ["Name", fields.name],
    ["Phone", fields.phone],
    ["Email", fields.email || "(not provided)"],
    ["Bringing", fields.vehicle],
    ["Issue", fields.issue],
    ["Best days for drop-off", fields.drop_off || "(not provided)"],
    ["Message", fields.message || "(none)"],
  ];

  const text = [
    "New repair request from marinobicycleclinic.com",
    "----------------------------------------------",
    ...rows.map(([label, val]) => `${label}: ${val}`),
  ].join("\n");

  const tableRows = rows
    .map(
      ([label, val]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e6e2d8;font-weight:600;color:#133126;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:8px 12px;border-bottom:1px solid #e6e2d8;color:#16211c;white-space:pre-wrap;">${escapeHtml(val)}</td></tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f6f3ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#16211c;">
    <div style="max-width:560px;margin:0 auto;background:#fdfcf9;border:1px solid #e2ddd2;border-radius:10px;overflow:hidden;">
      <div style="padding:18px 22px;background:#133126;color:#f7f4ec;">
        <h1 style="margin:0;font-size:18px;font-weight:700;">New Repair Request</h1>
        <p style="margin:4px 0 0;font-size:13px;color:#82d9a5;">marinobicycleclinic.com</p>
      </div>
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px;">
        ${tableRows}
      </table>
    </div>
  </body>
</html>`;

  return { text, html };
}

async function verifyTurnstile(token, clientIp, env) {
  const secret = typeof env.TURNSTILE_SECRET === "string" ? env.TURNSTILE_SECRET.trim() : "";
  const rawHostnames = env.TURNSTILE_HOSTNAMES || DEFAULT_TURNSTILE_HOSTNAMES;
  const expectedHostnames = new Set(
    String(rawHostnames)
      .split(",")
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean)
  );

  if (!secret) {
    return { ok: false, reason: "missing_secret", errorCodes: [], action: null, hostname: null };
  }
  if (expectedHostnames.size === 0) {
    return { ok: false, reason: "missing_hostnames", errorCodes: [], action: null, hostname: null };
  }
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    return { ok: false, reason: "invalid_token_shape", errorCodes: [], action: null, hostname: null };
  }

  const body = new URLSearchParams({
    secret,
    response: token,
  });
  if (clientIp) {
    body.set("remoteip", clientIp);
  }

  let result;
  try {
    const response = await fetch(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body,
    });
    if (!response.ok) {
      return {
        ok: false,
        reason: `siteverify_http_${response.status}`,
        errorCodes: [],
        action: null,
        hostname: null,
      };
    }
    result = await response.json();
  } catch {
    return { ok: false, reason: "siteverify_error", errorCodes: [], action: null, hostname: null };
  }

  const errorCodes = Array.isArray(result?.["error-codes"]) ? result["error-codes"] : [];
  const action = typeof result?.action === "string" ? result.action : null;
  const hostname = typeof result?.hostname === "string" ? result.hostname.toLowerCase() : null;

  if (result?.success !== true) {
    return { ok: false, reason: "challenge_failed", errorCodes, action, hostname };
  }
  if (action !== EXPECTED_TURNSTILE_ACTION) {
    return { ok: false, reason: "action_mismatch", errorCodes, action, hostname };
  }
  if (!hostname || !expectedHostnames.has(hostname)) {
    return { ok: false, reason: "hostname_mismatch", errorCodes, action, hostname };
  }

  return { ok: true };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const accept = (request.headers.get("Accept") || "").toLowerCase();
    const wantsJson = accept.includes("application/json");

    if (request.method === "OPTIONS") {
      if (!origin || !ALLOWED_ORIGINS.has(origin)) {
        return jsonResponse({ ok: false, error: "Forbidden origin" }, 403, origin);
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== "POST") {
      return jsonResponse(
        { ok: false, error: "Method not allowed" },
        405,
        origin,
        { Allow: "POST, OPTIONS" }
      );
    }

    if (!origin || !ALLOWED_ORIGINS.has(origin)) {
      console.log(JSON.stringify({ event: "origin_rejected", origin: origin ?? null }));
      return jsonResponse({ ok: false, error: "Forbidden origin" }, 403, origin);
    }

    const clientIp = request.headers.get("CF-Connecting-IP") || "";
    if (env.CONTACT_RATE_LIMITER) {
      const { success: withinLimit } = await env.CONTACT_RATE_LIMITER.limit({
        key: clientIp ? `contact:${clientIp}` : "contact:unknown",
      });
      if (!withinLimit) {
        console.log(JSON.stringify({ event: "rate_limited" }));
        return jsonResponse(
          {
            ok: false,
            error: "Too many requests. Please wait a minute and try again, or text (402) 677-5957.",
          },
          429,
          origin,
          { "Retry-After": "60" }
        );
      }
    }

    const contentLength = Number(request.headers.get("Content-Length") || "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: "Request body too large." }, 413, origin);
    }

    const parsed = await readPayload(request);
    if (parsed.tooLarge) {
      return jsonResponse({ ok: false, error: "Request body too large." }, 413, origin);
    }
    if (parsed.invalid) {
      return jsonResponse({ ok: false, error: "Invalid request payload." }, 400, origin);
    }

    const raw = parsed.data;

    // Honeypot check: silently succeed without sending email.
    if (cleanText(raw.website, 200)) {
      console.log(JSON.stringify({ event: "honeypot_dropped" }));
      if (wantsJson) {
        return jsonResponse({ ok: true }, 200, origin);
      }
      return Response.redirect(REDIRECT_OK, 303);
    }

    const turnstileCheck = await verifyTurnstile(raw["cf-turnstile-response"], clientIp, env);
    if (!turnstileCheck.ok) {
      console.log(
        JSON.stringify({
          event: "turnstile_rejected",
          reason: turnstileCheck.reason,
          errorCodes: turnstileCheck.errorCodes ?? [],
          action: turnstileCheck.action ?? null,
          hostname: turnstileCheck.hostname ?? null,
        })
      );
      return jsonResponse(
        {
          ok: false,
          error: "Verification failed. Please complete the check and try again, or text (402) 677-5957.",
        },
        403,
        origin
      );
    }

    const fields = {
      name: cleanText(raw.name, 120),
      phone: cleanText(raw.phone, 40),
      email: cleanText(raw.email, 160),
      vehicle: cleanText(raw.vehicle, 60) || "Bike",
      issue: cleanText(raw.issue, 60) || "Not sure",
      drop_off: cleanText(raw.drop_off, 160),
      message: cleanText(raw.message, 3000),
    };

    if (!fields.name || fields.phone.length < 5) {
      return jsonResponse(
        { ok: false, error: "Please include your name and phone number." },
        400,
        origin
      );
    }

    if (fields.email && !EMAIL_RE.test(fields.email)) {
      return jsonResponse(
        { ok: false, error: "Please enter a valid email address or leave it blank." },
        400,
        origin
      );
    }

    const subject = `Repair request: ${cleanHeader(fields.issue)} (${cleanHeader(fields.vehicle)}) — ${cleanHeader(fields.name)}`;
    const { text, html } = buildEmailContent(fields);

    const payload = {
      from: { email: SENDER_EMAIL, name: SENDER_NAME },
      to: RECIPIENT_EMAIL,
      subject,
      text,
      html,
    };

    if (fields.email) {
      payload.replyTo = { email: fields.email, name: cleanHeader(fields.name) };
    }

    try {
      const result = await env.EMAIL.send(payload);
      console.log(
        JSON.stringify({
          event: "contact_sent",
          messageId: result?.messageId ?? null,
          vehicle: fields.vehicle,
          issue: fields.issue,
        })
      );

      if (wantsJson) {
        return jsonResponse({ ok: true, id: result?.messageId ?? null }, 200, origin);
      }
      return Response.redirect(REDIRECT_OK, 303);
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : "SEND_FAILED";
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ event: "contact_error", code, message }));
      return jsonResponse(
        {
          ok: false,
          error: "Could not send your request right now. Please text or call (402) 677-5957 instead.",
        },
        502,
        origin
      );
    }
  },
};
