<h1 align="center">OpenReturn</h1>

<p align="center">
  <strong>An open-source desktop app that prepares your taxes with AI agents. Cited facts in, a deterministic return out.</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="License: AGPL-3.0"></a>
  <img src="https://img.shields.io/badge/status-beta-orange" alt="Status: beta">
  <img src="https://img.shields.io/badge/tax%20year-2025-7c3aed" alt="Tax year 2025">
  <img src="https://img.shields.io/badge/node-%E2%89%A524-339933?logo=node.js&logoColor=white" alt="Node 24 or later">
  <a href="https://v2.tauri.app"><img src="https://img.shields.io/badge/desktop-Tauri%202-24C8DB?logo=tauri&logoColor=white" alt="Desktop app built with Tauri 2"></a>
</p>

<p align="center">
  <a href="docs/quickstart.md">Quickstart</a> ·
  <a href="desktop/README.md">Desktop app</a> ·
  <a href="cade/README.md">Cade</a> ·
  <a href="canon/README.md">Canon</a> ·
  <a href="engine/README.md">Form engine</a> ·
  <a href="sources/README.md">Sources</a>
</p>

<p align="center">
  <img src="static/how-it-works.svg" alt="How OpenReturn works: the Desktop App sends your words and documents to Cade. Cade sends tax facts and decisions to the Form Engine, and asks Canon to check each decision against the IRS and FTB reference library. Canon sends back verdicts and citations. The Form Engine sends the draft return and open questions back to the Desktop App." width="720">
</p>

OpenReturn is a desktop app that prepares your US federal and California return, or an estimate, on your own computer. There are no servers to run and no account to make. Twin agents do the work: **Cade**, your CPA, interviews you and reads your documents. **Canon**, your tax attorney, checks each of Cade's decisions against the IRS and FTB text. A deterministic form engine computes every line. No AI touches the math.

## Have we solved taxes yet?

Provisionally, Yes! We are still validating our results, but we have a 100% complete Tax Engine for 2025.

<!-- solved-table:start -->
|  | Federal 2025 | California 2025 |
| --- | --- | --- |
| Forms with rules | **100%** (197 of 197) | **100%** (62 of 62) |
| Fields computed | **100%** (23,399 of 23,399) | **100%** (5,774 of 5,774) |
<!-- solved-table:end -->

- **Forms with rules:** the forms that the engine computes, against the list of forms that the IRS or the FTB accepts with an individual return.
- **Fields computed:** the form fields that the engine computes, against all fields of the forms that the engine has.

[Form support](#form-support) has the details.

### Formal verification

The core TY2025 federal tax calculations in OpenReturn's TypeScript engine ([19 IRC provisions, 79 universal theorems](formal/proofs/)) are mechanically extracted via [LemmaScript](https://github.com/midspiral/LemmaScript) and formally proved in [Lean 4](https://lean-lang.org) against [Lexifina's open-source TY2025 U.S. tax code formalization](https://github.com/lexifina/lean-tax-models) on every pull request. See [formal/README.md](formal/README.md) for the pipeline and how to run `npm run formal:verify` locally.

## Features

- **A conversation, not a form.** Cade asks one question at a time. It reads W-2s, 1099s and photos of them directly.
- **Every fact has a citation.** Each value records where it came from: a document, a statement line, or "you told me, on this date".
- **Never an invented number.** An unknown becomes an open question, not a guess.
- **Decisions are checked.** In the background, Canon grounds each judgment call in the IRS and FTB instructions. It cites the passage or reopens the question.
- **Ask The Tax Code.** Ask a tax question and get a short answer with numbered citations into a library of more than 500 IRS and FTB documents.
- **A live draft return.** Each new fact runs the engine again. The 1040, the CA 540 and their schedules update as you talk.
- **Your data stays local.** Your return is one SQLite file and a documents folder on your computer. Your API key stays in the system's key store.
- **Any model.** Use Anthropic, or any OpenAI-compatible server such as Ollama. The smallest model we recommend is **Gemma 4 31B**, which can read documents. We have not yet tested a local model through a whole return in the desktop app. See [Evals](#evals).

## Before you use this — read honestly

- **Your tax data goes to your model.** Every conversation turn and every background check sends your tax facts to the model you configured. A local model or your own private infrastructure keeps the data with you; a cloud API (Anthropic, OpenAI) does not.
- **Optional: read documents on your computer, and redact them.** The desktop app sends your files and words to your model as they are, unless you turn on "Read documents on this computer" in Settings. A PDF, a scan or a photo that you give Cade in a return is then read on your computer, and the file never goes to the model. The model gets its text, with a token such as `[SSN-1]` or `[NAME-1]` in place of tax IDs, bank and account numbers, names, addresses, phone numbers, emails, dates of birth, employers, payers and other organizations. The forms get the real values. It does not catch everything: some names and employers get through, most of all in a sentence that does not say what they are, or on a poor scan. Amounts and your state are sent, and your data on disk stays plain text. While it is on, Documents and Analyze a Return cannot read new files. Questions about studied returns also stop because their tax facts can still include names and addresses. [What it covers and what it does not](cade/README.md#id-redaction).
- **This is not tax advice.** OpenReturn is in beta and produces *drafts*. Have a CPA check the work.
- **Coverage is narrow** — see [what OpenReturn supports](docs/testing-with-your-return.md#what-openreturn-supports). Outside it, Cade says "we don't handle that yet" rather than guess.

## Quickstart

You need Node.js 24 or later, [Rust](https://rustup.rs), and an Anthropic API key or [Ollama](https://ollama.com) with Gemma 4 31B.

```bash
git clone https://github.com/captaincole/OpenReturn.git
cd OpenReturn
npm install && npm --prefix desktop install
npm run corpus -- fetch    # the IRS and FTB library, about 500 MB
npm run desktop            # opens the app; the first start compiles it
```

The app asks for your model on its first screen. There is no installer yet. The [Quickstart guide](docs/quickstart.md) has the local-model steps and what to explore first.

## How it works

1. You talk to **Cade** in the app and give him your documents.
2. Cade records **tax facts** (what you said or what a document shows, with a citation) and **decisions** (judgment calls, with a rationale).
3. The **form engine** computes the return from the facts and decisions. The inputs it still needs become Cade's next questions.
4. **Canon** checks each decision against the IRS and FTB reference library, and answers your tax-code questions with citations.

## The project

The desktop app runs the code of `cade/`, `canon/` and `engine/` in one process. Each folder has its own README.

| Folder | What it is | Read more |
| --- | --- | --- |
| [`desktop/`](desktop/) | **The app.** One window for your returns, documents, forms, Ask the Tax Code and the reference library. Tauri: a small Rust kernel and a React page. | [desktop/README.md](desktop/README.md) |
| [`cade/`](cade/) | **Cade, your AI CPA.** The conversational agent: intake, document reading, facts, decisions, form generation. | [cade/README.md](cade/README.md) |
| [`canon/`](canon/) | **Canon, your tax attorney.** The IRS and FTB reference library, hybrid search, Ask The Tax Code, and the judges that ground Cade's decisions. | [canon/README.md](canon/README.md) |
| [`engine/`](engine/) | The form engine: facts and decisions in, evaluated and filled tax forms out. Pure TypeScript, no AI, no I/O. | [engine/README.md](engine/README.md) |
| [`engine/builder/`](engine/builder/) | Dev-time tools that build the engine's assets from blank IRS and FTB PDFs. | [engine/builder/README.md](engine/builder/README.md) |
| [`sources/`](sources/) | The documents the IRS and FTB publish, by tax year: blank forms, tax tables and the sidecars for the reference library. | [sources/README.md](sources/README.md) |
| [`docs/`](docs/) | Guides for users and contributors, and the eval report. | [Documentation](#documentation) |

## What it looks like

<p align="center">
  <img src="static/screenshots/desktop-chat.png" alt="A 2025 return in the desktop app: Cade has read a W-2 and lists its amounts; a card asks for the next W-2; on the right, the live tax picture and Cade's plan" width="880">
  <br/><strong>A return.</strong> Cade reads your documents and asks for the next one. The numbers on the right update as you go.
</p>

| | |
| --- | --- |
| <img src="static/screenshots/desktop-summary.png" alt="The summary of a 2025 return: wages of $79,000, a federal refund of $585, $3 owed to California, the two forms on the return, and the standard deduction against the itemized total" width="430"><br/>**Summary.** The refund or the amount owed, and what is still open. | <img src="static/screenshots/desktop-forms.png" alt="Forms and PDFs: the filled Form 1040 of a made-up taxpayer, next to the list of forms the return needs" width="430"><br/>**Forms.** The official PDFs, filled from the return. |
| <img src="static/screenshots/desktop-ask.png" alt="Ask the Tax Code: the 2025 HSA limit for self-only coverage, with three quotes from the Form 8889 instructions and Publication 969" width="430"><br/>**Ask the Tax Code.** Short answers, each with its quotes from the IRS and FTB text. | <img src="static/screenshots/desktop-library.png" alt="The Reference Library: the IRS and FTB documents, with tabs for the federal and the California law" width="430"><br/>**Reference Library.** The documents the answers cite, on your computer. |
| <img src="static/screenshots/desktop-deductions.png" alt="The Deductions screen: Cade's yes or no questions about the year, each with a Yes and a No button, under the comparison of the standard and the itemized deduction" width="430"><br/>**Deductions.** Tap your answers; the app compares the standard and the itemized deduction. | <img src="static/screenshots/desktop-law.png" alt="The law reader: section 469(g)(1) of the Internal Revenue Code, highlighted in its section" width="430"><br/>**The law.** A quote opens the section it comes from. |

## Form support

The form engine computes the return. The table shows how much of each form it handles, by jurisdiction and tax year.

<!-- coverage-table:start -->
| Jurisdiction | Forms | Fields supported | Tested |
| --- | --- | --- | --- |
| Federal 2025 | 197 | **100%** (23,399 of 23,399) | 77.8% |
| California 2025 | 62 | **100%** (5,774 of 5,774) | 77.5% |
<!-- coverage-table:end -->

- **Fields supported:** the share of the form fields that the engine computes. It leaves each other field blank and says so.
- **Tested:** the share of the form code paths that the test scenarios run.

The numbers count only the forms that the engine has. `npm run coverage` writes the table; [Engine coverage](docs/coverage.md) has the numbers for each form.

### Forms for an individual return

The IRS and the FTB each publish the list of forms that they accept with an individual return. The table shows how many of those forms the engine has. It counts the forms and schedules to compute, and not the documents, other returns and requests that are also on those lists.

<!-- form-list-table:start -->
| Forms | Federal 2025 | California 2025 |
| --- | --- | --- |
| Forms and schedules for an individual return | 197 | 62 |
| In the engine | 197 | 62 |
| With rules | 197 | 62 |
| Tier 1 forms | 43 | 22 |
| Tier 1 in the engine | 43 | 22 |
| Tier 1 with rules | 43 | 22 |

Cade reads 28 kinds of input document, such as Form W-2 and Form 1099-B.
<!-- form-list-table:end -->

- **In the engine:** the engine has the form's field list and can fill the form.
- **With rules:** the engine computes one or more fields of the form.
- **Tier 1:** the forms that our target user needs: a person with high wages, stock compensation, K-1s, rental property, and income from other states or countries. This list is our own estimate.

[Forms for an individual return](docs/individual-forms.md) has each form and its state.

## Evals

Two evals check how well a model reads documents:

- **Document ingest** gives each model 61 made-up W-2s, 1099s and other documents, and scores the share of their values that Cade records correctly.
- **Prior-year return** gives a model a filed return and checks the lines it reads.

| Model | Values read correctly |
| --- | --- |
| Claude Haiku 5.5 | **100%** |
| Qwen 4 35B-A3B (128k) | **98%** |
| Gemma 4 31B (Q4_K_M) | **91%** |
| Gemma 4 26B (QAT) | **80%** |

The table is the document-ingest run of 2026-12-13. A person has not reviewed all of its cases. The [report](docs/evals/ingest.md) has each document, and [desktop/evals](desktop/evals/README.md) says how to run it. **The smallest model we recommend is Gemma 4 31B** (`ollama/gemma4:31b`): smaller models misread more values.

## Documentation

| Guide | For |
| --- | --- |
| [Quickstart](docs/quickstart.md) | Open the desktop app, on a cloud model or a local one |
| [Desktop app](desktop/README.md) | How the app is built, how it reuses Cade and Canon, and how to test it |
| [Contributing and developer guide](docs/contributing.md) | Who can contribute, and how the agents, the corpus, the scenarios and the form engine work |
| [Test OpenReturn against your filed return](docs/testing-with-your-return.md) | Check the engine against a return you already filed, privately, and send us the result |
| [Add a scenario](docs/adding-a-scenario.md) | Add a new test taxpayer, with new forms or documents, and the tests that check each step |
| [Engine coverage](docs/coverage.md) | For each form: how many fields the engine supports, and how much of the form code the test scenarios run |
| [Document-ingest eval](docs/evals/ingest.md) | How well each model reads each type of document |

## Contributing

OpenReturn computes taxes, so code contributions come from approved contributors. You can also help by checking OpenReturn against a return you already filed. See the [contributing guide](docs/contributing.md) for both.

## License

AGPL-3.0 — see [`LICENSE`](LICENSE).
