# OpenReturn desktop

![A 2025 return in the desktop app: Cade has read a W-2, and a card asks for the next one](../static/screenshots/desktop-chat.png)

OpenReturn as one native app for one person: no servers, no login. It is built with [Tauri v2](https://v2.tauri.app). A small Rust kernel holds the database, the library files and the API keys. The page is React, and it runs the same Cade, Canon and form engine as the web app.

**Status:** it runs from a checkout of this repository. There is no installer yet: the blank forms and the reference library are read from the checkout.

## Run it

You need Node.js 24 or later and [Rust](https://rustup.rs). Run the commands from the repository root.

```bash
npm ci && npm --prefix desktop ci
npm run corpus -- fetch                 # the IRS and FTB library, once
npm --prefix desktop run tauri:dev
```

The first screen asks for a model: an Anthropic or OpenAI key, or an Ollama server. The key goes in the system's key store, and only the Rust kernel reads it. Canon's search also uses `embeddinggemma-2` from an Ollama on this computer; without it, search goes by keywords only.

Your data is in `desktop/.data/`. Set `OPENRETURN_DESKTOP_DATA_DIR` to use another folder.

## How it reuses Cade and Canon

`cadeBundle.ts` bundles `cade/src/mastra` and `canon/src` for the page and swaps three kinds of module:

| In the web app | In the desktop | Where |
| --- | --- | --- |
| Mastra's agent, tool, skill and workflow modules | small stand-ins | `src/shims/mastra/` |
| Cade's document store and MCP client to Canon | the kernel, and a direct call | `src/cadeHost/` |
| Canon's library files (`canon/src/db/libsql.ts`) | the same SQL, run by the kernel | `src/canonHost/` |

So a change to a tool, a prompt, a judge or a form arrives with no work here. The screens (`src/ui/`), `src/engine/engine.worker.ts` and `src/core/filingStore.ts` are the desktop's own: a change to what the web app shows needs its own change here.

## Test it

```bash
npm --prefix desktop run typecheck
npm --prefix desktop test                                       # no model, no library file
cargo test --manifest-path desktop/src-tauri/Cargo.toml         # after `npm --prefix desktop run build`
npm --prefix desktop run e2e                                    # drives the real window, no model
```

`npm --prefix desktop run e2e:app` leaves one test window open, so later `e2e` runs use it. GitHub runs all four on each pull request. [The experiment log](../docs/desktop-experiment-log.md) has the measurements and what we learned.
