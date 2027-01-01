# Form Engine (`engine/`) — Agent Guide

Read root [AGENTS.md](../AGENTS.md) first for repo-wide rules, safety invariants, and PR conventions. See [engine/README.md](README.md) for contributor setup and public exports, and [docs/batch-forms.md](../docs/batch-forms.md) when working on multi-form batches.

Use the `engine-scripts` skill (`.agents/plugins/openreturn/skills/engine-scripts/SKILL.md`) for `npm run form-engine` and scenario scripts (`renderScenario`, `draftExpected`, `compareFiled`), and the form skills (`catalog-form-fields`, `register-form`, `write-binding-rules`, `update-form`, `verify-form`) for form work.

## Boundaries

`@openreturn/engine` is pure and deterministic: no AI calls, no DB access, no network. Enforced by `engine/tests/unit/boundary.test.ts`; import cycles are banned by `engine/tests/unit/importCycles.test.ts`. In npm commands, target `@openreturn/engine` by name (`npm -w @openreturn/engine ...`), because `-w engine` also matches nested `engine/builder`.

## The `FormField` model

Every output form (1040, 540, 8949, Schedule D, …) is a collection of typed **FormField**s sharing `BaseFormField` (`fieldId`, `label`, `category`, `valueType`, `result`):

- **`category: Category`** — Filing Status rollup bucket: `personal_info | filing_scope | income | deductions_credits | other`.
- **`valueType: FieldValueType`** — `numeric | single_select | text | boolean | date`.

TypeScript enforces both properties; `engine/src/categorization/categorize.ts` reads `field.category` directly. Header fields (identity text, filing-status checkboxes) sit in `EvaluatedForm.fields` alongside numeric lines so the Filing Status panel rolls them up cleanly.

**Adding a new form:** Follow `engine/README.md` — create the form folder under `src/federal/<short>/` or `src/state/<st>/<short>/` (with `catalog.json`), add `spec.ts` (`makeFormSpec` + resolver), register it once in that jurisdiction's `index.ts`, and place source PDFs/sidecars in `sources/<year>/forms/<same subpath>/`.

**Forms without a standalone PDF:** Cut from the publishing booklet (e.g., California Schedule RDP from FTB Pub 737). Commit `blank.cut.json` next to `blank.pdf` naming the publication, sha256, and pages; rebuild via `npm run form-engine -- cut-blank <form> --from=<publication PDF>`. Never redraw pages.

**California Registered Domestic Partners (RDP):** `filing_status.california` may differ from federal status (`californiaFilingStatus` in `engine/src/baseFilingInfo.ts`). California forms always read California status, never federal status. Partner federal/CA amounts arrive as stated answers (`ca_rdp.partner_federal_return`, `ca_rdp.partner_california_amounts`; handled in `engine/src/state/ca/schedule-rdp/partnerCalifornia.ts`). Every other California form that computes amounts wraps its bindings in `withRdpPartnerGaps` (`engine/src/state/ca/schedule-rdp/rdpFiling.ts`). Any new California form must do the same.

## What a binding returns

Each binding in `bindings.ts` returns one of three results:

1. **A value:** the line's amount, text, or checkbox value.
2. **`undefined`:** blank — either nothing applies, or the line is waiting on an answer whose key is listed in `missingInputs` by the form's resolver. Never wait without asking: `engine/tests/integration/requiredInputs.test.ts` fails if a form reads an unlisted answer. Intentionally optional answers live with reasons in `engine/tests/integration/optionalInputs/`. (`npm run test:integration` checks a 10-scenario sample of shared answers; `npm run test:inputs` runs the full matrix.)
3. **`unsupported(reason)`** (`engine/src/types.ts`): one-sentence explanation of an unhandled case on a line the engine otherwise computes. Fields the engine never computes go in the form's `unsupported` list. Never return `undefined` for an engine gap.

### Gap propagation (`gapsOnRead.ts`)

- **A line reading a gap becomes blank behind it:** Because form accessors return `undefined` for both blanks and gaps, `engine/src/gapsOnRead.ts` tracks reads and marks downstream results blank with `behindGap` (root field id + reason) unless the binding returns `unsupported()` itself. Downstream lines inherit the root cause without creating duplicate gaps or blockers.
- **`assumedNone(reason)`** (`engine/src/types.ts`): marks a line with no engine input on returns where nothing indicates the item exists; downstream readers treat it as absent.
- **`readPastGap(form, fieldId, why)`** and **`valueOrGap(form, fieldId)`** (`engine/src/defineForm.ts`): opt-out helpers when a gap does not affect the result or is explicitly handled. Prefer reading lines only when they matter. A line on a form that does not file is never a gap.

### Strict field IDs

- Own-form reads use short keys (`form["line.3"]`); cross-form reads use full IDs (`form["form-1040.line.11b"]`).
- Reading any ID not in a catalog throws and blocks the line (`makeFormAccessor` in `engine/src/defineForm.ts`; IDs from `engine/src/catalogFieldIds.ts`), so typos never silently evaluate as blank. `engine/tests/unit/fieldIdLiterals.test.ts` fails on invalid full ID literals anywhere in `engine/src`.
- For partial grids where some boxes are not printed on the paper form (e.g. Schedule CA line 1i has no column A), use `readIfPrinted(form, fieldId)`.

## Recording rule decisions (`DECISIONS.md`)

When two official texts conflict, guidance allows two readings, a point is ambiguous, an obvious rule is unstated, a CPA-verified return disagrees, or the statute is unclear, **do not stop** — apply the principles in [docs/rule-decisions.md](../docs/rule-decisions.md), decide, and record it:

1. **Row in the folder's `DECISIONS.md`** (e.g. `engine/src/federal/1040/DECISIONS.md`, or `engine/src/facts/DECISIONS.md` for shared code) using the columns of `docs/rule-decisions.md`. ID format: `<folder>-<n>` (e.g. `8990-1`, `facts-1`). Never renumber existing rows, and keep markdown tables compact (header cell `| # |` — never run Prettier on `.md` files).
2. **Code comment** immediately above the binding/function starting with `DECISION (<date>, by the author, <id>):` quoting both texts with block IDs/sources, stating the chosen rule, and explaining why in one sentence. (`grep -rn "DECISION (" engine/src` lists all of them.)
3. **`npm run decisions`** syncs per-folder `DECISIONS.md` rows into `docs/rule-decisions.md` (`-- --check` fails if stale or missing a code comment).
4. **Learning discussion:** Document decisions reaching 1040/540/540NR in a GitHub Learning discussion (see [docs/batch-forms.md](../docs/batch-forms.md)).

**When to ask a person first:** Only for repo-wide structural choices affecting every form (e.g., an external data source like exchange rates, or a new engine output shape). New fact kinds, stated answers, published forms, and non-official input docs are the author's to build. While awaiting a human decision, mark the case `unsupported(reason)` with `DECISION (<date>, <id>):` (omitting "by the author"). Unconflicted doubts/defaults go in the form's `QUESTIONS.md`.

**Hierarchy of authority (decided 2026-12-21):** **Statute → Regulations → Form & instructions.** When the statute and instructions yield different dollars, the statute wins (record the conflict in `DECISIONS.md` and `docs/law-findings.md`). Instructions win only for: (a) documented statutory drafting errors backed by external authority (regulations, rulings, courts — e.g. IRC § 1401(b)(2)(B) citing § 3121(b)(2) vs 26 CFR 1.1401-1(d)(2)(i)), (b) tables/rounding delegated to the IRS, (c) dollar-neutral form mechanics, or (d) statutory amendments not yet effective for the tax year. Pre-2026-12-21 rules following instructions change only in their own explicit PR.

## Form structure & composition patterns

- **Conditional filing on computed lines:**
  - `filesOnlyWithAmountOn` in `defineForm` drops a form after lines settle if the named line is not > 0 (or unchecked box). Own-form blank/gap fields keep the form active so missing inputs remain visible (write unchecked boxes as `false`).
  - `filesWhenItsLines` in `spec.ts` evaluates a form's lines on the settled return when no fact/decision triggered it (`engine/src/filesWhenItsLines.ts`), re-running if it files, gaps, or waits (list `filesByItsLinesFallback` in its resolver). Explicit user decisions win.
- **Required attachments (non-form documents):** Declared in `<form>/requiredAttachments.ts` and linked in `spec.ts` (`attachments`; see `engine/src/requiredAttachments.ts`, decision `facts-7`). Each waits on fact `attachment.<id>[.<instance>] = { documentId }` (missing fact → missing input). Attachments never change line amounts — if amounts require data from the document, return `unsupported(reason)`.
- **Central form section files:** Form 1040 (`engine/src/federal/1040/`) and Form 540 (`engine/src/state/ca/540/`) split rules by paper section (`header.ts`, `income.ts`, `adjustmentsAndDeductions.ts`, `taxAndCredits.ts`, `payments.ts`, `signing.ts`), with `bindings.ts` as an index. Other forms keep rules in their own `bindings.ts`.
- **Self-contained form folders:** Each form's `spec.ts` holds its `makeFormSpec` entry, resolver, `register`, and `copies`; the jurisdiction `index.ts` lists each spec/catalog once. `engine/src/filingInfo.ts` derives `FilingInfo` automatically from registry resolvers. Intentional slot overlaps are allowlisted in `SHARED_SLOTS` (`engine/tests/unit/filingInfoSlots.test.ts` enforces uniqueness for all other slots). `engine/src/facts/index.ts` uses git's union merge driver (`.gitattributes`).
- **Collector lines (`sumWhenAllKnown`):** Lines summing multiple contributing forms (e.g. Form 1040 line 16) name each part explicitly and combine them with `sumWhenAllKnown` (`engine/src/lineAmount.ts`) — each part returns `0` (not filing), `unsupported(reason)` (gap), `undefined` (waiting), or its amount. Avoid chained number checks or reducer lists.
- **Schedule K-1 five-layer pipeline:** Document fact → holding fact → box table → statutory loss limits (basis, at-risk, passive, EBL) → routing (`engine/src/federal/passThrough/README.md`, `receipts.ts`). Forms read items by type, never box number. Unrouted items make Schedule E line 41 `unsupported` so K-1 income is never dropped.
- **Document thresholds live in the engine, not prompts:** E.g., an ISO spread above `ISO_FORM_REQUIRED_ABOVE` ($10,000) keeps `amt.iso_exercise_form_3921` pending until Form 3921 is ingested (`engine/src/isoSpread.ts`).

## Whole-dollar rounding (`engine/src/money.ts`)

Tax-form lines round to the **nearest** whole dollar with `roundDollars()` (`engine/src/money.ts`). `money.ts` owns all engine money math (`sum`, `atLeast`, `roundDollars`, `stepsOf`, `formatDollars`, `sumOrBlank`, `numberOrBlank`, `Money` brand). ESLint bans bare `Math.round`/`ceil`/`floor`/`trunc`, `toFixed`, and `toLocaleString` elsewhere in `engine/src/`.

- **IRS rule:** drop < 50¢, round 50–99¢ up. `roundDollars()` snaps to cents first to prevent float artifacts.
- **Document sums & computed row totals:** keep cents while summing and round only the total (each printed row prints rounded).
- **Calculated lines:** round to nearest dollar (`lookupTax` already returns whole dollars; rate schedules return unrounded values for callers to round).
- **Step rules exception:** "for each $2,500 or part of $2,500" rounds up the step count via `stepsOf()`.
- **Line arithmetic:** lines defined as arithmetic on other lines use those lines' rounded values.
