# California (FTB) Dafny 4.11 Statute Checker Report

## Assurance Boundary (What Each Gate Proves)

Consistent with [../README.md](../README.md):

1. **Z3 proofs (`verify.mjs --scope=ca`)** establish **internal mathematical properties** of each California Dafny module's own definitions (arithmetic consistency, bounds, monotonicity, conservation, conflict-zone characterization, and soundness/completeness of `Check_*` relative to `ReturnObeys_*` / `Clause_*`) in exact unbounded integer arithmetic (`Dollars = int`, `BasisPoints = int`, `RoundRatio`) with zero escape hatches. **Z3 proofs do not prove that hardcoded statutory dollar thresholds or formulas match the California Legislature's enacted text.**
2. **Law-to-model hygiene** is enforced mechanically and procedurally outside Z3:
   - **Blind authoring** from verbatim `ca.db` (Cal. R&TC) and `corpus.db` (2025 FTB forms/instructions) packets with zero visibility into `engine/src/`.
   - **Compiled `CaSourceIds` (`generateSourceIds.mjs --scope=ca --check`)**: `436` compiled block-ID constants across `27` Cal. R&TC sections and cited FTB corpus blocks; raw block-ID string literals are banned.
   - **Static wiring & dead-code audit (`checkWiring.mjs`)**: `0` violations across `18` modules (`652` reachable `Clause_*` functions, `415` used `Facts` fields, every `RuleChoice`/`RuleOverride` wired into `Check_*`).
   - **Exhaustive subdivision coverage (`checkCoverage.mjs --scope=ca`)**: `CaChecker.AllModuleCoverage()` accounts for 100% of statutory subdivisions across all `18` modules (`29` covered section entries, `202` subdivisions: `126` cited by reachable `Clause_*`, `76` explicitly scoped out with `>= 15`-char justifications, `0` silently omitted).
   - **In-module scope limits**: Scope exclusions (including `R&TC § 17048(a)` Tax Table `<= $100,000` in `CA_RTC_17041_TaxBrackets` / `CA_RTC_17041_NR_NonresidentRatio` and FTB 3805E `>= 4`-decimal precision in `CA_RTC_18031_InstallmentLikeKind`) are enforced inside the `.dfy` modules themselves, not only in sweep filters.
   - **Pass-3 external legal adjudication** in [CONFLICT_ADJUDICATIONS.md](./CONFLICT_ADJUDICATIONS.md).
3. **Catalog-validated, fail-closed live sweep (`sweepCa.ts`)** cross-checks OpenReturn's TypeScript engine outputs and raw `scenario.facts` / `scenario.decisions` against the compiled standalone JS bundle (`formal/dafny/generated/CaChecker.js`, `1439.3 KB`):
   - Every form field read goes through `../scripts/sweepHelpers.ts` (`assertCatalogFieldId` against `engine/src/catalogFieldIds.ts`), so any nonexistent or renamed catalog field throws immediately.
   - **Zero self-copied fields**: No `ReturnSnapshot` or `Facts` field is copied from any Dafny `Expected*`, `ComputeExpected*`, or `Clause__*` helper.
   - **Raw scenario inputs**: Filing status, RDP status, DOB (`identity.dob` / `identity.spouse.dob` -> age 65+ senior), blindness (`identity.blind` / `identity.spouse.blind`), claimable-as-dependent flags (`ca_return.claimable_as_dependent` etc.), spouse flags, and CA residency (`decisions.scope.ca_residency`) are read directly from `scenario.facts` / `scenario.decisions`.
   - **Fail-closed exit**: `SweepTracker.finish("CA-FTB-18")` exits non-zero (`1`) on any live scenario violation or any missed injected-bug negative test.

---

## Automated Verification Gate Summary

| Gate | Command | Exact Result |
|---|---|---|
| 1. Compiled source IDs | `node formal/dafny/scripts/generateSourceIds.mjs --scope=ca --check` | **PASS** — `27` sections, `436` blocks UP TO DATE |
| 2. Escape-hatch + Wiring + Z3 + JS | `node formal/dafny/scripts/verify.mjs --scope=ca` | **PASS** — `21` `.dfy` files (`20,692` LOC, `0` escape hatches); Wiring: `18` modules, `652` reachable clauses, `415` `Facts` fields, `0` violations; Z3: **`714` verified, `0` errors**; JS bundle `1439.3 KB` |
| 3. Subdivision coverage | `node formal/dafny/scripts/checkCoverage.mjs --scope=ca` | **PASS** — `18` modules, `29` covered sections, `202` subdivisions (`126` cited, `76` explicitly scoped out, `0` silently omitted) |
| 4. Conflict registry | `node formal/dafny/scripts/listConflicts.mjs --ca` | **PASS** — **`70` unique conflict IDs** (`0` duplicates; `34` `--substantive`; `18` contested rules web-adjudicated in `CONFLICT_ADJUDICATIONS.md`) |
| 5. Live engine sweep | `npx tsx formal/dafny/ca/sweepCa.ts` | **`417 / 418` live checks passed**, **`11 / 11` negative tests caught**; **fails closed (exit `1`)** on `1` real engine bug (`rianna` Form 540NR Line 39 double-rounding in `engine/src/money.ts:59`) |

---

## Live Scenario Sweep (`npx tsx formal/dafny/ca/sweepCa.ts`)

Sweeps **10** live California FTB checkers across all **113** applicable TY 2025 OpenReturn scenarios (`form-540`, `form-540nr` + `schedule-ca-540nr`, `schedule-p`, `schedule-s`, `form-3461` + `schedule-ca`, `form-3526` + `schedule-ca`, `form-3510` + `schedule-p`) plus **11** injected-bug negative tests:

| Checker Module | Engine Forms Checked | Checked | Passed | Viol. | Skip | Notes |
|---|---|---:|---:|---:|---:|---|
| `CA_RTC_17043_MentalHealthTax` | `form-540` | 102 | 102 | 0 | 2 | Skips Form 5870A |
| `CA_RTC_17041_TaxBrackets` | `form-540` (TI > `$100k`) | 60 | 60 | 0 | 44 | `<= $100k` Tax Table guarded in-module by `§ 17048(a)`; 19-arg `Facts` |
| `CA_RTC_17054_ExemptionCredits` | `form-540` | 102 | 102 | 0 | 2 | 12 printed Form 540 fields; raw `scenario.facts` for DOB/blind/claimable; skips RDP |
| `CA_RTC_17073_5_StandardDeduction` | `form-540` | 94 | 94 | 0 | 10 | Raw `scenario.facts` for DOB/blind/claimable/MFS-itemizes; skips itemized/dependent/RDP |
| `CA_RTC_17041_NR_NonresidentRatio` | `form-540nr`, `schedule-ca-540nr` | 5 | 4 | **1** | 4 | Real `schedule-ca-540nr` Part IV L3/L4 & `form-540nr` L54; catches real engine bug on `rianna` Line 39 (see below) |
| `CA_RTC_17062_AMT` | `schedule-p` | 31 | 31 | 0 | 1 | 20 printed Schedule P Parts I & II fields only |
| `CA_RTC_18001_OtherStateTaxCredit` | `schedule-s` | 16 | 16 | 0 | 0 | Raw `decisions.scope.ca_residency`; engine-derived eligibility & unused credit |
| `CA_RTC_17551_ExcessBusinessLoss` | `form-3461`, `schedule-ca` | 3 | 3 | 0 | 0 | Reads printed `schedule-ca` L8p col C & L8z col B directly |
| `CA_RTC_17201_InvestmentInterest` | `form-3526`, `schedule-ca` | 2 | 2 | 0 | 0 | Passes under `DEFAULT_POLICY` after Pass-3 adjudication; reads `schedule-ca` Part II L9 direction |
| `CA_RTC_17063_PriorYearAmtCredit` | `form-3510`, `schedule-p` | 3 | 3 | 0 | 0 | 33 printed fields including `schedule-p` Part III L10 cols A/B/D |
| **TOTAL (10 Checkers)** | | **418** | **417** | **1** | | **11 / 11 negative tests caught** |

### Real Engine Divergence Caught by Fail-Closed Sweep (`rianna`)

- **Scenario:** `rianna` (`form-540nr`, `CA_RTC_17041_NR_NonresidentRatio`)
- **Violation:** Form 540NR Line 39 (`form-540nr.1.line.39_ca_prorated_exemption_credits`): Dafny exact integer `RoundRatio(153 * 2843, 10000) == 43`, engine produces `44` (cascading `-$1` onto Lines 40, 42, 63, and 74).
- **Root cause:** `engine/src/money.ts:59` (`roundDollars`) rounds `153 * 0.2843 = 43.4979` to cents first (`43.50`) and then rounds half-up to dollars (`44`), a double-rounding error fixed separately in `fix/money-round-dollars-double-rounding`. `sweepCa.ts` intentionally does not paper over this bug and exits with code `1` under `SweepTracker.finish("CA-FTB-18")` until the engine fix lands on the base branch.

### Injected-Bug Negative Tests (`11 / 11` caught)

1. `CA_17043` MFJ `$1.5M` zero surtax bug
2. `CA_17041` off-by-`$1` tax (19-arg `Facts`)
3. `CA_17041` in-module `R&TC § 17048(a)` `<= $100k` Tax Table scope guard
4. `CA_17073_5` illegal senior standard deduction add-on
5. `CA_17054` skipped AGI phaseout (12-arg printed snapshot)
6. `CA_17041_NR` unprorated nonresident deduction bug
7. `CA_17062` wrong AMT rate (20-arg printed snapshot)
8. `CA_18001` illegal AZ reverse credit for CA resident
9. `CA_17551` illegal NOL conversion
10. `CA_17201` wrong Schedule CA column direction
11. `CA_17063` credit exceeds regular-minus-TMT limit (33-arg snapshot)

---

## Module Inventory (18 California R&TC Modules)

`CA_RTC_17041_TaxBrackets`, `CA_RTC_17041_NR_NonresidentRatio`, `CA_RTC_17043_MentalHealthTax`, `CA_RTC_17053_98_PteCredit`, `CA_RTC_17054_ExemptionCredits`, `CA_RTC_17062_AMT`, `CA_RTC_17063_PriorYearAmtCredit`, `CA_RTC_17072_ScheduleCA_Conformity`, `CA_RTC_17073_5_StandardDeduction`, `CA_RTC_17085_EarlyDistPenalty`, `CA_RTC_17201_InvestmentInterest`, `CA_RTC_17250_Depreciation`, `CA_RTC_17551_ExcessBusinessLoss`, `CA_RTC_17561_PassiveLoss`, `CA_RTC_18001_OtherStateTaxCredit`, `CA_RTC_18031_InstallmentLikeKind`, `CA_RTC_18151_CapitalGains`, `CA_RTC_19136_17041g_EstTaxKiddie`
