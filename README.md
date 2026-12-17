# two-person-website

A website built by two people, each working with their own AI agent, with project
memory that persists across sessions, people, and different AI tools.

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
