# Site architecture & performance

Marino Bicycle Clinic is a static single-page website (`index.html`) hosted directly from the repository root. The previous multi-page public files (`services.html`, `photos.html`, `reviews.html`, `contact.html`) were consolidated into smooth section anchors and expandable native `<details>` disclosures on `index.html`. Legacy vendor files, `CNAME`, `LICENSE`, `README.txt`, and archived pages under `hidden/` remain untouched.

## Styles & Scripts

- `css/marino.css`: Single custom stylesheet with light/dark theme variables (`prefers-color-scheme` + `localStorage["marino-theme"]`), unified light-green action color, distinct color treatments for the three tune-up tiers (Basic, Deluxe, Complete Overhaul), responsive side-by-side layout, and a compact dark footer.
- `js/theme.js`: Loaded synchronously in `<head>` to prevent theme flash and sync the theme toggle.
- `js/site.js` (`defer`): Enhances the scroll-aware frosted header, mobile menu drawer, visual Repair Finder SVG draw-in hotspots, expandable individual-repair search/filtering, native `<dialog>` lightbox across all 14 shop photos, same-page contact-form topic pre-fill, auto-opening `<details>` jump links, desktop-only review marquee (mobile swipe-and-snap), and `IntersectionObserver` scroll reveals (scoped under `html.reveal-ready` so content stays visible with JS off or reduced motion enabled).

## Images

Original full-resolution images are retained.
- Hero banner: `images/hero/home-bench.webp` (1484×1118, 121 KB — Specialized Dolce on the Gretna repair stand), loaded with `fetchpriority="high"`.
- Workshop gallery: optimized WebP display copies in `images/gallery/display/` (`1.webp` through `14.webp`), with 4 featured lazily in the strip and the remaining 10 inside the expandable `"More workshop photos"` disclosure.
- Brand mark: repository vintage high-wheel bicycle artwork (`images/bicycle.png`, `width="900" height="756"`).

## Verification

Verified locally in headless Chrome at 320px, 390px, 768px, and 1440px in light and dark themes, with JavaScript enabled and disabled, with reduced motion emulated, and with third-party hosts blocked. Checks confirmed zero horizontal overflow, zero broken local images, zero dead multi-page links, zero console errors, zero layout shift (`CLS = 0`), WCAG AA+ contrast across all three tier cards and footer links, 100% price parity with the original `services.html`, and preserved Formspree config, Google Maps embed, `cf-2fa-verify`, Taggbox schema, and Cloudflare Web Analytics beacon.
