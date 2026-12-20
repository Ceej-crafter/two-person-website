# two-person-website

A website built by two people, each working with their own AI agent, with project
memory that persists across sessions, people, and different AI tools.

## Current site: Grauer Grounds

The customer page takes $5 coffee orders with a roast, dairy cream or oat
creamer, sweetener, pickup time, vehicle details and notes. All cups in an
order share the same recipe. Customers can save their receipt's feedback
link and submit a rating after pickup.

The staff page at `/staff` has tabs for pickups, history, earnings, feedback,
weekly schedules and settings. Staff mark an order complete to remove it
from the pickup board and include it in sales totals. Ordering defaults to weekdays from midnight until 8:40 AM Pacific,
with pickup slots from 8:00–8:40 AM in five-minute steps. Staff can change
default hours, override a date, or close ordering. The cutoff cannot exceed
8:40 AM. Orders are not automatically capped per slot.

Settings also control ordering, weekly schedules, feedback, arrival notices,
demo mode and ingredient availability. Unavailable ingredients show a short
warning when selected. Weekly schedules support multiple weekdays and create orders for each matching day
automatically while service is open. Paused schedules and unavailable recipes
are skipped. Changing a schedule leaves already-created orders unchanged. Customers can copy
the management link to edit or pause without an account. Feedback links open
a rating form after staff mark the order complete.

Demo orders and schedules are kept separate from live records. Deleting a
completed order removes it from history and earnings. Staff settings are saved
to the server and apply to other visitors after refresh.

See [ROLLOUT-PLAN.md](ROLLOUT-PLAN.md) for the staff trial, two-week family
trial, regular service and pickup timing plan.

For local use, run the Node server from this folder:

```sh
STAFF_PIN='your-private-pin' node server.js
```

Local orders are stored in `data/orders.json` and settings and schedules in
`data/operations.json`. Local data is ignored by Git. The staff PIN
must be provided through the environment and is not included in the source.

## Netlify deployment

Import this repository into Netlify. The included `netlify.toml` builds the
public files and deploys the order and scheduled weekly functions. Netlify Blobs
stores orders, schedules and settings across deploys. The scheduled function
runs near midnight Pacific on the published site; opening the staff board
also checks for eligible weekly orders. The staff dashboard is at `/staff`. The function expects the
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
