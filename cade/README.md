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

| Setting                                           | What it does                                                                                                                                                                                             |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CADE_MODEL`                                      | **Required.** The model, as `provider/model`. It must read images and call tools.                                                                                                                        |
| `ANTHROPIC_API_KEY`                               | For Anthropic models                                                                                                                                                                                     |
| `CADE_MODEL_URL`                                  | An OpenAI-compatible server (Ollama, LM Studio, vLLM) for the model                                                                                                                                      |
| `CANON_URL`                                       | Where Canon is (default `http://127.0.0.1:4112`)                                                                                                                                                         |
| `CANON_TIMEOUT_MS`                                | The cap on one call to Canon (default 5 minutes)                                                                                                                                                         |
| `DECISION_REVIEW`                                 | `off` skips grounding; the verdict stays `pending`                                                                                                                                                       |
| `REDACT_IDS`                                      | `1` reads uploads on this computer and shows the model tokens like `[SSN-1]` in place of ID numbers, names and addresses. Off by default; restart Cade after a change. See [ID redaction](#id-redaction) |
| `READER_NODE_PATH`                                | A Node to read files with, for a build of Cade that is one program and no Node itself. Default: the Node that runs Cade                                                                                  |
| `APP_DB_PATH`, `MASTRA_DB_PATH`, `DOCUMENTS_PATH` | Your data files                                                                                                                                                                                          |
| `AGENT_API_TOKEN`                                 | Gates the port when it is reachable beyond localhost. With it, Cade believes the web app's `x-openreturn-user-id` header; an instance with more than one user needs it                                   |

## ID redaction

With `REDACT_IDS=1` (or `true`, `on`) no file goes to a model. Cade reads an upload on this computer, the one that runs OpenReturn, puts a token in place of each ID number, name, address and contact detail found in it, and sends the model that text. The same happens to what you type. His tools get the real values, so those are what is stored and printed on the forms, and the chat shows them to you. [What is not covered](#what-is-not-covered) is below: read it before you rely on this.

| Token                                                   | Stands for                                                                                                                                                                                                      | You see                  |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `[SSN-1]`, `[ITIN-1]`, `[ATIN-1]`, `[EIN-1]`, `[TIN-1]` | A tax ID: SSN, ITIN, ATIN, EIN, or another one such as a payer's TIN or a PTIN. A masked SSN (`XXX-XX-3826`) is one token too                                                                                   | The last four characters |
| `[RTN-1]`, `[ACCT-1]`                                   | A bank routing number, an account number                                                                                                                                                                        | The last four            |
| `[ID-1]`                                                | A labeled identifier of six characters or more, or a PIN: a W-2 control number, a driver's license, a policy, claim, loan, card or member number                                                                | The last four            |
| `[NAME-1]`                                              | One word of a person's name, so a first and a last name are two tokens. An initial and a suffix (Jr, III) stay                                                                                                  | The name                 |
| `[ORG-1]`                                               | A company, a school or another organization: an employer, a payer, a lender, a daycare, a charity. A public body stays, because the tax turns on it: the US Treasury, a state agency, a city that issued a bond | The name                 |
| `[ADDR-1]`, `[CITY-1]`, `[ZIP-1]`                       | A street line, a city, a ZIP code. The state stays, because it decides the return                                                                                                                               | The address              |
| `[PHONE-1]`, `[EMAIL-1]`                                | A phone number, an email address. The help lines of the IRS and other public offices stay                                                                                                                       | The number or address    |
| `[DOB-1982-1]`                                          | A date of birth. The year stays, because age rules need it                                                                                                                                                      | The date                 |

A token belongs to one filing and stays the same from turn to turn, so the model can still tell two people apart. A letter marks another way the same value is written: `[SSN-1b]` is `[SSN-1]` with other dashes, or with only its last four digits. "[name not shown]" in the chat is a token Cade made up, or one whose value did not load.

### How a document is read

- **What can be read:** a PDF with text, the filled fields of a PDF form, a scanned page, and a photo (JPEG, PNG or WebP).
- **It all happens on this computer.** Text recognition for scans and photos runs here too, with the language data that was installed with Cade. Reading a file opens no connection. It is done in a process of its own, which is ended when a page takes two minutes or three gigabytes of memory: that page is then named as not read.
- **The columns are kept,** so a value still stands under its box label. What is only drawn (a logo, a signature, a check mark by hand) is not in the text.
- **How much:** 40 pages of a file, and 15 of them scans or photos, within seven minutes. A page with more than 1,000 names and numbers is no page of a tax document and is not read.
- **What can't be read is not sent:** a password-protected or damaged file, a form that only Adobe Reader can open, a scan too blurry to trust. Under the file's name the chat says what was not read, and Cade asks for a better copy or for the values.
- **A word that was hard to read is marked** for Cade, who asks you to confirm it.
- **Last year's return** is read the same way, up to 300 pages, 60 of them scans, within 22 minutes. A page that was not read is named among the warnings on the return's card.

### What is not covered

It misses some values, names and employers most of all. Measured in December 2026 on made-up people who had nothing on file yet, which is the hardest case: a value that is on file is looked for in every later text.

| Still readable to the model, all or in part                      | In 295 chat messages | On 204 digital forms |
| ---------------------------------------------------------------- | -------------------- | -------------------- |
| Tax IDs, bank account and routing numbers, phone numbers, emails | 0 of 54              | 0 of 528             |
| Dates of birth                                                   | 2 of 22              | 0 of 36              |
| Names of the taxpayer and the family                             | 26 of 197            | 43 of 648            |
| Names of others on a form: a doctor, an officer, a payroll clerk |                      | 56 of 132            |
| Street lines                                                     | 1 of 29              | 0 of 478             |
| Cities                                                           | 13 of 44             | 21 of 485            |
| Employers, payers, lenders                                       | 30 of 83             | 45 of 312            |
| License, policy, claim and like numbers                          | 4 of 9               | 24 of 144            |

Scans and photos do worse than digital files, faxes worst. Of 60 new pictures, 8 were refused. Something private could be read on 2 of the 20 phone photos, 6 of the 19 office scans and 5 of the 13 faxes that were read.

What is missed, and what stays on purpose:

- **A name or an address that nothing points to.** A name is found by a label ("Employee's name"), by the field or the question it answers, or because the filing holds it already. "My neighbor Tom lent me $5,000" reaches the model as you typed it. So does a city with no state or ZIP code after it in most sentences ("a place in Oakland").
- **A company that only its name gives away.** One is found by a label, by the last word of its name ("Acorn Dental", "First Republic Bank"), at the head of a document or over its address, and by what is said of it ("my 1099 from", "sent me a W-2", "my broker is"). "We like Costco" stays. So does a name that is an ordinary word where the cue is weak ("my Discover card"), and a security that someone holds, because the return names it
- **A name that is also a word.** Grant, Page or Will is covered in a field for a name, in your answer when Cade asks for one, after words like "my last name is" or "my son", and next to another part of the name. It stays anywhere else.
- **A date of birth that nothing calls one.** It is found by a label, "born" or "birthday", the head of its column, its field, or Cade's question. "I turned 65 on 4/12/2025" stays as typed, because the other dates of a return decide the tax. A date that could have its day or its month first ("12.04.1982") is not stored: Cade asks for the month as a word.
- **What stays on purpose:** amounts, your state and county, the year of birth, every date that is not a date of birth, and the names of funds and securities in a list of trades. Together they can still point to a person.
- **Digits with no label.** They could be an amount, so they are left as typed.
  - A bank account number is covered once you say what it is ("account number 4455667788"), name a bank account near eight digits or more ("checking at Chase, 4455667788"), or give it in answer to Cade's question. Seven digits or fewer inside a longer answer ("Capital One 8977881") stay.
  - Eight digits that read as a date ("Chase 10121985") need the label, or else the question or the word "routing" on the line and no other account number in the message.
  - A tax ID with unusual spacing and no label ("666 123 456", "12 3456789") stays; "SSN 666 123 456" is covered.
  - The end of a number ("the last four are 9917") and a foreign account number (IBAN) stay.
- **Text pasted from a form.** A label covers the one number beside it, so an account, policy, state ID or control number that the paste moved away from its label can stay readable. A tax ID written with its dashes doesn't depend on a label, and stays only right after a word that makes it something else ("Invoice 666-12-3456"). An upload doesn't have this problem: upload the form instead.
- **A misread scan.** Text recognition can take one digit for another without a mark. Check the numbers on the return against your documents. A name, a town or a number is hidden by its look, its label or what stands beside it, so where it and those were misread too, it stays as it was read. A letter or an X alone in its box can be missing with no word of it: check the box 12 codes and the boxes that are ticked. Handwriting is read badly or not at all.
- **Whose number it is.** A token says what kind of number it stands for, so your SSN can't go in a field for an EIN. It doesn't say whose, and your spouse's SSN would be taken in the field for yours: check both on the forms.
- **A request made to Canon directly.**
- **Your data on disk.** `documents/` keeps each file, and `app.db` holds the facts and the token table (`id_vault`) as plain text.

### What else it changes

- **Where it works.** In chat (your messages, replayed history, Cade's working memory), uploads, tool results, last year's return, Ask The Tax Code and the grounding requests to Canon.
- **A last check.** Before a chat request leaves, Cade looks in it for what the filing holds: a tax ID, a routing or phone number, an all-digit account number of eight digits or more, an email address, a date of birth more than three years back, a street line, or a first and a last name side by side. It can't find what was never put on file. If one is still there the request is not sent, and the turn fails with a message that gives a count and no value.
- **Logs.** Trace exports are off, and a log line reads "Details withheld (REDACT_IDS)", with the error's class when the logger is given the error itself.
- **Turning it off.** Files go to the model again. Earlier conversations still hold tokens: tools keep resolving them and the chat keeps showing their values. A fact, assumption or decision that holds a literal token (`[ID-1]`) no vault entry stands behind is refused, on or off.

## Inside

```
cade/
├── src/mastra/
│   ├── agents/       Cade: instructions, working memory, PDF-to-image for models without PDF input; cadeDeductions for the deductions thread
│   ├── deductions/   the deductions conversation: its steps (flow.ts), life questions, open door, closing, and the state that get-deductions and /app/state read (state.ts)
│   ├── skills/       the rules for each document type and topic, loaded when one comes up
│   ├── tools/        core/ (facts, assumptions, decisions, case state, generate-tax-documents), ingest/ (document readers), entities/ (record-business, record-rental, …), deductions/
│   ├── workflows/    reviewDecision (grounding through Canon), askTurn (Ask The Tax Code threads)
│   ├── documents/    REDACT_IDS: reads an uploaded file on this computer (PDF text, form fields, scans and photos) and gives its text with tokens in it
│   ├── redact/       REDACT_IDS: what finds numbers, names and addresses, the tool wrapper that swaps tokens for real values, the attachment guard and the last check on a request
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

| Command (repo root)                             | What it does                                                                      |
| ----------------------------------------------- | --------------------------------------------------------------------------------- |
| `npm run doctor`                                | Checks the machine, the configuration, the data files and the local model servers |
| `npm run smoke:review`                          | Three grounding reviews end to end, on a temporary database (needs Canon)         |
| `npm run reset`                                 | Deletes your data (and Canon's run history); keeps the reference library          |
| `npm run test:unit`, `npm run test:integration` | The tests, with the engine's and Canon's; `test:unit` also runs the web app's     |

## Boundaries

- Cade reaches Canon only over MCP. `tests/unit/boundary.test.ts` fails if Cade imports Canon's code or opens `corpus.db`.
- Cade uses the form engine only through `@openreturn/engine`'s exports.
- The browser never calls Cade directly. The web app's session-checked `/api/agent` proxy forwards only the routes on its list (`web/lib/proxyRoutes.ts`).
