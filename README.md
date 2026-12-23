# Marino Bicycle Clinic

Static single-page website for **Marino Bicycle Clinic**, a one-mechanic bicycle repair shop in Gretna, Nebraska serving the Omaha area.

[![pages-build-deployment](https://github.com/MarinoBicycleClinic/marinobicycleclinic.com/actions/workflows/pages/pages-build-deployment/badge.svg)](https://github.com/MarinoBicycleClinic/marinobicycleclinic.com/actions/workflows/pages/pages-build-deployment)

## Architecture

No build step, bundler, or frontend framework is required:

- `index.html` — Single-page semantic HTML document (`CNAME` preserved for `marinobicycleclinic.com`).
- `css/marino.css` — Single stylesheet with light/dark tokens derived from the real shop (tool-chest red, masonite pegboard tan, work-mat green, manila tag stock, and shop-towel neutrals).
- `js/site.js` — Deferred vanilla JavaScript powering the theme toggle, mobile navigation drawer, posted repair rate search/disclosure, 3-step Clinic Intake wizard, reviews wall toggle, gallery photo toggle and native `<dialog>` lightbox, live Central Time shop status, silent Google rating hydration, mobile floating request button, and form submission.
- `fonts/` — Self-hosted Latin `.woff2` files (Barlow Condensed 600–800, IBM Plex Mono 400–500, Source Sans 3 400–600).
- `images/` — Responsive AVIF/WebP hero and gallery photos (unfiltered shop photos).
- `workers/contact/` — Cloudflare Worker mounted at `/api/contact` that sends drop-off tag submissions via Cloudflare Email Sending.
- `workers/reviews/` — Cloudflare Worker mounted at `/api/reviews` that caches live Google Places rating/count in Workers KV.

See [PERFORMANCE.md](PERFORMANCE.md) for asset conventions, SEO/structured data notes, and pre-launch checks.

## Local Development

Serve the repository root with any static HTTP server:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765`. Note that `/api/contact` and `/api/reviews` run on Cloudflare Workers in production and are not active on the local static server (the contact form shows its error state and reviews keep the static fallback values).

## Deployment

Pushing to `master` deploys the site automatically via GitHub Pages.
