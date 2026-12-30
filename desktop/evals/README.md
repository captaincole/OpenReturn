# Evals

[← Back to the desktop app](../README.md)

An eval measures how well a model reads documents, through the desktop app's own code: its turn loop, its model client and Cade's tools. The taxpayers are made up or public. A run costs model calls, so no test and no GitHub job starts one.

| Eval | What the score is |
| --- | --- |
| **Reading documents** | Cade gets a W-2, a 1099 or another form, and records what is on it. The share of the document's values that are right. The [report](../../docs/evals/ingest.md) has the last full run. |
| **Reading a filed return** | The app gets last year's return and records its lines. The share of the checked lines that are right, with the amounts that the engine carries into the next year. |

## In the app

![The Evals tab after a run of 23 documents](../../static/screenshots/desktop-evals.png)

Open **Evals** in the sidebar. Each eval has a card for every model with a result, the best first. A card shows the model's last score with its date: yours, or one that the project committed. Open a card to see each document and each wrong value next to the right one. To run it yourself, choose one of the models that you connected in Settings and press Start. The run goes on while you use another screen.

The tab is there in a development run only (`npm run desktop`, `npm run sandbox`), because the documents are in the repository. The returns that a run makes are hidden and deleted.

## From a terminal

For a coding agent, for other models, and for the report. The commands drive the same page, in the sandbox: a copy of the app with a model key and its own empty data.

```bash
# In one terminal:
op run --env-file=desktop/.env.op -- npm run sandbox

# In another terminal:
npm run eval:ingest                                       # Haiku, one document of each type
npm run eval:ingest -- --only=alex                        # only documents with "alex" in the name
npm run eval:ingest -- --full                             # every document, twice; rewrites the report
npm run eval:ingest -- ollama/gemma4:31b --runs=3         # a local model, three times
npm run eval:prior-year                                   # Haiku, two short returns
npm run eval:prior-year -- --full --runs=1                # every return that is on this computer, once
npm run eval:ingest -- --full --publish                   # also puts the result in published/runs.json, for the app to show
```

A local model runs on an Ollama server: set `EVAL_PC_OLLAMA_URL` (`http://<host>:11434/v1`). Each run writes `desktop/.scratch/evals/<eval>/<time>/results.json`.

Two of the filed returns are published by the State of California as scans. They are not in the repository: `prior-year/fixtures/` names each source, and the file goes in `.scratch/prior-year-fixtures/`. A return that is not there is left out.

## The code

| File | What it does |
| --- | --- |
| `runs.ts`, `types.ts` | The list of the evals, a run, and the runs that are kept: in `evals.db`, next to the database of the returns and never in its backup |
| `published/` | The last results that the project committed, one for each eval, model and scope. A person reads a result before it is committed |
| `ingest/definition.ts`, `prior-year/definition.ts` | One eval: its words on the screen, its documents, and how it reads one |
| `ingest/readDocument.ts` | A hidden return, one turn of Cade, the facts he wrote |
| `ingest/cases.ts`, `prior-year/cases.ts` | The documents, and the values they hold |
| `ingest/score.ts`, `prior-year/score.ts`, `lib/compare.ts` | The comparison |
| `cli/`, `ingest/report.ts` | The commands and the report |
| `../src/ui/EvalsView.tsx`, `../src/ui/evals/`, `../evalFiles.ts` | The screen, and the dev server's route for the documents |

A new document is one row of `cases.ts`. A new eval is one definition in the list of `runs.ts`. Labels, cases and prompts change only with a person who checks them.
