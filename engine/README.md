# The Form Engine (`@openreturn/engine`)

[← Back to the README](../README.md)

The deterministic core of OpenReturn. Facts and decisions go in, evaluated tax
forms come out. **No AI anywhere in the math** — every line on every form is
computed by a typed, pure-function derivation you can read, test, and diff.

```
evaluateScenario({ filing, facts, assumptions?, decisions })  →  EvaluatedScenario (all forms + deductions)
pendingInputs(scenario)                                       →  decision + fact keys still needed, assumptions in use, why the result is not figured
readyToFile(pending)                                          →  true when nothing is pending and the result is figured
renderForm(scenario, formId, loadBlankPdf)                    →  filled PDF bytes
```

An assumption is a rough amount in the fact row shape. It fills a fact key
that has no fact and never overrides one (`assumptions.ts`). While any is in
use, `readyToFile` is false.

A return can have nothing left to ask and still no result: a gap leaves the
tax, the payments, the refund or the amount owed blank. `pendingInputs` then
names each gap in `notHandled` (`resultGaps.ts`), and `readyToFile` is false. A
gap that changes no result does not count.

## The package

```
engine/
├── src/        the engine (below)
├── tests/      unit, integration, golden, and the scenarios (tests/README.md)
├── scripts/    renderScenario, draftExpected, compareFiled
├── paths.ts    where the package sits on disk, for offline tooling
└── builder/    @openreturn/builder: dev-time tools that build the engine's
                assets (catalog.json, field types, tax tables; builder/README.md)
```

Other code imports only the `exports` in `package.json`:
`@openreturn/engine` (evaluate, render, pendingInputs, nothingToAsk, readyToFile, FORMS, bindingKind,
DEDUCTION_ITEMS, the FormField and deductions types), `@openreturn/engine/facts` (the fact vocabulary and row types),
`@openreturn/engine/paths`, and `@openreturn/engine/scenarios` (test fixtures).
A deep import does not resolve.

Commands, from the repo root: `npm test` (golden, values only), `npm run test:pdf` (golden with the
filled PDFs; before a pull request merges), `npm run test:unit`,
`npm run test:integration`, `npm run typecheck`. From this folder:
`npx tsx scripts/renderScenario.ts --scenario=<name>`.

`npm run coverage` runs the golden suite under c8 and rewrites
[`docs/coverage.md`](../docs/coverage.md): the lines and branches of the form
code that the scenarios run, and the fields each form supports. It also
rewrites the "Form support" table in the root README: the supported fields
and the tested branches for each jurisdiction and tax year. It prints one
row for each file with the lines that did not run, and writes a page for each
file to `coverage/index.html` (not committed).

## The three rules

1. **The engine imports nothing outside `src/`** — no Mastra, no db
   layer, no AI, no network. The only exceptions: node builtins, `zod`,
   and `pdf-lib`. `tests/unit/boundary.test.ts` enforces this on every
   commit; if your change fails it, the fix is to move code or pass data in,
   never to widen the whitelist casually.
   No two modules import each other, directly or through other modules
   (`tests/unit/importCycles.test.ts`): put a helper that many forms use in a
   file that imports no form, such as `resolverInputs.ts`.
2. **The engine does no I/O.** Callers load fact, assumption and decision rows and pass
   them to `evaluateScenario` — the runtime bridge is the agent's
   `src/mastra/loadScenario.ts`, the only place db and engine meet.
   `renderForm` gets the blank PDF from the caller's `BlankPdfLoader`.
3. **The engine owns its vocabulary.** `facts/rows.ts` defines what a fact
   and a decision look like; the db layer imports those types, not the other
   way around.

## Layout

```
src/
├── index.ts          public API: evaluateScenario, renderForm, pendingInputs, readyToFile
├── pendingInputs.ts  the decision and fact keys the filed forms still need, the assumptions in use, readyToFile
├── resultGaps.ts     the gaps that leave the tax, the payments, the refund or the amount owed blank
├── assumptions.ts    fillGaps: each assumption fills a fact key that has no fact
├── engine.ts         fixpoint evaluator (cross-form refs converge in ≤5 passes)
├── evaluateForms.ts  one pass of the forms: facts + decisions → filing info → every form
├── defineForm.ts     typed binding authoring API (defineForm, stubZero)
├── money.ts          the one module for money math (sum, sumOrBlank, numberOrBlank, atLeast, roundDollars, stepsOf, formatDollars)
├── types.ts          FormField model, DerivationContext
├── filingInfo.ts     facts + decisions → FilingInfo; its type and resolvers come from the registries
├── baseFilingInfo.ts the slots every form shares (identity, filing status, who files) and resolveBaseInfo, which fills them
├── resolverInputs.ts the inputs every resolver reads (facts, decisions, trades) and the helpers that read them
├── catalog.ts        widget catalogs (fieldId → PDF widget inventories)
├── formSpec.ts       the shape of a form's spec.ts (makeFormSpec)
├── registry.ts       composes federal + state into the global FORMS list
├── facts/            fact vocabulary: row shapes + per-kind key conventions
├── data/             federal tables (rate schedules, tax table, std deduction, EIC table) and California tables (rate schedule, tax table, EITC table)
├── worksheets/       IRS/FTB worksheets as pure functions (QDCG, 5695 line 31, …)
├── deductions/       the itemized-deductions catalog, item states and the itemize-or-standard comparison (#92); the totals are Schedule A line 17 and Schedule CA line 29 from a pass as if the return itemizes, and the federal standard side adds a net qualified disaster loss (Form 4684)
├── render/           PDF fill (fillFromCatalog + hand-verified widget overrides)
├── federal/          one folder per federal form (spec.ts, catalog.json, bindings.ts, …) + registry (index.ts);
│                     three folders are not forms: federal/qbi/ holds the code Forms 8995 and 8995-A
│                     share, federal/rentals/ the passive-activity tests Schedule E and Form 8582 share,
│                     and federal/passThrough/ the K-1 items, box tables, loss limits and routes (its README)
└── state/
    ├── index.ts      one import + one spread per supported state
    └── ca/           CA registry + one folder per CA form (+ ca/data/ tables)
```

Each form's folder is its `relativeDir` (`federal/1040`, `state/ca/540`).
The engine keeps `catalog.json` there, next to `bindings.ts`. The source
documents (`blank.pdf`, instructions) use the same subpath in
`sources/<year>/forms/<relativeDir>/`.

## Adding a form

1. Put `blank.pdf` in `sources/<year>/forms/<jurisdiction>/<short>/`.
   Build `catalog.json` and `types.ts` in `src/<jurisdiction>/<short>/` with
   the `catalog-form-fields` skill in Claude Code (no API calls;
   `builder/README.md` has the commands it runs).
2. In `src/<jurisdiction>/<short>/`, add `types.ts` (the form's
   FormFields — every field must declare `category` and `valueType`; TS
   won't compile otherwise), `filingInfo.ts`, and `bindings.ts`. Draft
   the bindings with the `write-binding-rules` skill in Claude Code.
3. Add a `resolve<Form>Info` function in the form's `resolveInfo.ts`.
   Every form needs one: it writes the form's
   must-file entry, `mustFile: { "<formId>": resolveMustFile(…) }`, plus
   any slots the form's `filingInfo.ts` declares. If the form reads an
   answer (a decision, or a fact that is not a document), list it in
   `missingInputs: { "<formId>": missingInputs({ "<key>": value }) }`.
   Otherwise a missing answer leaves a line blank or wrong and nothing
   tells Cade to ask. `tests/integration/requiredInputs.test.ts` fails when you forget.
   An answer that may stay unstated goes in the form's file of
   `tests/integration/optionalInputs/` (`federal-<short>.ts`, `ca-<short>.ts`),
   with the reason.
4. Add `spec.ts` to the form's folder: `export const form<Short>Spec =
   makeFormSpec({ formId, shortId, displayName, relativeDir, register,
   resolveInfo })`, and `copies` when the form prints one copy per item.
   The resolver's return type is the form's part of `FilingInfo`;
   `filingInfo.ts` joins them, so no list names the form's type or
   resolver. In the jurisdiction's `index.ts`, import the spec and the
   `catalog.json` once, and add each to its list.
5. Add golden coverage under `tests/scenarios/`, and a catalog-fill golden
   (`tests/README.md`).

In Claude Code, the `register-form` skill does steps 2–4 with an empty
`bindings.ts` and the catalog-fill golden. `write-binding-rules` then drafts the
lines, and `verify-form` runs every gate. For a form the engine already has,
`update-form` finds the lines a scenario needs that are blank, unsupported
or wrong, and fixes them.

Once a form is registered, a pull request that solves it edits only its own
folders: `spec.ts`, `filingInfo.ts`, `resolveInfo.ts`, `bindings.ts`,
`DECISIONS.md` (a rule decision, with the id `<folder>-<n>`; `npm run
decisions` copies the rows to `docs/rule-decisions.md`), its file of
`tests/integration/optionalInputs/` and its tests. A new fact kind adds one
line to `facts/index.ts`, which git merges with its union driver. If a form
makes you touch another shared file, the registry isn't doing its job —
surface the missing abstraction instead of papering over it.

### Form groups

The resolvers used to be listed in group files. The groups say which forms
work together:

- **Business credits** (Form 3800): Form 8582-CR limits a passive credit
  before Form 3800 takes it; each credit form (4136, 5884, 6478, 6765, 7207,
  7210, 7211, 7213, 7218, 8586 with 8609-A, 8820, 8826, 8834, 8835, 8844,
  8846, 8864, 8874, 8881, 8882, 8896, 8900, 8906, 8908, 8912, 8932, 8933 with
  its Schedules A to F, 8941, 8994, Schedule A (Form 8911), Schedule A (Form
  8936)) adds a source to a line of Form 3800 (`federal/3800/sources.ts`).
  Form 3468 is an investment credit; Form 3800 reads it from the facts.
- **Recapture** of an earlier credit or subsidy: 8828, 8611, 4255.
- **Farm**: 4835, Schedule F, Schedule J, 2210-F.
- **Sales of business property**: 6252 and 8824, which feed 4797.
- **Self-employed**: Schedule SE, 7206.
- **Who claims a dependent**: 8332, 2120. **Credits the IRS checks most**:
  8862, 8867.
- **Refund**: 8379, 1310 (8888 splits the refund).
- **Disclosure**: 8275, 8275-R, 8886. **Treaty**: 8833. **Territory**: 4563.
  **Preference** (how the IRS writes to a person): Schedule LEP, 9000.
- **Debt and loss**: 982 (Schedule 1 and Schedule CA read it), 172, 8990 (the
  limit on business interest; Schedule C reads it).
- **Others**: 8958 (community property), 8697 (long-term contracts), 965-A
  (foreign corporations), 8859 (D.C. homebuyer credit).

## Adding a state

1. Create `state/<st>/` containing the state's forms (steps 2 to 4 above per
   form), its `index.ts` exporting `<ST>_SPECS` (a tuple, `as const`),
   `<ST>_FORMS` + `<ST>_CATALOGS`, and its
   data tables under `state/<st>/data/`.
2. Add one import + two spreads in `state/index.ts`, and the state's
   `<ST>_SPECS` to the `FilingInfo` type in `filingInfo.ts`.

That's the whole diff outside your state's folder. States may read core and
federal results (CA 540 reads federal AGI cross-form) but never each other.

## Conventions

- **All money math goes through `money.ts`.** Whole-dollar rounding is
  `roundDollars()`, the nearest dollar (the IRS rule) — see AGENTS.md for
  the evidence and the one exception ("or part" step rules, `stepsOf()`,
  round up by definition). Lint bans `Math.round` / `ceil` / `floor` /
  `trunc`, `toFixed`, and `toLocaleString` elsewhere in the engine.
- **Never invent a number.** A field whose inputs are missing evaluates to
  `blocked` with a reason — that's what feeds the open-questions list.
- **Tax years are parameter-keyed data** (tables take `taxYear`), not
  directory-per-year. The source documents in `sources` are by
  year; how the engine's rules change by year is still open. Decide it
  when a second filing year ships.
