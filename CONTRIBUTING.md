# Contributing to OpenReturn

**Goal:** Prepare US tax returns that are 100% valid, and show the facts, math, and judgment calls so anyone can check them.

## What we build together (and what to fork)

OpenReturn focuses maintainer review on the **shared core** — the hard, objective parts everyone benefits from sharing:

- **The Form Engine** (`engine/`) — deterministic tax rules, calculations, and golden scenarios
- **Formal Verification** (`formal/`) — statute-up proofs and checkers
- **Document reading skills & evals** (`cade/src/skills/`, `desktop/evals/`) and core **Cade / Canon** fixes

Everything else — especially **Desktop UI layouts, styling, and personal workflow preferences** — is easy to tailor to your own taste with AI today. If you want a different UI or personal workflow, you are often better off **forking the desktop app** on top of the shared engine rather than opening an upstream UI PR.

## Who can contribute

OpenReturn computes taxes, so code contributions are limited to people verified as real. To become an approved contributor, open a short issue saying who you are and why you want to contribute.

You can also help by **checking OpenReturn against a return you already filed** and sending a private report with no real figures committed. See [Test OpenReturn against your filed return](docs/testing-with-your-return.md).

## Open PR limit

**Keep at most 5 open PRs at any given time.** If you have more than 5 PRs open, we will close the extra ones until earlier PRs are reviewed and merged.

Respect existing codebase patterns unless we agree on a change first.

## Contribution areas

1. **Form Engine bugs & tax rules** *(PRs welcome — use the exact format below)*
   - One focused fix per PR, linked to its issue, with a test/scenario and the **statute, regulation, and instructions** backing the rule.
2. **Formal Verification** *(Discussions first)*
   - Our formal-verification workflow is still evolving. Start a [GitHub Discussion](https://github.com/captaincole/OpenReturn/discussions) (or pick up an assigned issue) before writing code here.
3. **Cade & Canon** *(simple fixes or logged issues)*
   - Narrow, single-responsibility fixes to document-reading skills, evals, or core agent/retrieval bugs, or log an issue first for larger changes.
4. **Desktop UI** *(log issues — or fork for personal preferences)*
   - Log real UI bugs as issues. For custom workflows, views, or styling preferences, consider forking the desktop app instead of submitting an upstream PR.

### Example well-written PRs

- [#1226 — Enter Schedule A amounts in whole dollars](https://github.com/captaincole/OpenReturn/pull/1226) *(focused engine fix, clear before/after dollar table, explicit risk and test scope)*
- [#1199 — Form 8962 works for a family with dependents](https://github.com/captaincole/OpenReturn/pull/1199) *(engine + Cade skill + synthetic scenario + PDF links)*
- [#1259 — The Summary shows a W-2's amounts as soon as it is recorded](https://github.com/captaincole/OpenReturn/pull/1259) *(small 7-file engine + Cade fix with decision citation)*

## Required pre-PR review (spend your tokens before ours)

Writing code with AI is cheap; reviewing tax code is expensive. Before requesting maintainer review, spend real tokens running our adversarial **Finder + Skeptic** review skills (with your strongest reasoning model) on your own diff and fix every standing finding:

| PR scope | Required skills / workflows (`.agents/plugins/openreturn/skills/` & `.agents/workflows/`) | What it verifies |
| --- | --- | --- |
| **Every PR** | `review-pr` (or `.agents/workflows/pr-review.js`) | Code quality & tests, open-source hygiene / zero private tax data, security & scoping, simplicity & single responsibility, docs sync |
| **Any `engine/` or `sources/` PR** | `review-tax-correctness` (or `.agents/workflows/tax-correctness-review.js`) + `verify-form` | Tax math against **Statute → Regulations → IRS/FTB Instructions** (via `corpus` CLI), rounding, missing inputs, `DECISIONS.md` conflicts, golden PDFs |
| **Federal constants / formulas** *(optional)* | `cross-check-policyengine` | Independent second opinion against PolicyEngine-US (primary authorities still decide) |

Include a one-line **Self-review** receipt in your PR description naming the skills run, the model used, and what was fixed.

## Exact format for Engine PRs

Keep PR descriptions **≤ 250 words** (reviewable on a phone without opening the diff; PDF link lists don't count):

```markdown
<1–2 sentences: what was wrong and what changed>

- **Issue:** #<number>
- **Risk:** routine | high — <impact>

**Authority**
- **Statute:** <e.g. IRC § 36B(d)(1) or Cal. R&TC § 17041>
- **Regulation:** <e.g. 26 CFR § 1.36B-1(e) — or "None">
- **Instructions:** <form, line, and corpus block ID or verbatim quote>
- **Decision:** <`DECISIONS.md` ID if authorities conflict — or "None">

**Before / After** (<scenario or test case>)
| Line | Before | After |
| --- | --- | --- |
| ... | ... | ... |

**Verified**
- Ran: <tests run, including the new unit test / scenario>
- Not run: <anything skipped locally; GitHub `all gates` must pass>
- Self-review: `review-tax-correctness` + `review-pr` (<model>, <N> passes) — <fixed summary or "0 standing findings">

**PDFs to review** (if any PDFs changed)
- <branch blob links>
```

For non-engine PRs (Cade, Canon, Desktop), follow the same concise shape (goal headline, Risk, What changed, Before/After example, Verified / Not run).

## Hard rules

- **Private tax data never enters this repository** — not in tests, screenshots, comments, commit messages, or `.scratch/`.
- **AI-assisted contributions:** Read [AGENTS.md](AGENTS.md) and the relevant package guide (`desktop/`, `cade/`, `canon/`, `engine/AGENTS.md`) before writing code.
- **Corpus and law library updates:** Contributors commit the parser and SHA-256-pinned `*.meta.json` sidecar only. Only maintainers run `corpus sync` / `law sync` and publish prebuilt DB releases so snapshots and embeddings stay consistent.
- **Merge gate:** A PR merges only when GitHub's `all gates` check is green.

## Local setup & testing

Follow [docs/quickstart.md](docs/quickstart.md) to install dependencies and fetch the prebuilt reference corpus, then run `npm run sandbox` for an isolated local dev window (`npm run sandbox:restart` rebuilds Rust).

| You changed | Run |
| --- | --- |
| A form or engine rule | `npm test` and the form's unit tests |
| Cade tools/skills/prompts or Canon workflows | `npm run test:unit`, then `npm --prefix desktop run e2e:intake` (with a model key) |
| Desktop screens or Rust kernel | `npm --prefix desktop test`, `cargo test --manifest-path desktop/src-tauri/Cargo.toml`, and `npm --prefix desktop run e2e` |
| Formal proofs / Dafny checkers | `npm run formal:verify` |
| Visual UI shown in guides | `npm --prefix desktop run pictures` |

## Scenarios & expected values

Every new form field or input document needs a golden scenario under `engine/tests/scenarios/` (see [docs/adding-a-scenario.md](docs/adding-a-scenario.md)). Expected values come from only three sources — never a proprietary tax-software export we cannot redistribute:

1. **A CPA-prepared return** (`alex`, `alejandro`, `marcus`).
2. **A fake scenario matching a contributor's privately verified filed return** (`jordan`; drafted with `draftExpected.ts` and locked with `renderScenario.ts --golden` — no real data enters the repo).
3. **An openly licensed benchmark** (`tcb-*`, MIT TaxCalcBench — evaluation-only; preserve the do-not-train canary notices).
