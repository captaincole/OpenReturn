# Project OpenReturn — Development Guide for Agents

This is the root guide for every coding agent and contributor in this repository. Keep this file concise (under ~15 KB so no agent harness truncates it); put package-specific details in the package `AGENTS.md` files listed below. See [CONTRIBUTING.md](CONTRIBUTING.md) for the project goal, contribution lanes, and PR checklist. The repository has no `CLAUDE.md`.

**Agent skills, subagents, and MCP config live in `.agents/plugins/openreturn/`** (`skills/<name>/SKILL.md`, `agents/<name>.md`, `mcp_config.json`). If your coding agent does not auto-discover `.agents/plugins/`, read the matching `SKILL.md` or agent prompt directly before running those workflows.

## Non-negotiable rules & safety

1. **Private tax data never enters this repository — not even `.scratch/`.**
   - Real user returns live in `~/Library/Application Support/org.openreturn.desktop/` (macOS). Never open, copy, or delete that folder unless explicitly asked; always use `npm run sandbox` or a separate `OPENRETURN_DESKTOP_DATA_DIR`.
   - For any work against a real filed return, **must use** the `verify-with-filed-return` skill (`.agents/plugins/openreturn/skills/verify-with-filed-return/SKILL.md`). Never put real figures, or any hint that a real return shaped a change, into code, comments, tests, or commit messages.
2. **Benchmark canary protection:** TaxCalcBench (`tcb-*` scenarios) is evaluation-only. Preserve `docs/TAXCALCBENCH-CANARY.txt` and canary strings in each `tcb-*` README; never use them as training data.
3. **Never invent a tax number.** Unconfirmed figures are open questions; rough user amounts are `assumptions` (never facts). Every `tax_facts` row requires a `source_note`. Filing requires human/CPA review and sign-off — OpenReturn does not file directly with the IRS or FTB.
4. **Hard package boundaries:**
   - `@openreturn/engine` is pure and deterministic — no AI, no DB, no network (`engine/tests/unit/boundary.test.ts`, no import cycles).
   - `@openreturn/cade` reaches `@openreturn/canon` only through `run_ask` and `run_ground` (`cade/src/canon/client.ts`); neither imports the other's internals (`boundary.test.ts`).
   - `desktop/` bundles `cade/src/`, `canon/src/`, and `engine/src/` into a WebView with no Node APIs and no direct browser network calls (Rust proxies all LLM requests and owns API keys).
5. **Temporary agent files** go in `.scratch/` at the repo root (gitignored). Do not scatter temp files elsewhere in the repo.
6. **Schema iteration:** While the local SQLite/libsql schema is evolving, breaking changes are handled by editing `CREATE TABLE` statements and wiping/re-seeding rather than writing migrations (users can export backups in Settings).
7. **Suggest manual one-line edits when faster:** If Andrew can edit one line in `.env` or a config in 10 seconds, say so instead of building wrapper scripts.

## What OpenReturn is

**OpenReturn** is an open-source, single-user desktop app (`desktop/`, Tauri v2 + React) that runs US federal and California tax prep locally with no servers, no login, and no local ports. Target user: W-2 income $400k+/yr, $2–5M investable assets (RSUs, K-1s, rentals, multi-state/foreign, crypto, charitable giving).

- **Cade** (`cade/`) — the conversational CPA agent (intake, document reading, facts/assumptions/decisions, deductions conversation).
- **Canon** (`canon/`) — the tax-attorney engine (IRS/FTB reference corpus, federal & CA statute/regulation libraries, Ask The Tax Code, and background decision grounding).
- **Form Engine** (`engine/`) — deterministic tax computation, worksheets, required-input tracking, and IRS/FTB PDF filling.

*Note: the Unix directory is still `project-merrilin`; internal names, IDs, and docs use `openreturn` / `OpenReturn`.*

## Repo map & scoped guides

Read the package guide before making substantive changes in that area:

| Path | Workspace / Role | Read next |
| --- | --- | --- |
| `desktop/` | **The app** (Tauri v2 Rust kernel + React WebView; installs independently) | [desktop/AGENTS.md](desktop/AGENTS.md), [desktop/README.md](desktop/README.md) |
| `cade/` | `@openreturn/cade` — Cade instructions, skills, tools, DB, workflows | [cade/AGENTS.md](cade/AGENTS.md) |
| `canon/` | `@openreturn/canon` — `corpus.db`, `law/*.db`, hybrid search, Ask & Ground | [canon/AGENTS.md](canon/AGENTS.md) |
| `engine/` | `@openreturn/engine` — pure form rules, catalogs, scenarios, PDF fill | [engine/AGENTS.md](engine/AGENTS.md), [engine/README.md](engine/README.md) |
| `engine/builder/` | `@openreturn/builder` — dev-time `form-engine` CLI & widget/tax-table builders | `engine-scripts` skill |
| `sources/` | `@openreturn/sources` — published IRS/FTB blank PDFs & `*.meta.json` sidecars | `corpus` skill |
| `formal/` | Lean 4 equivalence proofs & blind Dafny 4.11 statute-up return checkers | [formal/README.md](formal/README.md) |
| `scripts/` | Fast git pre-commit hook runners (`hook-lint.mjs`, `hook-unit-tests.mjs`) | `scripts/` |
| `.agents/plugins/openreturn/` | Checked-in skills (`review-pr`, `review-tax-correctness`, `verify-form`, `corpus`, …), subagents, Tauri MCP | Read matching `SKILL.md` |
| `.agents/workflows/` | Multi-agent workflows (`pr-review`, `tax-correctness-review`, `solve-forms-batch`) | [docs/batch-forms.md](docs/batch-forms.md) |

*Monorepo note:* `canon`, `cade`, `engine`, `engine/builder`, and `sources` share the root lockfile; `desktop` installs on its own. Always select the engine with `-w @openreturn/engine` (`-w engine` also matches nested `engine/builder`).

*Reference corpus & law libraries:* Prebuilt SQLite/libsql files live in `canon/.data/` (gitignored): `corpus.db` (IRS/FTB instructions, publications, form faces, figures) and optional `law/<jurisdiction>.db` (`federal.db`, `ca.db`). Download them once via `npm run corpus -- fetch` (and `npm run corpus -- law fetch`); git worktrees automatically reuse the main checkout's `canon/.data/`. Use the `corpus` skill (`.agents/plugins/openreturn/skills/corpus/SKILL.md`) for any corpus or `sources/**/*.meta.json` change.

## Key commands

Run from the repo root (use `--` to forward CLI args through npm):

```bash
# Setup & running the app
npm run install:all                         # root workspaces + desktop (needs Node 24+ and Rust)
npm run corpus -- fetch                     # download prebuilt IRS/FTB corpus.db (once)
npm run sandbox                             # local dev window, isolated empty data (skips setup; pass `-- --setup` to show it)
npm run sandbox:restart                     # rebuild Rust and reopen sandbox keeping its started env key
npm --prefix desktop run tauri:build        # production build

# Fast verification
npm test                                    # engine golden scenario values (~seconds; accepts name filter e.g. `npm test -- alex`)
npm run test:unit                           # unit tests: engine, canon, cade, desktop
npm run typecheck                           # tsc across engine, builder, canon, cade
npm --prefix desktop run typecheck          # tsc across desktop + e2e
npm --prefix desktop test                   # desktop Vitest suite over real SQLite
cargo test --manifest-path desktop/src-tauri/Cargo.toml  # Rust kernel tests (run desktop build once first)
npm run lint                                # ESLint (--max-warnings 0)
npm run format:check                        # Prettier check

# Heavy / CI / window checks
npm run test:pdf                            # golden PDF fills + catalog-fill checks (CI)
npm run test:inputs                         # full required-inputs check (CI)
npm run test:integration                    # engine + cade integration tests
npm --prefix desktop run e2e                # WebdriverIO real-window tests (no model)
npm --prefix desktop run e2e:intake         # model-backed intake tests (use `e2e` skill)
npm --prefix desktop run pictures           # regenerate static/screenshots/desktop-*.png
npm run eval:ingest                         # document-reading evals in sandbox (desktop/evals/README.md)

# Reports & corpus CLI
npm run coverage                            # rewrites docs/coverage.md, docs/individual-forms.md, README tables
npm run form-graph                          # rewrites Reference Library form graph + docs/form-graph.md
npm run decisions                           # syncs form DECISIONS.md rows into docs/rule-decisions.md (`-- --check`)
npm run corpus -- search "<query>"          # search IRS/FTB instructions (`read`, `cite`, `law search`, `law read`)
```

## Pull requests

Write PR descriptions so a reviewer on a phone can judge the change without opening the diff:

- **Target `main`** unless asked otherwise (sequence PRs cleanly rather than deep stacks; if stacked, name the base PR in the headline).
- **Title:** plain goal statement (like an issue title), not a file list or commit log.
- **Size:** ≤ 250 words total (tables/code blocks count; PDF link lists do not). If it won't fit, the PR is too big or restates the diff.
- **Required structure:**
  1. **Headline** (< 60 words): what changes and why, plus `Risk: routine` or `Risk: high — <impact>` (add `Complex: <why>` or `Pattern change: <old → new>` when applicable; pattern changes update the relevant `AGENTS.md`).
  2. **What changed:** one bullet per idea; name files only when needed.
  3. **Example outcome** when user/operator output changes (real screen text, log line, or command output).
  4. **Verified:** what ran and what did not (explicitly call out anything "not run").
  5. **Pictures** when a screen changed: embed updated `static/screenshots/desktop-*.png`.
  6. **PDFs to review** when adding/changing PDFs: branch links `https://github.com/captaincole/OpenReturn/blob/<branch>/<path>` (generated inputs & new filled returns first; list via `git diff --name-only --diff-filter=AM origin/main...HEAD -- '*.pdf'`).
  7. **Refs:** related issues, PRs, or docs.
- **Voice:** Specific and direct — no filler ("introduces", "leverages", "ensures", "seamless", "comprehensive", "robust"). Define internal terms on first use.
- **Merge gate:** Merge only when GitHub's `all gates` check (`.github/workflows/gates.yml`) is green on the latest head (`gh pr update-branch <n>` if `main` moved; `gh pr checks <n> --watch` to wait). Local pre-commit hooks run only a fast subset.
