# AGENTS.md — read this first (mandatory for every AI session)

Rulebook for any AI agent working in this repo. Codex reads this file
automatically. Claude Code reads CLAUDE.md (a pointer to this file). If your
tool supports AGENTS.md natively, this is it.

## What this repo is

TODO: one paragraph — what the site is and who it is for. (Owners fill in.)

## Brain files — read BEFORE doing any work

- GOALS.md — why the project exists; current objectives. Never contradict it;
  propose changes, don't silently edit.
- PLAN.md — task board. Pick a task marked `ready`; claim it by setting
  `Owner:` to your name and `Status: in progress`.
- KNOWLEDGE.md — decisions, gotchas, environment facts. Read so you don't
  repeat past mistakes.

## The session loop (do this every session)

1. `git pull --rebase` — if conflicts are unclear, stop and ask the human.
2. Read the three brain files above.
3. Claim ONE task in PLAN.md (or add one that serves GOALS.md).
4. Do the work. Small scope.
5. Write back:
   - PLAN.md — set `Status: done` (or leave `in progress`) + one-line result.
   - LOG-<your-name>.md — date, what you did, what's next.
   - KNOWLEDGE.md — anything a future session needs to know.
6. `git add -A && git commit -m "<plain-language message>" && git push`
7. If push is rejected: `git pull --rebase`, resolve, push again.
   Never force-push.

## Rules

- One task per session. Don't refactor beyond your task.
- Never edit another person's LOG file.
- GOALS.md changes need human (owner) approval — propose in your log or a
  PLAN.md note.
- Never commit secrets (`.env` stays ignored) or generated junk.
- Don't change AGENTS.md without owner approval.
- Verify your work before claiming done. State what you checked.
  Never claim success without evidence.

## Environment

- Static site; deploys via GitHub Pages from the main branch automatically.
- TODO: build/test commands, once they exist.
