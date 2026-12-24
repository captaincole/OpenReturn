# Canon — your tax attorney

[← Back to the README](../README.md)

Canon (`@openreturn/canon`) is OpenReturn's tax attorney. It holds the IRS and FTB reference library, searches it, answers tax-code questions with citations, and grounds each of Cade's decisions in the published text. Canon is written with [Mastra](https://mastra.ai). The [desktop app](../desktop/README.md) runs its search and its workflows in its own window. Coding agents read the library with the `corpus` commands. Canon has no user data and no conversation of its own.

<p align="center">
  <img src="../static/screenshots/desktop-ask.png" alt="Ask the Tax Code in the desktop app: the 2025 HSA limit for self-only coverage, with three quotes from the Form 8889 instructions and Publication 969" width="880">
  <br/><em>Ask the Tax Code: a short answer, and the quotes it stands on.</em>
</p>

## What Canon does

| Tool | What it does |
| --- | --- |
| `searchRefDocs` | Hybrid search over the library: keyword (SQLite FTS5) and local embeddings, merged by rank fusion |
| `citeRefDoc` | The exact text and a readable citation for one block |
| `run_ask` | **Ask The Tax Code**: formulate → retrieve → answer → validate. A "partial" answer names its gaps as searches, and the pipeline searches once more. |
| `run_ground` | **Ground one decision**: (gather → assess risk → rule) × up to `maxIterations` (default 3). The verdict is `accurate`, `inaccurate` or `needs_more_facts`, with citations. |
| `searchLaw` | Hybrid search of the law (the Internal Revenue Code and the Treasury regulations; California's franchise and income tax laws only with `source: "california"` or `jurisdictions: ["CA"]`), a separate and optional library. For a question the instructions do not settle. |
| `readLaw` | The text of one section or subdivision, by citation: `469(g)(1)`, `1.469-5T(a)(1)` for a regulation, `CA 17041(a)` for California |

`searchRefDocs`, `run_ask` and `run_ground` take an optional `jurisdictions` list: `["federal"]`, `["CA"]` or both. A document's jurisdiction comes from its publisher (`canon/src/jurisdiction.ts`: IRS is federal, FTB is California). With no list, every jurisdiction is searched. The result names the jurisdictions searched.

The law takes the same list. Each jurisdiction owns its law sources in the same table: federal is the statute and the regulations, CA is California's code. `searchLaw` with `jurisdictions` searches each source of the jurisdictions on, and the hits take turns (statute, regulations, california). With `source`, it searches one source; a source outside the list is an input error. With neither, it searches the federal law only. The statute round of `run_ask` and `run_ground` searches the statute of each jurisdiction on, never the regulations: the Internal Revenue Code for federal, California's code for CA, both with no list (federal first, in the round's usual number of hits).

The law is optional, and each jurisdiction has its own file in `canon/.data/law/` (`LAW_DB_DIR`): `federal.db` and `ca.db`. `npm run corpus -- law fetch` installs them (`--jurisdiction CA` installs one). A jurisdiction whose file is missing is not searched: `searchLaw` names it in `missing`, and answers `installed: false` when no file it needs is installed.

Both workflows answer `{ result: … }`, the run result (`status: ok | failed`) validated against the schema. Both are stateless: the caller keeps the threads, the decisions and the verdicts. Each judge is one model call with its schema as the response format, and no tools. Code checks every citation: a quote that is not word for word in a retrieved block is dropped.

## The library

`canon/.data/corpus.db` is the library: more than 500 IRS and FTB documents, form instructions and publications, with their text, sections, citable blocks, embeddings and the source file of each. The Reference Library in the app lists them all:

<p align="center">
  <img src="../static/screenshots/desktop-library.png" alt="The Reference Library in the desktop app: the IRS and FTB documents, with tabs for the federal and the California law" width="880">
</p>

It also opens the law, section by section, from a quote or from its table of contents:

<p align="center">
  <img src="../static/screenshots/desktop-law.png" alt="The law reader in the desktop app: section 469(g)(1) of the Internal Revenue Code, highlighted in its section" width="880">
</p>

```
sources/**/*.meta.json  →  fetch the source file (PDF, or a cleaned FTB web page)
                        →  parse into sections and blocks (stable ids)
                        →  contextualize each block (Haiku, ~$0.50 per document)
                        →  store in corpus.db
                        →  embed each block (EmbeddingGemma 2 via Ollama, local and free)
```

You do not have to build it: `npm run corpus -- fetch` downloads the prebuilt release. Block ids are stable citations, for example `irs-1040-inst-2025::sec::single::b01`.

## Run it

From the repo root:

```bash
npm run desktop            # the desktop app, with Canon in it
npm run corpus             # the corpus CLI; no arguments lists its commands
npm run dev:canon          # for development: Canon as a server, with Mastra Studio at http://localhost:4112
```

As a server, Canon serves the tools above over MCP, at `http://localhost:4112/api/mcp/canon/mcp`. Its only client is Cade as a server (`cade/src/mastra/canon/client.ts`).

## The corpus CLI

| Command | What it does |
| --- | --- |
| `npm run corpus -- fetch` | Install the prebuilt `corpus.db` (sha256-checked) |
| `npm run corpus -- status` | Compare the sidecars in `sources/` with `corpus.db` |
| `npm run corpus -- sync` | Ingest new or changed documents (skips the rest by sha256) |
| `npm run corpus -- add-html <url> --dir …` | Fetch and clean an FTB web page into `sources/` |
| `npm run corpus -- search "query"` | Search as Canon does, and print each passage whole (`--mode fts`, `vector` or `hybrid`; `--jurisdiction CA` or `federal,CA`) |
| `npm run corpus -- cite <blockId> …` | Print the exact text of blocks, to quote it or to check a quote |
| `npm run corpus -- outline <docId>` | List a document's sections with first page and size |
| `npm run corpus -- read <blockId>` | Print a search hit's whole section with block ids (or `<docId> <section> [--through <section>]`) |
| `npm run corpus -- reembed [--all]` | Embed the blocks again, for example after a model change |
| `npm run corpus -- check` | Row counts and embedding coverage |

## Test it

| Command (repo root) | What it checks |
| --- | --- |
| `npm -w canon run test:unit` | Search, parsing, citations and the review loop. No model |
| `npm --prefix desktop run e2e` | The library, the law reader and the charts in the real window |
| `npm --prefix desktop run e2e:intake` | One real question, and Canon's review of each decision, with a real model |

## Configuration

These settings are for Canon as a server, and for the corpus CLI. The desktop app has its own Settings screen instead.

`canon/.env.development` is written on the first run. `.env.example` lists every setting.

| Setting | What it does |
| --- | --- |
| `JUDGE_MODEL` | **Required.** The judges' model, as `provider/model` |
| `ANTHROPIC_API_KEY` | For Anthropic models (and for `corpus sync`) |
| `JUDGE_MODEL_URL` | An OpenAI-compatible server for the judges |
| `EMBEDDINGS_MODEL`, `EMBEDDINGS_MODEL_URL` | The local embedding model (default `ollama/embeddinggemma-2`) |
| `CORPUS_DB_PATH`, `MASTRA_DB_PATH` | The library and Canon's run history |
| `CANON_API_TOKEN` | Gates the port when it is reachable beyond localhost |

## Inside

```
canon/
├── src/db/                     corpus schema, store, hybrid search (corpusSearch.ts)
├── src/refdocs/                the ingest pipeline: parse, contextualize, embed; html/ for FTB pages
├── src/mastra/
│   ├── mcp.ts                  the MCP server
│   ├── workflows/ask/          Ask The Tax Code
│   ├── workflows/ground/       grounding: the judges, their prompts and schemas
│   └── server/routes/          the reference-library routes
├── scripts/corpus/             the corpus CLI
├── seed/corpus.manifest.json   the prebuilt corpus release
└── tests/unit/                 search, parsing, Ask validation, the ground loop, the boundary
```

## Boundaries

`tests/unit/boundary.test.ts` fails if anything under `src/` or `scripts/` imports Cade's code, `app.db`, the form engine or agent memory. The desktop app bundles this code and runs it in its page.
