# Evals

[← Back to the desktop app](../README.md)

An eval measures how well a model reads documents, through the desktop app's own code: its window, its turn loop, its model client and Cade's tools. It costs model calls, so nobody runs it by accident: no test and no GitHub job starts it.

## Ingest

Cade gets one document of a made-up taxpayer (a W-2, a 1099) and records what is on it. The score is the share of the document's values that he records correctly. The [report](../../docs/evals/ingest.md) has the last full run.

```bash
# In one terminal: a test window with a model key. Its data is empty and apart from your returns.
op run --env-file=desktop/.env.op -- npm --prefix desktop run e2e:app

# In another terminal:
npm run eval:ingest                                       # Haiku, one document of each type
npm run eval:ingest -- --doc=alex                         # only documents with "alex" in the name
npm run eval:ingest -- --full                             # every document, twice; rewrites the report
npm run eval:ingest -- ollama/gemma4:31b --runs=3         # a local model, three times
```

A local model runs on an Ollama server: set `EVAL_PC_OLLAMA_URL` (`http://<host>:11434/v1`). Each run writes `desktop/.scratch/evals/ingest/<time>/results.json`.

| File | What it does |
| --- | --- |
| `ingest/run.ts` | The command: reads the options, checks that a window is open |
| `ingest/ingest.eval.ts` | Sends each document to the window and scores what comes back |
| `ingest/inPage.ts` | Runs in the window: a new return, one turn of Cade, the facts he wrote |
| `ingest/cases.ts` | The documents, and the values they hold (from the engine's scenarios) |
| `ingest/score.ts`, `lib/compare.ts` | Pairs the facts and compares each value |
| `ingest/report.ts` | Writes the report |

A new document is one row of `cases.ts`. Labels, cases and prompts change only with a person who checks them.

## Prior-year return

`npm run eval:prior-year` checks Cade's reader for a filed return. It still runs outside the app (`cade/evals/prior-year`), and moves here when the app gets that reader.
