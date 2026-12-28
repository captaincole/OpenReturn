---
name: e2e
description: Run the desktop app's end-to-end tests and read their results. There are window tests with no model, and a whole intake (Alex, Madison) with a real model. Use after a change to a screen, the agent tools, document generation, or Canon.
---

# End-to-end run

Two suites drive the real desktop window. A third command takes the pictures of the guides.

- **Window tests:** `npm --prefix desktop run e2e`. Seconds, no model. Run them first, after any change to a screen or to code the page runs.
- **Intake:** `npm --prefix desktop run e2e:intake`. Minutes, with a real model. Run it after a change to the agent tools, the prompts, document generation, or Canon. After a change to the deductions conversation, Madison is the one that matters.

- **Pictures:** `npm --prefix desktop run pictures`. Takes `static/screenshots/desktop-*.png` again. Run it when a screen that a guide shows has changed, read each new picture, and commit them with the change. `desktop-chat` and `desktop-ask` need a window with a model key.

## The intake with a real model

1. It needs the sandbox, a copy of the app, open with a model key. If none is open on port 4445, ask Andrew to run `npm run sandbox` with the key, from `.claude/worktrees/sandbox`. Never read the key, and never stop the sandbox.
2. The window runs the code of the worktree it was started from, so load your change there (AGENTS.md, "Claude verifies the desktop app in its own window"). The page reloads after an edit. `npm run sandbox:restart` in that worktree builds the Rust kernel and opens a new window, with the same key and empty data. Run the tests from that worktree.
3. Run it in the background and wait for it. One person: `npm --prefix desktop run e2e:intake -- --spec tests/e2e/intake/alex.intake.ts` (or `madison.intake.ts`).
4. Read `desktop/.scratch/intake/<name>/summary.md`: one row per check. `transcript.md` next to it has each message, and a screenshot shows the last screen.
5. Report: pass or fail, the model, and the check that failed with its detail.

**Alex** asks one tax question, then goes from his first message to his filled Form 1040 and Form 540. Each line is compared with the engine's scenario. **Madison** sends eight documents, then goes through the deductions conversation to its close. Both wait for Canon's review of every decision.

## A failure

- `plumbing` means the app broke: a turn with an error, a file that was not stored, a review that never ran. Your change is the first suspect.
- `model` can be a mistake of the model. Run again before you debug.
- To see each step of a turn that went wrong: `OPENRETURN_DESKTOP_DATA_DIR=<the sandbox's data folder> npm --prefix desktop run trace -- 3 --full`. `npm run sandbox` prints the folder when it starts. Its people are made up.
- When Cade asks something new, the intake stops and the summary says so. Add a rule to the answer sheet, `desktop/tests/e2e/intake/alexAnswers.ts` or `madisonAnswers.ts`.
