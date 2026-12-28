# Dafny 4.11 Statute-Up Return Checkers (`formal/dafny/`)

Independent, clause-atomic **Dafny 4.11** return checkers translated blindly from verbatim federal (**26 U.S.C.**, **26 C.F.R.**, and IRS forms/instructions) and California (**Cal. R&TC** and FTB forms/instructions) tax law.

## What Z3 Proofs Establish vs. What Sweeps and Checks Establish

Be precise about the assurance boundary of each verification layer:

1. **Z3 proofs** establish **internal mathematical properties** of each Dafny module's own definitions: arithmetic consistency, conservation, bounds, monotonicity, uniqueness, conflict-zone boundaries, and soundness/completeness of `Check_*` relative to its `Clause_*` predicates — all in exact unbounded integer arithmetic (`Dollars = int`, `BasisPoints = int`, `RoundRatio`) with zero escape hatches (`0` `assume`, `0` `{:verify false}`, `0` `expect`, `0` floating-point `real`). **Z3 proofs do NOT prove that hardcoded statutory dollar thresholds or formulas match Congress's or the California Legislature's enacted text.**
2. **Law-to-model fidelity** is enforced mechanically and procedurally outside Z3:
   - **Blind authoring** from verbatim `law/` and `corpus.db` packets (`buildPackets.mjs` / `buildTier1Packets.mjs`) with zero visibility into `engine/src/`.
   - **Compiled block-ID constants** (`generateSourceIds.mjs`) generated directly from Canon's read-only `law/*.db` and `corpus.db` into each statute folder's `SourceIds.dfy` + `section-blocks.json`, stamped with the exact release versions and SHA-256 digests from `canon/seed/{corpus,law}.manifest.json`. Raw block-ID string literals in module code are forbidden.
   - **Exhaustive subdivision coverage** (`checkCoverage.mjs`): every statutory subdivision (`block_id`) in every `coveredSections` entry of each module's `Coverage()` must be either cited by a reachable `Clause_*` in `ClauseCitations()` or explicitly declared in `OutOfScopeSubdivisions()` with a non-trivial justification (`>= 15` characters). Silent omission fails CI.
   - **Static wiring & dead-code audit** (`checkWiring.mjs`, run automatically by `verify.mjs`): fails on any unreachable `Clause_*`, any unused `datatype Facts` field, any `RuleChoice`/`RuleOverride` not wired into code reachable from `Check_*`, any invalid `ClauseCitations()` reference, or any raw block-ID string literal. In a converted module it also requires the code to read each conflict's `.chosen`, and fails on code that cannot change a result (a discarded binding, a test of an override's own id, two equal branches); in the other modules it prints how many such places are left.
   - **Numbers compared with the text** (`checkNumbers.mjs`): a converted module declares each number as `StatuteNumber(2200, "substituting “$2,200” for", IrsSourceIds.USC_s24__h_2)`. The check opens the cited block and fails when it does not print the quote, when the quote does not hold the value, or when the module has any other number except 0 and 1. The quote carries the condition, so two amounts in one block cannot be swapped. Modules are converted one at a time; `IRC_024_ChildTaxCredit.dfy` is the first, and the check prints how many are done.
   - **Pass-3 web-verified conflict adjudication** against primary legal authority (statutes, Treasury Regs / 18 CCR, IRS Rev. Ruls / Pubs / Form Instructions, FTB Legal Rulings / Instructions, Tax Court / OTA precedent).
3. **Live sweeps** (`sweepIrs.ts`, `sweepCa.ts`) run each registered statute's dedicated `<id>/sweep.ts` against its independently compiled standalone JavaScript bundle (`generated/<scope>/<id>.js`) and cross-check OpenReturn engine form outputs and raw scenario inputs against the Dafny checker:
   - Every field read goes through `sweepHelpers.ts`, which validates the field ID against `engine/src/catalogFieldIds.ts` (so typos or renamed catalog fields throw immediately instead of silently reading `0`).
   - Every sweep runs injected-bug negative tests and fails non-zero (`SweepTracker.finish`) on any violation or missed negative test.
4. **In-module scope limits (no sweep-only exclusions):** Every scope limit (for example, IRS Tax Table `< $100,000`, Form 6251 Part III, or any excluded statutory paragraph) **must** be declared inside the `.dfy` module itself (both in its preconditions/guards and in its `OutOfScopeSubdivisions()`), never hidden solely in sweep filter predicates.
5. **Engine-Scope Input Rule (Phase 1 vs. Phase 2):**
   - **Phase 1 (Current Scope — Engine Verification):** Proves the deterministic tax **engine** computes form lines accurately. A `Facts` field in a Dafny module is acceptable as an input when the engine takes the same value as a **fact key** or an intake **decision key** (e.g., filing status, § 1031 qualification, material/active participation, broker-reported Form 8949 wash-sale adjustments, trade-or-business status). Conversely, anything the **engine computes** (e.g., Form 6251 Part I AMTI, Form 5329 exception caps, Form 8801 Line 4 add-back, Form 5695 Line 14/31 credit limits) must be computed inside the Dafny checker rather than accepted as an opaque input.
   - **Phase 2 (Planned Expansion — Intake Validation):** Validating the raw tax facts and legal determinations made by Cade and Canon at intake is tracked as a separate follow-on expansion.

## Directory Layout

```
formal/dafny/
├── README.md                   # This guide
├── CONFLICTS.md                # In-code conflict taxonomy + Pass-3 web adjudication protocol
├── shared/
│   └── TaxCore.dfy             # Exact integer math, FilingStatus, RuleChoice/RuleOverride,
│                               # ClauseViolation, OutOfScopeBlock, ClauseCitation, ModuleCoverage
├── scripts/
│   ├── statutes.mjs            # Canonical registry loader (<scope>/statutes.json -> isolated statute folders)
│   ├── generateSourceIds.mjs   # Generates per-statute SourceIds.dfy + section-blocks.json from Canon SQLite DBs (--check)
│   ├── checkWiring.mjs         # Static audit: reachable Clause_*, used Facts fields, wired conflicts, no raw block IDs
│   ├── checkNumbers.mjs        # Verifies every StatuteNumber quote against verbatim law/corpus text
│   ├── checkCoverage.mjs       # Exhaustive subdivision coverage audit via module Coverage() + section-blocks.json
│   ├── checkEvidence.mjs       # Checks published evidence URLs in each statute's CONFLICT_ADJUDICATIONS.md
│   ├── listConflicts.mjs       # Prints active in-code conflicts from compiled per-statute JS bundles
│   ├── verify.mjs              # Escape-hatch audit + checkWiring + parallel SHA-256 cached Z3 + per-statute JS compile
│   ├── savedReturns.ts         # Fingerprint-cached OpenReturn engine evaluation shared across sweeps
│   ├── sweepHelpers.ts         # Catalog-validated engine field readers + fail-closed SweepTracker
│   ├── excludedIncome.ts       # §§ 931/933 territory excluded-income helper for MAGI sweeps
│   ├── buildDuvet.mjs          # Duvet-style traceability generator: desktop/src/data/statute-coverage.json + HTML workbench
│   ├── duvetHtml.mjs           # Self-contained offline HTML template for buildDuvet.mjs
│   ├── buildPackets.mjs        # Corpus/law blind-packet generator (core Federal waves)
│   └── buildTier1Packets.mjs   # Corpus/law blind-packet generator (Tier-1+ IRS & California)
├── irs/                        # Federal (IRC / IRS) statutes
│   ├── statutes.json           # Explicit registry of active statute folders (unlisted WIP folders sit inert)
│   ├── sweepIrs.ts             # Runs each registered statute's <id>/sweep.ts in parallel (--statute=<id>)
│   ├── REPORT.md               # Summary of verified Federal statutes and gate results
│   └── <statute-id>/           # Strictly isolated per-statute folder (e.g., irc-024/, irc-164/, irc-199a/):
│       ├── <Module>.dfy        #   Dafny 4.11 checker module (includes ../../shared/TaxCore.dfy + SourceIds.dfy)
│       ├── sources.manifest.json   # Exact law/corpus sections & blocks cited by this statute
│       ├── SourceIds.dfy       #   Generated compiled block-ID constants for this statute only
│       ├── section-blocks.json #   Generated subdivision list for this statute's covered sections
│       ├── CONFLICT_ADJUDICATIONS.md # Pass-3 web-verified adjudications & evidence links for this statute
│       └── sweep.ts            #   Dedicated engine sweep + injected-bug negative tests for this statute
└── ca/                         # California (R&TC / FTB) statutes (same per-statute folder layout)
```

## 3-Pass Verification Workflow

1. **Pass 1 — Blind Authoring + Wiring + Z3 + Coverage:** Generate compiled source-ID constants (`dafny:source-ids`), author each `.dfy` module strictly from its extracted statute/instruction packet (`buildPackets.mjs` / `buildTier1Packets.mjs`) with zero visibility into `engine/src/`, cite only compiled `*SourceIds` constants, declare every scope limit in `OutOfScopeSubdivisions()`, verify with `dafny:verify` (escape-hatch audit + `checkWiring.mjs` + Z3 + JS compile), and verify 100% subdivision accounting with `dafny:coverage`.
2. **Pass 2 — Live Engine Sweep & Injected-Bug Tests:** Run `sweepIrs.ts` / `sweepCa.ts` using `sweepHelpers.ts` (catalog-validated field reads + fail-closed `SweepTracker`) across every applicable TY 2025 OpenReturn scenario plus injected-bug negative tests.
3. **Pass 3 — Web-Verified Conflict Adjudication:** Extract every substantive in-code conflict (`listConflicts.mjs --substantive`), verify against primary external authority (26 U.S.C., 26 C.F.R., Cal. R&TC, 18 CCR, IRS Rev. Ruls / Pubs / Form Instructions, FTB Instructions, Tax Court / SBE / OTA precedent), flip any erroneous Pass-1 defaults, and record citations in `irs/CONFLICT_ADJUDICATIONS.md` and `ca/CONFLICT_ADJUDICATIONS.md`.

## Commands

Run from `formal/` (or repo root via `npm --prefix formal run ...`):

```bash
# Generate or verify compiled source-ID constants & section-blocks.json from Canon DBs
npm --prefix formal run dafny:source-ids
npm --prefix formal run dafny:source-ids:check

# Escape-hatch audit + wiring check + parallel Z3 verify + compile standalone per-statute JS bundles
npm --prefix formal run dafny:verify
node formal/dafny/scripts/verify.mjs --no-cache       # cold Z3 verification
node formal/dafny/scripts/verify.mjs --scope=irs      # Federal only
node formal/dafny/scripts/verify.mjs --statute=irc-164 # single statute only

# Run static wiring, number-quote, subdivision coverage, and evidence checks standalone
npm --prefix formal run dafny:wiring
npm --prefix formal run dafny:numbers                 # numbers against the official text
npm --prefix formal run dafny:coverage
npm --prefix formal run dafny:evidence

# Inspect active in-code rule conflicts directly from compiled JS
npm --prefix formal run dafny:conflicts
node formal/dafny/scripts/listConflicts.mjs --statute=irc-164

# Run live OpenReturn engine sweeps + injected-bug negative tests
npm --prefix formal run dafny:sweep:irs
npx tsx formal/dafny/irs/irc-164/sweep.ts             # single statute sweep standalone

# Generate or check the Duvet-style statute coverage JSON (desktop LawReader) + offline HTML workbench
npm --prefix formal run dafny:duvet
npm --prefix formal run dafny:duvet:check
# Point at another worktree's formal/dafny folder to preview unmerged modules:
node formal/dafny/scripts/buildDuvet.mjs --dafny-root=/path/to/formal/dafny --html=/tmp/duvet-report.html --json=/tmp/statute-coverage.json
```

Requires Dafny 4.11 (`brew install dafny` on macOS, or set `DAFNY_BIN`) and Node.js with built-in `node:sqlite`.
