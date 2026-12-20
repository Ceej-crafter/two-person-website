# KNOWLEDGE

Durable facts every future session should know. Append with a date.
Prune only with owner approval.

## Decisions

- 2026-12-19 — All cups in an order share a recipe. The 10 oz serving in a 12 oz cup is described in the intro. Ordering is same-day, with a default 8:00 AM Pacific cutoff and staff-controlled closures.
- 2026-12-19 — Readiness, delivery and payment are tracked separately. Feedback is tied to a delivered order through its receipt link. Standing orders remain a manual process described in ROLLOUT-PLAN.md.

- 2026-12-19 — Netlify Functions serves the shared order API and Netlify Blobs stores one record per order across deploys. The local Node server keeps its separate file storage.

- 2026-12-19 — Cream amounts use three ascending bars. Regular or almond milk is required for nonzero amounts; older orders without a milk type remain readable.
- 2026-12-19 — Earnings reflect orders marked picked up, grouped by the staff browser's local timezone. The tracker offers day, Monday-start week, month, and all-time views; totals are expected pickup sales, not payment receipts.

<!-- date — decision — why -->

- 2026-12-17 — Grauer Grounds uses Cormorant Garamond for display text and DM Sans for interface text, with a paper/off-white/hazelnut palette. Keep the credited Unsplash pour-over image, asymmetric desktop grid, and reduced-motion support as part of the visual system.
- 2026-12-17 — Keep cream options in intensity order (None, Light, Medium, Heavy) with one to three drop marks for increasing cream. The intro's “Start your order” anchor jumps past the photo to the form on narrow screens.
- 2026-12-17 — Keep the supplied school seal recognizable and unchanged; use a separate steaming-cup badge to give Grauer Grounds a coffee identity. The JPEG is served from `assets/grauer-school-logo.jpg`.
- 2026-12-17 — Hide the decorative pour-over hero photo at phone widths (520px and below) to move the order form closer to the top; keep it visible on larger screens.

## Gotchas and lessons

- 2026-12-19 — Netlify requires a linked project and its existing staff PIN environment value for the staff board. Local orders are not copied to the hosted store.

<!-- date — what bit us, what to do instead -->

## Environment facts

<!-- OS, tools, versions, commands that work here -->

- 2026-12-16 — Grauer Grounds runs locally with `STAFF_PIN` set in the environment; orders persist in `data/orders.json`, which must stay out of Git. GitHub Pages only serves the static UI; shared order submission and staff sales require a hosted API and database.
- 2026-12-17 — The customer page loads its credited photo from Unsplash and its Cormorant Garamond/DM Sans fonts from Google Fonts. `server.js` CSP allows those hosts; preserve those allowances if the asset hosts change.
- 2026-12-17 — The Node preview serves only files listed in `server.js`'s `publicFiles` map. Add a route there when introducing a local static asset; GitHub Pages reads the asset path directly.
- 2026-12-16 — Typical arrival choices are 8:10–8:40 AM in five-minute steps. Cream starts unselected and must be chosen. Daily pickup sales use the server-recorded `completedAt` date in the staff browser's local timezone and count $5 per cup after staff marks it picked up.

- 2026-12-19 — Staff settings and weekly schedules persist in Netlify Blobs or local data/operations.json. Demo records use separate stores. Weekly order IDs are deterministic per schedule and date; deleting delivered history leaves a minimal marker to prevent regeneration. Deleting history removes its sales from earnings.

- 2026-12-19 — Conditional creamer and sweetener fieldsets use the shared option-reveal CSS animation, with the global reduced-motion rule respected.

- 2026-12-19 — Weekly schedules now store a weekdays array (Monday–Friday). Existing single-weekday schedules and legacy sweetener amounts remain readable. Customers can edit with their saved management link.

- 2026-12-19 — Quick stock controls on the pickup board save through the same store settings as Daily settings.

- 2026-12-19 — Feedback submissions are retained in feedbackEntries; the latest entry remains in feedback for existing records and views.
