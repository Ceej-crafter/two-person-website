# KNOWLEDGE

Durable facts every future session should know. Append with a date.
Prune only with owner approval.

## Decisions

<!-- date — decision — why -->

## Gotchas and lessons

<!-- date — what bit us, what to do instead -->

## Environment facts

<!-- OS, tools, versions, commands that work here -->

- 2026-12-16 — Grauer Grounds runs locally with `STAFF_PIN` set in the environment; orders persist in `data/orders.json`, which must stay out of Git. GitHub Pages only serves the static UI; shared order submission and staff sales require a hosted API and database.
- 2026-12-16 — Typical arrival choices are 8:10–8:40 AM in five-minute steps. Cream starts unselected and must be chosen. Daily pickup sales use the server-recorded `completedAt` date in the staff browser's local timezone and count $5 per cup after staff marks it picked up.
