# Federal (IRS) Pass-3 Conflict Adjudication Ledger

> **Scope:** All **19** genuinely contested Federal (IRC / IRS) statutory conflicts surfaced across the **53** Tier-1+ Federal Dafny 4.11 modules in `formal/dafny/irs/` (`79` total active in-code annotations registered in `IrsChecker.ActiveRuleConflicts()`).
>
> **Methodology:** Per [../CONFLICTS.md](../CONFLICTS.md) (**Pass 3**), **Gemini Neon (High)** independently researched each conflict via live web search against primary enacted law (**26 U.S.C.** through OBBBA Pub. L. 119-21, **26 C.F.R.**, IRS Revenue Rulings / Rev. Procs / Notices / 2025 Form Instructions & Publications, and Tax Court / appellate precedent).
>
> **Registry hygiene updates (post-PR #1174 review):**
> - Renamed **`8606-1`** -> **`408D-PRIOR-15C-BASIS`** (`IRC_408_ProRataIraBasis.dfy`) and **`8959-F3`** -> **`1401B2B-SCRIVENER-3101`** (`IRC_3101_AdditionalMedicare.dfy`) so conflict IDs cite the controlling statute rather than form-box shorthand.
> - Grounded `§ 38(c)(6)(E)` directly in `IRC_038_GeneralBusinessCredit.dfy` and removed two non-conflict `38-*` records (`IRC_038_GeneralBusinessCredit` now exports only `38-CARRYOVER-SCOPE`; total active records `81 -> 79`).
> - Updated **`170MT-B1B-OFFSET`** (`IRC_170_MultiTierCharity.dfy`) to `effective_date` (`No10PctOffset` under TY 2025 law vs `With10PctOffset` under OBBBA TY 2026+) and added **`1212b-SEC151-2025`** (`IRC_1211_1212_CapitalLossLimit.dfy`, `effective_date`) requiring add-back of the TY 2025–2028 OBBBA `§ 151(d)(5)(C)` senior deduction under `§ 1212(b)(2)(B)(ii)` for 2025->2026 capital loss carryovers.

## Scorecard

| Verdict | Count | Action |
|---|---:|---|
| **`FLIP_DEFAULT`** | **4** | Flipped `ACTIVE_*_RULE` default in `.dfy` + re-verified Z3 (added `Lemma_Post2010StockZeroAMTPreference`) |
| **`CPA_DECISION_REQUIRED`** | **2** | Retained e-file / conservative default; flagged for CPA sign-off |
| **`CONFIRMED`** | **13** | Verified blind Pass-1 default against primary external authority |

---

## 1. Four `FLIP_DEFAULT` Fixes Applied

| # | Conflict ID | Module | Flipped Default (`Before` -> `After`) | Primary Legal Authority |
|---|---|---|---|---|
| 1 | **`170MT-B1B-OFFSET`** *(reclassified `effective_date`)* | `IRC_170_MultiTierCharity.dfy` | `With10PctOffset` -> **`No10PctOffset`** *(TY 2025)* | **OBBBA Pub. L. 119-21 § 70425(b)(2)(B)(ii) & § 70425(c)** (effective TY 2026+); [26 U.S.C. § 170](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section170); [2025 IRS Pub. 526 WS 2 L19–24](https://www.irs.gov/publications/p526) |
| 2 | **`1202-AMT-PREFERENCE-XREF-MISSING`** | `IRC_1202_QSBS.dfy` | `AllNon100PctTiers` -> **`AcquiredOnOrBefore20100927Only`** (7% ONLY for `<= 2010-09-27`; `$0` for ALL post-Sep. 27, 2010 stock incl. OBBBA 3/4/5-yr tiers) | **OBBBA Pub. L. 119-21 § 70431(a)(4)(A)–(B)** amending [26 U.S.C. § 57(a)(7)](https://www.law.cornell.edu/uscode/text/26/57) (`IrsSourceIds.USC_s57__a_7`) & striking `§ 1202(a)(4)(C)` ([26 U.S.C. § 1202](https://www.law.cornell.edu/uscode/text/26/1202)) |
| 3 | **`8621-1291C3-INTEREST-BASE`** | `IRC_1291_1296_PFIC.dfy` | `GrossIncrease1291c2` -> **`NetIncreaseLine16e`** | [26 U.S.C. § 1291(g)(1)(C)(ii)](https://www.law.cornell.edu/uscode/text/26/1291); `Prop. Treas. Reg. § 1.1291-5(b)–(c)`; [IRS Form 8621 Inst. L16e–16f](https://www.irs.gov/instructions/i8621) |
| 4 | **`25D-FUELCELL-CAP`** | `IRC_025C_025D_ResidentialEnergy.dfy` | `ContinuousFormLine10` -> **`DiscreteHalfKwStatute`** | [26 U.S.C. § 25D(b)(1)](https://www.law.cornell.edu/uscode/text/26/25D); [2025 IRS Form 5695 Inst. Line 10](https://www.irs.gov/instructions/i5695) (*"may only be claimed in half kW increments"*); [IRS Notice 2013-70](https://www.irs.gov/pub/irs-drop/n-13-70.pdf) |

---

## 2. Two `CPA_DECISION_REQUIRED` Escalations

| # | Conflict ID | Module | Safe Default | Unresolved Primary Clash |
|---|---|---|---|---|
| 1 | **`25C-B2-CATEGORY-VS-ITEM`** | `IRC_025C_025D_ResidentialEnergy.dfy` | `PerCategoryForm5695` | [26 U.S.C. § 25C(b)(2)](https://www.law.cornell.edu/uscode/text/26/25C) & [IRS FS-2025-01](https://www.irs.gov/newsroom/frequently-asked-questions-about-energy-efficient-home-improvements-and-residential-clean-energy-property-credits) cap residential energy property at `$600` **"per item"** (within `$1,200` annual cap), whereas [2025 Form 5695 Part II Sec. B](https://www.irs.gov/pub/irs-pdf/f5695.pdf) sums all units per category and prints *"Do not enter more than $600"* on Lines 22d/23d/24d/25e (enforced by IRS MeF). Escalate multi-unit same-category claims to CPA. |
| 2 | **`408D-PRIOR-15C-BASIS`** *(formerly `8606-1`)* | `IRC_408_ProRataIraBasis.dfy` | `OnLine2` | Settled on 2026-12-21 by § 408(d)(2)(C); see the section on § 408 below. The engine decided the other way: decision `8606-1` in `engine/src/federal/8606/DECISIONS.md`. |

---

## 3. Thirteen `CONFIRMED` Defaults

| Conflict ID | Module | Confirmed Rule | Authoritative Primary Citations |
|---|---|---|---|
| **`164-MFS-1`** | `IRC_164_SaltCap` | `HalveAfterFloor` (effective 15% MFS phase-down over `$250k–$350k`, hitting `$5k` floor at `$350k`) | [26 U.S.C. § 164(b)(6)(B)/(b)(7)(A)–(B)](https://www.law.cornell.edu/uscode/text/26/164) (OBBBA P.L. 119-21 § 70120); [2025 Sch A Inst. SALT WS L1–10](https://www.irs.gov/instructions/i1040sca) |
| **`163H3-F2-SCRIVENER`** | `IRC_163h3_MortgageInterest` | Apply `(F)(ii)(I)` refinancing grandfathering to `(i)(IV)` | [26 U.S.C. § 163(h)(3)(F)](https://www.law.cornell.edu/uscode/text/26/163) (P.L. 119-21 § 70108(a)(1) inserted MIP `(i)(III)` for TY 2026+ and omitted `(F)(ii)(I)` conforming edit); [2025 Pub. 936](https://www.irs.gov/publications/p936); *U.S. Nat'l Bank of Oregon*, 508 U.S. 439, 462 (1993) |
| **`170MT-G-ORDER`** | `IRC_170_MultiTierCharity` | `Cash60First` (60% cash before 50% noncash) | [26 U.S.C. § 170(b)(1)(G)(iii)(II)](https://www.law.cornell.edu/uscode/text/26/170); [2025 IRS Pub. 526 WS 2 L12–17](https://www.irs.gov/publications/p526) (JCT Bluebook `JCS-1-18` technical correction was never enacted) |
| **`179-LINE1-WS1-2025`** | `IRC_179_168_Depreciation` | `StatuteFlatMax` (`$2,500,000` on Form 4562 Line 1, preserving prior carryovers) | [26 U.S.C. § 179(b)(1)/(b)(3)(B)](https://www.law.cornell.edu/uscode/text/26/179); [26 C.F.R. § 1.179-3(a)–(c)](https://www.law.cornell.edu/cfr/text/26/1.179-3); [2025 Form 4562 Inst.](https://www.irs.gov/instructions/i4562) |
| **`56B3-SAME-YEAR-DISP`** | `IRC_083_422_EquityComp` | `§ 56(b)(3)`: disposition & AMT inclusion in same tax year | [26 U.S.C. § 56(b)(3)](https://www.law.cornell.edu/uscode/text/26/56); [26 U.S.C. § 422(c)(2)](https://www.law.cornell.edu/uscode/text/26/422); [26 C.F.R. § 1.422-1(b)(3) Ex. 2](https://www.law.cornell.edu/cfr/text/26/1.422-1); [2025 Form 6251 Inst.](https://www.irs.gov/instructions/i6251) |
| **`121-C1-JOINT-PARTIAL`** | `IRC_121_HomeSaleExclusion` | `PerSpouseSum` (`$250k`-base sum per spouse) | [26 U.S.C. § 121(b)(2)(B)/(c)(1)](https://www.law.cornell.edu/uscode/text/26/121); [26 C.F.R. § 1.121-2(a)(3)(ii)](https://www.law.cornell.edu/cfr/text/26/1.121-2); [26 C.F.R. § 1.121-3(g)](https://www.law.cornell.edu/cfr/text/26/1.121-3); [IRS Pub. 523 WS 1](https://www.irs.gov/publications/p523) |
| **`152-B2-JOINT-REFUND-QR`** | `IRC_152_DependentEligibility` | `ApplyToBothQCAndQR` (refund-only joint-return exception covers QR too) | [26 U.S.C. § 152(b)(2)/(c)(1)(E)](https://www.law.cornell.edu/uscode/text/26/152); `Rev. Rul. 54-567` (1954-2 C.B. 108); `Rev. Rul. 65-34` (1965-1 C.B. 86); [Prop. Reg. 82 FR 6370](https://www.federalregister.gov/citation/82-FR-6370); [IRS Pub. 501](https://www.irs.gov/publications/p501) |
| **`5329-PRIOR-EXCESS-CARRY`** | `IRC_072t_4973_RetirementPenalties` | `CarryUnconditionalPerStatute` (`$0` year-end FMV caps tax, not excess carryforward) | [26 U.S.C. § 4973(a)/(b)(2)/(f)(2)](https://www.law.cornell.edu/uscode/text/26/4973); *Zimmerman v. Comm'r*, 71 T.C. 367, 371 (1978), aff'd 614 F.2d 1294 (2d Cir. 1979); [Form 5329 Inst.](https://www.irs.gov/instructions/i5329) |
| **`1366-ORD-1`** | `IRC_1366_704d_PassThroughBasis` | `Form7203Default` (nondeductible expenses reduce basis before losses unless `§ 1.1367-1(g)` elected) | [26 C.F.R. § 1.1367-1(f)–(g)](https://www.law.cornell.edu/cfr/text/26/1.1367-1) (`T.D. 8852`, 64 FR 71648); [26 C.F.R. § 1.1366-2](https://www.law.cornell.edu/cfr/text/26/1.1366-2); [Form 7203 Inst.](https://www.irs.gov/instructions/i7203) |
| **`38-CARRYOVER-SCOPE`** | `IRC_038_GeneralBusinessCredit` | `StatuteCurrentYearOnly` (only current-year GBC can carry back 1 year; prior carryforwards stay forward-only) | [26 U.S.C. § 39(a)(1)](https://www.law.cornell.edu/uscode/text/26/39); [26 U.S.C. § 38(a)/(d)](https://www.law.cornell.edu/uscode/text/26/38); [Form 3800 Inst.](https://www.irs.gov/instructions/i3800) |
| **`53-L18-NEGATIVE-SIGN`** | `IRC_053_PriorYearAmtCredit` | `SignedAllowNegative` (negative Form 8801 Line 18 reduces prior MTC carryforward) | [26 U.S.C. § 53(b)/(d)(1)(B)(i)](https://www.law.cornell.edu/uscode/text/26/53); [Form 8801 Inst. L16–21](https://www.irs.gov/instructions/i8801) |
| **`6654-PRIOR-ZERO-CITIZENSHIP`** | `IRC_6654_EstimatedTaxPenalty` | `EnforceE2CitizenshipForZeroTax` (NRA/dual-status cannot use `$0` prior-year safe harbor) | [26 U.S.C. § 6654(e)(2)(C)/(d)(1)(B)(ii)](https://www.law.cornell.edu/uscode/text/26/6654); [26 C.F.R. § 1.6654-2(a)(1)(i)](https://www.law.cornell.edu/cfr/text/26/1.6654-2); [Form 2210 Inst.](https://www.irs.gov/instructions/i2210); [Pub. 505](https://www.irs.gov/publications/p505) |
| **`911-TRADE-BUSINESS-NET-PROFIT-BASIS`** | `IRC_911_ForeignEarnedIncome` | `AfterHalfSeTax` (30% cap applied after deducting 1/2 SE tax) | [26 U.S.C. § 911(d)(2)(B)](https://www.law.cornell.edu/uscode/text/26/911); [26 U.S.C. § 164(f)(2)](https://www.law.cornell.edu/uscode/text/26/164); [26 C.F.R. § 1.911-3(b)(2)](https://www.law.cornell.edu/cfr/text/26/1.911-3); [Form 2555 Inst. L20](https://www.irs.gov/instructions/i2555); [Pub. 54](https://www.irs.gov/publications/p54) |

---

## § 408 and § 408A (`IRC_408_ProRataIraBasis`)

One choice departs from the statute's words (`408-LINE10-RATIO-PRECISION`) and has published evidence. The others follow the standard order. They are listed because the texts differ, and four of them give the engine a different result.

Searched for each: every example of 26 CFR 1.408A-4, 1.408A-5 and 1.408A-6, 26 CFR 1.408-4 and 1.72-4, Pub. 590-A and 590-B, Notices 87-16, 2005-92, 2020-50, 2020-68 and 2024-55, and the 2024, 2025 and draft 2026 instructions for Form 8606.

### `408-LINE10-RATIO-PRECISION`: a rounded decimal, not the exact fraction

§ 72(e)(8)(B) gives the basis part "the same ratio" as basis bears to the balance. Line 10 of Form 8606 rounds the ratio "to at least 3 places". The module takes the number of places from the return, 3 or more, and requires the exact rounding to that number.

- [26 CFR § 1.72-4(a)(2)](https://www.law.cornell.edu/cfr/text/26/1.72-4). The regulation rounds the ratio of § 72 the same way: "79.1 percent (79.06 rounded to the nearest tenth)", which is 0.791, and applies the rounded ratio to the amount received.
- [Notice 87-16](https://webarchive.library.unt.edu/eot2008/20090508061638/http://www.irs.gov/pub/irs-tege/notice87_16.pdf), part III. Its first example makes $1,714.30 of $5,000 nontaxable. That is 0.34286 × $5,000; the exact fraction gives $1,714.29.

### `408D-PRIOR-15C-BASIS`: this year's line 2 (the engine: line 14, decision `8606-1`)

Line 6 of an earlier Line 15c Worksheet is basis that a repayment put back. The Total Basis Chart adds it to line 2. The line 14 instructions add it to line 14, where it lowers tax from next year only. § 408(d)(2)(C) computes the investment in the contract "as of the close of the calendar year in which the taxable year begins", and by then the money is back in the IRA. Line 22 of the same instructions treats the Roth amount this way: it goes on this year's line.

**What the engine decided:** decision `8606-1` in `engine/src/federal/8606/DECISIONS.md` (2026-11-29) follows the line 14 text, "the rule written for the amount". When it was written, the statute was not in the library ("the federal law file is not installed"). With $10,000 on line 2, a $1,000 carryover, $20,000 paid out and $80,000 left, the engine makes $2,000 nontaxable this year and the module $2,200. The drafts of the 2026 instructions keep both texts, so no later IRS text settles it.

### `72T2H-REPAYMENT-ORDER`: a repayment takes its share of the income, not the income first

A birth or adoption, emergency, domestic abuse or terminal illness distribution can be repaid. § 72(t)(2)(H)(v)(IV) then treats it, "to the extent of the amount of the contribution", as a rollover under § 408(d)(3). Line 3e of the Line 15c Worksheet takes the whole repayment off the income first. In Example 1 of the instructions ($12,500 paid out, $10,000 of it income, $3,000 repaid) line 15c is $7,000 by the worksheet and $7,600 by the statute. The basis carried forward is $600 larger by the statute.

- [Notice 87-16](https://webarchive.library.unt.edu/eot2008/20090508061638/http://www.irs.gov/pub/irs-tege/notice87_16.pdf), question D3: may a person keep the basis and roll over only the taxable portion? "No. In such a case the amount withdrawn less the amount rolled over is the amount actually distributed. This amount would be used in the pro rata calculation".
- [Pub. 590-B](https://www.irs.gov/publications/p590b), Early Distribution Repayments: "If you are repaying less than the full distribution, you must figure the part of the distribution that was taxable when distributed. This will be the amount you lower your income". Its worksheet takes off the repayment less the repayment times the tax-free ratio.
- For the other side: [Notice 2020-50](https://www.irs.gov/pub/irs-drop/n-20-50.pdf), section 4.D, says that a recontribution of a coronavirus distribution reduces the amount in gross income by "the amount of the recontribution". Its examples are employer plans and none has basis, so it does not decide this case.

The engine follows the worksheet, as the form's instructions say.

### `408D2C-WORKSHEET-1-1`: only the nondeductible part counts

[Pub. 590-B](https://www.irs.gov/publications/p590b), Worksheet 1-1, counts every contribution for the year as basis when part of it may not be deductible. Its example (Rose) makes $460 of a $5,000 conversion nontaxable. By § 408(d)(2)(C), with her $800 of nondeductible contributions, it is $160. The engine reports a gap for this case.

### `408O2-LINE1-LIMIT`: nothing above the yearly limit is basis

The line 1 instructions subtract the deduction from the contributions. § 408(o)(2)(A) and (B) cap the result at what § 219 allows without its phase-out, less the deduction. [Notice 87-16](https://webarchive.library.unt.edu/eot2008/20090508061638/http://www.irs.gov/pub/irs-tege/notice87_16.pdf), part II, and Pub. 590-A ("the difference between your total permitted contributions and your IRA deduction") say the same.

### `408O4-LINE14-FLOOR` and `408D2-REG-ZERO-BASIS`

The statute is followed in both. The reasons are in the records of `IRC_408_ProRataIraBasis.dfy`.
