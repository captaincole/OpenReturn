# Desktop app: experiment log

This is the history of how OpenReturn became a desktop app. To run the app, read the [Quickstart](quickstart.md).

An engineering log of findings, measurements, gotchas, and working proofs from turning OpenReturn into a **cross-platform, non-Electron, no-C++, Mastra-free, single-user native desktop app** using **Tauri v2 (Rust kernel) + Customizable TS App/Agent Layer + Protected `@openreturn/engine` (Pure TS in an isolated Web Worker)**.

---

> The architecture and the measurements below are from the first version (2026-12-12). `desktop/README.md` describes the app as it is now, and the later findings say what changed.

## Architecture Proven

```
┌────────────────────────────────────────────────────────────────────┐
│  Layer 3: Customizable App & Agent Layer  (Vite + React 19 + TS)   │
│  • desktop/src/ui/   — Native 3-pane desktop UI (Light/Dark/Sys,   │
│                        ⌘1-7 shortcuts, ⌘I Inspector, ⌘K Palette)   │
│  • desktop/src/core/ — Mastra-free Cade CPA + Deductions loops,    │
│                        11 lazy ingest tools + 8 skills, Canon Ask  │
│                        & Grounding Review audit trail, single-user │
│                        FilingStore (zero auth), WebView PDF→PNG    │
├────────────────────────────────────────────────────────────────────┤
│  Layer 1: Protected Tax Core  (@openreturn/engine, Untouched TS)   │
│  • desktop/src/engine/engine.worker.ts — isolated Web Worker       │
│  • Evaluates all forms + real deductionsView + fills official PDFs │
│  • Zero DB, zero FS, zero network; zero-copy Uint8Array transfer   │
├────────────────────────────────────────────────────────────────────┤
│  Layer 2: Native Desktop Kernel  (Tauri v2 / Rust — Zero C++)      │
│  • desktop/src-tauri/src/db.rs        — Unified single-user app.db │
│  • desktop/src-tauri/src/corpus.rs    — FTS5 + F32_BLOB cosine +   │
│                                         516-doc Library & PDF blob │
│  • desktop/src-tauri/src/keychain.rs  — OS Keychain API keys       │
│  • desktop/src-tauri/src/llm_proxy.rs — rustls streaming SSE proxy │
│  • desktop/src-tauri/src/assets.rs    — Blank PDFs + OS Save-As    │
└────────────────────────────────────────────────────────────────────┘
```

---

## Headline Measurements (Full Desktop Build)

| Metric                                                         | Measured Result                                                                                                                          | Notes                                                                                                                                                                                                       |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Final `.app` bundle size**                                   | **18.01 MiB** (`OpenReturn.app`)                                                                                                         | Includes the **full** native 3-pane desktop app, entire untouched `@openreturn/engine` + `deductionsView`, `pdfjs-dist`, Rust SQLite+FTS5+vector+library kernel, `rustls`, OS Keychain, and native dialogs. |
| **Dynamic library audit (`otool -L`)**                         | **Zero `libc++`, zero OpenSSL, zero third-party dylibs**                                                                                 | Links strictly against native OS frameworks (`WebKit`, `Security`, `AppKit`, `Foundation`, `libSystem`, `libobjc`).                                                                                         |
| **Main UI JS bundle**                                          | **449.68 kB** (`129.27 kB` gzip)                                                                                                         | Instant window open; heavy tax engine runs off the main thread in its own Web Worker.                                                                                                                       |
| **Engine Worker bundle**                                       | **17.75 MB** uncompressed                                                                                                                | All static form `catalog.json` + tax tables + H10 FX rates + `deductionsView`; Brotli-compressed inside the 18.01 MiB binary.                                                                               |
| **Protected Engine Worker (`alex` 2025)**                      | Exact golden match (`$79,000` wages, `$585` fed refund, `$3` CA owed) + 0-warning Form 1040 (333 KB) & CA 540 (310 KB) PDFs              | Untouched `engine/` source; `cade/src/mastra/deductions/state.ts` imported cleanly into the Worker with zero Mastra deps.                                                                                   |
| **Real 501 MB `corpus.db` hybrid search (Rust `--release`)**   | **311.9 ms warm / 456.9 ms under load** (FTS5: **20.5–22.7 ms**, Brute-force 768-dim cosine over **32,067 vectors**: **290.8–433.6 ms**) | Exact `0.000000` cosine self-distance against libSQL's `F32_BLOB(768)` column using standard bundled C SQLite (`rusqlite`).                                                                                 |
| **Native Rust Library Browser (`corpus.db`)**                  | **516 IRS/FTB docs**, TOC sections, passage blocks, and **embedded 4.16 MB source PDFs** served straight from SQLite                     | Zero HTTP server required to view IRS/FTB instructions and publications in-app.                                                                                                                             |
| **Real Law DBs (`law/federal.db` 906 MB & `law/ca.db` 57 MB)** | CA Law FTS5: **34.7–48.5 ms** · Federal Law FTS5: **584–895 ms**                                                                         | Exact Treasury Reg & CA Revenue & Taxation Code matches.                                                                                                                                                    |
| **Automated verification**                                     | **5/5 Vitest**, **5/5 Rust `--release` tests**, **0 `tsc` errors**                                                                       | Covers Engine Worker, lazy `load_skill`/`load_tool`, working memory in `app.db`, Canon Ask citation validation, Canon Ground Decision audit trail, and real DB proofs.                                      |

---

## Key Engineering Findings & Gotchas

### Finding 1 — Stripping Auth simplified the entire stack dramatically

Removing multi-user auth (`/setup`, `/login`, `/notice`, `users`, `local_logins`, `filing_members`, Cloudflare Access, Next.js API proxies, session cookies) collapsed:

- **3 running servers** (`:3000`, `:4111`, `:4112`) → **1 native binary**.
- **3 SQLite files for user state** (`cade/app.db`, `cade/mastra.db`, `canon/mastra.db`) → **1 single-user `app.db`** with a one-click `Export app.db Backup…` dialog in Settings.
- **`.env` files** → **OS Keychain** (`macOS Keychain`, `Windows Credential Manager`, `Linux Secret Service`) with secrets injected inside Rust's `reqwest` proxy so API keys never enter WebView JavaScript memory.

### Finding 2 — `@openreturn/engine` + `cade/deductions` are 99.9% browser/Web-Worker portable

- Only 2 tiny Node-isms existed in `engine/src/`: a top-level `import { promises as fs } from "node:fs"` in `catalog.ts` (for offline fixture helpers) and `Buffer.from(...)` around `@cantoo/pdf-lib`'s `Uint8Array`. Shimmed via `nodeFsStub.ts` + `BrowserBuffer extends Uint8Array` without modifying `engine/`.
- `cade/src/mastra/deductions/*` (`deductionsView`, `deductionsFlow`, `lifeQuestions`, `closing`, `openDoor`) turned out to be **100% pure TypeScript** depending only on `@openreturn/engine` — it dropped straight into `engine.worker.ts` with zero changes.

### Finding 3 — Standard C SQLite (`rusqlite`) reads libSQL's `corpus.db` + `F32_BLOB(768)` natively

- No libSQL runtime or C++ vector extension is required on desktop: `rusqlite` (`features = ["bundled"]`) opens `corpus.db` (501 MB), `law/federal.db` (906 MB), and `law/ca.db` (57 MB) directly, runs FTS5 `bm25`, computes exact cosine similarity over the 768×`f32` little-endian BLOBs in ~290 ms, and streams embedded original PDF blobs from `ref_document_files` directly to the WebView.
- **Worktree resolution:** `resolve_data_paths()` walks ancestor directories to find `canon/.data/corpus.db` and `canon/.data/law/` so git worktrees automatically reuse the main repo's 1.5 GB reference libraries without copying them.

### Finding 4 — Native Desktop UI vs Web UI

Replacing the dark web-dashboard prototype with native desktop chrome (adaptive Light default + Graphite Dark + System theme, `224px` source-list sidebar, `h-11` draggable toolbar, collapsible `⌘I` context-sensitive right Inspector, `h-6` bottom status bar, `⌘K` Command Palette, `⌘1`–`⌘7` keyboard navigation, hairline tables with `tabular-nums`, and native OS Save-As dialogs) kept the main JS bundle lean (`129 kB` gzip) while making every OpenReturn capability feel cohesive and desktop-native.

### Finding 5 — Replacing Mastra & `@napi-rs/canvas` (Zero C++)

- Mastra's entire runtime footprint (`Agent`, `ToolSearchProcessor`, `createSkill`, `Memory`, `judge`, `ask`, `ground`) replaced with ~850 LOC of clean, LLM-customizable TypeScript under `desktop/src/core/`.
- `@napi-rs/canvas` (Skia C++) replaced by WebView `pdfjs-dist` + HTML `<canvas>` in `desktop/src/core/pdfRasterizer.ts` (used automatically when attaching PDFs for OpenAI/Ollama models; Anthropic gets native PDF document blocks).

### Finding 6 — What a merge from `main` brings, and what it does not

Cade's tools, skills, instructions, database code and the engine are imported, so a change there arrives with the merge. The screens, `engine.worker.ts` and `filingStore.ts` are the desktop's own. (Until 2026-12-24 a second, web app lived in `web/`, and each change there needed a port by hand. It is deleted.) The desktop also deletes facts, which Cade's tools never do, so a rule that reads the newest write must read `desktop_fact_deletions` too (`core/draftStatus.ts`).

### Finding 7 — Canon runs in the page, unchanged

The first version had its own short copy of Canon (`core/canon.ts`) and its own search in Rust. Both had drifted: the copy had no risk step, no statute round and other verdict names, and no caller sent the search a vector, so it was keyword search. Now the page runs `canon/src` itself. What it took:

- **Two SQL functions.** Canon's vector query calls libSQL's `vector32` and `vector_distance_cos`. Registered in `rusqlite`, they let the same SQL run. A scan of 32,000 vectors takes about 50 ms in a release build with the file in memory, and about 1 s when it is not.
- **Claude's native output format for the judges** (`canonHost/judgeCall.ts`), with a Zod schema turned into what the API takes: `anyOf` for `oneOf`, no value limits.
- **Two Node globals** (`shims/nodeGlobals.ts`). A WebView has no `process` and no `Buffer`, so `record-ai-decision` wrote its row and then failed, and `generate-tax-documents` made no form. Tests in Node cannot see this kind of error: the window tests are for it.

---

## How to Run the Full Desktop App

Run all commands from the repository root:

```bash
# 1. Launch the built standalone macOS desktop app (18.01 MiB)
open desktop/src-tauri/target/release/bundle/macos/OpenReturn.app

# 2. Or run in dev mode with instant Vite HMR (great for customizing UI/skills with an LLM)
npm --prefix desktop run tauri:dev

# 3. Run the TypeScript tests and typecheck
npm --prefix desktop test
npm --prefix desktop run typecheck

# 4. Run Rust native kernel tests against real corpus.db & law/*.db (5/5)
cargo test --release --offline --manifest-path desktop/src-tauri/Cargo.toml -- --nocapture

# 5. Rebuild the production .app bundle after edits
npm --prefix desktop run tauri -- build --bundles app
```
