# two-person-website

A website built by two people, each working with their own AI agent, with project
memory that persists across sessions, people, and different AI tools.

## Current site: Grauer Grounds

The root page is the coffee pickup ordering app. Parents can choose roast and
cream, set a typical arrival time between 8:10 and 8:40 AM, add notes, and place
an order at $5 per cup. Staff use `/staff` to see orders and daily picked-up
sales. Daily sales count each order marked picked up at $5 per cup; the app does
not take payment.

For local use, run the Node server from this folder:

```sh
STAFF_PIN='your-private-pin' node server.js
```

Orders are stored in `data/orders.json`, which is ignored by Git. The staff PIN
must be provided through the environment and is not included in the source.

The current GitHub Pages deployment can serve the pages, but it cannot run the
Node API or persist order records. A live ordering site needs a hosted backend
and database (for example, Netlify Functions with Netlify Database) before
parents can submit orders to a shared staff board.

## How it works
- The website code lives in this repo (index.html + assets as it grows).
- Project state lives in the "brain files": GOALS.md, PLAN.md, KNOWLEDGE.md.
  They are the AIs' shared memory.
- AGENTS.md is the rulebook every AI reads first (Claude Code is pointed at it
  by CLAUDE.md).
- The live site deploys automatically from main via GitHub Pages.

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
