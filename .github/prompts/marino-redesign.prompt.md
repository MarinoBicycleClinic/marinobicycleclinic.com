# Redesign Marino Bicycle Clinic

Design, implement, and test an original, mobile-first website for an independent bicycle mechanic in Gretna, Nebraska, serving the Omaha area. Work locally on `codex/marino-redesign` in the `marinobicycleclinic.com` repository. Check the branch and working tree before editing. Preserve unrelated changes. Leave the result ready for local review without pushing, merging, or deploying.

## Start with the rider

Someone standing beside a bike with a flat tire should be able to find the relevant labor price and contact the mechanic in a few taps. Someone getting a bike ready for the season should be able to compare tune-ups, see what costs extra, and arrange a visit. Give both people a clear starting point on the first screen.

Use this brief and the shop's existing repository as your sources. Develop your own layout, wording, illustrations, and motion. Do not seek out or reproduce another redesign, demo, recording, or third-party site. Use the shop's existing assets where appropriate. Keep all necessary license notices.

## Art direction

Aim for the warmth of a neighborhood workshop and the precision of a well-adjusted bike. Let real photographs of repairs, tools, and bikes carry the design. Try deep spruce, warm paper, and a small high-contrast accent drawn from a shop photo. Pair bold, readable headings with comfortable body text and aligned prices. Write in the mechanic's first-person voice, with local details and plain language.

Choose the composition and section order yourself. Give the homepage a continuous, easy reading flow and give desktop its own considered layout. Use a compact header, clear navigation, and an easy way to reach the mechanic throughout. Use motion to show what changed, with quick feedback on selections and restrained transitions as people browse. Keep native scrolling, stable content, and a fully usable reduced-motion experience.

## What riders should be able to do

- **Find a repair.** Build a visual, interactive repair finder that works even when someone doesn't know the part's name. For example, a rider could choose “My wheel wobbles” and see relevant services, prices, and a way to ask for advice. Design your own visual aid and provide equivalent text controls. Show the selection and results together, allow easy changes, and keep the full price list accessible. Avoid diagnosing the bike or promising a final quote.
- **Compare packages.** Use `services.html` as the pricing reference. Make Basic Bicycle Tune-up ($60), Deluxe Tune-up ($85), and Complete Overhaul ($190) easy to compare on a phone. Show what's included, which parts cost extra, and how the $20 small-parts estimate works for Deluxe and Overhaul. Unused amounts come off the bill. Preserve individual prices, ranges, units, and qualifications. Flag ambiguous entries for review.
- **See the work and check reputation.** Curate real shop photos with useful captions and descriptive alt text. Keep the full gallery available. Make genuine customer feedback easy to browse at the reader's pace. Preserve the existing review integrations and direct Google, Nextdoor, and Yelp links. Give people a working fallback if an embed fails. Never invent reviews or hard-code unverified ratings, counts, or award dates.
- **Plan a visit.** Make Gretna, hours, directions, and one-tap call and text links easy to find. Use (402) 677-5957. Explain what information to share about the bike and how to coordinate drop-off and pickup with the mechanic. Offer a contact request without implying a confirmed reservation. Avoid unverified claims about walk-ins, appointment requirements, the premises, parking, turnaround, or guarantees.
- **Get answers.** Provide accessible, expandable FAQs about supported bikes, e-bikes and scooters, assembly, tune-up coverage, parts estimates, original parts, arranging service, and follow-up concerns. Use verified shop information and direct unresolved questions to the mechanic. Let riders compare multiple answers.

## Preserve the working site

Keep `index.html`, `services.html`, `photos.html`, `reviews.html`, and `contact.html` working at their existing URLs with consistent navigation and styling. Check the actual files alongside `PERFORMANCE.md`. Retain static hosting, system and saved theme preferences, accessible mobile navigation, and optimized local images. Keep the email address, hours, Formspree action, method, field names and redirect, map, verification metadata, and analytics intact. Leave `CNAME` and archived pages under `hidden/` alone.

## Verify before handing back

1. Inspect all five pages locally at 320px, 390px, tablet, and wide desktop widths. Check both themes, keyboard navigation, focus, contrast, and reduced motion. Make sure sticky elements never obscure prices, headings, FAQ answers, or form controls.
2. Test the flat-tire and tune-up journeys, changing a selection, opening multiple answers, navigating the gallery, and reaching contact options. Verify links and form configuration without sending a message or placing a call. Check that essential content and navigation work with JavaScript off and with third-party embeds unavailable.
3. Compare prices and contact details against the starting files. Check for overflow, broken assets, layout shifts, and console errors. Fix issues you find.
4. Deliver a local preview path or launch instructions, phone and desktop screenshots, a concise change summary, checks performed, and any outstanding questions for the owner.
