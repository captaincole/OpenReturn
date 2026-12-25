# Cade — your AI CPA

[← Back to the README](../README.md)

Cade (`@openreturn/cade`) is OpenReturn's conversational agent. It interviews you, reads your tax documents, and turns both into **tax facts** and **decisions**. The form engine computes your return from them, and Cade asks for what the engine still needs. Cade is written with [Mastra](https://mastra.ai). The [desktop app](../desktop/README.md) runs this code in its own window.

<p align="center">
  <img src="../static/screenshots/desktop-chat.png" alt="A 2025 return in the desktop app: Cade has read a W-2 and lists its amounts; a card asks for the next W-2; on the right, the live tax picture and Cade's plan" width="880">
  <br/><em>Talk to Cade: the conversation, next to the live numbers and Cade's plan.</em>
</p>

## What Cade does

- **Interviews you**, one step at a time. The form engine decides what to ask next; Cade does not guess the scope.
- **Reads your documents.** W-2s, 1099s and photos of them go to the model directly. Structured ingest tools (`ingest-w2-structured`, `ingest-1099-b`, `ingest-1098`, `ingest-1098-e`, `ingest-w2g`, `ingest-1099-k`, `ingest-1099-nec`, `ingest-1095-a`, …) store each value. A sole-proprietor business has no document: `record-business` stores the user's answers for Schedule C, Form 8829 and Form 4562, `record-rental` stores each rental or royalty property for Schedule E, Form 8582 and Form 4562, and `record-dependent` stores each dependent for the 1040, Schedule 8812 and FTB 3532. The rules for each document type and topic are skills (`src/mastra/skills/`): Cade's prompt lists them in one line each, and he loads a skill's rules and its tools when that document or topic comes up.
- **Records tax facts**, each with a citation: a document, a statement line, or "you told me, on this date". An unknown becomes an open question, never a guess. A rough amount ("about $12,000") is an assumption (`record-assumptions`): it serves comparisons, and Cade follows up until a fact replaces it.
- **Makes decisions** where the facts leave a judgment call, such as filing status or California residency. Each decision has a rationale, its supporting facts, a confidence and what could make it wrong.
- **Has each decision grounded.** `record-ai-decision` returns at once, and the review-decision workflow sends the decision to Canon's `ground` workflow: directly in the desktop app, over MCP on a server. The verdict and citations come back to the database, and the return's Ledger shows them.
- **Settles deductions in a second conversation.** Each filing has a deductions thread, where the `cadeDeductions` agent finds out whether you itemize or take the standard deduction on each return. The engine derives each step. Cade also asks what else you paid, and records each answer as it counts: here, in a different place, not at all, or a question for the CPA. The app shows it on the Deductions screen of a return, next to the comparison.
- **Generates the forms.** `generate-tax-documents` runs the form engine and writes the filled PDFs and a JSON of every line. It refuses while any input is pending, an assumption included.
- **Answers tax-code questions** through Canon. The `askTurn` workflow keeps your threads in `app.db` and asks Canon's `ask` workflow for each answer.

<p align="center">
  <img src="../static/screenshots/desktop-deductions.png" alt="The Deductions screen: Cade's yes or no questions, each with a Yes and a No button, under the comparison of the standard and the itemized deduction" width="880">
  <br/><em>Deductions: the second conversation of a return, with answers to tap.</em>
</p>

## Run it

From the repo root:

```bash
npm run desktop      # the desktop app, with Cade in it
npm run dev          # Cade as a server, with Mastra Studio at http://localhost:4111; needs a user in cade/.data/app.db
```

As a server, Cade needs Canon (`npm run dev:canon`) to ground decisions and answer questions. When Canon is down, Cade still works: a decision waits as `review_unreached`, and the next decision retries it.

## Configuration

These settings are for Cade as a server, in development. The desktop app has its own Settings screen instead.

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
| `AGENT_API_TOKEN` | Gates the port when it is reachable beyond localhost. With it, Cade believes the caller's `x-openreturn-user-id` header |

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
├── evals/prior-year/ the prior-year eval: reads a filed return and checks its lines (`npm run eval:prior-year`)
└── tests/            unit and integration tests (tests/README.md)
```

A server's data stays in `cade/.data/` (the desktop app keeps its own outside the code): `app.db` (facts, decisions, filings), `mastra.db` (conversation memory) and `documents/`.

## Test it

| Command (repo root) | What it checks |
| --- | --- |
| `npm run test:unit`, `npm run test:integration` | Cade's code, with the engine's and Canon's. No model |
| `npm --prefix desktop test` | Cade's tools as the desktop app runs them. No model |
| `npm --prefix desktop run e2e` | The real window. No model |
| `npm --prefix desktop run e2e:intake` | Two whole intakes with a real model. Run it after a change to a tool, a skill or a prompt |
| `npm run eval:ingest` | How well a model reads documents, in the app's window ([desktop/evals](../desktop/evals/README.md)) |
| `npm run eval:prior-year` | How well Cade's reader reads a filed return |

## Scripts

| Command (repo root) | What it does |
| --- | --- |
| `npm run doctor` | For Cade as a server: checks the machine, the configuration, the data files and the local model servers |
| `npm run smoke:review` | Three grounding reviews end to end, on a temporary database (needs Canon) |
| `npm run reset` | Deletes the data of Cade as a server; the desktop app's returns and the reference library stay |

## Boundaries

- Cade never imports Canon's code: it reaches Canon over MCP, or through the two calls that the desktop app gives it. `tests/unit/boundary.test.ts` fails if Cade imports Canon's code or opens `corpus.db`.
- Cade uses the form engine only through `@openreturn/engine`'s exports.
