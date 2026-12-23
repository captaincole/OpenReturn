# Dafny 4.11 Statute-Up Return Checkers (`formal/dafny/`)

**Dafny 4.11** return checkers. Each module writes one tax rule from the text of the law, federal (**26 U.S.C.**, **26 C.F.R.** and the IRS forms and instructions) or California (**Cal. R&TC** and the FTB forms and instructions), and checks a finished return against it.

The modules are added in groups, each after it is converted and a second reader has checked it. `REPORT.md` in each folder lists what is there. A comment can name a module that is not added yet: that rule has no checker in this folder today.

## What Z3 Proofs Establish vs. What Sweeps and Checks Establish

Be precise about the assurance boundary of each verification layer:

1. **Z3 proofs** establish **internal mathematical properties** of each Dafny module's own definitions: arithmetic consistency, conservation, bounds, monotonicity, uniqueness, conflict-zone boundaries, and soundness/completeness of `Check_*` relative to its `Clause_*` predicates — all in exact unbounded integer arithmetic (`Dollars = int`, `BasisPoints = int`, `RoundRatio`) with zero escape hatches (`0` `assume`, `0` `{:verify false}`, `0` `expect`, `0` floating-point `real`). **Z3 proofs do NOT prove that hardcoded statutory dollar thresholds or formulas match Congress's or the California Legislature's enacted text.**
2. **Law-to-model fidelity** is enforced mechanically and procedurally outside Z3:
   - **Authoring from the text.** The first versions were written from `law/` and `corpus.db` packets (`buildPackets.mjs` / `buildTier1Packets.mjs`) without the engine's code. The converted modules were rewritten from the same databases by authors who could read the engine, and a second reader then checked them against the law. `REPORT.md` in each folder lists which modules are converted.
   - **Compiled block-ID constants** (`generateSourceIds.mjs`) generated directly from Canon's read-only `law/*.db` and `corpus.db` into `IrsSourceIds.dfy` / `CaSourceIds.dfy` + `section-blocks.json`, stamped with the exact release versions and SHA-256 digests from `canon/seed/{corpus,law}.manifest.json`. Raw block-ID string literals in module code are forbidden.
   - **Exhaustive subdivision coverage** (`checkCoverage.mjs`): every statutory subdivision (`block_id`) in every `coveredSections` entry of `AllModuleCoverage()` must be either cited by a reachable `Clause_*` in `ClauseCitations()` or explicitly declared in `OutOfScopeSubdivisions()` with a non-trivial justification (`>= 15` characters). The check fails on a silent omission. No GitHub workflow runs the Dafny gates yet: run them before a push.
   - **Static wiring & dead-code audit** (`checkWiring.mjs`, run automatically by `verify.mjs`): fails on any unreachable `Clause_*`, any unused `datatype Facts` field, any `RuleChoice`/`RuleOverride` not wired into code reachable from `Check_*`, any invalid `ClauseCitations()` reference, or any raw block-ID string literal. In a converted module it also requires the code to read each conflict's `.chosen`, and fails on code that cannot change a result (a discarded binding, a test of an override's own id, two equal branches); in the other modules it prints how many such places are left.
   - **Numbers compared with the text** (`checkNumbers.mjs`): a converted module declares each number as `StatuteNumber(2200, "substituting “$2,200” for", IrsSourceIds.USC_s24__h_2)`. The check opens the cited block and fails when it does not print the quote, when the quote does not hold the value, or when the module has any other number except 0 and 1. The quote carries the condition, so two amounts in one block cannot be swapped. The check prints how many modules are converted.
   - **Pass-3 web-verified conflict adjudication** against primary legal authority (statutes, Treasury Regs / 18 CCR, IRS Rev. Ruls / Pubs / Form Instructions, FTB Legal Rulings / Instructions, Tax Court / OTA precedent).
3. **Live sweeps** (`sweepIrs.ts`, `sweepCa.ts`) compile the verified Dafny modules to standalone JavaScript (`generated/IrsChecker.js`, `generated/CaChecker.js`) and cross-check OpenReturn engine form outputs and raw scenario inputs against the Dafny checkers:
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
│   ├── generateSourceIds.mjs   # Generates *SourceIds.dfy + section-blocks.json from Canon SQLite DBs (--check)
│   ├── checkWiring.mjs         # Static audit: reachable Clause_*, used Facts fields, wired conflicts, no raw block IDs
│   ├── checkCoverage.mjs       # Exhaustive subdivision coverage audit via AllModuleCoverage() + section-blocks.json
│   ├── savedReturns.ts         # Prepares each scenario's return once for all sweeps; SAVED_RETURNS=off runs the engine
│   ├── sweepHelpers.ts         # Catalog-validated engine field readers + fail-closed SweepTracker
│   ├── verify.mjs              # Escape-hatch audit + checkWiring + parallel SHA-256 cached Z3 + JS compile
│   ├── listConflicts.mjs       # Prints active in-code conflicts from compiled JS (--irs, --ca, --substantive, --json)
│   ├── buildPackets.mjs        # Corpus/law blind-packet generator (core Federal waves)
│   └── buildTier1Packets.mjs   # Corpus/law blind-packet generator (Tier-1+ IRS & California)
├── irs/                        # Federal (IRC / IRS) modules, sources.manifest.json, IrsSourceIds.dfy,
│                               # section-blocks.json, IrsChecker.dfy, sweepIrs.ts, adjudications, report
└── ca/                         # California (R&TC / FTB) modules, sources.manifest.json, CaSourceIds.dfy,
                                # section-blocks.json, CaChecker.dfy, sweepCa.ts, adjudications, report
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

# Escape-hatch audit + wiring check + parallel Z3 verify + compile standalone JS bundles
npm --prefix formal run dafny:verify
node formal/dafny/scripts/verify.mjs --no-cache       # cold Z3 verification
node formal/dafny/scripts/verify.mjs --scope=irs      # Federal only
node formal/dafny/scripts/verify.mjs --scope=ca       # California only

# Run static wiring & exhaustive statutory subdivision coverage checks standalone
npm --prefix formal run dafny:wiring
npm --prefix formal run dafny:coverage
npm --prefix formal run dafny:numbers                 # numbers against the official text

# Inspect active in-code rule conflicts directly from compiled JS
npm --prefix formal run dafny:conflicts
node formal/dafny/scripts/listConflicts.mjs --irs --substantive
node formal/dafny/scripts/listConflicts.mjs --ca --substantive

# Run live OpenReturn engine sweeps + injected-bug negative tests
npm --prefix formal run dafny:sweep:irs
npm --prefix formal run dafny:sweep:ca
```

Requires Dafny 4.11 (`brew install dafny` on macOS, or set `DAFNY_BIN`) and Node.js with built-in `node:sqlite`.
