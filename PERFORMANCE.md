# Site Architecture & Performance

Marino Bicycle Clinic is a dependency-free, static single-page website (`index.html`) deployed on GitHub Pages from the repository root (`CNAME` preserved). Legacy vendor libraries (Bootstrap, jQuery, FlexSlider, Magnific Popup, Waypoints, Animate.css, Modernizr, Respond.js, `sass/`, and legacy icon fonts) have been removed. `LICENSE`, `favicon.ico`, original gallery photos, and archived pages under `hidden/` remain intact.

## Assets

- **CSS:** Single stylesheet (`css/marino.css`) with a real-shop palette across light and dark modes (`prefers-color-scheme` + `localStorage["marino-theme"]`; both dark-mode token blocks are kept identical): tool-chest red (`#A6261E` light / `#B02A21` dark), masonite pegboard tan (`#E7DBCA` light / `#1E1B17` dark), work-mat green (`#224C34` light / `#76C797` dark), manila repair-tag stock (`#F4E9CE` light / `#28231B` dark), and shop-towel neutrals. Pegboard dot texture on the rate card and photo wall uses pure CSS `radial-gradient` (zero image textures).
- **JavaScript:** Single deferred vanilla script (`js/site.js`) plus a tiny inline theme-init script in `<head>` to prevent flash of the wrong theme. Handles the full-height mobile menu, 3-step Clinic Intake / Diagnosis Rx wizard, searchable repair price list inside the posted rate card (mobile accordions / desktop columns), 6-to-14 uneven aspect-ratio photo wall toggle, swipeable native `<dialog>` lightbox, pull-quote + pinned review notes toggle (3 mobile / 4 tablet / 6 desktop), native Worker `fetch()` manila repair-tag form submission (`/api/contact`) with inline feedback, silent live Google review metric hydration (`/api/reviews`), live Central Time shop status in the hero and posted hours notice, and mobile floating request button.
- **Fonts:** Self-hosted Latin `.woff2` files in `fonts/` with `font-display: swap` (only `barlow-condensed-700-latin.woff2` and `source-sans-3-latin.woff2` are preloaded in `<head>`):
  - `barlow-condensed-600-latin.woff2`, `barlow-condensed-700-latin.woff2`, `barlow-condensed-800-latin.woff2` (condensed display & signage headings)
  - `ibm-plex-mono-400-latin.woff2`, `ibm-plex-mono-500-latin.woff2` (tags, labels, claim numbers, tabular prices)
  - `source-sans-3-latin.woff2` (variable 400–600 used, body copy & UI)
- **Brand Mark:** Inline SVG enamel bicycle head-tube badge (`MARINO` / `GRETNA, NEB.` around the penny-farthing mark) in both header and footer, styled via CSS custom properties for crisp rendering in both themes.
- **Images:** Responsive `<picture>` elements with AVIF and WebP `srcset` variants (`600w` + full width for `images/gallery/display/1–14`; `800w` + `1484w` for `images/hero/home-bench`). Gallery photos render unfiltered at their natural aspect ratios using explicit `width`/`height` attributes to prevent layout shift. Hero is preloaded with `fetchpriority="high"`; below-the-fold images lazy-load.
- **Favicons:** Vector `favicon.svg` (tool-chest red `#A6261E` rounded badge with ivory `#FCFBF8` penny-farthing mark), `favicon-32x32.png`, multi-resolution `favicon.ico` (16×16, 32×32, 48×48 PNG-encoded), and `apple-touch-icon.png` (180×180). `<meta name="theme-color">` matches `#A6261E`.
- **Contact form backend:** Native Cloudflare Worker (`marino-contact`, source in `workers/contact/`) mounted at `/api/contact` on `marinobicycleclinic.com` and `www.marinobicycleclinic.com`. Uses a `send_email` binding (Cloudflare Email Sending) with `cf-bounce` SPF/DKIM/MX records to deliver submissions to `tanbri53@gmail.com` with honeypot filtering, origin checks, input bounds, and structured logs/traces.
- **Live Google review metrics backend:** Native Cloudflare Worker (`marino-reviews`, source in `workers/reviews/`) mounted at `/api/reviews` on `marinobicycleclinic.com` and `www.marinobicycleclinic.com`. Queries Google Places API (New) with field mask `rating,userRatingCount` (Enterprise SKU free cap), caches the result globally in Workers KV (`marino-reviews-cache`, binding `REVIEWS_CACHE`) for 24 hours, reads the API key from the `GOOGLE_PLACES_API_KEY` Worker Secret, and falls back gracefully to static `4.9` / `118` metrics until configured or during upstream outages.
- **Third-party embeds:** The interactive Google Map is always loaded with `loading="lazy"` and adapts to dark mode via CSS filter inversion with hue rotation. Cloudflare Web Analytics beacon is preserved.

## Structured Data & SEO

- JSON-LD uses `["LocalBusiness", "BicycleStore"]` with telephone, email, Gretna/Omaha `areaServed` (no street address published), `openingHoursSpecification`, `priceRange: "$"`, and `aggregateRating: 4.9 / 118` (owner should confirm against Google Business Profile before launch).
- Includes canonical URL, Open Graph tags, and Twitter card metadata.

## Pre-Launch Owner Checks

1. Add the `GOOGLE_PLACES_API_KEY` secret to the `marino-reviews` Worker in **Cloudflare Dashboard → Workers & Pages → `marino-reviews` → Settings → Variables and Secrets** so `/api/reviews` switches from static fallback to live Google Places metrics.
2. Click the Cloudflare verification email sent to `tanbri53@gmail.com` so the Worker's `send_email` binding can deliver live form submissions.
