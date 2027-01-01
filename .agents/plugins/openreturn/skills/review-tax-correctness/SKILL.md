---
name: review-tax-correctness
description: Adversarial multi-pass tax-correctness review of an engine or sources diff against primary authorities (Statute -> Regulations -> IRS/FTB Instructions) via Canon's CLI, with a Skeptic pass that refutes false positives. Required before opening any PR that changes engine/ or sources/.
argument-hint: "[base..head | PR#<n>]  (defaults to origin/main..HEAD)"
---

# Review tax correctness (Finder + Skeptic)

Run this skill with your strongest available reasoning model **before** opening or requesting review on any PR that changes `engine/` or `sources/`. Spend real tokens here so maintainers receive clean, authority-backed rules.

*(Harnesses that support JS workflow orchestration can also run `.agents/workflows/tax-correctness-review.js` directly.)*

## Prerequisites

Verify Canon's reference library and law library are available locally (do not ground findings from memory):

```bash
npm run -s corpus -- search "filing status" --doc-id irs-1040-inst-2025
npm run -s corpus -- law search "adjusted gross income"
```

If `corpus.db` is missing, run `npm run corpus -- fetch` (and `npm run corpus -- law fetch` for statutes/regulations) before continuing.

## Authority hierarchy (mandatory)

1. **Statute** (Internal Revenue Code 26 U.S.C. / California R&TC) — via `npm run -s corpus -- law search "<words>"` and `law read "<cite>"` (`--jurisdiction CA` / `"CA 17041(a)"` for California).
2. **Regulations** (26 C.F.R. Parts 1 & 301) — via `law search --source regulations` and `law read`.
3. **IRS / FTB Form & Instructions** — via `npm run -s corpus -- search "<words>"`, `read <blockId>`, and `cite <blockId>`.

When the **statute and instructions give different dollars**, **the statute wins** (see `engine/AGENTS.md` for the four narrow exceptions: documented statutory drafting error backed by external authority, IRS-delegated tables/rounding, dollar-neutral form mechanics, or an amendment not yet effective for the tax year). Every conflict must be recorded in the form's `DECISIONS.md` with a matching `DECISION (...)` code comment.

## Phase 1 — Scope

1. Inspect the diff with rename detection: `git diff -M <base>..<head> -- engine sources`.
2. Split into coherent review units (each form's bindings/resolver, worksheet, tax table, money math, fact derivation, or scenario expected values) and tag each unit with its authority (`irs`, `ftb`, or both).
3. Skip pure renames, formatting, or comments that cannot alter computed outputs.

## Phase 2 — Find (run per unit/authority, in parallel if subagents are available)

For each unit, read the full changed files at `<head>` and verify:

- **Primary authority match:** Formulas, thresholds, phase-outs, limits, filing triggers (`resolveInfo`, `filesOnlyWithAmountOn`, `filesWhenItsLines`), and cross-form line feeds match Statute → Regulations → Instructions.
- **No silent gaps or missing inputs:** Unhandled cases return `unsupported(reason)` (never blank `undefined`); every answer read is listed in `missingInputs` (never silenced in `optionalInputs` if it changes dollars).
- **Money math & rounding:** Uses `engine/src/money.ts` (`roundDollars`, `sum`, `stepsOf`) — whole-dollar nearest rounding on document sums and calculated lines, no bare `Math.round`/`ceil`/`floor`.
- **Conflict recording:** Any authority conflict has a `DECISIONS.md` row and `DECISION (...)` comment quoting both texts verbatim.
- **Tests & scenarios:** Unit tests cover boundary/edge cases and golden scenarios lock the behavior without inventing unverified numbers.
- **Optional second opinion:** For federal constants or formulas, run the `cross-check-policyengine` skill to spot parameter or threshold mismatches (still decide strictly from primary authorities).

Every finding **must** include:
- Exact file and line
- Verbatim authority quote verified with `npm run -s corpus -- cite <blockId>` or `law read`
- Concrete synthetic failure scenario (inputs → engine value vs. required value)
- Severity (`high` | `medium` | `low`)

Never use real taxpayer figures.

## Phase 3 — Skeptic challenge (separate pass / fresh subagent)

Try to **refute** every finding from Phase 2:
1. Re-run `cite` / `law read` to verify the quote exists verbatim and applies in context (check exceptions, effective dates, and overriding lines).
2. Trace the failure scenario through the actual code at `<head>` to confirm the engine truly produces the wrong value.
3. Check whether this PR introduced or exposed the bug (compare against `<base>`).
4. Mark each finding `stands`, `refuted`, or `out_of_scope` (note rare out-of-scope edge cases under `uncovered`).

## Fix loop & PR receipt

If **any `high` finding** (or more than 3 `medium` findings) stands, fix them, re-run tests (`verify-form` skill for form changes), and re-run this review (up to 3 passes).

Include this compact receipt in your PR description:

```markdown
- **Self-review:** `review-tax-correctness` (<model>, <N> pass(es)) — checked against <statutes/regs/instructions>; fixed <summary or "0 standing findings">; uncovered edge cases: <none or list>.
```
