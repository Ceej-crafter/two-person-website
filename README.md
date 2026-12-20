# two-person-website

A website built by two people, each working with their own AI agent, with project
memory that persists across sessions, people, and different AI tools.

## Current site: Grauer Grounds

The customer page takes $5 coffee orders with a roast, dairy cream or oat
creamer, sweetener, pickup time, vehicle details and notes. All cups in an
order share the same recipe. Customers can save their receipt's feedback
link and submit a rating after pickup.

The staff page at `/staff` has tabs for pickups, order history, earnings,
feedback and daily settings. Staff can mark readiness, delivery and payment
separately. Ordering defaults to weekdays before 8:00 AM Pacific for that
day's pickup. Staff can change the cutoff or close a date in Daily settings.
Orders are not automatically capped per slot.

See [ROLLOUT-PLAN.md](ROLLOUT-PLAN.md) for the staff trial, two-week family
trial, regular service and pickup timing plan.

For local use, run the Node server from this folder:

```sh
STAFF_PIN='your-private-pin' node server.js
```

Orders are stored in `data/orders.json`, which is ignored by Git. The staff PIN
must be provided through the environment and is not included in the source.

## Netlify deployment

Import this repository into Netlify. The included `netlify.toml` builds the
public files and deploys the order function. Netlify Blobs stores each order
across deploys. The staff dashboard is at `/staff`. The function expects the
existing `STAFF_PIN` environment value to be configured in the Netlify project.

The local Node server still uses `data/orders.json`. Local records are separate
from Netlify records and are not automatically transferred. For local Netlify
development, use the Netlify CLI with `netlify dev` after linking a project.

GitHub Pages can display the static pages, but shared ordering requires the
Netlify function and storage.

## How it works
- The website code lives in this repo (index.html + assets as it grows).
- Project state lives in the "brain files": GOALS.md, PLAN.md, KNOWLEDGE.md.
  They are the AIs' shared memory.
- AGENTS.md is the rulebook every AI reads first (Claude Code is pointed at it
  by CLAUDE.md).
- Netlify can deploy automatically from main after the repository is linked.

## New collaborator? Start here
1. Accept the GitHub collaborator invite, then clone:
   git clone <REPO_URL>
2. Open the folder in a terminal and start your AI tool there — or edit by hand.
3. Read AGENTS.md and follow its session loop: pull, read the brain files,
   claim one task, do it, write back, commit, push.
4. Log your session in LOG-<your-name>.md (create the file if it doesn't exist).

## File map
- index.html      the site (plus css/js/assets as it grows)
- AGENTS.md       agent rulebook — every AI session starts here
- CLAUDE.md       pointer so Claude Code finds the rulebook
- GOALS.md        why we're building, current goals
- PLAN.md         task board
- KNOWLEDGE.md    decisions, gotchas, environment facts
- LOG-*.md        one session log per person
