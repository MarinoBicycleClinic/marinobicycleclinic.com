const ALLOWED_ORIGINS = new Set([
  "https://marinobicycleclinic.com",
  "https://www.marinobicycleclinic.com",
]);

const KV_KEY = "google_place_metrics";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 5000;
const DEFAULT_PLACE_ID = "ChIJP0u9pFPxk4cR52FESaziWdw";
const DEFAULT_RATING = 4.9;
const DEFAULT_REVIEW_COUNT = 118;

function corsHeaders(origin) {
  const headers = new Headers();
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
    headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Accept");
    headers.set("Access-Control-Max-Age", "86400");
  }
  return headers;
}

function jsonResponse(payload, status, origin, cacheControl, isHead, extraHeaders) {
  const headers = corsHeaders(origin);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", cacheControl);
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      headers.set(key, value);
    }
  }
  return new Response(isHead ? null : JSON.stringify(payload), { status, headers });
}

function isValidMetrics(record) {
  return Boolean(
    record &&
      typeof record === "object" &&
      typeof record.rating === "number" &&
      Number.isFinite(record.rating) &&
      record.rating >= 1 &&
      record.rating <= 5 &&
      typeof record.reviewCount === "number" &&
      Number.isInteger(record.reviewCount) &&
      record.reviewCount > 0 &&
      typeof record.fetchedAt === "number" &&
      Number.isFinite(record.fetchedAt)
  );
}

function getFallbackMetrics(env) {
  const parsedRating = Number(env.FALLBACK_RATING);
  const parsedCount = Number(env.FALLBACK_REVIEW_COUNT);

  const rating =
    Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5
      ? Math.round(parsedRating * 10) / 10
      : DEFAULT_RATING;
  const reviewCount =
    Number.isInteger(parsedCount) && parsedCount > 0
      ? parsedCount
      : DEFAULT_REVIEW_COUNT;

  return { ok: true, rating, reviewCount, source: "fallback" };
}

function staleOrFallbackResponse(cached, env, origin, isHead, staleCacheControl) {
  if (cached) {
    return jsonResponse(
      {
        ok: true,
        rating: cached.rating,
        reviewCount: cached.reviewCount,
        source: "stale",
        updatedAt: new Date(cached.fetchedAt).toISOString(),
      },
      200,
      origin,
      staleCacheControl,
      isHead
    );
  }
  return jsonResponse(getFallbackMetrics(env), 200, origin, "no-store", isHead);
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin");
    const method = request.method;
    const isHead = method === "HEAD";

    if (method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return jsonResponse({ ok: false, error: "Forbidden origin" }, 403, origin, "no-store", false);
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (method !== "GET" && method !== "HEAD") {
      return jsonResponse(
        { ok: false, error: "Method not allowed" },
        405,
        origin,
        "no-store",
        false,
        { Allow: "GET, HEAD, OPTIONS" }
      );
    }

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return jsonResponse({ ok: false, error: "Forbidden origin" }, 403, origin, "no-store", isHead);
    }

    let cached = null;
    if (env.REVIEWS_CACHE) {
      try {
        const stored = await env.REVIEWS_CACHE.get(KV_KEY, "json");
        if (isValidMetrics(stored)) {
          cached = stored;
        }
      } catch (error) {
        console.error(
          JSON.stringify({
            event: "reviews_cache_read_error",
            message: error instanceof Error ? error.message : String(error),
          })
        );
      }
    }

    const now = Date.now();
    if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
      return jsonResponse(
        {
          ok: true,
          rating: cached.rating,
          reviewCount: cached.reviewCount,
          source: "cache",
          updatedAt: new Date(cached.fetchedAt).toISOString(),
        },
        200,
        origin,
        "public, max-age=3600",
        isHead
      );
    }

    const apiKey = typeof env.GOOGLE_PLACES_API_KEY === "string" ? env.GOOGLE_PLACES_API_KEY.trim() : "";
    if (!apiKey) {
      console.log(JSON.stringify({ event: "reviews_key_missing", hasStale: Boolean(cached) }));
      return staleOrFallbackResponse(cached, env, origin, isHead, "public, max-age=300");
    }

    const placeId =
      typeof env.PLACE_ID === "string" && env.PLACE_ID.trim()
        ? env.PLACE_ID.trim()
        : DEFAULT_PLACE_ID;

    try {
      const upstream = await fetch(
        `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
        {
          method: "GET",
          headers: {
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask": "rating,userRatingCount",
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        }
      );

      if (!upstream.ok) {
        console.error(JSON.stringify({ event: "reviews_upstream_error", status: upstream.status }));
        if (upstream.body) {
          ctx.waitUntil(upstream.body.cancel().catch(() => {}));
        }
        return staleOrFallbackResponse(cached, env, origin, isHead, "public, max-age=60");
      }

      const data = await upstream.json();
      const rawRating = Number(data?.rating);
      const rawCount = Number(data?.userRatingCount);

      if (
        !Number.isFinite(rawRating) ||
        rawRating < 1 ||
        rawRating > 5 ||
        !Number.isInteger(rawCount) ||
        rawCount <= 0
      ) {
        console.error(JSON.stringify({ event: "reviews_invalid_payload" }));
        return staleOrFallbackResponse(cached, env, origin, isHead, "public, max-age=60");
      }

      const record = {
        rating: Math.round(rawRating * 10) / 10,
        reviewCount: rawCount,
        fetchedAt: Date.now(),
      };

      if (env.REVIEWS_CACHE) {
        ctx.waitUntil(
          env.REVIEWS_CACHE.put(KV_KEY, JSON.stringify(record)).catch((error) => {
            console.error(
              JSON.stringify({
                event: "reviews_cache_write_error",
                message: error instanceof Error ? error.message : String(error),
              })
            );
          })
        );
      }

      console.log(
        JSON.stringify({
          event: "reviews_refreshed",
          rating: record.rating,
          reviewCount: record.reviewCount,
        })
      );

      return jsonResponse(
        {
          ok: true,
          rating: record.rating,
          reviewCount: record.reviewCount,
          source: "live",
          updatedAt: new Date(record.fetchedAt).toISOString(),
        },
        200,
        origin,
        "public, max-age=3600",
        isHead
      );
    } catch (error) {
      console.error(
        JSON.stringify({
          event: "reviews_fetch_exception",
          message: error instanceof Error ? error.message : String(error),
        })
      );
      return staleOrFallbackResponse(cached, env, origin, isHead, "public, max-age=60");
    }
  },
};
