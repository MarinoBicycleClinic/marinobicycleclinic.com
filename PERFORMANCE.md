# Site Architecture & Performance

Marino Bicycle Clinic is a dependency-free, static single-page website (`index.html`) deployed on GitHub Pages from the repository root (`CNAME` preserved). Legacy vendor libraries (Bootstrap, jQuery, FlexSlider, Magnific Popup, Waypoints, Animate.css, Modernizr, Respond.js, `sass/`, and legacy icon fonts) have been removed. `LICENSE`, `README.txt`, `favicon.ico`, original gallery photos, and archived pages under `hidden/` remain intact.

## Assets

- **CSS:** Single stylesheet (`css/marino.css`) with deep-spruce, warm-paper, and mint design tokens across light and dark modes (`prefers-color-scheme` + `localStorage["marino-theme"]`).
- **JavaScript:** Single deferred vanilla script (`js/site.js`) plus a tiny inline theme-init script in `<head>` to prevent flash of the wrong theme. Handles the full-height mobile menu, 3-question Ride-Ready Check, searchable repair price list (mobile accordions / desktop grid), 6-to-14 photo showcase toggle, swipeable native `<dialog>` lightbox, desktop-only review marquee, click-to-load Google Map, Formspree `fetch()` submission with inline feedback, live Central Time shop status, mobile sticky Call/Text bar, and subtle `IntersectionObserver` reveals.
- **Fonts:** Self-hosted Latin `.woff2` files in `fonts/` with `font-display: swap`:
  - `bricolage-grotesque-latin.woff2` (variable 600–800, display)
  - `source-sans-3-latin.woff2` (variable 400–700, body)
  - `ibm-plex-mono-500-latin.woff2` & `ibm-plex-mono-600-latin.woff2` (labels & tabular prices)
- **Images:** Responsive `<picture>` elements with AVIF and WebP `srcset` variants (`600w` + full width for `images/gallery/display/1–14`; `800w` + `1484w` for `images/hero/home-bench`), plus resized WebP copies for the brand mark (`images/bicycle-128.webp`) and Nextdoor award (`images/award-160.webp`). Hero is preloaded with `fetchpriority="high"`; below-the-fold images lazy-load with explicit `width`/`height` attributes.
- **Third-party embeds:** The Google Map renders as a static local SVG preview until the visitor clicks **Load interactive map**. Formspree submits via `fetch()` without reloading the page. Cloudflare Web Analytics beacon is preserved.

## Structured Data & SEO

- JSON-LD uses `["LocalBusiness", "BicycleStore"]` with telephone, email, Gretna/Omaha `areaServed` (no street address published), `openingHoursSpecification`, `priceRange: "$"`, and `aggregateRating: 4.9 / 118` (owner should confirm against Google Business Profile before launch).
- Includes canonical URL, Open Graph tags, and Twitter card metadata.

## Pre-Launch Owner Checks

1. Confirm the Google rating (`4.9`) and review count (`118`) against the live Google Business Profile (the older JSON-LD had `5 / 30`).
2. Consider migrating the Formspree endpoint (`https://formspree.io/tanbri53@gmail.com`) to a Formspree form ID (`https://formspree.io/f/...`).
