# Cade — your AI CPA

[← Back to the README](../README.md)

Cade (`@openreturn/cade`) is OpenReturn's conversational agent. It interviews you, reads your tax documents, and turns both into **tax facts** and **decisions**. The form engine computes your return from them, and Cade asks for what the engine still needs. Cade is a [Mastra](https://mastra.ai) project on port 4111.

<p align="center">
  <img src="../static/screenshots/studio-cade.png" alt="Cade in Mastra Studio: the 2025 return thread, with Cade's summary of the drafted return and links to Form 1040, Schedule CA (540) and Form 540, and on the right Cade's tools: get-case-state, ingest-w2-structured, the 1099 ingest tools and record-tax-facts" width="880">
  <br/><em>Cade in Mastra Studio (http://localhost:4111): its threads, its tools and every trace.</em>
</p>

## What Cade does

- **Interviews you**, one step at a time. The form engine decides what to ask next; Cade does not guess the scope.
- **Reads your documents.** W-2s, 1099s and photos of them go to the model directly. Structured ingest tools (`ingest-w2-structured`, `ingest-1099-b`, `ingest-1098`, `ingest-1098-e`, `ingest-w2g`, `ingest-1099-k`, `ingest-1099-nec`, `ingest-1095-a`, …) store each value. A sole-proprietor business has no document: `record-business` stores the user's answers for Schedule C, Form 8829 and Form 4562, `record-rental` stores each rental or royalty property for Schedule E, Form 8582 and Form 4562, and `record-dependent` stores each dependent for the 1040, Schedule 8812 and FTB 3532. The rules for each document type and topic are skills (`src/mastra/skills/`): Cade's prompt lists them in one line each, and he loads a skill's rules and its tools when that document or topic comes up.
- **Records tax facts**, each with a citation: a document, a statement line, or "you told me, on this date". An unknown becomes an open question, never a guess. A rough amount ("about $12,000") is an assumption (`record-assumptions`): it serves comparisons, and Cade follows up until a fact replaces it.
- **Makes decisions** where the facts leave a judgment call, such as filing status or California residency. Each decision has a rationale, its supporting facts, a confidence and what could make it wrong.
- **Has each decision grounded.** `record-ai-decision` returns at once, and the review-decision workflow sends the decision to Canon's `ground` workflow over MCP. The verdict and citations come back to `app.db`.
- **Settles deductions in a second conversation.** Each filing has a deductions thread, where the `cadeDeductions` agent finds out whether you itemize or take the standard deduction on each return. The engine derives each step. Cade also asks what else you paid, and records each answer as it counts: here, in a different place, not at all, or a question for the CPA. The web app shows it in the Deductions tab of a return, with answers to tap, the documents this conversation asks for, and a summary of the comparison.
- **Generates the forms.** `generate-tax-documents` runs the form engine and writes the filled PDFs and a JSON of every line. It refuses while any input is pending, an assumption included.
- **Answers tax-code questions** through Canon. The `askTurn` workflow keeps your threads in `app.db` and asks Canon's `ask` workflow for each answer.

In the web app, Cade's chat sits next to the activity feed and the forms it drafts:

<p align="center">
  <img src="../static/screenshots/return-2025.png" alt="The 2025 return in the web app: Cade's chat on the left; the Activity feed, Requested actions and Tax forms on the right" width="880">
</p>

## Run it

From the repo root:

```bash
npm run dev:all      # Canon + Cade + the web app
npm run dev          # Cade only, with Mastra Studio at http://localhost:4111
```

Cade needs Canon (`npm run dev:canon`) to ground decisions and answer questions. When Canon is down, Cade still works: a decision waits as `review_unreached`, and the next decision retries it.

## Configuration

`cade/.env.development` is written on the first run. `.env.example` lists every setting, and a gitignored `.env` overrides it.

| Setting | What it does |
| --- | --- |
| `CADE_MODEL` | **Required.** The model, as `provider/model`. It must read images and call tools. |
| `ANTHROPIC_API_KEY` | For Anthropic models |
| `CADE_MODEL_URL` | An OpenAI-compatible server (Ollama, LM Studio, vLLM) for the model |
| `CANON_URL` | Where Canon is (default `http://127.0.0.1:4112`) |
| `CANON_TIMEOUT_MS` | The cap on one call to Canon (default 5 minutes) |
| `DECISION_REVIEW` | `off` skips grounding; the verdict stays `pending` |
| `REDACT_IDS` | `1` shows the model tokens like `[SSN-1]` in place of ID numbers, and an attachment as text read on this computer. Off by default; restart Cade after a change. See [ID redaction](#id-redaction) |
| `APP_DB_PATH`, `MASTRA_DB_PATH`, `DOCUMENTS_PATH` | Your data files |
| `AGENT_API_TOKEN` | Gates the port when it is reachable beyond localhost. With it, Cade believes the web app's `x-openreturn-user-id` header; an instance with more than one user needs it |

## ID redaction

With `REDACT_IDS=1` (or `true`, `on`) a model is shown a token in place of an ID number, and Cade's tools get the real number. A token belongs to one filing and stays the same from turn to turn, so the model can still tell two people apart. A letter marks another way the same number is written: `[SSN-1b]` is `[SSN-1]` with other dashes, or with only its last four digits.

| Token | Stands for |
| --- | --- |
| `[SSN-1]`, `[ITIN-1]`, `[ATIN-1]`, `[EIN-1]`, `[TIN-1]` | A tax ID: SSN, ITIN, ATIN, EIN, or another one such as a payer's TIN or a PTIN. A masked SSN (`XXX-XX-3826`) is one token too |
| `[RTN-1]`, `[ACCT-1]` | A bank routing number, a bank account number |
| `[ID-1]` | A labeled identifier of six characters or more: a W-2 control number, a policy, claim, loan or member number. The label is "policy number", "member ID" or "loan #", or Cade's question |

- **Where.** In chat (your messages, replayed history, Cade's working memory), tool results, Ask The Tax Code and the grounding requests to Canon.
- **Attachments are read here.** No file reaches a model. Cade reads a PDF's text on this computer and sends the model that text, with its columns kept and tokens in it, up to 40 pages of a file. What is only drawn on the page (a check mark, a logo) is not in it. A photo, a scanned page, a password-protected or damaged file is not read and not sent: Cade says which and asks for a better copy or the values. A prior-year return import is refused.
- **Not covered:** names, addresses, phone numbers, emails and dates of birth. A bank account number is covered once you say what it is ("account number 4455667788"), name a bank account near eight digits or more ("checking at Chase, 4455667788"), or give it in answer to Cade's question. Eight digits that read as a date ("Chase 10121985") need the label, or else the question or the word "routing" on the line and no other account number in the message. Other digits with no label are left as typed, because they could be an amount; so are seven or fewer inside a longer answer ("Capital One 8977881"). For the same reason a tax ID with unusual spacing and no label ("666 123 456", "12 3456789") is left as typed; "SSN 666 123 456" is covered.
- **Text pasted from a form** is the hard case. A label covers the one number beside it, so an account, policy, state ID or control number that the paste moved away from its label can stay readable. A tax ID written with its dashes doesn't depend on a label.
- **Also outside it:** a request made to Canon directly, and your data on disk. `app.db` holds the facts and the token table (`id_vault`) as plain text.
- **A last check.** Before a chat request leaves, Cade looks in it for the numbers the filing holds: a tax ID or routing number, or an all-digit account number of eight digits or more. If one is still there the request is not sent, and the turn fails with a message that gives a count and no number.
- **Logs.** Trace exports are off, and a log line reads "Details withheld (REDACT_IDS)", with the error's class when the logger is given the error itself.
- **Turning it off.** Earlier conversations still hold tokens, and tools keep resolving them. A fact, assumption or decision that holds a literal token (`[ID-1]`) no vault entry stands behind is refused, on or off.

## Inside

```
cade/
├── src/mastra/
│   ├── agents/       Cade: instructions, working memory, PDF-to-image for models without PDF input; cadeDeductions for the deductions thread
│   ├── deductions/   the deductions conversation: its steps (flow.ts), life questions, open door, closing, and the state that get-deductions and /app/state read (state.ts)
│   ├── skills/       the rules for each document type and topic, loaded when one comes up
│   ├── tools/        core/ (facts, assumptions, decisions, case state, generate-tax-documents), ingest/ (document readers), entities/ (record-business, record-rental, …), deductions/
│   ├── workflows/    reviewDecision (grounding through Canon), askTurn (Ask The Tax Code threads)
│   ├── documents/    REDACT_IDS: reads an uploaded file on this computer and gives its text with tokens in it
│   ├── redact/       REDACT_IDS: the ID-number matcher, the tool wrapper that swaps tokens for real numbers, the attachment guard and the last check on a request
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

Your data stays in `cade/.data/`: `app.db` (facts, decisions, filings), `mastra.db` (conversation memory) and `documents/`.

## Scripts

| Command (repo root) | What it does |
| --- | --- |
| `npm run doctor` | Checks the machine, the configuration, the data files and the local model servers |
| `npm run smoke:review` | Three grounding reviews end to end, on a temporary database (needs Canon) |
| `npm run reset` | Deletes your data (and Canon's run history); keeps the reference library |
| `npm run test:unit`, `npm run test:integration` | The tests, with the engine's and Canon's; `test:unit` also runs the web app's |

## Boundaries

- Cade reaches Canon only over MCP. `tests/unit/boundary.test.ts` fails if Cade imports Canon's code or opens `corpus.db`.
- Cade uses the form engine only through `@openreturn/engine`'s exports.
- The browser never calls Cade directly. The web app's session-checked `/api/agent` proxy forwards only the routes on its list (`web/lib/proxyRoutes.ts`).
