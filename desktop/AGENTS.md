# Desktop App (`desktop/`) — Agent Guide

Read root [AGENTS.md](../AGENTS.md) first for repo-wide rules, safety invariants, and PR conventions. [desktop/README.md](README.md) lists screens and user-facing commands.

## Architecture: one process, no second implementation

`desktop/` is a Rust kernel (Tauri v2) and a React WebView page. It runs Cade's tools, skills, prompts, database code, and workflows — plus Canon's search, judges, and workflows — directly from `cade/src/`, `canon/src/`, and `engine/src/`.

- **What arrives automatically:** changes in `cade/src/`, `canon/src/`, or `engine/src/`. **What does not:** changes to which lines/fields a screen renders (`desktop/src/ui/`, `engine.worker.ts`, `filingStore.ts`).
- **Shared code runs in a WebView (no Node):** `desktop/cadeBundle.ts` stubs `node:fs`, `node:path`, `node:url`, and `@libsql/client` for shared folders. Any new Node import reached by the page needs a shim there. `src/shims/nodeGlobals.ts` supplies `Buffer` and an empty `process.env`. Unit tests run in Node and cannot catch missing browser globals — `tests/e2e/specs/cadeTools.e2e.ts` runs Cade's tools inside the real WebView.
- **The page makes no network call of its own:** The Rust kernel sends outbound model/Ollama requests and attaches API keys (`src-tauri/src/llm_proxy.rs`), so keys never enter WebView JS memory. Keys are sent only to their provider's allowlisted host (`check_key_address`), redirects are disabled, and `AbortSignal` cancels requests in Rust (`llm_cancel_request`).
- **Local API key storage (`src-tauri/src/keychain.rs`):** No OS keychain is used. Precedence is:
  1. Environment variable (`GOOGLE_GENERATIVE_AI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `OPENRETURN_CUSTOM_API_KEY`) → `"environment"`
  2. Session-only key held in Rust memory (`KernelState.session_keys`, cleared on quit) → `"session"`
  3. Private `0o600` file (`keys.json`) inside the `0o700` app data directory → `"file"`
- **Canon's SQL runs as written:** `corpus_query` opens library files read-only and registers libSQL's `vector32` and `vector_distance_cos`. Any new libSQL-only SQL function used by Canon needs an entry in `add_vector_functions` (`src-tauri/src/corpus.rs`).
- **Closing the app stops its work:** At startup `core/interruptedRuns.ts` re-queues cut-off decision reviews and marks open Ask turns as interrupted.
- **Documents vs. Analyze a Return:**
  - All returns share **Documents**; a file in Documents is in no return until added. Cade has `list-documents` and `add-documents` in both conversations (`desktop/src/core/documentTools.ts`), and their output omits SSNs.
  - Both Documents (prior-year return) and **Analyze a Return** call `desktop/src/core/filedReturn.ts` → `cade/src/workflows/ingestPriorReturn/readFiledReturn.ts`. Stored facts strip SSNs, and follow-up questions send stored facts, never the PDF (`desktop/src/core/returnStudy.ts`).
- **Buttons call Cade's tools when he has one** (`core/cadeActions.ts`), so clicks and chat write identical facts under identical keys.
- **Runs from a checkout:** Blank forms and corpus files are currently read from the repository checkout.

## Model, ViewModel, View (MVVM)

The UI uses strict MVVM with one-way data flow: state flows down to views, actions flow up. Long-running work started inside a screen previously leaked late results across forms, returns, or conversations (#1231).

| Layer | Folder in `desktop/src/` | Job | Never |
| --- | --- | --- | --- |
| **Model** | `core/` (live state in `core/state/`), `engine/`, `kernel/` | Persisted data and all async/long-running work | Imports a ViewModel, a View, or React |
| **ViewModel** | `viewModels/` (one file per screen/panel) | Shapes Model state for one screen and exposes actions | Imports React, awaits async work, or caches results |
| **View** | `ui/` | Renders state and dispatches actions; local state is visual-only (scroll, open menu, key input while typing) | Calls DB, engine, or Cade directly |

Rules enforced by architecture and ESLint (`eslint.config.mjs`):
- **Async work belongs in the Model**, keyed by return/form/conversation (`core/state/formFills.ts`, `conversations.ts`, `documentWork.ts`, `questions.ts`, `studies.ts`). If you feel tempted to check "is this screen still open?" after an `await`, the work is in the wrong layer. When a screen must open a newly created item, the Model returns its ID immediately (`Questions.ask`, `Studies.add`).
- **Writes announce themselves:** Database writes declare affected tables (`core/state/databaseWrites.ts`) so open returns re-read automatically. Never pass refresh callbacks. Register new return-scoped tables in `TABLES` (`core/state/returnStates.ts`), or wrap other persisted state in `savedState` (`core/state/rereading.ts`).
- **Return list vs. navigation:** Open returns live in `core/state/returnList.ts`. Current screen, selected form, and selected decision live in `viewModels/navigation.ts`.
- **Stateless engine worker:** Every request to `engine.worker.ts` carries its full return payload; the worker remembers nothing.
- **Reactive cells:** State uses `StateCell` / `derived` (`core/state/readable.ts`) with immutable replacement. `ui/useViewModel.ts` is the sole bridge to React.
- **Test ViewModels in Node** (`desktop/tests/unit/viewModels/<screen>Screen.test.ts` with `tests/unit/support/appModel.ts`). For any screen with async work, include a race test: start work, navigate away, resolve work, assert the result lands in the original target.
- **Layer lint:** `ui/` may import Model *types* only, never Model functions — re-export pure formatting helpers through ViewModel files (e.g. `viewModels/dollars.ts`).
- **Composition & startup:** `createApp.ts` wires all layers once; `core/state/startup.ts` initializes the app.
- **Key isolation:** Typed API keys stay in local input state and are handed once to the kernel; no Model or ViewModel state holds an API key.
- **Library data is read-only:** Loaded library documents, sections, and searches live in `core/state/loaded.ts`.

## Local data files & resetting state

Real user data lives outside the repo in `~/Library/Application Support/org.openreturn.desktop/` (macOS; `returns_folder` in `src-tauri/src/lib.rs`). **Agents must never open, copy, or delete the user's real data folder** — always use `OPENRETURN_DESKTOP_DATA_DIR` (which `npm run sandbox` sets automatically).

- Files in the data folder: `openreturn.db`, `documents/`, `keys.json` (optional, `0o600`), and `evals.db` (debug builds only, excluded from backups).
- Deleting a return (`desktop/src/ui/ReturnButtons.tsx`) deletes its rows, blobs, and both conversations in one transaction and cancels active Cade/Canon work (`cade/src/returnWork.ts`). Any new table with `filing_id` must cascade on delete or be listed in `DESKTOP_TABLES_OF_A_RETURN` (`filingStore.ts`).
- Factory reset: close the app and remove its data folder (users can export a backup from Settings first).

## Running, debugging, and verifying the window

- **Local dev:** `npm run sandbox` (isolated empty data folder; skips first-run setup by default — pass `npm run sandbox -- --setup` to test the setup screen). After Rust edits, run `npm run sandbox:restart` to rebuild and reopen while keeping the environment key from the initial launch.
- **Production build:** `npm --prefix desktop run tauri:build` (no debug/WebDriver/MCP plugins, no Evals tab, always shows first-run setup when unconfigured).
- **Debugging Cade & errors:**
  - Ledger → **Activity** tab shows every turn, model call, tool call, latency, tokens, and error (`desktop/src/core/trace.ts`).
  - CLI trace: `npm --prefix desktop run trace` (`--full`, `-- --calls`, `-- --log`), with `OPENRETURN_DESKTOP_DATA_DIR` pointing at the sandbox folder. Never pass `--mine` as an agent.
- **Window tests (`e2e`):**
  - `npm --prefix desktop run e2e` drives the real WebView (no model). Add specs under `desktop/tests/e2e/specs/`; inspect saved screenshots in `desktop/.scratch/e2e/`.
  - `npm --prefix desktop run e2e:intake` runs full model-backed intakes (Alex & Madison). **Must use** the `e2e` skill (`.agents/plugins/openreturn/skills/e2e/SKILL.md`).
  - `npm --prefix desktop run pictures` regenerates `static/screenshots/desktop-*.png` (`desktop/tests/e2e/pictures.conf.ts`). Never edit guide screenshots by hand or include real taxpayer data.
- **Covered/minimized window constraint (macOS):** A covered window receives no animation frames and throttled timers (~3/sec). Never rely on `requestAnimationFrame` for background progress (`drawEvenCovered` in `desktop/src/core/coveredWindow.ts`), and keep PDF fills in the worker (`cade/src/fillForms.ts` → `setFormFiller`). Always call `screenshot()` from `desktop/tests/e2e/support/app.ts` so CSS transitions are disabled before capture.
