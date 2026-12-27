# The OpenReturn desktop app

[← Back to the README](../README.md)

![A 2025 return in the desktop app: Cade has read a W-2, and a card asks for the next one](../static/screenshots/desktop-chat.png)

This is OpenReturn: one native app on your own computer, with no servers and no login. It is built with [Tauri v2](https://v2.tauri.app). A small Rust kernel holds the database, the library files and the API keys. The page is React, and it runs the code of [Cade](../cade/README.md), [Canon](../canon/README.md) and the [form engine](../engine/README.md).

**Status:** it runs from a checkout of this repository. There is no installer yet: the blank forms and the reference library are read from the checkout.

## Run it

You need Node.js 24 or later and [Rust](https://rustup.rs). Run the commands from the repository root.

```bash
npm install && npm --prefix desktop install
npm run corpus -- fetch    # the IRS and FTB library, once
npm run desktop
```

`npm run desktop` is a development run: a change to the page, to Cade or to Canon shows at once, and a change to the Rust kernel restarts the app. The [Quickstart](../docs/quickstart.md) has the steps for a first run.

The first screen asks for a model: an Anthropic or OpenAI key, or an Ollama server. The key goes in the system's key store, and only the Rust kernel reads it. Canon's search also uses `embeddinggemma-2` from an Ollama on this computer; without it, search goes by keywords only.

Your returns are in the system's folder for the app's data, on a Mac `~/Library/Application Support/org.openreturn.desktop/` ([the other systems](../docs/quickstart.md#your-data)). Every checkout and worktree opens the same returns. Set `OPENRETURN_DESKTOP_DATA_DIR` to use another folder, for example to try a change on made-up data.

## How it reuses Cade and Canon

`cadeBundle.ts` bundles `cade/src` and `canon/src` for the page and swaps two kinds of module:

| In their own folders | In the desktop app | Where |
| --- | --- | --- |
| Cade's document store and blank forms (Node files) | the kernel | `src/cadeHost/` |
| Canon's library files (`canon/src/db/libsql.ts`) | the same SQL, run by the kernel | `src/canonHost/` |

The local reader in `cade/src/documents/` runs in a Web Worker of the page.

So a change to a tool, a prompt, a judge or a form arrives with no work here. The screens (`src/ui/`), `src/engine/engine.worker.ts` and `src/core/filingStore.ts` are the app's own.

## How a screen is built

The app follows MVVM: Model, view model, view. State goes down to the screen, and actions go up.

| Layer | Folder | Its job |
| --- | --- | --- |
| Model | `src/core/`, `src/engine/`, `src/kernel/` | keeps what is saved, and runs the work that takes time |
| View model | `src/viewModels/` | what one screen shows, and what a person can do on it |
| View | `src/ui/` | draws it |

Work belongs to the Model, not to the screen where it began: you can leave a screen while Cade answers or a form is filled, and the result is there when you come back. Forms & PDFs, Talk to Cade and Deductions are built this way; the other screens follow. [AGENTS.md](../AGENTS.md) has the rules, and lint checks them.

## Screens

| Screen | What it shows |
| --- | --- |
| Home | Your returns, each with its refund or amount owed |
| Documents | Your W-2s, 1099s, last year's return and other files, read once and used in each return |
| Analyze a Return | A filed return of anybody, read and explained; it never changes your own. The model you connected gets its pages once, to read them into tax facts. Your questions then send those facts, with no Social Security number, and never the file |
| Ask the Tax Code | Canon's answers, with the quotes they stand on |
| Reference Library | The IRS and FTB documents with their charts, the law, section by section, and the form graph: which form reads which, and how many lines are verified |
| Summary, Talk to Cade, Deductions, Forms & PDFs, Ledger | One return: its result, its two conversations, its filled forms, and each fact and decision |

**"Read documents on this computer"** in Settings is off by default. With it on, a file you give Cade in a return is read in the window, with nothing fetched, and the model gets its text with a token such as `[SSN-1]` for each private value that was found ([what is not covered](../cade/README.md#what-is-not-covered)). Documents and Analyze a Return use a different reader for a filed return. It needs pictures of the pages or the PDF itself. While the setting is on, both screens refuse to send files. Follow-up questions in Analyze a Return also stop because the stored facts can include names and addresses. Prior-year evaluations also stop. You can still use facts already read from your own documents.

The page builds for Safari 16 and Chrome 115. Reading a file locally needs a newer web view (Safari 18.2 or Chromium 128 generation or later). The app checks for worker support, a 2D offscreen canvas, WebAssembly SIMD and `Promise.try` before accepting a file. This check runs on the page. A worker can still fail to start or lack a feature it needs. In that case the file stays on this computer. You can still type the figures into the chat.

Cade reads up to 40 pages in a file, with a budget of 15 pages of pictures. Send the rest as a separate file. The window checks the size of a JPEG, PNG or WebP before decoding it. A PDF page that asks for too many drawing operations or canvases can be lost on its own. These checks cannot cap the memory a web worker uses.

In the sidebar, the arrow of a return shows or hides its screens, the pencil renames it, and the bin deletes it. A deleted return cannot come back.

## See what Cade did

The **Activity** tab of a return's Ledger shows each turn of Cade: each call of the model and each tool, with its input, its output, the time, the tokens and any error. It is stored in the return's own database and deleted with the return.

The command needs a data folder: the one that `npm run sandbox` prints, in `OPENRETURN_DESKTOP_DATA_DIR`. For your own returns, on your own screen, add `--mine` instead.

```bash
npm --prefix desktop run trace                 # the last 5 turns, with no word of a conversation or an error
npm --prefix desktop run trace -- 1 --full     # the last turn with every input and output
npm --prefix desktop run trace -- --calls      # the last model calls of Canon and the document readers
npm --prefix desktop run trace -- --log        # when an error came that no screen showed; --full says which
```

## Test it

```bash
npm --prefix desktop run typecheck
npm --prefix desktop test                                       # no model, no library file
cargo test --manifest-path desktop/src-tauri/Cargo.toml         # after `npm --prefix desktop run build`
npm --prefix desktop run e2e                                    # drives the real window, no model
```

`npm run sandbox` opens a copy of the app with its own empty data. It runs no test; `e2e`, the intake and the evals then use its window. A change to the page reloads by itself. After a change to the Rust side, `npm run sandbox:restart` builds it and opens a new window with the same model key, so you give the key once. GitHub runs the four commands above on each pull request.

To test the embedded page on a prepared Linux desktop, close the sandbox first and run the following from the repository root without model keys. The test uses a fresh data directory, disables the keychain and answers model requests locally. Only the first build below adds WebdriverIO to the page. The final build restores the ordinary page.

```sh
(
  set -e
  trap 'OPENRETURN_E2E_PACKAGED=0 npm --prefix desktop run build' EXIT
  OPENRETURN_E2E_PACKAGED=1 npm --prefix desktop run build
  cargo build --locked --manifest-path desktop/src-tauri/Cargo.toml --features tauri/custom-protocol
  OPENRETURN_E2E_PACKAGED=1 npm --prefix desktop run e2e -- --spec e2e/specs/readHere.e2e.ts
)
```

`npm --prefix desktop run e2e:intake` takes two made-up taxpayers through a whole intake with a real model, in a sandbox that you started with a model key. It writes `desktop/.scratch/intake/<name>/summary.md`. It costs model calls, so GitHub does not run it.

`npm --prefix desktop run pictures` takes the pictures of the guides again (`static/screenshots/desktop-*.png`), with made-up people. Run it after a change to a screen, and look at each picture before you commit it. The two that show an answer of a model need a sandbox that you started with a key; without one they stay as they are.

The **Evals** tab measures how well the connected model reads documents. It is in a development run only: see [evals](evals/README.md).

[The experiment log](../docs/desktop-experiment-log.md) has the measurements and what we learned.
