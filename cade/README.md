# Cade — your AI CPA

[← Back to the README](../README.md)

Cade (`@openreturn/cade`) is OpenReturn's conversational agent. It interviews you, reads your tax documents, and turns both into **tax facts** and **decisions**. The form engine computes your return from them, and Cade asks for what the engine still needs. Cade is written with [Mastra](https://mastra.ai). The [desktop app](../desktop/README.md) runs this code in its own window. As a server (port 4111), Cade works for the [web app](../web/README.md) and for development in Mastra Studio.

<p align="center">
  <img src="../static/screenshots/studio-cade.png" alt="Cade in Mastra Studio: the 2025 return thread, with Cade's summary of the drafted return and links to Form 1040, Schedule CA (540) and Form 540, and on the right Cade's tools: get-case-state, ingest-w2-structured, the 1099 ingest tools and record-tax-facts" width="880">
  <br/><em>Cade in Mastra Studio (http://localhost:4111): its threads, its tools and every trace.</em>
</p>

## What Cade does

- **Interviews you**, one step at a time. The form engine decides what to ask next; Cade does not guess the scope.
- **Reads your documents.** W-2s, 1099s and photos of them go to the model directly. Structured ingest tools (`ingest-w2-structured`, `ingest-1099-b`, `ingest-1098`, `ingest-1098-e`, `ingest-w2g`, `ingest-1099-k`, `ingest-1099-nec`, `ingest-1095-a`, …) store each value. A sole-proprietor business has no document: `record-business` stores the user's answers for Schedule C, Form 8829 and Form 4562, `record-rental` stores each rental or royalty property for Schedule E, Form 8582 and Form 4562, and `record-dependent` stores each dependent for the 1040, Schedule 8812 and FTB 3532. The rules for each document type and topic are skills (`src/mastra/skills/`): Cade's prompt lists them in one line each, and he loads a skill's rules and its tools when that document or topic comes up.
- **Records tax facts**, each with a citation: a document, a statement line, or "you told me, on this date". An unknown becomes an open question, never a guess. A rough amount ("about $12,000") is an assumption (`record-assumptions`): it serves comparisons, and Cade follows up until a fact replaces it.
- **Makes decisions** where the facts leave a judgment call, such as filing status or California residency. Each decision has a rationale, its supporting facts, a confidence and what could make it wrong.
- **Has each decision grounded.** `record-ai-decision` returns at once, and the review-decision workflow sends the decision to Canon's `ground` workflow: directly in the desktop app, over MCP on a server. The verdict and citations come back to `app.db`.
- **Settles deductions in a second conversation.** Each filing has a deductions thread, where the `cadeDeductions` agent finds out whether you itemize or take the standard deduction on each return. The engine derives each step. Cade also asks what else you paid, and records each answer as it counts: here, in a different place, not at all, or a question for the CPA. The app shows it on the Deductions screen of a return, next to the comparison. The web app also has answers to tap.
- **Generates the forms.** `generate-tax-documents` runs the form engine and writes the filled PDFs and a JSON of every line. It refuses while any input is pending, an assumption included.
- **Answers tax-code questions** through Canon. The `askTurn` workflow keeps your threads in `app.db` and asks Canon's `ask` workflow for each answer.

In the desktop app, Cade's conversation sits next to the live numbers and Cade's plan:

<p align="center">
  <img src="../static/screenshots/desktop-chat.png" alt="A 2025 return in the desktop app: Cade has read a W-2 and lists its amounts; a card asks for the next W-2" width="880">
</p>

## Run it

From the repo root:

```bash
npm run desktop      # the desktop app, with Cade in it
npm run dev:all      # the server version: Canon + Cade + the web app
npm run dev          # Cade only, with Mastra Studio at http://localhost:4111
```

As a server, Cade needs Canon (`npm run dev:canon`) to ground decisions and answer questions. When Canon is down, Cade still works: a decision waits as `review_unreached`, and the next decision retries it.

## Configuration

These settings are for Cade as a server. The desktop app has its own Settings screen instead.

`cade/.env.development` is written on the first run. `.env.example` lists every setting, and a gitignored `.env` overrides it.

| Setting | What it does |
| --- | --- |
| `CADE_MODEL` | **Required.** The model, as `provider/model`. It must read images and call tools. |
| `ANTHROPIC_API_KEY` | For Anthropic models |
| `CADE_MODEL_URL` | An OpenAI-compatible server (Ollama, LM Studio, vLLM) for the model |
| `CANON_URL` | Where Canon is (default `http://127.0.0.1:4112`) |
| `CANON_TIMEOUT_MS` | The cap on one call to Canon (default 5 minutes) |
| `DECISION_REVIEW` | `off` skips grounding; the verdict stays `pending` |
| `APP_DB_PATH`, `MASTRA_DB_PATH`, `DOCUMENTS_PATH` | Your data files |
| `AGENT_API_TOKEN` | Gates the port when it is reachable beyond localhost. With it, Cade believes the web app's `x-openreturn-user-id` header; an instance with more than one user needs it |

## Inside

```
cade/
├── src/mastra/
│   ├── agents/       Cade: instructions, working memory, PDF-to-image for models without PDF input; cadeDeductions for the deductions thread
│   ├── deductions/   the deductions conversation: its steps (flow.ts), life questions, open door, closing, and the state that get-deductions and /app/state read (state.ts)
│   ├── skills/       the rules for each document type and topic, loaded when one comes up
│   ├── tools/        core/ (facts, assumptions, decisions, case state, generate-tax-documents), ingest/ (document readers), entities/ (record-business, record-rental, …), deductions/
│   ├── workflows/    reviewDecision (grounding through Canon), askTurn (Ask The Tax Code threads)
│   ├── canon/        client.ts: the MCP client, Cade's only path to Canon
│   ├── db/           app.db: facts, assumptions, decisions, filings, Ask threads, review runs; the document store
│   ├── server/       /app routes, the user middleware, storage, the console logger
│   ├── threads.ts    the two thread ids of a filing (the return, its deductions)
│   └── loadScenario.ts   the one place app.db meets the form engine
├── scripts/          doctor, smokeReview, inspectLastReview, syncSources
├── evals/ingest/     the document-ingest eval (report in docs/evals/ingest.md)
├── evals/deductions/ the deductions eval: expenses named at the open door (report in docs/evals/deductions.md)
├── evals/lite/       `npm run evals:lite`: one run of the lite cases of all four evals
└── tests/            unit and integration tests (tests/README.md)
```

A server's data stays in `cade/.data/` (the desktop app keeps its own in `desktop/.data/`): `app.db` (facts, decisions, filings), `mastra.db` (conversation memory) and `documents/`.

## Scripts

| Command (repo root) | What it does |
| --- | --- |
| `npm run doctor` | Checks the machine, the configuration, the data files and the local model servers |
| `npm run smoke:review` | Three grounding reviews end to end, on a temporary database (needs Canon) |
| `npm run reset` | Deletes your data (and Canon's run history); keeps the reference library |
| `npm run test:unit`, `npm run test:integration` | The tests, with the engine's and Canon's; `test:unit` also runs the web app's |

## Boundaries

- Cade never imports Canon's code: it reaches Canon over MCP, or through the two calls that the desktop app gives it. `tests/unit/boundary.test.ts` fails if Cade imports Canon's code or opens `corpus.db`.
- Cade uses the form engine only through `@openreturn/engine`'s exports.
- On a server, the browser never calls Cade directly. The web app's session-checked `/api/agent` proxy forwards only the routes on its list (`web/lib/proxyRoutes.ts`).
