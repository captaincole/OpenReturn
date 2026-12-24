# Project OpenReturn — Development Guide for Agents

This file is the guide for every coding agent and every person who works in this repository. The repository has no `CLAUDE.md`.

## What this is

**OpenReturn** is an open-source desktop app: twin agents, Cade and Canon, prepare your US federal and California return or estimate on your own computer. Target user has W-2 income of $400k+/yr and $2–5M in investable assets, often with RSUs, K-1s, rental property, multi-state or foreign exposure, crypto, and meaningful charitable giving.

**The desktop app (`desktop/`) is the product.** It runs Cade, Canon and the engine in one process, for one person, with no login. **The web app (`web/`) is retired** (2026-12-23) and will be removed. Add nothing to it, and build every new screen in the desktop app. Until the removal, a change to `cade/` or `canon/` must not break it: GitHub still runs its tests.

**What the removal has to move first:** no app code of the desktop needs `web/` any more, but `npm run form-graph` writes `web/data/form-graph.json`; and Prettier reads `web/app/globals.css` (`.prettierrc`).

The twin agents:

- **Cade** — your CPA. The conversational front-desk agent: guides the user through the tax-prep flow, records facts and decisions, orchestrates workflows, narrates progress. First agent built.
- **Canon** — your tax attorney. Grounds Cade's decisions in the IRS/FTB reference corpus and answers tax-code questions with citations. Canon is its own Mastra project (`canon/`). The desktop app runs its search and workflows in the page; as a server (port 4112) it has an MCP server (`searchRefDocs`, `citeRefDoc`, `run_ask`, `run_ground`, and `searchLaw` / `readLaw` for the federal statute, the Treasury regulations and California's tax code) and the reference-library routes. `searchRefDocs`, `run_ask` and `run_ground` take an optional `jurisdictions` list of the ones that are on (`["federal"]`, `["CA"]`, `["federal", "CA"]`; no list means all). There is no "both" value, and `["CA"]` searches no federal text. A document's jurisdiction comes from its publisher, in the one table in `canon/src/jurisdiction.ts`: a new state is one row. The filter runs inside both search legs, before their top-N. The law side takes the same list: `searchLaw` searches the law sources of the jurisdictions that are on (`lawSources` in the same table), and the statute round of Ask and of the review searches the statute of each one (the Internal Revenue Code for federal, California's code for CA), never the regulations, within one statute's budget of hits. Each result records the list it searched. Cade sends the list on every call. For Ask it comes from the page's switches (one per jurisdiction, all on at the start; a follow-up with no list uses the thread's last one), and each turn keeps its list in `ask_turns.log_json`. For a review, code derives it from the decision key (`cade/src/mastra/workflows/reviewDecision/jurisdictions.ts`: a table, then key prefixes, then the jurisdiction of the form whose must-file key it is, then all); the model never names a jurisdiction, and a test fails when a decision key in the code falls to the default. Cade reaches Canon only over MCP (`cade/src/mastra/canon/client.ts`); nothing in Cade imports Canon's code or opens corpus.db (`cade/tests/unit/boundary.test.ts`). The desktop app is the one place that runs both in one process, and it gives Cade the same two calls (`desktop/src/canonHost/index.ts`).
There is exactly **one** conversational persona (Cade), in two conversations per filing: the return, and the deductions conversation next to it (below). Each conversation is its own Mastra `Agent` with its own instructions and tools. Grounding is NOT a conversation: every `record-ai-decision` triggers the background **review-decision workflow** (`workflows/reviewDecision/`), which hands the decision and its facts to Canon's `ground` workflow — deterministic gather/retrieval plus three narrow LLM "judges" (Canon's `workflows/ground/judges/`: queryFormulator, assessRiskAgent, ruleAgent on Haiku), looped up to `maxIterations` (default 3) inside Canon — and writes the verdict and the judges' step log back to app.db.

**Tax-code Q&A ("Ask The Tax Code")** is not a conversation either: each question runs a fixed pipeline (Canon's `workflows/ask/`: formulate → retrieve → answer → validate; Cade's `workflows/askTurn/` is a workflow of its own, started with `run.startAsync()` by the Ask routes; it owns the thread rows, calls Canon, and its `onError` marks the turn failed) with two more judges (askQueryFormulator, askAnswerer). The retrieve step searches with the user's own question and with the judge's queries (`ask/searchQueries.ts`): a chart's title or a heading is often a question, and the judge writes noun phrases. A "partial" answer names its gaps as search queries; the pipeline searches once more with them and answers again. Follow-ups pass the earlier turns as context; threads live in `ask_threads`/`ask_turns` in `app.db`, whose `log_json` is the query log. `validate.ts` drops any citation or quote that does not trace to a retrieved block.

Note: the Unix working directory is still `project-merrilin` (the product's earliest name; later "Wheel of Time," then "Summa," now "OpenReturn"). The directory name was left alone to avoid churning local paths/configs. Internal names / IDs / docs use "openreturn" or "OpenReturn". The agent was "Luca" before it was Cade; old threads in mastra.db carry that id.

**Cade's rules for a document or a topic are skills, loaded by need.** The return agent's instructions (`agents/cade.instructions.ts`) hold only what every turn needs. The rules for each document type (W-2, 1099-B, Form 1098, …) and each topic (self-employment, dependents, credit questions) are Mastra skills in `cade/src/mastra/skills/`, one file each, manually registered in `cade/src/mastra/skills/index.ts`. The prompt lists each skill's name and description; Cade loads the rules with the `skill` tool. Tools in `cade/src/mastra/tools/` sit in four subfolders by role (`core/` for always-loaded return tools and state, `ingest/` for document readers, `entities/` for structured activity recorders, and `deductions/` for the deductions conversation). The `ingest/` and `entities/` tools are not in the prompt either: each skill declares `tools: { ... }`, `ingestTools` (`tools/ingest/ingestTools.ts`) derives its map from `topicSkills`, and Cade loads them on demand with `load_tool` (Mastra's `ToolSearchProcessor`). Put new document or topic rules in a skill and register it once in `skills/index.ts`, not in the main instructions; a question Cade must ask on every return with nothing to trigger it stays in the instructions.

**With `REDACT_IDS=1` on Cade as a server (not yet the desktop app) the model sees ID numbers, names and addresses as tokens (`[SSN-1]`, `[NAME-1]`) and gets a file as text read on this computer, never the file.** A new tool, agent, model call or page that shows Cade's words has duties: see [ID redaction](#id-redaction-redact_ids).

The end goal is a three-stage workflow:

1. **Gatherer** (Stage 1, where we are now) — Cade runs conversational intake that captures structured tax facts with citations and produces a live-updating case state (draft 1040, open asks, decisions).
2. **Summarizer** (Stage 2, not built yet) — turns gathered facts into a human-reviewable tax summary / organizer.
3. **Preparer** (Stage 3, not built yet) — fills out the actual forms (1040 + schedules, state returns). Human-in-the-loop is mandatory; a CPA signs off.

Everything routes through a `tax_facts` table (libsql/SQLite, `.data/app.db`) where each row has a `source_note` citing where the value came from. No fact exists without a citation.

## Repo structure

This is a monorepo. `canon`, `cade`, `engine`, `engine/builder` and `sources` are npm workspaces with one root lockfile; `desktop` and `web` install on their own. Select the engine by name in npm commands (`npm -w @openreturn/engine`): `-w engine` also selects the nested builder. The layout is flat: each top-level folder builds and runs on its own.

```
desktop/                         # THE APP: one native window (Tauri v2), installs on its own. See "The desktop app"
├── cadeBundle.ts                # bundles cade/src/mastra and canon/src for the page; swaps Mastra and the Node modules
├── src/                         # core/ (turn loop, store), canonHost/ + cadeHost/ (the swapped modules), shims/, engine/ (the worker), ui/
├── src-tauri/                   # the Rust kernel: app.db, queries on the library files, key store, model proxy
├── tests/                       # Vitest over real SQLite; no model
└── e2e/                         # WebdriverIO: drives the real window (specs/, no model; intake/, a whole intake with a real model)
canon/                           # @openreturn/canon — CANON, the tax attorney. Mastra project, port 4112.
├── src/db/                        corpus.db schema, store, files, hybrid search (corpusSearch.ts)
├── src/refdocs/                   reference-corpus ingest pipeline (parse, contextualize, embed)
├── src/mastra/                    index.ts (instance), mcp.ts (MCP server), tools/refDocs.ts,
│                                  workflows/ask/ (Ask The Tax Code), workflows/ground/ (judges,
│                                  prompts, schemas), server/routes/refdocs.ts (the library)
├── scripts/corpus/                the `corpus` CLI (npm run corpus)
├── seed/corpus.manifest.json      the prebuilt corpus.db release pointer
├── tests/unit/                    refdocs, search, ask validation, ground loop, boundary.test.ts
│                                  (no Cade, no app.db, no engine imports)
└── .data/                         corpus.db + mastra.db (gitignored)
engine/                          # @openreturn/engine — THE FORM ENGINE. Pure, deterministic, no AI/DB/network.
├── src/                           Owns the fact vocabulary (facts/), per-jurisdiction form
│                                  registries (federal/, state/ca/; each form's catalog.json sits
│                                  next to its bindings.ts), worksheets, PDF fill, and
│                                  deductions/ (itemize-or-standard comparison, #92).
│                                  Boundary enforced by tests/unit/boundary.test.ts;
│                                  no import circles (tests/unit/importCycles.test.ts).
├── tests/                       # the engine's test pyramid: unit/, integration/, golden/, scenarios/
│                                  (a scenario folder registers itself; `npm test -- --list` prints them;
│                                  scenarios/synthetic/ holds the made-up taxpayers with no outside source)
├── scripts/                     # renderScenario, draftExpected, compareFiled, coverage (docs/coverage.md)
├── paths.ts                     # on-disk locations for offline tooling
├── README.md                    # contributor guide; public API = package.json "exports"
└── builder/                     # @openreturn/builder — dev-time tools that build the engine's assets:
                                   the `form-engine` CLI (scripts/formEngine/) and the forms pipeline
                                   (src/: widget extraction, overlay tiles, the labels.json check,
                                   tax-table parsers). No model calls and no env file: the form
                                   skills do the labels and the bindings. Never runs in production.
sources/                         # @openreturn/sources — data only: what the IRS/FTB publish, by tax year.
                                   <year>/forms/federal/<short>/ and <year>/forms/state/<st>/<short>/
                                   hold blank.pdf, the instructions sidecar (instructions.meta.json)
                                   and tax-table sources; <year>/publications/{federal,state/<st>}/<pub>/
                                   holds publication.meta.json. The instruction and publication files
                                   (PDFs, or cleaned FTB web pages) are not committed: corpus.db
                                   stores them. Files we generate
                                   (catalogs, tax-table JSON) live with the engine.
cade/                            # @openreturn/cade — CADE, the AI CPA. Mastra project, port 4111 → Vercel.
├── src/mastra/                  # agent code (Cade, tools, db, server, workflows); canon/client.ts is
│                                  the MCP client, the only path to Canon.
│                                  loadScenario.ts is the one db↔engine bridge; formAssets.ts loads
│                                  blank PDFs from public/sources/<year>/forms/ (gitignored, built
│                                  by `npm --prefix cade run sources:sync` before dev/build).
├── scripts/                     # standalone diagnostics (doctor, smokeReview, inspectLastReview)
│                                  and syncSources (the runtime copy of the blank PDFs)
├── evals/                       # the only two evals: ingest (npm run eval:ingest, report in docs/evals/ingest.md)
│                                  and prior-year (npm run eval:prior-year)
├── tests/                       # agent tests (tools, db, boundary); corpus tests are in canon/, engine tests in engine
├── package.json                 # agent deps + scripts (mastra dev, sources:sync)
└── tsconfig.json                # "paths" aliases @openreturn/engine to source so `mastra dev` bundles it
web/                             # RETIRED: the old web app, a Next.js 16 (App Router) frontend. Add nothing here
├── app/                         # /setup, /login, /notice, (app)/{page (home), r/[returnId], r/[returnId]/deductions, ask/[threadId],
│                                  library, library/[docId], library/graph, library/law, library/law/[section], library/law/toc/[source]/[[...node]]}, /documents/[id] + /api/* route handlers
├── components/                  # AppShell, ChatPane, DeductionReplies, ActivityCard, PlanCard, TopBar, Markdown
├── data/                        # form-graph.json: written by `npm run form-graph`, drawn at /library/graph
├── lib/                         # session, authMode, localAuth, accessAuth, sessionToken, userStore, serverDb, api, ask, activity, chatSession, deductions, mastraClient, tokens, …
├── e2e/                         # Playwright E2E: drives web + Cade + Canon + a real model (npm run e2e)
├── proxy.ts                     # Next.js 16 Proxy (renamed Middleware): optimistic session-cookie gate
├── package.json                 # web deps + scripts (next dev, next build, test:unit, e2e)
└── next.config.ts

(no other top-level infra — the desktop app has no login; auth is a password gate in the web app; see below)
package.json                     # workspace root: workspaces + thin delegating scripts (dev, dev:all, test, …)
AGENTS.md                        # this guide
.claude/skills/                 # checked-in Claude skills (corpus, e2e, vercel-logs, engine-scripts, verify-with-filed-return, catalog-form-fields, register-form, write-binding-rules, update-form, verify-form, create-input-documents, add-scenario): "must use" for those tasks
.claude/agents/                 # checked-in Claude Code subagents (form-labeler, line-rule-drafter, line-rule-skeptic) that the form skills start
.claude/workflows/              # checked-in Claude Code workflows: pr-review and tax-correctness-review (multi-agent PR reviews)
                                # and solve-forms-batch (the rules of several forms at once, one worktree per form);
                                # they name no model (CLAUDE_CODE_SUBAGENT_MODEL in your own settings picks one)
.mcp.json                        # MCP servers for Claude Code: tauri, to look at the desktop app's window
```

The agent uses the engine only through `@openreturn/engine`'s exports. The desktop app bundles the source of both; the web app shares no source with either.

## The desktop app

`desktop/` is a Rust kernel (Tauri v2) and a React page. `desktop/README.md` says how to run and test it, and lists its screens. It is not a second implementation. The page runs Cade's tools, skills, prompts, database code and workflows, and Canon's search, judges and workflows, from their own folders.

- **What arrives by itself:** a change in `cade/src/mastra`, `canon/src` or `engine/`. **What does not:** a change of the lines that a screen reads (`desktop/src/ui/`, `engine.worker.ts`, `filingStore.ts`), or a change in `web/` outside the three `web/lib` files that it imports.
- **Shared code runs in a WebView.** It has no Node: `cadeBundle.ts` stubs `node:fs`, `node:path`, `node:url` and `@libsql/client` for the shared folders. A new Node import, or a new `@mastra/core/*` module, in code the page reaches needs a stand-in there. `src/shims/nodeGlobals.ts` gives it `Buffer` and an empty `process.env`: every setting takes its default. The unit tests run in Node and cannot see a missing global; `e2e/specs/cadeTools.e2e.ts` runs Cade's tools in the real page.
- **The page makes no network call of its own.** The kernel sends model and Ollama requests and adds the API key, so the key never reaches the page.
- **Canon's SQL runs as written.** `corpus_query` opens a library file read-only and adds libSQL's `vector32` and `vector_distance_cos`. Another libSQL-only function in Canon's SQL needs a row in `add_vector_functions` (`src-tauri/src/corpus.rs`).
- **Closing the app stops its work.** At startup `core/interruptedRuns.ts` puts a review that was cut off back in line and marks an open question as interrupted.
- **A button calls Cade's tool when he has one** (`core/cadeActions.ts`), so a click and a sentence to Cade write the same facts under the same keys. A copy of a tool in the desktop once wrote the filing status under a key that the engine never reads.
- **It runs from a checkout.** The blank forms and the library are read from the repository, so there is no installer yet.

## Running it

**The desktop app** is one command. All commands run from the repo root.

```bash
npm run install:all                         # installs the workspaces (root) + desktop + web; needs Rust for the desktop app
npm run corpus -- fetch                     # the IRS and FTB library, once
npm run desktop                             # opens the app; the page, Cade and Canon hot-reload, a Rust change restarts it

npm --prefix desktop run typecheck          # the app and its window tests
npm --prefix desktop test                   # Vitest over real SQLite; no model
cargo test --manifest-path desktop/src-tauri/Cargo.toml   # the kernel; run `npm --prefix desktop run build` once before
npm --prefix desktop run e2e                # drives the real window; no model
npm --prefix desktop run e2e:app            # leaves one test window open, with its own empty data, for many e2e runs
npm --prefix desktop run e2e:intake         # Alex and Madison, whole intakes with a real model, in a window that has a key
```

**The retired web app** is three services: Canon (:4112), Cade (:4111) and the web app (:3000). Run all three — backend changes hot-reload via Mastra file-watching, frontend changes HMR via Next.js (Turbopack). Root scripts delegate via `npm --prefix <folder>` (`canon`, `cade`, `web`).

```bash
npm run dev:all                             # canon (:4112) + cade (:4111) + next (:3000) — that's everything

# or run them separately:
npm run dev:canon    # Canon only — Mastra Studio at :4112, MCP at /api/mcp/canon/mcp
npm run dev          # Cade only — also opens Mastra Studio at :4111
npm run dev:web      # next only

npm run build:all    # builds the three services for a production run (canon, cade, web)
npm run start:all    # runs the built services on the same three ports; see "Production run" below

npm test             # engine golden suite, values only: each scenario's lines against its expected values, in seconds;
                     # positional filters work (npm test -- alex)
npm run test:pdf     # the same suite with the PDFs: fills each scenario's forms and compares them with its golden PDFs,
                     # and runs the catalog-fill check of each form; minutes; runs on GitHub for each pull request
npm run test:inputs  # the full required-inputs check: removes every answer from every scenario and checks that the engine
                     # reports it; minutes; runs on GitHub for each pull request (npm run test:integration runs a sample of it)
npm run test:unit    # engine + canon + agent unit tests, then the web app's (web/lib/*.test.ts); test:integration likewise, without web
npm run typecheck    # tsc over engine + builder + canon + agent
npm run coverage     # golden suite under c8; rewrites docs/coverage.md (fields supported, branches, lines, by form)
                     # and the README "Form support" table (by jurisdiction and tax year)
                     # and docs/individual-forms.md with its README table: the IRS and FTB lists of forms for an individual
                     # return (engine/scripts/formLists, where `tier1` marks the forms the target user needs) against the engine
npm run form-graph   # runs the scenarios; rewrites docs/form-graph.md and web/data/form-graph.json (which form
                     # reads which form, and the fields that no scenario has checked); the web app draws it at /library/graph
npm run decisions    # copies every form's DECISIONS.md rows into docs/rule-decisions.md (`-- --check`: fails when stale)
npm run e2e          # Playwright E2E through the UI + real model (stop dev:all first; see web/e2e/README.md)
npm run e2e:madison  # the same for Madison: her documents, then the Deductions tab to its close
npm run e2e:access   # an instance behind Cloudflare Access: two guests, the notice, separate data; no model
```

**Production run of the retired web app.** `npm run build:all`, then `npm run start:all`, runs the built servers: no file watching, no recompile on a page's first load, no Next.js dev overlay. Use it for an instance that other people reach; use `dev:all` to develop. The built servers read each package's `.env`, not `.env.development`; `start:all` writes a `.env` that is missing and never changes one that exists. Run `build:all` again after every pull. Cade's build includes Mastra Studio at `:4111`, which shows every thread; Cade listens on `127.0.0.1` only, so keep it that way. The session cookie is `Secure` in a production run: Chrome and Firefox accept that on `http://localhost`, Safari does not (set `FORCE_INSECURE_COOKIE=1` in `web/.env`). `E2E_SERVERS=built npm run e2e` runs the e2e against the built servers.

All persistent state lives in local files ("the DB is a file"). The corpus is under `canon/.data/`, and both apps read it. The desktop app keeps its data in `desktop/.data/`: `openreturn.db` (Cade's `app.db` tables plus the conversations; there is no `mastra.db`) and `documents/`. The retired web app keeps its data in `cade/.data/`:

| file | contents | owner |
| --- | --- | --- |
| `corpus.db` | reference corpus (ref_* tables, FTS5 + vectors); lives in `canon/.data/` | `canon/src/db/libsql.ts` |
| `law/<jurisdiction>.db` | the law, one file per jurisdiction, same tables: `federal.db` (the tax statute, the Treasury regulations), `ca.db` (California's tax code); optional, lives in `canon/.data/law/`; searched only on purpose | `canon/src/db/libsql.ts` |
| `app.db` | domain data (tax_facts, assumptions, ai_decisions, filings, ask_threads/ask_turns, …) and the people (`users`, `local_logins`) | `db/appDb.ts`; `web/lib/userStore.ts` for the people |
| `mastra.db` | Mastra runtime (threads, messages, working memory) | `@mastra/libsql` |
| `documents/` | document blobs `{filingId}/{category}/{slug}-{ulid}.{ext}` | `db/blobStore.ts` |

Pin all four paths via env (`CORPUS_DB_PATH` and the law folder `LAW_DB_DIR` in Canon's env file; `APP_DB_PATH` / `MASTRA_DB_PATH` / `DOCUMENTS_PATH` in Cade's) — module-relative defaults resolve differently inside Mastra's bundled output than in tsx scripts. Cade finds Canon at `CANON_URL` (default `http://127.0.0.1:4112`).

The rest of this section is about the retired web app. The desktop app has no env file, no login and no proxy: a person sets the model and the key in the app.

**Env files, the same in every package that has settings** (`canon/`, `cade/`, `web/`; the engine and its builder read no env): `.env.example` (committed) lists every setting; `.env.development` (gitignored) is written on first run by `scripts/bootstrap-env.mjs` and is the file `mastra dev` reads; a gitignored `.env` is the file the built servers read (`mastra start`, `next start`), and on a machine that develops it holds personal overrides: `next dev` and the CLIs read it too. The CLIs (`corpus`, `doctor`) load `.env` first, then `.env.development` (dotenv never overrides a set key). They load them after their imports run, so read env at call time, not in a module-level constant. There are **no external services**: no Docker, no Postgres, no Supabase.

**Auth: a `users` table, one password by default.** `app.db` has two tables for people. `users` holds who a person is (id, email, name); Cade reads it. `local_logins` holds the scrypt password hash and the session-cookie HMAC secret of a user who signs in with a password; only the web app reads it (`web/lib/userStore.ts`), so Cade never sees a secret. The web app's first-run `/setup` screen creates the one local user, and refuses when a password user exists. Login = one password → signed httpOnly cookie that names its user (`lib/localAuth.ts`, `lib/sessionToken.ts`, node:crypto only). `proxy.ts` does an optimistic cookie-presence redirect; layouts/route handlers verify for real via `getUserSession()`. "Owner" is now only a filing role (`filing_members.role`).

**A second sign-in mode: `AUTH_MODE=cloudflare-access`,** for an instance that more than one person reaches through Cloudflare Access (set in `web`'s env with `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD`). Access signs each person in by email and adds a signed token to every request. `lib/accessAuth.ts` checks the token (signature, team, application) and maps the email to a `users` row; the first visit makes the row. There is no password, `/setup` and `/login` are off, and sign-out is Cloudflare's. A request with no valid token has no session, so the app is closed to a caller that does not come through Access. `proxy.ts` also refuses a write whose `Origin` is another site (`lib/crossSite.ts`): Cloudflare's cookie has no SameSite rule of ours. This mode needs `AGENT_API_TOKEN` in both `web` and `cade`: the agent proxy refuses to forward without it. Each person sees the first-visit notice (`app/notice`, the `data_notices` table) before the app forwards anything to Cade. Every layout and route handler asks `getUserSession()` in `lib/session.ts`, which picks the mode (`lib/authMode.ts`); do not import a sign-in module directly. `npm run e2e:access` checks the mode with a stand-in for Access and no model.

**The browser never talks to the agent.** All agent calls (chat streaming, `/app/state`, filing lifecycle, thread history) go through the same-origin `/api/agent/[...path]` proxy — session-cookie authenticated, forwarded server-side to `AGENT_INTERNAL_URL` (default `http://127.0.0.1:4111`), streaming passed through. The agent itself has no login: the proxy names the session's user in the `x-openreturn-user-id` header, and `userMiddleware` (`cade/src/mastra/server/userMiddleware.ts`) decides which user a request is for. With `AGENT_API_TOKEN` set, a caller with the token is the web app, so Cade believes the header, and a call that names no user gets a 401. Without it (the local default) Cade ignores the header and uses the instance's one user; an instance with more than one user needs the token. A request with no user gets a 401: Mastra lets a request body fill each context key the server left empty, so a request must never go on without one. The user id goes on `MASTRA_RESOURCE_ID_KEY`, which makes Mastra's own routes use that user's memory and answer 403 for a thread of another user. Everything non-agent — activity, drafts, uploads, filings lists — is read from `app.db` directly: Server Components via `lib/serverDb.ts`, browser code via the `/api/*` Route Handlers (no realtime channel — client components poll on a short interval). With RLS gone, **every query scopes explicitly** by `userId`/`filingId` (`Scope` in `db/appDb.ts`), and routes gate with membership checks before touching another filing's data. Reference-library calls (`/library`, Open PDF) go through a second proxy, `/api/canon/[...path]`, to Canon at `CANON_INTERNAL_URL` (default `http://127.0.0.1:4112`); it is read-only and gated by the same session cookie.

**Each proxy forwards only the routes on its list** (`web/lib/proxyRoutes.ts`: `AGENT_ROUTES`, `CANON_ROUTES`). Cade and Canon are Mastra servers, so next to the app's routes they serve Mastra's own (every thread, traces, tools, workflows, the agent's model). A request for a route that is not on the list gets a 404 from the proxy and never reaches the server. When browser code calls a new route, add it to the list and to `web/lib/proxyRoutes.test.ts`.

## First run / factory reset

**Desktop app:** close it and delete `desktop/.data/`. The first screen then asks for a model, and **Settings** can export a backup before you delete anything.

**Retired web app:** `npm run reset` wipes user data (app.db, mastra.db, documents/, and Canon's mastra.db, whose ground-run snapshots carry the facts Cade sent) while **preserving corpus.db** (rebuilding it costs Haiku money for contextualization). After a reset, the web app redirects to `/setup` — create the local user (name, email, password) — then start a filing from the home page. No seed scripts, no test users; the setup screen IS the seeding.

## Development workflow

We're building agent + UI together. When changes touch both, expect to:

1. **Edit code** (agents in `cade/src/mastra/` and `canon/src/`, screens in `desktop/src/ui/`).
2. **Watch logs** for errors. The places to look:
   - **The app's own log** — the terminal of `npm run desktop`, and the page's console (right-click, Inspect Element, in a development run). The Ledger shows each fact, each decision and Canon's audit trail.
   - **Mastra log** — backend errors, agent traces, tool-call output. When Claude runs mastra in the background it writes to that background task's output file; otherwise it's whatever terminal you started `npm run dev` in.
   - **Mastra Studio** at http://localhost:4111 (Canon's at :4112) — the **Observability** tab shows full agent traces (which tools fired, with what args, in what order). This is the right place to debug "why did Cade do X?": run the same conversation with `npm run dev:all`, because the desktop app keeps no traces.
   - **Browser console + Network panel** (retired web app) — frontend errors and HTTP failures (401s from a wrong passcode, 404s from a missing proxy entry, etc.).
3. **Verify the change in the desktop app.** To check that a shared change did not break the retired web app, open http://localhost:3000: sign in with the local user's password (session cookie persists across reloads). To wipe state between test runs use **Delete filing** (avatar menu, top-right) and start a fresh filing from the home page. The activity rail and header counters refresh after each agent turn (plus a short client-side poll).

For a change to the servers only, you don't always need to open the browser — `curl` against `http://localhost:4111/app/state` (or `/api/agents/cade/stream`) with `Authorization: Bearer <DEMO_PASSCODE>` is faster.

### Claude verifies the desktop app in its own window

After a change to a screen, a tool, or anything the page runs, drive the real window. Tests in Node cannot see an error that only a WebView has.

- `npm --prefix desktop run e2e` runs the window tests. Add a spec in `desktop/e2e/specs/` for a new flow. It saves screenshots in `desktop/.scratch/e2e/`: read them.
- A flow with a model needs a key. Ask Andrew to start `npm --prefix desktop run e2e:app` with one, then run `npm --prefix desktop run e2e:intake`, or your own spec, against that window. Never read the key. The window's data folder is emptied at each start.
- The test window may be Andrew's: do not stop it. To run a second copy, start `desktop/src-tauri/target/debug/openreturn-desktop` with another `TAURI_WEBDRIVER_PORT` and its own `OPENRETURN_DESKTOP_DATA_DIR`.
- A window behind others pauses its color transitions. `screenshot()` in `desktop/e2e/support/app.ts` turns them off first; use it, or a picture can show the wrong item highlighted.

### Claude checks the retired web app via claude-in-chrome

Claude has the `mcp__claude-in-chrome__*` toolset available. When a shared change can break `web/`, use it to drive the browser yourself: navigate to `:3000`, log in, exercise the affected flow, read the console for errors, and report what you observed. This is faster and more reliable than asking Andrew to manually test every iteration. For multi-step interactions worth reviewing later, use `gif_creator` to record the run.

Limits worth remembering:
- These tools are deferred — load each one with `ToolSearch` (`select:mcp__claude-in-chrome__<name>`) before calling it.
- Avoid triggering `alert()` / `confirm()` / `prompt()` dialogs — they freeze the extension. The Delete-filing button uses `confirm()`; if you need to test it programmatically, dispatch the click in the codepath that bypasses the confirm or temporarily comment it out.
- If a browser tool errors twice in a row, stop and ask Andrew rather than retrying blindly.

### Claude verifies a whole intake with `npm --prefix desktop run e2e:intake`

**Must use** the `e2e` skill (`.claude/skills/e2e/SKILL.md`) to run it and read its summary. Run it after a change to the agent tools, the prompts, document generation or Canon. It is not on GitHub, because it needs a model.

### Resetting user data

Three paths:
- **The desktop app:** the bin next to a return in the sidebar (`desktop/src/ui/ReturnButtons.tsx`). It removes the return's rows, its folder of files and both conversations; the files in Documents stay. A new table with a `filing_id` needs the cascade, or a line in the desktop's `FilingStore.deleteFiling`.
- **The retired web app: Delete filing** (avatar menu) → `DELETE /app/filings/:id` — removes the filing's blob directory, cascades every domain row, deletes both Mastra threads (the return and its deductions). Start a fresh filing from the home page afterwards.
- **API: `POST /app/session/reset`** → `resetCurrentUserData` in `cade/src/mastra/db/resetUserData.ts` — wipes the user's rows but keeps the filing + memberships. No UI button, and the web proxy does not forward it: call Cade at `:4111`.

**Reference corpus and `sources/` always survive.** To rebuild the corpus, delete `canon/.data/corpus.db` and run `npm run corpus -- sync` (or `npm run corpus -- fetch` for the prebuilt release). To nuke everything, delete both `.data/` directories (`cade/`, `canon/`) and re-run `npm run reset`.

## Mastra schema

The runtime store is `@mastra/libsql` (see `server/storage.ts`). Cade's `Memory` has no storage of its own: Mastra hands it the instance store, so threads and messages share `mastra.db` with the workflow snapshots. Mastra runs its own idempotent `init()` on boot — a handful of local `CREATE TABLE IF NOT EXISTS` statements, cheap enough that the old `disableInit` + standalone-migration machinery is gone. On `@mastra/*` version bumps, the framework migrates its own schema; keep `mastra.db` separate from `app.db` so that can never touch user data.

## Data-model iteration: wipe + re-ingest, not migrations

While the data model is in flux, breaking schema changes are handled by **wiping and re-seeding**, not by migrations or backfill scripts: edit the `CREATE TABLE` statements in `db/appDb.ts` (or `canon/src/db/libsql.ts` for the corpus), delete the affected `.data/*.db` file, and re-run `npm run reset` / `npm run corpus -- sync`. Delete-filing + fixture-driven re-ingest restores a known-good user state.

There is no migration system for the libsql files — dev/test data only. That changes when real users have data worth preserving (revisit in Phase 4 packaging).

## Form engine — the FormField model

Every output form (1040, 540, 8949, Schedule D, …) is a collection of typed **FormField**s. A FormField is the unified abstraction over every inputable value on the form — numeric lines, single-select checkboxes, text fields (name, address), boolean checkboxes, date fields. All share `BaseFormField` (`fieldId`, `label`, `category`, `valueType`, `result`).

**Two required properties every new field must declare:**

- **`category: Category`** — which Filing Status panel bucket the field rolls up into. One of `personal_info | filing_scope | income | deductions_credits | other`.
- **`valueType: FieldValueType`** — shape of the field's value. One of `numeric | single_select | text | boolean | date`.

TypeScript enforces both. Adding a field without declaring them is a compile error — the categorization layer (`engine/src/categorization/categorize.ts`) is automatically consistent because it reads `field.category` directly off each field.

**When adding a new form**: follow the checklist in `engine/README.md` — form folder under the jurisdiction (`src/federal/<short>/` or `src/state/<st>/<short>/`, with its `catalog.json`), the form's `spec.ts` (its `makeFormSpec` entry with its resolver) listed once in that jurisdiction's `index.ts`, source documents in `sources/<year>/forms/<same subpath>/`. TypeScript will fail to compile until every field has its `category` and `valueType`.

**A form with no PDF of its own** is cut from the publication that prints it. California's Schedule RDP is pages 9 and 10 of FTB Publication 737: `blank.cut.json` next to the form's `blank.pdf` names the publication, its sha256 and the pages, and `npm run form-engine -- cut-blank <form> --from=<publication PDF>` rebuilds the file with its fill-in fields. The pages are never redrawn. Its instructions stay in the corpus as the publication's own document.

**A filing's California filing status can differ from its federal one.** Registered domestic partners file federal returns as single and one California return as married. The answer `filing_status.california` states the California status; with no such answer it is the federal status (`californiaFilingStatus` in `engine/src/baseFilingInfo.ts`). A California form reads the California status, not the federal one. The partner's federal return is stated answers (`ca_rdp.partner_federal_return`), never a second computed return; Schedule RDP figures the couple's federal AGI from both, and Form 540 line 13 takes it. The partner's California amounts are a stated answer too (`ca_rdp.partner_california_amounts`: state wages, California withholding and payments, the partner's part of Schedule CA columns B and C, the partner's Schedule A). On a joint return Form 540 and Schedule CA compute every line with it (`engine/src/state/ca/schedule-rdp/partnerCalifornia.ts`) and wait without it; a separate return, and any line that reads another California form that files, stay named gaps. Every other California form that figures an amount wraps its bindings in `withRdpPartnerGaps` (`engine/src/state/ca/schedule-rdp/rdpFiling.ts`): on such a filing its header and signing fields stay and every other field is a named gap; on every other return nothing changes. A new California form does the same.

**Header fields** (top-of-form personal info, filing-status checkboxes) are modeled as FormFields too — text/single-select kinds that derive from identity facts / scope decisions. They sit in the same `EvaluatedForm.fields` array as the numeric lines. PDF renderers continue to read raw facts directly; the header fields exist for the Filing Status panel rollup.

### What a binding returns

A binding (a form's `bindings.ts`) computes one field. It returns one of three results:

- **A value**: the line's amount, text or box.
- **`undefined`**: the line is blank. Either nothing applies to this taxpayer, or the line waits for an answer. A line that waits has the answer's key in the form's `missingInputs` (the form's resolver lists it), so Cade asks for it. A line never waits with nothing to ask: `engine/tests/integration/requiredInputs.test.ts` fails when a form reads an answer that it does not list. An answer that may stay unstated goes, with its reason, in the form's file of `engine/tests/integration/optionalInputs/`. Its everyday run removes an answer that 20 or more scenarios share from a fixed sample of 10 of them (`engine/tests/helpers/sharedAnswers.ts`); `npm run test:inputs` is the full run.
- **`unsupported(reason)`** (from `engine/src/types.ts`): the engine does not handle this case. The reason is one sentence that says what is missing. Use it for one case of a line the engine otherwise computes; a field the engine never computes is an entry in the form's `unsupported` list.

Do not use `undefined` for an engine gap: a blank line looks like "nothing applies", and the return prints without it.

**A line that reads a gap is blank behind it.** The form accessor gives a binding `undefined` for a gap and for a blank alike, so a sum would count a gap as 0. The engine checks the lines each binding read (`engine/src/gapsOnRead.ts`): when one is a gap, or is blank behind one, and the binding did not return `unsupported()` itself, the result is blank and carries `behindGap` (the root's field id and reason). The next line that reads it is blank behind the same root. The gap is named once, at its root: a line behind it is not a gap of its own, is not a missing input, and is not a blocker in Cade's state. Two gaps do not pass on. `assumedNone(reason)` (`engine/src/types.ts`) is a gap on a line that the engine has no input for, so it is a gap on every return where nothing says the item exists (Schedule 1 line 4 without Form 4797 or Form 4684): readers count it as nothing, as before. `readPastGap(form, fieldId, why)` (`engine/src/defineForm.ts`) reads a line whose gap does not change this result, and `valueOrGap(form, fieldId)` returns the gap itself to a binding that handles it; neither passes the gap on. Through `valueOrGap` a line blank behind a gap reads as blank, and its mark passes on. Prefer reading a line only where its amount matters. A line of a form that does not file is never a gap.

**A read of a field id that no catalog has blocks the line.** A binding reads a line of its own form by short key (`form["line.3"]`) and a line of another form by its full id (`form["form-1040.line.11b"]`). An id that is in no catalog is a wrong id: the read throws, and the line is blocked with the id in its reason, so a typo never reads as blank (`makeFormAccessor` in `engine/src/defineForm.ts`; the ids come from `engine/src/catalogFieldIds.ts`). `engine/tests/unit/fieldIdLiterals.test.ts` fails on any full field id written in `engine/src` that is no catalog field and no required attachment. A reader of a grid where the form does not print every box (Schedule CA line 1i has no column A) uses `readIfPrinted(form, fieldId)`: a box that is not on the form reads as blank.

### When two official texts conflict, the code records the decision

The author of a rule decides it when two official texts point different ways, or when the guidance allows a choice between two readings of a line. The author does not stop for it: the author follows the principles in `docs/rule-decisions.md`, decides, and records the decision. The decision is one row in the `DECISIONS.md` of the form's own folder (`engine/src/federal/1040/DECISIONS.md` for Form 1040), with the columns of `docs/rule-decisions.md`: the question, both texts, the choice, the dollars, the file, and what the statute says. Its id is `<folder>-<n>`, the folder name and the next number in that file (`8990-1`, `schedule-lep-2`), fixed when it is written; a row is never renumbered. A decision about shared code (a fact kind, a shared layer) goes in the `DECISIONS.md` of that code's folder, with that folder's name (`engine/src/facts/DECISIONS.md`, `facts-1`). A comment that starts with `DECISION (<date>, by the author, <id>):` sits above the binding or function that applies it. It quotes each text with its block id or source, says which one the engine follows, and gives the reason in one sentence. `grep -rn "DECISION (" engine/src` lists every decision. `docs/rule-decisions.md` is the log: the principles the decisions share, the rows written there before (1, A1 and later, which keep their numbers), and, between two marker lines at its end, the rows of every `DECISIONS.md`, which `npm run decisions` copies there with the reports (its `--check` fails when the copy is stale or an id has no comment). A form's pull request edits only its own `DECISIONS.md`, and such a decision is not a reason for the pull request to wait.

The author decides the same way, with the same record, in four more cases: a point that is ambiguous, an answer that is obvious and that no text states, a return that a CPA verified and that contradicts the engine, and a point the statute leaves unclear. The owner cannot review every decision: there are too many forms and made-up taxpayers. So the `DECISION` comment is never left out. It tells later work that the choice was made on purpose and is not an error to fix. Each such decision also goes in a Learning discussion; one discussion for a pull request can hold all of its decisions.

A person is asked before the work only for a choice that every form then uses: a source of data (the exchange rate source) or a new shape of what the engine returns. An agent's label "pattern change" is not by itself a reason to stop: a new fact kind, a new stated answer, a new form that the IRS or the FTB publishes, and an input document with no official form (find two or three real examples online and compare) are the author's to decide and build. When a question does go to a person, it stands alone: both texts, the dollars of one example, and what the engine does today. Until the person has decided, the case is unsupported with a reason, and its comment reads `DECISION (<date>, <id>):` with no "by the author"; its row goes in the same `DECISIONS.md`. A doubt with no conflicting text (a default, a reading that changes no dollars) goes in the form's `QUESTIONS.md`.

The statute can be read for such a question, with `npm run corpus -- law search` and `law read` (see "The law library" below). `docs/law-findings.md` lists each place where an instruction and the statute disagree, with both texts. **The statute wins over a form's instructions when the two give different dollars** (decided 2026-12-21). The order is statute, then regulations, then the form and its instructions. Record every conflict, also when this order settles it. A choice that departs from the order links published evidence in its `DECISION` comment. The instructions decide in four cases: a documented mistake in the text of the statute or a regulation (below), a table or a rounding that the statute leaves to the IRS, form mechanics that change no tax, and an amendment in the statute's text that is not in effect for the tax year. **In a few rare cases the instructions are right and the law's text is mistaken.** Section 1401(b)(2)(B) cites section 3121(b)(2), which is about college clubs, where 26 CFR 1.1401-1(d)(2)(i) says section 3101(b)(2). Follow the instruction there only when published sources outside the form say so (a regulation, a ruling, a court decision, established commentary); the `DECISION` comment links them and quotes both texts. With no such source, follow the law's text and record the question. A rule written before this date can still follow the instructions: its `DECISION` comment and `docs/law-findings.md` say so, and it changes in its own pull request, never in silence.

Wherever a decision is listed for a reader (a pull request, the issue after a batch), it stands alone: one sentence that says what the line is for, one or two sentences with the two texts, the engine's choice with dollars from one example, and a "Read more" link to the `DECISION` comment and to the official text. After a batch of forms, one issue lists the batch's decisions for a person to read; no merge waits for it.

### A form that files only with an amount on another form

A form's resolver decides who files from facts and decisions, before any line is computed. A form that also needs a computed amount names that line in `filesOnlyWithAmountOn` in its `defineForm` spec. After the lines settle, the engine takes the form off the return when the line holds no amount above 0. Form 8888 is the first: it splits the refund on Form 1040 line 35a, so it does not file without one. The spec can name several fields, and a checked box counts: Form 2210 names its Part II boxes, so it files only with a box checked. A form's own named field that is still blank or a gap keeps it on the return, so its missing inputs stay in sight; such a form writes an unchecked box as `false`. Another form's line keeps it only with an amount above 0.

A form that files when its own lines say so names the rule in `filesWhenItsLines` in its `spec.ts`: a test over the form's lines that returns files, does not file, waits or gap. When no fact or decision files the form, the engine figures its lines on the settled return and applies the test (`engine/src/filesWhenItsLines.ts`). The return runs once more with every form that files, has a gap, or waits on an answer only it asks; its resolver lists `filesByItsLinesFallback`. A return that no such form files runs once, and an explicit decision wins. Form 6251 is the first: it files when line 7 is more than line 10.

### A document the return needs that is not a form

Some instructions tell the taxpayer to attach a document that no IRS or FTB form holds: an explanation the taxpayer writes (Schedule C line 34: "If 'Yes,' attach explanation"), or a document another person signs (the appraisal of art deducted at $20,000 or more, Form 8283). This is a **required attachment**: the "who must file" decision for a document with no form (`engine/src/requiredAttachments.ts`, decision `facts-7`).

- **A form declares its attachments** in `requiredAttachments.ts` in its own folder and names them in its `spec.ts` (`attachments`). Each has an id that starts with the form's short id, a title, who makes it (`taxpayer_statement` or `from_another_person`), the block id of the text that requires it, and `requiredFor(info)`: the documents this return needs, one for each instance (each business, each gift).
- **The return lists them.** `evaluateScenario` returns `attachments`, for the forms that file only.
- **A fact names the document.** Each attachment waits on the fact `attachment.<id>[.<instance>]`, whose value is `{ documentId }`: the application's id of the stored document, never a path or a URL. The engine never opens the document. With no such fact the key is a missing input of the form, so the return is not ready to file. A yes or no answer does not satisfy it: the hand-off of the return lists the document.
- **An attachment never changes a line.** Use it when the amounts are right without the document. When they are not, the case is `unsupported(reason)`.
- **Cade asks for it with an upload card** whose `documentType` is the attachment's key. `get-case-state` lists `attachments` with `supplied`, never a document id.
- **Code finds the document, not the model.** After the upload, Cade calls `attach-document` with the key (`tools/core/attachDocument.ts`). The tool takes the upload of the card, else the newest upload of that file name, in this filing only. It records the fact and closes the card. `record-tax-facts` refuses an `attachment.` key, so a model cannot invent an id.
- **The hand-off lists them.** `generate-tax-documents` returns `attachments` and adds their links to `markdownLinks`, after the forms.
- **The return page lists them** under "Documents to attach to your return" (`AttachmentsCard.tsx`), from `attachments` in `/app/state`: waiting, or a link to the stored file.

### The central forms keep their rules in section files

Every new form adds lines to Form 1040 or to California's Form 540, so their rules do not live in one file. `engine/src/federal/1040/bindings.ts` is the index: one entry for each field, in form order, that names an imported function, and the `unsupported` list. The function for a line is in the section file of the paper form (`header.ts`, `income.ts`, `adjustmentsAndDeductions.ts`, `taxAndCredits.ts`, `payments.ts`, `signing.ts`). A new or changed Form 1040 line is a function in its section file and one entry in the index. Form 540 (`engine/src/state/ca/540/`) has the same shape, with its own section files. Every other form keeps its rules in its own `bindings.ts`.

### A form declares itself in its own folder

A pull request that solves one form edits only that form's folders, not a shared list. The form's `spec.ts` is its registry entry: the `makeFormSpec` call with its resolver (`resolveInfo`), its `register` and its `copies`. The jurisdiction's `index.ts` lists each spec and catalog once, when `register-form` adds the form. `engine/src/filingInfo.ts` names no form: `FilingInfo` is the join of the return types of the resolvers in the registries, and the resolvers run in registry order. Five slots come from two resolvers on purpose: `SHARED_SLOTS` in `filingInfo.ts` lists each with the reason the two values agree, and the later form of each runs last, so the order of the registry does not change a value. Every other slot name must be unique: `engine/tests/unit/filingInfoSlots.test.ts` fails when two resolvers return a slot with the same name. Each form's optional inputs are in its own file of `engine/tests/integration/optionalInputs/`. Git merges `engine/src/facts/index.ts` with its union driver (`.gitattributes`), so two new fact kinds do not conflict.

### A line that adds amounts from several forms names each part

A collector line is a line that several other forms add to: Form 1040 line 16 is the tax on taxable income plus the taxes from Forms 8814, 4972, 8621 and 8978. Its rule names each part as its own amount and adds them in one visible line with `sumWhenAllKnown` (`engine/src/lineAmount.ts`). Each part answers one question, "what does this form add?": 0 when the form does not file, `unsupported(reason)` for a gap, `undefined` while it waits, or the amount. The sum is the gap when a part is a gap, blank when a part waits, and the total otherwise. Do not write a chain where each step takes the amount so far and checks that it is a number, and do not use `reduce` over a list of step functions. Line 16 is the first such line; convert another when a new form next adds a part to it.

### Schedule K-1 income goes through five layers

A Schedule K-1 from a partnership, an S corporation or a trust reaches the forms in five layers (`engine/src/federal/passThrough/README.md`). The document fact holds the boxes as printed. The holding fact holds the owner's answers that no K-1 prints (who owns it, material participation, basis, carried losses). One box table for each K-1 form turns a box into an item with a type from one closed list. The loss limits run in the order the law sets: basis, at-risk, passive, excess business loss. Routing sends each allowed item to its line; a form that adds K-1 items to its own amounts (Schedule B, Form 1040 lines 2b to 3b, Schedule D) reads a receipt from `passThrough/receipts.ts`. A form reads items by type, never by box number. A route to a line the engine does not fill yet (Form 1116) is unsupported on that line, so the rest of the return computes. An item with no route makes Schedule E line 41 unsupported, so a K-1 amount is never dropped. The engine never computes the entity's own return.

### Whole-dollar rounding convention — nearest dollar

Tax-form lines take whole dollars, rounded to the **nearest** dollar with `roundDollars()` in `engine/src/money.ts` (decided 2026-10-16). `money.ts` is the one module for engine money math: `sum`, `atLeast`, `roundDollars`, `stepsOf`, `formatDollars`, the printed-zero helpers `sumOrBlank` and `numberOrBlank` (blank, not 0, when no input is a number), and the `Money` brand. Lint bans `Math.round` / `ceil` / `floor` / `trunc`, `toFixed`, and `toLocaleString` elsewhere in the engine's `src/`. The IRS rule (1040 instructions, "Rounding Off to Whole Dollars"): drop amounts under 50 cents, raise 50–99 cents to the next dollar.

- **Document sums** keep the cents while adding and round only the total (IRS: "include cents when adding the amounts and round off only the total"). Example: interest $9.59 + $2,287.09 = $2,296.68 → $2,297. Verified: Alejandro's CPA return, 1040 line 3a $381.40 → $381.
- **Calculated lines** (percentages, worksheet steps, rate-schedule tax) also round to nearest. Verified against a filed 2025 return (private comparison kit) and marcus's CPA (8959: 43,500 × 0.9% = 391.50 → 392; 243,500 × 1.45% = 3,530.75 → 3,531).
- **A total of computed rows** (Form 4562 line 44 adds line 42's column (f)) keeps the rows' cents and rounds once, by the same 1040 rule; each row prints rounded. Verified: TaxCalcBench ty25-ca-007 ($166.67 + $266.67 + $2,600 → $3,033).
- **Exception — step rules:** "for each $2,500 **or part** of $2,500" (CA AGI limitation) rounds up by definition (`stepsOf()`, a ceiling on the step count). That is the rule itself, not dollar rounding.

Lines that the form defines as arithmetic on other lines use those lines' rounded values (Schedule D col (h) = rounded (d) − rounded (e)).

```ts
"line.3a": (_, info) => roundDollars(info.qualifiedDividends); // document sum
const line18 = roundDollars(line17 * 0.15);                     // calculated line
```

`roundDollars()` snaps to cents first, so a float sum like 202887.49999999997 does not round the wrong way. Tax-table lookups (`lookupTax`) already return whole dollars; rate-schedule lookups return un-rounded values for the caller to round.

**Preparers differ.** A CPA's 2024 QDCG worksheet rounded a 20% line up (x.20 → the next dollar). Marcus's CPA wrote 392 on 8959 line 7 but 391 on Schedule 2 line 11 (which should copy it). The engine follows the IRS rule. Don't use bare `Math.round` or `Math.ceil` on tax-form money (lint enforces this in the engine); record new evidence here.

## Vercel logs (production debugging)

**Must use** the `vercel-logs` skill (`.claude/skills/vercel-logs/SKILL.md`) to read Cade's runtime or build logs on Vercel. Cade logs through `ConsoleLogger` (`cade/src/mastra/server/consoleLogger.ts`), one JSON line per entry, because `PinoLogger`'s buffered output is truncated when a Vercel function exits. Use `mastra.getLogger()` for new error paths, not `console.log`.

## Design principles

- **Never invent a number.** If the taxpayer isn't sure, the agent records an open question, not a guess. A rough amount the taxpayer gives is an assumption (below), never a fact. This is enforced in the system prompt and should be enforced in prompt tests once we have them.
- **Every fact has a citation.** The `source_note` field is required — document source, statement line number, or "verbal, date".
- **Document minimalism — only ask for load-bearing forms.** Getting a form is expensive user labor (dig through email, HR portal, physical mail). The default is verbal confirmation; we escalate to "please upload X" only when (a) the form is required to compute or file the return, or (b) a fact on the form can't be reliably obtained another way. Example: don't ask for Form 1095-C if the only fact we need is "had coverage all year" — a yes/no scoping question gets it faster. Example: W-2 box 12 code D already proves 401(k) contribution, so we don't also ask for Form 5498.
- **A large stated amount needs its document.** The first case: an incentive stock option spread. A stated spread of $10,000 or less stands; above that (`ISO_FORM_REQUIRED_ABOVE`) the return is not ready until its Form 3921 is in. The engine holds the limit, not the prompt: the minimum tax forms list `amt.iso_exercise_form_3921` as pending, a key only the form's fact clears (`engine/src/isoSpread.ts`).
- **Bottom-up derivation, not top-down guessing.** The case engine computes state (draft 1040, scoping decisions, open asks) from facts via a graph of typed pure-function derivations. Cade *reads* the computed state to decide what to ask next; he doesn't invent scope or asks on his own.
- **Reactive, not batch.** Every fact write triggers downstream re-derivation. At any turn, the draft 1040, open-asks list, and decisions reflect everything known so far. Observable at every step.
- **One number shows early: income so far.** `/app/state` carries `incomeSoFar` (`cade/src/mastra/tools/core/incomeSoFar.ts`): the draft Form 1040's income lines as wages, interest, dividends, capital gains and other. The return page shows it as progress while questions are open, and a line the engine cannot compute yet counts as 0. Cade never gets it: his `money` stays null until nothing is pending.
- **Stage boundaries are hard.** Stage 1 (Gatherer) doesn't compute tax owed, suggest strategies, or fill forms. Cross-stage leakage is a bug.
- **Human in the loop.** Stage 3 requires CPA sign-off before anything ships. The preparer will probably use Opus for accuracy over cost.
- **Suggest the manual edit when it's faster.** If a task can be done in 10 seconds by Andrew opening a file and changing one line — `.env`, a constant, a feature-flag default — say so up-front instead of writing scripts, chained env loaders, or dotenv-cli wrappers to do it programmatically. Reach for tooling only when the change is repeated, conditional, or part of an automated flow.

## Facts vs. AI decisions (two-phase reasoning)

The system separates two kinds of data:

- **Tax facts** (`tax_facts` table) — things the taxpayer stated directly. Raw, verbatim. Written by `record-tax-facts` / `ingest-w2-structured`.
- **AI decisions** (`ai_decisions` table) — judgment calls the agent made when facts were ambiguous or underdetermined. Every decision carries: `decisionKey`, `decision`, `rationale` (the agent's plain-English "why"), `supportingFactKeys[]` (which facts it used), `confidence` (low/medium/high), and `dissentingConsiderations` (what could make it wrong). Written by `record-ai-decision`.
- **Assumptions** (`assumptions` table, the `tax_facts` shape) — rough amounts the taxpayer gave for planning and comparisons only ("about $12,000 of mortgage interest"). Written by `record-assumptions`. The engine fills a fact key that has no fact with its assumption and never overrides a fact, so the document replaces it with no cleanup. It reports the assumptions in use (`assumptionsInUse`, `pendingInputs().pendingAssumptions`); while any is in use, `readyToFile` is false and `generate-tax-documents` refuses. A common-case value Cade fills in himself (use tax $0) is a *default*: a fact, verified at summary. "Estimate" means estimated tax payments only; "scenario" means a golden test case only.

Decisions flow back into the case engine: a decision with key `decisions.ca_residency` becomes a fact-like input that downstream derivations can consume. This means "is this person a full-year CA resident?" can be the output of AI reasoning, and the CA 540 scoping derivation reads it like any other fact.

**Two-phase pattern — decide, then ground in the background.** Every `record-ai-decision` call returns immediately with `verdict: 'pending'` and fires the review-decision workflow, which grounds the decision against the supporting facts + the IRS reference corpus and re-stamps the row: `accurate` / `inaccurate` / `needs_more_facts` / `review_failed` / `review_unreached` (Canon never got the call; retried later). Legacy rows may carry `ungroundable`. `authority_citations` populates with `{blockId, quote?}[]` on `accurate`. Non-accurate verdicts also write an `open_questions` row so Cade circles back with the user. See the "Reference-document RAG" section for the corpus and retrieval pipeline.

## The deductions conversation

A filing has a second thread, `${userId}::${year}::deductions` (`cade/src/mastra/threads.ts` builds both thread ids; the filing routes create and delete both). It finds out whether the taxpayer itemizes or takes the standard deduction, on each return. The `cadeDeductions` agent runs it: Cade's name and model, short instructions (`agents/cadeDeductions.instructions.ts`) and nine tools (`tools/deductions/deductionsTools.ts`). The return's long instructions never load there.

**The flow is code, not prompt.** `get-deductions` returns `next`, the one step to take now, derived from the engine's item states and comparison (`cade/src/mastra/deductions/flow.ts`): `ask_life_questions` → `ask_anything_else` (the open door) → `ask_amounts` → `wait_for_return` (no income or filing status yet) → `get_exact_amounts` → `close` → `closed`. The instructions say only how to carry out a step. A new step is a change to `flow.ts` and its tests, not a paragraph in the prompt.

- **Life questions** (`deductions/lifeQuestions.ts`) are Cade's: yes/no questions about the year (own your home, gave money). The engine asks only line-level amounts. `answer-life-questions` records each answer as a fact `deductions.life.<id>`. A no also records a fact of 0 for each amount the question covers, which closes those items (a renter: mortgage interest 0). A no against an amount already stated above 0 records nothing and returns a conflict. A fact that arrives early (a Form 1098) settles its question, and Cade never asks it. A yes after an earlier no records only the answer: the flow asks again each amount whose fact of 0 is older than the yes. Every catalog item with an amount to ask has a life question that opens it, and every key has a category (`deductions/categories.ts`); the unit test checks both, so a new catalog item needs a question.
- **The open door** (`deductions/openDoor.ts`, `record-named-expenses`) asks what else the taxpayer paid, in their own words, until they say that nothing else is left (the fact `deductions.nothing_else`). Each named expense is a fact `deductions.named.<slug>` (their words) and a decision `decisions.deductions.named.<slug>` with one of four outcomes: `counts_here` (a catalog item; a yes to that item's life question, so the flow asks the exact amount after the door closes), `counts_elsewhere` and `not_sure` (an open question, for the return's conversation or the CPA), `does_not_count`. The tool never records an amount, so nothing free-form reaches a form line. Each decision gets the grounding review.
- **The answers to tap come from `next`,** not from a tool or a table: yes and no for each life question, and the open door's `suggestions` and `done`. The desktop app makes the buttons from `next` (`desktop/src/ui/DeductionReplies.tsx`), so Cade never writes them. A tap sends the answer as a user message; with several life questions open, one message carries each answer with its question.
- **Closing** (`deductions/closing.ts`, `close-deductions`) records `decisions.itemize_vs_standard` from the comparison, with the summary paragraph as its rationale. When federal takes the standard deduction and California itemizes, it also records `decisions.scope.must_file_schedule_a` = true: California's itemized deductions start from Schedule A. Each decision goes through `recordAndReview` (`tools/core/aiDecisions.ts`), so it gets the background grounding review like any `record-ai-decision` call.
- **A requested action belongs to a conversation.** Each `requested_actions` row records the conversation whose Cade asked (`db/requestedActions.ts`). Each agent gets its own `request-document-upload` tool from `requestDocumentUploadFor(conversation)`, so the model never names the conversation. The web app shows a card next to its conversation only: the return page shows the return's cards, and the Deductions tab shows its own. `dismiss-requested-action` closes a document's cards in both conversations, because both read its facts. `close-deductions` dismisses the cards the deductions conversation still has open, unless a rough amount is in use: then the document still brings the exact amount.
- **The web app shows it on its own route,** `/r/[returnId]/deductions`. `AppShell` keeps one message buffer per conversation (`web/lib/chatSession.ts` names each agent and thread) and the route picks the one the chat pane shows. `/app/state` carries `deductions` (`deductions/state.ts`, `deductionsView`): the step, the comparison, the items, the named expenses and the closing's paragraph and records. The route's page shows them, and the Deductions card on the return page shows the step, then the paragraph. `web/lib/deductions.ts` mirrors the shape by hand.

## Tax facts schema

`tax_facts` rows are keyed by `(taxpayer_id, year, category, fact_key)` in spirit — we don't enforce uniqueness yet because we want an append-only audit log of what was told to us and when.

Categories (see `cade/src/mastra/tools/core/taxFacts.ts` for the enum):
`identity`, `filing_status`, `dependents`, `wages`, `self_employment`, `k1`, `investment_income`, `capital_gains`, `rental`, `retirement`, `hsa`, `charitable`, `mortgage`, `state_local_tax`, `medical`, `education`, `estimated_payments`, `crypto`, `foreign`, `trust_estate`, `other`.

Add categories as the domain grows. Prefer splitting over lumping (it's easier to roll up later than to untangle a bucket).

## ID redaction (`REDACT_IDS`)

**It covers Cade as a server (`npm run dev:all`), not the desktop app yet.** The desktop's own loop (`desktop/src/core/agent.ts`), document shelf and prior-year reader call the model with no `IdRedactor` before them, its page has no env to set the flag in, and the document reader needs Node.

Off by default. With `REDACT_IDS=1` an uploaded file is read on this computer and reaches a model as text, with a token (`[SSN-1]`) in place of each ID number, name, address and contact detail; tools get the real value, and the web page shows it to the person. `cade/README.md` ("ID redaction") lists the tokens, the limits of reading, and what is not covered: a name that nothing labels, digits with no label, a misread scan, a request made to Canon directly, and data at rest. A change to one of those changes that list too.

- **What a value is.** A kind (`SSN`, `ACCT`, …) is a word in the engine's `PLACEHOLDER_KINDS` and a row in `cade/src/mastra/redact/kinds.ts`: its name in a refusal, the fields that hold it, its form, and the keys by which two spellings are the same value. `redact/find.ts` lists the rules that find new values and the ones that find known values again; a new family of kinds adds one function to each list.
- **The matcher** (`cade/src/mastra/redact/idMatcher.ts` and the `id*.ts` files beside it) finds SSNs, ITINs, ATINs, EINs, other tax IDs, routing and account numbers, labeled identifiers such as a W-2 control number, and a masked SSN as one token. It is pure. `cade/tests/unit/mastra/redact/idMatcherCorpus.test.ts` measures it on a synthetic set of forms.
- **The other families** stand beside it: phones and emails (`redact/contacts.ts`), dates of birth (`redact/birthDates.ts`; only a date that something calls one, since every other date decides tax), names (`redact/names.ts`), employers, payers and other organizations (`redact/orgs.ts`), addresses (`redact/places.ts`). Which words are ordinary ones `redact/words.ts` says, from the lists in `wordLists.ts` and `ownWords.ts`. What gives a name or a company away in a sentence is a row of a table in `redact/nameTalk.ts` or `redact/orgTalk.ts`; `namesCues.test.ts` wants an example of each with a name that is in no list, because a common one is found by itself. A name or a city that is also an ordinary word is replaced only where it is a name for sure: Cade's own instructions and tool output pass through the same rules.
- **The vault** (`db/idVault.ts`, table `id_vault` in `app.db`, plain text like `tax_facts`) maps each token to its number, per filing. A token's text never changes. One number written two ways has one token number and a letter, `[SSN-1]` and `[SSN-1b]` (`redact/tokens.ts`; `keys` in `kinds.ts` says what makes two spellings one value), and each restores as it was written; new values are named and saved together, in one statement that fails when another request saved some meanwhile; an SSN printed with only its last four digits joins the full one, and is refused in a field that files it. The column `said` lists the kinds a number was called outright: a number nobody called anything goes in any field its digits fit, and `redact/idResolve.ts` refuses a number in a field of another kind.
- **`IdRedactor`** (`agents/idRedactor.ts`) rewrites what a conversation's model is sent: new messages, replayed history, tool calls and results, system text and working memory. A file part becomes the text read from it (next point), and that text is what Mastra saves; a file in a tool's result becomes `[Attachment withheld for ID redaction.]`. While the flag is on, Cade's instructions gain one paragraph (`agents/redaction.instructions.ts`). With it off, the instructions are the conversation's own text. Those instructions are the one text it sends on as written: they are fixed when the module loads and the same for every taxpayer. Never build them from a filing's data; what else stands in the system prompt is covered.
- **Reading a document** (`cade/src/mastra/documents/`). `read.ts` turns a file into words with their places on the page (`page.ts`). The work is done in a process of its own (`reader.ts` starts it and ends it, `readerProcess.ts` is what it runs, with `pdf.ts` for a PDF's text and form fields, `pdfLook.ts` for what is only a picture in one, and `picture.ts` for a scan or a photo), because a hostile file can hang or fill the memory in code that no timer stops. That process shares no module with the server, only types: a bundler would put a shared one into the server's file, and the process would start the server. What it needs beside our own code (a Node to start, the OCR engine's files) is looked up in `install.ts` alone, so that a packaged build has one place to set. `layout.ts` turns those into text that keeps the lines and columns, `boxes.ts` pairs a value with its label by where they stand, `slips.ts` mends a number that OCR misread where only one can be meant and hides it where not, and `forModel.ts` puts the tokens in. Words in square brackets there are always ours; what a page prints in them gets round ones, or a printed `[SSN-1]` would stand for the taxpayer's own number. A model is sent only text that was read, so what a reader missed is lost to it and never leaks. Text of a PDF that nobody can see on the page is left out on purpose: it could speak to the model behind the person's back. Everything runs on this computer: no reader may open a connection, also not for a model or a font. What can't be read safely is refused with one of the reasons in `page.ts`, for a whole file or for one page, and the model is told which. A scan or a photo is read by OCR, whose language data is a package in `node_modules`. `tests/unit/mastra/documents/corpus.test.ts` grades the way from a PDF to what a model is sent.
- **`withIdTokens`** (`redact/withIdTokens.ts`) is the tool boundary: a token in a tool's input becomes its number before the tool's body runs, and the output or the error's message is tokenized again. Tokens resolve with the flag off too, because a thread from a time it was on still holds them. Nothing in `app.db` but the vault holds a token (saved chat messages in `mastra.db` do): `assertNoTokenValue` refuses the exact form `[KIND-n]` in a fact, assumption or decision, and the engine refuses it in `evaluateScenario` and before it fills a form (`engine/src/placeholders.ts`).
- **Ask and grounding** send Canon tokens (`workflows/askTurn/index.ts`, `workflows/reviewDecision/steps.ts`). An Ask thread has no filing: its tokens are numbered for one call, and it hides what any of the person's filings holds. Both put the numbers back into Canon's reply before it is stored or shown.
- **The last check** (`redact/outboundCheck.ts`) reads the finished request of a conversation, of last year's import and of Canon's two calls, and shares no code with the matcher. If the request still holds a tax ID or routing number the vault knows, a known all-digit account number of eight digits or more, a phone number (each by its digits, of any script and however they are separated), an email address, a date of birth some years back, a street line, or a first and a last name side by side, nothing is sent: the turn fails with a message that gives a count, and one console line gives the same count. It is there to catch a fault in the matcher.
- **What the person sees.** The stream, the saved thread and `messages` in the web app keep the tokens; `web/lib/tokens.ts` puts the values in when a chat bubble, a file's name or the plan is drawn. `/api/tokens` reads them from the vault on the web server, never through Cade, and gives an ID number's last four characters only. A value came from a document, so it goes into a Markdown page after the Markdown was read (`putValues`), into text and never into a link's address. A saved document shows as its file name (`web/lib/documents.ts`, which knows it by the first and last line `forModel.ts` writes). Facts, decisions, requested actions and Ask answers hold real values already: the tool wrapper or `restore` put them back.
- **Logs and traces.** No trace exporter runs (`server/observability.ts`), and `ConsoleLogger` writes "Details withheld (REDACT_IDS)", with the error's class when it is given the error itself. The processor's own spans show in Studio's traces with the flag off too.
- **These hold with the flag off too.** `record-tax-facts` refuses an SSN given as a number instead of a string. A fact, assumption or decision with a literal token in it is refused. Two engine errors no longer quote a fact's value: a field that will not fill gives the value's length, and a fact of the wrong type gives its type. Deleting a filing deletes its threads first. The web chat shows the server's error when a turn fails.

**When you add code:**

- **A tool registry is wrapped** with `withIdTokensAll` (one tool: `withIdTokens`). `cade/tests/unit/mastra/redact/toolRegistries.test.ts` calls every tool of both agents and of the ingest registry with a token the filing never issued, and fails for a tool that is not wrapped. Add a new registry to its list.
- **An ID field in a tool's input schema is a plain `z.string()`**: no digit pattern, no length. Mastra checks the schema before the wrapper, on the token. Check the number's shape in `execute`.
- **A new agent lists `new IdRedactor()` first** in its input processors.
- **A model call that needs a document's text gets it from `tokenizedPages`** (`documents/forModel.ts`), and no model call carries a file or a rendered page while the flag is on. A call outside a conversation has no `IdRedactor` before it, so it does the same work itself. A text is tokenized first, as Ask and grounding do. The prior-year import (`workflows/ingestPriorReturn/pageTexts.ts`) is the pattern for a document: `stopIfFilesRemain` (`redact/attachments.ts`) lets only text through, `stopIfHeldIdsRemain` reads the finished request, the answer's tokens become real values before anything merges or stores it, and a token that is not on the pages of the request is left out. An error there keeps only its class (`errors.ts`), and an agent made on the spot is given our logger: Mastra's own prints a failed request in full.
- **A page that shows text a model wrote, straight from the stream, a thread or working memory, passes it through `withValues`,** or `<Markdown values={…}>` for Markdown, with `tokenValues` from `useAppShell()`. It never puts a value in an address, an attribute or a request.
- **A new kind gets a row in `web/lib/tokens.ts`:** what it is called when it can't be shown, and whether only its last characters may be. A test compares the rows with `PLACEHOLDER_KINDS`.
- **A new word in Cade's instructions, a skill or a tool's text goes into `OWN_WORDS`** (`redact/ownWords.ts`), also when your change has nothing to do with redaction. It could be a name, and hiding it would take it out of our own text. `namesOwnText.test.ts` fails with the word that is missing.
- **A fact key or a field that holds an ID gets a test.** The matcher knows such a field by its name (`fieldKind` in `redact/idFields.ts`). The test shows that the value becomes a token and comes back as it was written (`cade/tests/unit/mastra/db/idVault.test.ts` has the pattern).

## Reference-document RAG and the grounding workflow

### Where the corpus lives

The reference corpus (IRS/FTB form instructions and publications) lives in **`canon/.data/corpus.db`** — a local libsql/SQLite file, separate from user data (`app.db`) because it's shared, read-mostly reference material that will ship prebuilt as a release asset (Phase 4). Client + schema live in `canon/src/db/libsql.ts`. (The forms catalog tables are gone: the catalog is engine output, written as catalog.json by the forms pipeline.)

### Corpus shape (libsql)

```
ref_documents → ref_pages    (page char-ranges into canonical_text)
              → ref_sections (heading hierarchy with stable slugs)
              → ref_blocks   (paragraph/list_item/etc — the citable unit)
                  + embedding          — F32_BLOB (libsql native; 768-dim
                                         embeddinggemma-2 via local Ollama)
ref_blocks_fts                (FTS5 mirror of coalesce(contextualized_text, text),
                               porter stemming; populated at write time)
ref_meta                      (key/value; embedding_model = which model built the
                               stored vectors — search refuses to mix models)
```

Stable IDs — used everywhere as citations:
- `irs-1040-inst-2025` (doc)
- `irs-1040-inst-2025::sec::single` (section)
- `irs-1040-inst-2025::sec::single::b01` (block — section-anchored: the 1st block under that heading; a parser change elsewhere in the doc does not renumber it)

**corpus.db is the library.** It holds every document's text, sections, blocks, embeddings, and its source file (`ref_document_files`): a PDF's bytes, or a cleaned web page as UTF-8. `ref_documents.format` (`pdf` | `html`) says which; the reference library's "Open PDF" serves PDFs from there, and its `/library/<docId>` page renders HTML documents (styled by `.ref-doc` in `web/app/globals.css`). Git holds only the sidecars, each with the source file's `sha256`: the source files and the extracted `*.canonical.txt` text are gitignored build files, written next to the sidecar when sync ingests.

**FTB instructions are HTML when FTB has a page.** FTB publishes most instructions only as web pages. `refdocs/html/cleanFtb.ts` keeps the page's article (allowlisted tags, every heading's id = its section slug, images inlined), and `refdocs/html/parseHtml.ts` reads sections from `h2`–`h4` and blocks from whole elements; a table row carries its column headers. An HTML document has no pages (all page 1): citations show `§ Section`, and open the library page at `#<slug>`. The sha256 covers the cleaned output (the raw page differs on every request); bump `CLEANER_VERSION` when the cleaner's output changes. Use the PDF when FTB has no page (3514, 3526, the FTB publications).

**The form face is a document too.** The text printed on a form (its lines, notes and boxes) is in the corpus, so a rule that only the form states has a block id. A form with separate instructions has `blank.meta.json` next to its `blank.pdf`, with a `-face-` docId (`irs-8824-face-2025`; `corpus add-face` writes it). A PDF that holds the form and its instructions (`irs-6252-form-2025`) needs nothing more. Ingest takes the face as the leading pages with fill-in widgets, up to the first line that starts the instructions (`refdocs/face/`). One section is one part as printed (`face-part-i`; `face-header` above Part I; `face-page-1` for a form with no parts), and its heading starts "Form face:". The rows are rebuilt from the text positions, one form line per row, with no dot leaders or box numbers. Face blocks have block type `form_face`. The instruction blocks of a combined PDF keep their ids: the prose parser still reads every page, and only its blocks on the face are replaced.

**A chart of boxes and arrows is a figure, transcribed by a person.** A PDF's text does not hold a chart's arrows, and the boxes of its columns mix into the text around them. A figures file next to the source file (`blank.pdf` → `blank.figures.json`, `instructions.pdf` → `instructions.figures.json`) holds each chart: its printed title, each box word for word, each arrow with its answer, and any note printed with it (`refdocs/figures/`). Ingest fails when a box has a word the page does not print, or when the page prints a box the file leaves out; a wrong arrow is not caught, so a person checks the arrows against the picture. The chart's words leave the page's text: on a form's face through the face reader, on a page of instructions through `proseFigures.ts`, which takes the chart's text items out before the prose parser runs. The chart is one block of type `figure`, whatever its size, in a section of its own (`figure-chart-2`, heading "Figure: <title>") after the document's sections. The block is the title, the notes, then one row per box that an arrow leaves: "Box 2: <the box> If Yes: <the outcome box>. If No, go to box 4." A box that no arrow leaves is an outcome and is stated in place. The box labels are the chart's own when it prints them (1., 2. or A, B), else our numbers from the order of the file. Ingest also cuts the chart from the publisher's page as a PNG (`ref_figures` in corpus.db; the chart is never drawn again). The desktop app shows it under the quote in an Ask answer and in the document (`desktop/src/ui/ChartPicture.tsx`). Search and the judges still read the text. corpus.db records the sha256 of the figures file each document was ingested with, so `corpus status` and `corpus sync` see a changed file. A chart in instructions changes the blocks around it: the mixed words go away and later blocks of the section take lower numbers, so re-point the code's citations after the sync. The forms and their instructions have figures files; the publications' charts do not yet.

### Adding or updating a reference document

**Must use** the `corpus` skill (`.claude/skills/corpus/SKILL.md`). Each document is a committed sidecar — `sources/<year>/forms/<jurisdiction>/<short>/instructions.meta.json`, or `sources/<year>/publications/<jurisdiction>/<pub>/publication.meta.json` for a publication, or `blank.meta.json` for a form face — that names the source file by `sourceUrl` (not needed for the committed `blank.pdf`) and `sha256`. The skill has the flow (add, status, sync, reembed, publish), the publication-date rule and the costs.

### Ingest pipeline

```
sidecar sha256 (compare to ref_documents.sha256 — skip if match)
    → ensureSourceFile (disk, else corpus.db, else sourceUrl; sha256 checked)
    → PDF:  unpdf extractText (per-page text)
            → parseDoc (heading detection → Document/Section/Block tree, stable IDs)
      HTML: parseHtmlDoc (h2–h4 sections, element blocks, one page)
    → contextualize (Haiku per block, section-scoped prompt cache)
    → writeDocument (insert rows + format, embedding=NULL) + setDocumentSource (ref_document_files)
    → embed (embeddinggemma-2 via Ollama /api/embed, batches of 32, task prefixes)
    → setBlockEmbeddings (batched UPDATEs + ref_meta.embedding_model stamp)
```

We write the rows BEFORE embedding so an embed failure (Ollama down) doesn't waste the ~$0.50 of Haiku contextualization — that's what `corpus reembed` recovers from. `block_text_sha1` column is in place for future "skip re-summarize when text unchanged" optimization (not yet wired).

### Retrieval — `search-ref-docs` tool

Single entry point. `callMatch` in `canon/src/db/corpusSearch.ts` (the TS port of the old Postgres `match_ref_blocks` function) runs two legs and merges in JS: top-N from the FTS5 leg (`MATCH` + bm25, negated to higher-is-better) unioned with top-N from the vector leg (brute-force `vector_distance_cos` — exact and fast at low-thousands of blocks; no ANN index on purpose). Final ordering is reciprocal rank fusion: each leg ranks its own hits, and a block scores `1/(60 + rank)` from each leg that found it, so the legs count equally and bm25 is never compared with cosine (a max() of raw scores once let any keyword hit outrank every vector-only hit). Query embedding comes from the local model via `src/refdocs/embeddings.ts` (`EMBEDDINGS_MODEL`, default `ollama/embeddinggemma-2`).

```
query
 → embedQuery (local Ollama) ┐
 → callMatch ─┬─ FTS5 top-50 (bm25 over ref_blocks_fts)          ┐
              └─ vector top-50 (vector_distance_cos over blocks) ┘ → rank fusion (RRF) → top-K
```

Falls back gracefully to keyword-only (searching always works; semantic quality is what degrades):
- Ollama down / model not pulled → FTS-only with a warning
- `ref_meta.embedding_model` ≠ active model (e.g. prebuilt corpus from another model) → FTS-only with a warning; fix with `npm run corpus -- reembed --all`

`mode` parameter (`fts` | `vector` | `hybrid`, default hybrid) lets evals A/B specific legs.

### The reviewDecision workflow

`cade/src/mastra/workflows/reviewDecision/` — fired in the background by `record-ai-decision` (fire-and-forget; the tool returns `pending` immediately). Shape: `init → ground → finalize`, driven by `reviewDecision(scope, decisionId)`. The judges run in Canon: `ground` is one MCP call (`run_ground`) that loops `(gather → assess → rule) × ≤maxIterations` (default 3; a parameter of the call) in `canon/src/mastra/workflows/ground/`.

- **init** (Cade) — loads the decision and the facts it cites from app.db, opens the `review_runs` row.
- **gather** (Canon, deterministic) — runs hybrid retrieval per query (queries from the `queryFormulator` judge on iteration 1, from the rule step's `suggestedQueries` after).
- **assess / rule** (Canon's LLM judges, `workflows/ground/judges/` — Haiku, structured output) — risk tier, then verdict-or-loop. Each judge is one model call with its output schema as the response format (`canon/src/mastra/judge.ts`), no tools. The hard rule — never cite a `blockId` that wasn't retrieved in this run, and quote it word for word — is enforced in code after the rule call (`ground/validateCitations.ts`).
- **finalize** (Cade) — persists verdict + citations; `needs_more_facts`/`inaccurate` also write an `open_questions` row. Canon's step log is written to `review_run_steps` by the ground step, one row per judge step.
- **Reviews run one at a time** (the queue in `reviewDecision/index.ts`): the judges share one model, so parallel reviews only slow each other down and time out together (the MCP call's cap is `CANON_TIMEOUT_MS`, default 5 min; a ground call that needs longer means fewer iterations — `CANON_GROUND_MAX_ITERATIONS`, which the e2e pins to 1 — or a faster judge, never a longer cap).
- **A failed run stamps itself.** The workflow's `onError` (in `reviewDecision/index.ts`) writes the verdict and the `review_runs` row for any run that fails, wherever it was started from; the `reviewDecision()` wrapper only turns the failed result into the output the queue returns. **When Canon is down**, the decision is stamped `review_unreached` (not `review_failed`): the judges never ran. No scheduler — the next `record-ai-decision` queues every unreached review after its own, and `POST /app/filings/:filingId/reviews/retry` does it on demand.
- Shared CPA heuristics both judges import live in Canon's `workflows/ground/judges/cpaRules.ts` — rules accumulate there as CPAs flag edge cases.
- Every step logs to `review_run_steps` (raw input/output JSON — future fine-tuning substrate). `npm run smoke:review` is the end-to-end test (3 cases, temp DB, real calls to Canon's judge model; needs Canon running, skips when it is not).

### The law library: one file per jurisdiction, searched only on purpose

The law is a second library, with one file per jurisdiction in `canon/.data/law/` (`LAW_DB_DIR`). The file name is the jurisdiction code in lower case: `federal.db`, `ca.db`. A new state is one more file, and a state can be published again without the federal file. The files have the same tables and the same search code as `corpus.db`. `Library` in `canon/src/db/libsql.ts` is `"corpus"` or `law:<jurisdiction>` (`"law:federal"`, `"law:CA"`); every store and search function takes it and defaults to the corpus. A reader opens the file of the document it reads (`canon/src/law/lawLibrary.ts`, from the jurisdiction table). Each file has its own `ref_meta.embedding_model`. There are three documents. Two are federal, each pinned to one dated release by a sidecar under `sources/2025/law/federal/`: the Internal Revenue Code (`usc-26-2025`, `usc-26/law.meta.json`) and the Treasury regulations, 26 CFR Parts 1 and 301 (`cfr-26-2025`, `cfr-26/law.meta.json`, from the eCFR as of 2025-12-31). The other parts of 26 CFR are not in it. A third document is California's Revenue and Taxation Code, Division 2, the franchise and income tax laws: the personal income tax and its administration (Parts 10 and 10.2), the Corporation Tax Law (Part 11) and the small parts beside them (10.3, 10.4, 10.4.1, 10.7, 10.8, 32) (`ca-rtc-2025`, `sources/2025/law/state/ca/rtc/law.meta.json`). Its scope is data, `CA_LIBRARY_SCOPE` in `canon/src/law/caScope.ts`: a part whole, or only the chapters named. A part taken by chapters says so in its heading; today every part is whole. Part 11 repeats many personal rules for corporations, and the tool's description tells an agent to cite the Part 10 section for an individual. California publishes no dated release: `npm run corpus -- law extract-ca <zip>` cuts the tax code's rows from the state's bulk archive into a small file, and the sidecar pins that file by sha256.

- **Never searched by default.** A search of the instructions reads only `corpus.db`. A coding agent runs `npm run corpus -- law search` or `law read` after it searched the instructions, when two instructions conflict or do not settle the question. The instructions supply the law's terms for the query. `searchLaw` searches each document on its own and returns the hits in turns, statute first: one ranking over both let the regulations (four times the blocks) push statute passages out. `source: statute | regulations` limits it to one. The form subagents (`line-rule-drafter`, `line-rule-skeptic`) use both commands.
- **Ask and the grounding review consult it only when a judge asks.** The rule judge can answer `consult_statute`, and the Ask answerer can return `statuteQueries`, when the retrieved passages conflict on the deciding point or name a rule of law without stating it. The workflow then searches the law files in code, at most once per run, and calls the judge again with the statute passages in their own block (`workflows/statute.ts`, `ground/statute.ts`, `ask/statute.ts`). The judge has no tool. A run where no judge asks makes the same calls as before. A jurisdiction whose file is missing is not searched, and the log names it in `missing`; with no file of the jurisdictions on, the step is skipped and logged.
- **A person reads one section in the desktop's Reference Library.** On a law tab, a typed citation opens its section at the cited subdivision (`469(g)(1)`, `1.469-5T(a)`; on the California tab a bare number is California's code), and other words search the text. A document of the law opens its table of contents, one level at a time. A quote of the law in an Ask answer or in the ledger is a link to its passage, and Back returns to the question or the decision. The reader is `desktop/src/ui/LawReader.tsx`; its data comes from Canon's own `readLawSection` and `readLawToc` through `desktop/src/canonHost/lawReader.ts`, so it parses no citation of its own.
- **California is searched only by name.** `searchLaw` with no `source` and no `jurisdictions` stays federal; `source: "california"` or `jurisdictions: ["CA"]` searches California's code. A citation names the code: `readLaw("CA 17041(a)")`, block `ca-rtc-2025::sec::s17041::a`, page `/library/law/CA-17041`. A bare number is the Internal Revenue Code. California's sections have no titles, so a block's search text starts with its part, chapter and article. A section with two operative versions has two rows (`s17058`, `s17058-v2`), and a read returns both with their dates. The text is the current code on the archive's date, not the code on the last day of the tax year. California adopts the Internal Revenue Code as of a fixed date (section 17024.5: January 1, 2025 for taxable years from 2025), and the library's federal text is newer, so a federal rule enacted after that date may not be California law. The tools say so.
- **Optional, per jurisdiction.** `npm run corpus -- law fetch` installs every file (`--jurisdiction CA` installs one), and `law sync` builds them. The manifest `canon/seed/law.manifest.json` has one `version` and one entry per file. Installed means per jurisdiction: when no file the call needs is installed, the two tools answer `installed: false`; when some are, `searchLaw` searches those and names the others in `missing`. Nothing creates a file on read.
- **A passage is a subdivision of a section, and its id is its citation:** `usc-26-2025::sec::s469::g-1` is section 469(g)(1). `canon/src/law/parseUslm.ts` reads the official XML: a subdivision of at most 1,200 characters is one block, and a larger one splits into its children. A subdivision packed into its parent has no block of its own: `readLaw("469(g)(1)(A)")` returns block `g-1`. `parseEcfr.ts` reads the regulations into the same unit tree: `cfr-26-2025::sec::s1.469-5t::a-1` is 26 CFR § 1.469-5T(a)(1). A regulation written as questions and answers gets one unit for each (`qa1-b`), and an example is its own block (`k-ex3`). About 0.6% of the regulations' paragraph numbers do not fit the outline as printed; each keeps a `p###` id under the last unit that does.
- **No model call at ingest.** Each block's search text is its citation, the headings above it and the lead text of its parents.
- **The notes are not blocks.** Amendment history and statutory notes (effective dates among them) stay in the source zip that the law file stores.
- **The statute can conflict with the instructions, and with itself.** Canon reports both texts and picks no winner: a verdict or an answer carries `conflicts`, each with two block ids and two quotes that code checks word for word (`validateConflicts`). The instructions stay the default for the verdict. A review with conflicts writes one `open_questions` row for a person (`reviewDecision/conflictQuestion.ts`); Ask stores them in `ask_turns.log_json` and the page shows both quotes under the answer. A person decides, and the decision is a `DECISION` comment like any other.
- **California's other sources are deferred.** `docs/california-law-sources.md` records where California's rules are written (statute, the federal regulations that section 17024.5(d) makes apply, California's own mostly repealed regulations, the Franchise Tax Board's rulings, appeal decisions, audit manuals), which ones Canon holds, and how each can be obtained. Read it before you add a California source.

### Coding agents read the library on the command line

`npm run corpus -- search "<words>"` prints whole passages with their block ids, `read <blockId>` prints the whole section of a passage, and `cite <blockId> …` prints exact text, to quote it or to check a quote. `law search` and `law read` do the same for the law. In a git worktree these commands use the main checkout's library, with nothing to set and no server to start. Claude Code has no Canon MCP server any more (since 2026-12-23); Canon's server stays only until Cade stops running as a server.

### Operator CLIs and inspection scripts

**Must use** the `corpus` skill for `npm run corpus`, and the `engine-scripts` skill (`.claude/skills/engine-scripts/SKILL.md`) for `npm run form-engine`, the engine's scenario scripts (`renderScenario`, `draftExpected`, `compareFiled`) and Cade's review diagnostics (`smoke:review`, `inspectLastReview`). All run from the repo root; `--` passes args through both npm layers.

### Lessons from this build (read before changing the pipeline)

- **No judge gets a tool or a second structuring pass.** The first reviewer was one critic agent with search tools; a model cannot combine tool calls with native structured output, so a second model pass turned her prose into JSON (`structuredOutput.model`). The three-judge split kept that pass, and on Haiku it cost a second. On a local 31b each pass cost 25–60 s (more than the judging) and once looped for 12 minutes on four repeating tokens. Since 2026-10-24 every judge is one `generate` with the schema as response format (`canon/src/mastra/judge.ts`), and the rule judge's quote check is code (`validateCitations.ts`). If a judge ever needs a tool again, run the tool deterministically in the workflow step and hand the result to the prompt; don't bring the structurer back.
- **The cookbook's "send the whole document" doesn't fit big tax docs.** 1040 instructions alone are ~211k tokens — over Haiku's 200k. We use **section-scoped context** for contextual summarization: each block is summarized with its section text as the cached prefix. Same caching benefit (cache hits across blocks within a section), no doc-size ceiling.
- **Embedding models need their documented task prefixes.** EmbeddingGemma expects `task: search result | query: …` for queries and `title: none | text: …` for documents (applied in `src/refdocs/embeddings.ts`); skipping them silently degrades retrieval precision. When swapping embedding models, read the model card for its prompt convention — and remember vectors from different models (or dims) are never comparable, which is why `ref_meta.embedding_model` gates the vector leg.
- **Vector literals serialize as strings, not arrays.** `vectorLiteral([1,2,3])` returns `"[1,2,3]"` — that string feeds libsql's `vector32()`. Passing a JS array silently fails or coerces. (SQLite doesn't enforce the declared `F32_BLOB` dim — only query-vs-stored dim equality matters at distance time.)
- **Diagnose retrieval failures bottom-up.** Order: parser → FTS index → embeddings → merge ordering → agent prompt. Don't blame the corpus first. Our headline parsing failure was attributing the `§ Single` block to `(Preamble)`, not a corpus or retrieval gap. Verify section attribution by querying `ref_blocks` directly before tuning retrieval.
- **Heading detection needs both regex and named prose.** `Line Nx`, `Part N`, `Schedule N` come from regex. Standalone Title Case headings like `Single`, `Married Filing Jointly`, `Head of Household` need an explicit `KNOWN_PROSE_HEADINGS` set in `canon/src/refdocs/parse.ts`. Information-return boxes (`Box 1b. Title`, `Boxes 5a Through 5l`) have their own regex: the Title Case check reads `1b` as the lowercase word `b`, and skipping digits there instead lets the continuation rule merge two 1040 headings. Title-case continuation rule absorbs multi-line headings (`Qualifying Surviving` + `Spouse`). Since 2026-10-15 the parser also detects run-in headings (`Line 4. If…`), worksheet titles (`…Worksheet—Line 16`), and standalone Title Case prose headings (previous line ends a sentence, body follows); FTB PDFs get the FTB rules automatically (sidecar `publisher: "FTB"`, or `"parserStyle"`), and HTML documents do not use this parser at all; blocks are capped at 1,200 chars (`refdocs/chunk.ts`). After any parser change: `corpus sync --force --doc <docId>…` for the documents whose sections change (see the `corpus` skill), then re-point code citations to block ids.
- **The evals cover document reading only.** The Ask, review, law and deductions evals were removed on 2026-12-23: they added noise. After a change to retrieval, a judge or a prompt, run the unit tests, then read a few real answers yourself. A 3-case smoke test gave us false confidence twice, so do not claim that an answer got better from a few runs.
- **The review judges use Haiku because each task is narrow.** Read decision + facts + retrieval, emit one structured output. If verdict-quality drops on harder cases, swap to Sonnet — one-line change per judge in `canon/src/mastra/workflows/ground/judges/`. Don't reach for it preemptively.
- **`structuredOutput.errorStrategy: "strict"` is right for production but loud during prompt iteration.** Catches malformed model output explicitly via the existing try/catch → `review_failed` verdict, so failures surface in the DB rather than being papered over.
- **Mastra's bundled Anthropic provider uses native structured output only for Claude models it knows.** For a newer model (e.g. `claude-haiku-5-5`) it falls back to a JSON tool call, where Claude sometimes sends an array as a string and the turn fails. The Ask judges pass `providerOptions: { anthropic: { structuredOutputMode: "outputFormat" } }` to force native mode (Canon's `workflows/ask/index.ts`), and their schema's lists default to empty.
- **Pre-retrieval and curated topic indexes were dead ends for this domain.** We considered both; agent-with-good-tool wins on simplicity once the retrieval pipeline is strong. Resist re-introducing pre-retrieval plumbing unless evals show the agent genuinely can't formulate queries — and even then, fix the agent prompt first.

## Related project — lessons carried forward

This project is a deliberate application of lessons learned from **Mr. BigBadgeGuy** (BBG), an earlier Mastra-based agent. Its repo and memory are local to the maintainer's machine; the pointer to them lives in local Claude memory, not here.

Lessons worth bringing forward:

- **Mastra tool `execute` signature**: receives the Zod-validated input as the first argument (not a wrapped `{ context }` object in current versions). When calling a tool outside of an agent, use `(tool as any).execute(input)`.
- **Agent `Memory` + per-item loops is a trap.** BBG's Twitter poller used `agent.generate()` inside a `for` loop over mentions; memory carried context between iterations and polluted replies. For multi-item batch work, either make each iteration stateless or use separate threads.
- **Advance dedup markers before processing, not after.** BBG was replying to the same mention multiple times because the "last processed" marker only advanced after the loop completed successfully. Set it first so a crash can't re-process.
- **Research before building integrations.** For any new third-party API (IRS, state, Plaid, document OCR), do a research pass first, then build. Coding from memory against unfamiliar APIs wastes cycles. This is also saved in BBG's memory.
- **`mastra dev` doesn't auto-load `.env`.** The `dev` script in `cade/package.json` passes `--env .env.development` explicitly for a reason.
- **Vercel Cron is the right primitive for scheduled work** *(historical — self-host runs a long-lived process now, so plain background tasks work)*. Kept for if a hosted deployment returns.

## Finding Mastra docs

Mastra ships its reference docs *inside* the installed package — always check there before guessing from memory or going to the web:

- **Reference docs (Markdown)**: `node_modules/@mastra/core/dist/docs/references/`
  - `docs-*.md` — topical guides (e.g. `docs-studio-observability.md`, `docs-memory-storage.md`)
  - `reference-*.md` — per-API/class reference (e.g. `reference-logging-pino-logger.md`, `reference-storage-libsql.md`)
  - `SKILL.md` — canonical quick-start and core concepts
- **Type definitions**: `node_modules/@mastra/core/dist/**/*.d.ts` — authoritative when docs are silent (e.g. finding what `InMemoryStore`, `MastraCompositeStore`, `ObservabilityStorage` actually expose)
- **Sibling packages**: `node_modules/@mastra/<name>/dist/` — loggers, libsql, observability, memory, server, etc. all follow the same layout

Rule of thumb: grep the bundled docs first (`Grep pattern path=node_modules/@mastra/core/dist/docs`), then fall back to `.d.ts` files, then to `mastra.ai` docs online. The bundled copy is pinned to the installed version, so it can't drift from what's actually running.

## The `.scratch/` directory — Claude's workspace

All temporary work Claude produces or needs to save locally goes in **`.scratch/`** at the repo root — screenshots, verification artifacts, backups, one-off scripts, analysis output. It is gitignored and never committed. Make subfolders freely (e.g. `.scratch/readme-run-screenshots/`). Don't scatter temp files elsewhere in the repo, and don't use system temp dirs for anything worth keeping between sessions.

**Private tax data is the exception: it never goes anywhere inside this project, not even `.scratch/`.** **Must use** the `verify-with-filed-return` skill (`.claude/skills/verify-with-filed-return/SKILL.md`) for any work with a real return. A real return (documents, filed values, notes that describe it) lives in a folder outside the project that Claude sessions here cannot read; tools point at it by path (`scripts/compareFiled/cli.ts <folder>` refuses a folder inside the project, and prints only no-amount reports). Never write real figures, or any hint that a real return shaped something, into a committed file, a code comment, or a commit message.

**Benchmark data stays marked, as a best effort.** TaxCalcBench is for evaluation only. Each `tcb-*` scenario folder keeps the benchmark's do-not-train notice (`docs/TAXCALCBENCH-CANARY.txt`) and names its two canary strings in the README. No test checks it. Do not use these folders, or the benchmark's own files, as training data.

## How we write forms in batches: what the push to every form taught us

Between 2026-11-21 and 2026-12-02 the engine went from the forms our target user needs to every form on the IRS and FTB individual lists (195 federal, 62 California), with a rule for each of its 28,412 fields. This section records how that work runs and what went wrong, so the next batch starts from it. `.claude/workflows/solve-forms-batch.js` is the workflow.

### The line a form goes through

1. **Catalog and register** the form (the form skills). It then has fields and no rules.
2. **Rules, with a made-up taxpayer.** One agent writes every field's rule from the instructions in the corpus, with a new scenario that locks the values and unit tests for the cases one return cannot show.
3. **Blind fill.** A second agent, on a smaller model, fills the form by hand for about 14 cases from the blank form and the instructions only. It never reads the code.
4. **Reconcile.** Each dollar difference between the hand fill and the engine is settled from the official text.
5. **Tax review, then fixes.** A reviewer reads the rules against the text; a last agent accepts or refutes each finding and fixes it.

A form with eight or fewer fields to write skips steps 3 and 4 (`small: true`). One worktree and one pull request per form; the lead merges.

### What each check found

- **The blind fill** finds arithmetic and rounding differences, and lines where the form's face and its instructions disagree. Most of its differences are "blank or 0", which change no dollars.
- **The tax review** finds a rule that follows one text and misses another: who must file, a limit, where a result goes.
- **The full required-inputs check on GitHub** finds the worst kind of error: an answer that a form reads and does not list, so a missing answer changes the tax in silence. It found four in one night. Never silence it with an optional-input entry when a missing answer changes a value.
- **The golden PDFs** find a value in the wrong box, and a box that a sibling form began to print.

### Tests run on GitHub, not on the machine that runs the agents

An agent runs only the typecheck, the scenario values (`npm test`, seconds) and the unit test files of its own form. It runs no lint, no full unit tests, no PDF fill and no integration test, not even filtered, and it commits with `--no-verify`. With 16 forms in work, local test runs took the machine's load to 62 and made every agent slow. The lead's pre-push step lints and formats the branch's own changed files, which takes seconds. A red check on GitHub then costs one more round of about 20 minutes: one agent gets that pull request and the failed jobs as its only task. About one pull request in five needed such a round.

The ship script must wait until GitHub has registered the checks of the new head, then until none is pending, and merge only when `all gates` reads pass on that head. GitHub can take many minutes to start a run. A script that looked after 60 seconds once merged a pull request with every check pending, and later left green pull requests open.

### Forms written side by side meet in shared files

A form's own folder never conflicts. These do: `engine/src/facts/index.ts` (the union merge handles it; run prettier on it after each merge of main), a central form that many forms add a line to (Schedule D, Schedule 1, Form 1040, Form 540), and any shared file near the 400-line lint limit.

- **Decide the merge order before the batch starts.** A central form goes after the forms that send it amounts. A form that reuses another form's rules (the nonresident forms reuse the resident ones) goes after it.
- **One agent brings a family in**, one branch to the end before the next: merge main, keep both forms' rules, check the scenario values, ship, fix a red check. Give it the decisions for the known overlaps up front.
- **Two branches will write the same rule twice.** It happened for Schedule D's column (g), Form 540 line 46, the method choice of Form 5713, and a paid-preparer fact. The answer is always one source for each amount and one fact for each answer; the form that owns the amount keeps the rule.
- **A file at the line limit is a sign to split it,** not to switch the rule off.

### A family of forms: one fact for the parent, parts attached, joins after

For a form with separate schedules (Form 5471, 8865, 1118, 5713), the parent defines one fact for the entity and each schedule attaches its own part to it. A line that another schedule computes is a stated answer at first, listed under "Links to join" in the form's `QUESTIONS.md`. After the family merges, one join pass makes each such line read its source, where the instructions say the two amounts are the same. Where the text says only "see" or "may differ", the link stays open with the reason.

### Made-up taxpayers go out of date

When a sibling form merges, an older scenario of the same family can start to file the new form with no answers (an open question), or its golden PDF lacks a box that now prints. Both are expected.

- A newly printed box: re-render only that one PDF, and check that no other field of it changed.
- An open question: give the scenario the smallest consistent answer, or say in its README that it waits on purpose.
- A scenario written before a form had rules can miss income entirely. Six foreign-corporation taxpayers lacked their yearly inclusion; one was $1.4 million. Audit after each batch: a script that evaluates every scenario and prints its pending inputs and the forms it files and does not test.

### What "every field has a rule" does not say

The coverage report counts a field when a rule exists. It cannot see two things, so audit for them:

- **A rule that returns a gap on every return.** An audit of all 354 scenarios found 12.
- **A rule that no scenario reaches.** Nearly half of all fields are blank on every scenario's return; their rules are checked by unit tests only.

A case the engine cannot compute is `unsupported(reason)` inside the rule, for that case. A blank line that should be a number is the one outcome that is not acceptable.

### Running many agents

- **At most eight forms in a batch,** and one batch of heavy stages at a time. The number of agents listed is five times the forms; about ten work at once.
- **Stop an agent when its report is in.** A finished agent stays listed as running.
- **A usage limit can stop a batch in the middle.** Finished stages come back from the run's record; the stage that was cut off leaves uncommitted work in the worktree. One finishing agent per form, told to read `git status` first, is cheaper than running the remaining stages.
- **An agent's report can be wrong about its own state.** Check `git status` and the head commit of each worktree before shipping.
- **Cade's record tools map some engine types field by field on purpose** (`cade/src/mastra/tools/entities/depreciationSchema.ts`). A new stated answer in such a type fails Cade's typecheck until the schema has the field. Its description is model-facing text, so a person reviews it.
- **`DECISIONS.md` tables stay compact.** The decision log's parser needs the header cell `| # |`; never run prettier on `.md` files.

### What a reader gets after a batch

- A pull request text of at most 250 words for each form, with the PDFs to review.
- A discussion in the Learning category for each change that reaches Form 1040, Form 540 or Form 540NR, with the line, an example in dollars, and every changed value of an existing scenario. Its title starts with "Learning:". Only the owner closes it: an open discussion is one the owner has not read. It is a discussion and not an issue, so the issue list holds only work on the project. `gh` has no discussion command; see the commands below.
- One issue for the batch's decisions (each with the two texts, the choice and dollars) and its proposals.
- A reports pull request (coverage, form graph, decision log). Its `all gates` run is the test of `main` with the whole batch together.

To open a Learning discussion, read the two ids, then create it:

```bash
gh api graphql -f query='{repository(owner:"captaincole",name:"OpenReturn"){id discussionCategory(slug:"learning"){id}}}'
gh api graphql -f repo=<repository id> -f cat=<category id> -f title="Learning: …" -F body=@body.md \
  -f query='mutation($repo:ID!,$cat:ID!,$title:String!,$body:String!){createDiscussion(input:{repositoryId:$repo,categoryId:$cat,title:$title,body:$body}){discussion{url}}}'
```

## Pull requests

Most readers open a PR on a phone and do not open the diff. The description must let them judge the change on its own, so write it the way the issues are written (#34 is the model: plain goal title, "In order to …" why before how, an example of the outcome, refs).

**Shape**

1. **Title**: the goal in plain words, as an issue title. Not a file list, not a commit log.
2. **Headline**, before any heading, under 60 words: what changes and why, then one labeled bullet on every PR:
   - `Risk: routine` or `Risk: high — <what could break and for whom>`; add `Complex: <why>` when the reader needs more than a glance, and `Pattern change: <old → new>` when the PR changes how we do something. A pattern change also updates this file.
3. **What changed**: one bullet per idea, in the order a reader would ask. Name a file only when the reader has to go there.
4. **Example outcome** when a user or operator sees something different: the real screen text, log line or command output.
5. **Verified**: what ran and what did not. Say "not run" out loud. A pull request merges only when its `all gates` check on GitHub is green. The check (`.github/workflows/gates.yml`) runs every test on GitHub's runners as parallel jobs: typecheck, lint and format, the scenario values, the PDF fill, the unit tests, the integration tests and the full required-inputs check. No job calls a model or needs a secret. GitHub tests the head merged with `main` as of the last push; when `main` moved since, `gh pr update-branch <number>` runs the check again. The commit hook is only a quick check (format and lint of the staged files, scenario values, and the unit tests without the whole-return tests of forms the commit does not change: `scripts/hook-unit-tests.mjs`), so the pull request's check is the one place where the filled PDFs, the integration tests and every removed answer are checked. `gh pr checks <number> --watch` waits for the result.
6. **PDFs to review** when the PR adds or changes a PDF: one link for each file to its page on the PR's branch, `https://github.com/captaincole/OpenReturn/blob/<branch>/<path>`. GitHub's diff does not show a PDF; the file's page does. Put the files a person must read first (a made input document, the filled return of a new form), then the other filled returns, then blank forms. `git diff --name-only --diff-filter=AM origin/main...HEAD -- '*.pdf'` lists the files. After a push that changes the list, update it.
7. **Refs**: the issue, the PRs it builds on, the doc that recommends the change.

**Size**: the whole description fits in 250 words. Tables and code blocks count. The PDF links do not count. If it does not fit, the PR is too big or the description explains the diff instead of the change.

**Base branch**: every PR targets `main` unless the request names another base. Related changes are a sequence of PRs to main, each opened after the one before it merges, not a stack. The repo keeps head branches after a merge, so a PR based on a branch merges into that branch, not main.

**Voice**

- Each sentence builds on the one before it; say the specific thing, not the category ("the bundler validates the output by importing it", not "improves build robustness").
- No AI voice: no "introduces", "leverages", "ensures", "seamless", "comprehensive", "robust", and no sentence that restates the diff.
- Explain an internal term the first time (golden, binding, locked scenario), or use the plain word.
- A stacked PR names its base PR in the headline.

## What belongs in AGENTS.md vs memory

- Architecture, file layout, commands, design principles → **this file** (checked in, visible to anyone).
- User preferences, cross-project learnings, ongoing context → **`~/.claude/projects/.../memory/`** (local, persists across sessions).

If you're a fresh Claude Code session starting in this folder: read this file, then the BBG memory (see your local memory index for its path) for broader context on how Andrew builds agents.

## Things explicitly out of scope (for now)

- A dedicated OCR/parsing service. Document reading DOES work today — chat attachments are sent inline to Cade (base64 in the stream, `AppShell.tsx` `sendChat`), Claude reads the PDF/image natively, then calls the structured ingest tools (`ingestW2`, `ingest1099Div`, `ingest1099B`, …). Out of scope is only a separate extraction pipeline (batch OCR, non-chat ingestion paths). With `REDACT_IDS=1` an attachment is read on this computer and its text is sent (`cade/src/mastra/documents/`).
- Direct IRS filing (human-in-the-loop CPA signs off first)
- Multi-tenant auth / client portal (single-user for prototyping)
- Pricing, payments, scheduling (Stage 1 only cares about extracting facts)
- Anything outside the Alex-simple scenario (single CA filer, one W-2, no deps, standard deduction). When the user's situation goes outside, Cade responds "Oh, we don't handle that scenario yet" rather than inventing behavior.
