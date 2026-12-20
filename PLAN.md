# PLAN — task board

One task at a time. Claim before working (set Owner + Status: in progress).
Statuses: ready | in progress | done | blocked.

## Task format (copy this block for each new task)

### Task: <short name>
- Status: ready
- Owner:
- Files: <paths in scope>
- Done when: <observable check>

## Tasks

### Task: Add staff feedback summaries with an AI API
- Status: ready
- Owner:
- Files: staff feedback tab and a future summary endpoint
- Done when: staff can request a summary of collected feedback using a configured AI provider. Choose the provider and summary scope before implementation.

### Task: Fix the start-order link
- Status: done
- Owner: Codex
- Files: index.html, styles.css
- Result: the link targets the order panel even when the order form is closed.

### Task: Simplify feedback confirmation
- Status: done
- Owner: Codex
- Files: feedback page, staff feedback list, ordering API and styles
- Result: added an animated confirmation with ordering and additional feedback actions.

### Task: Add quick stock controls and clarify weekly ordering
- Status: done
- Owner: Codex
- Files: staff and customer pages, styles, staff script
- Result: added an autosaving stock sidebar and moved the weekly button near the customer form heading.

### Task: Simplify pickup completion
- Status: done
- Owner: Codex
- Files: staff page, staff script and ordering API
- Result: one Complete order action removes the order from pickups and retains it in history.

### Task: Simplify the pickup board
- Status: done
- Owner: Codex
- Files: staff.html, staff.js, styles.css
- Result: highlighted the next pickup and moved completed orders to history.

### Task: Explain weekly ordering near the button
- Status: done
- Owner: Codex
- Files: index.html, styles.css
- Result: added a short explanation of recurring pickups and the saved editing link.

### Task: Improve weekly day selection and ingredient controls
- Status: done
- Owner: Codex
- Files: customer and staff pages, schedule controls and ordering API
- Result: added weekday multi-select, numbered sweetener amounts and copyable management and feedback links.

### Task: Smoothly reveal creamer options
- Status: done
- Owner: Codex
- Files: styles.css
- Result: Added a subtle reveal for creamer and sweetener options.

### Task: Add flexible ordering hours and weekly schedules
- Status: done
- Owner: Codex
- Files: ordering API, customer and staff pages, deployment functions, project notes
- Done when: staff can save ordering controls and manage history, and customers can schedule weekly pickups within the morning window.

### Task: Prepare Grauer Grounds for Netlify
- Status: done
- Owner: Codex
- Files: Netlify configuration, order API, project notes
- Done when: the site can serve its customer and staff pages on Netlify with persistent shared orders.

## Done

### 2026-12-19 — Add daily coffee operations and feedback
- Status: done
- Owner: Codex
- Result: added shared recipe choices, daily cutoffs, feedback, staff tabs, pickup counts and separate delivery and payment tracking. Added a phased rollout plan.

### 2026-12-19 — Add milk choices and period-based pickup sales
- Status: done
- Owner: Codex
- Result: added level bars and a regular/almond milk choice; staff can browse pickup sales by day, week, month, or all time, with totals, trends, and breakdowns.

### 2026-12-16 — Move Grauer Grounds into the site and expand pickup flow
- Owner: Codex
- Files: index.html, styles.css, app.js, staff.html, staff.js, server.js, README.md, .gitignore, PLAN.md, KNOWLEDGE.md, LOG-codex.md
- Result: moved the app into the repository root; added 8:10–8:40 AM choices, unselected cream controls, order notes, larger text, and date-selectable pickup sales totals.

### 2026-12-17 — Apply the anti-slop visual guide
- Owner: Codex
- Files: index.html, styles.css, staff.html, server.js, PLAN.md, KNOWLEDGE.md, LOG-codex.md
- Result: applied a named font pair, exact warm color tokens, an asymmetric layout, credited pour-over photography, and restrained motion with reduced-motion support while preserving order behavior.

### 2026-12-17 — Add order shortcuts and refresh the cream controls
- Owner: Codex
- Files: index.html, styles.css, PLAN.md, KNOWLEDGE.md, LOG-codex.md
- Result: added a jump-to-order link, full-name autofill and an announced notes counter; reordered cream choices from none to heavy, replaced the cup marks with drop icons, and tried a rounded double-outline control style.

### 2026-12-17 — Update drop-off messaging and add school coffee branding
- Owner: Codex
- Files: index.html, staff.html, styles.css, server.js, assets/grauer-school-logo.jpg, PLAN.md, KNOWLEDGE.md, LOG-codex.md
- Result: changed the main heading to “Convenient Coffee,” explained drop-off-line delivery, and paired the supplied school emblem with a separate coffee-cup mark in both headers.

### 2026-12-17 — Shorten the phone order flow
- Owner: Codex
- Files: styles.css, PLAN.md, KNOWLEDGE.md, LOG-codex.md
- Result: hid the decorative coffee photo at phone widths so the order form appears sooner; kept the photo visible on larger screens.
