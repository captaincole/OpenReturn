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
| 2 | **`408D-PRIOR-15C-BASIS`** *(formerly `8606-1`)* | `IRC_408_ProRataIraBasis.dfy` | `AddOnCurrentLine14` | [2025 Form 8606 Instructions](https://www.irs.gov/instructions/i8606) internally contradict each other on prior-year Line 15c Worksheet line 6 basis (excess SECURE 2.0 repayments under [§ 72(t)(2)(H)/(I)/(K)/(L)](https://www.law.cornell.edu/uscode/text/26/72)): the **Line 2 Total Basis Chart** adds it to **current Line 2** (sounder under [§ 408(d)(2)](https://www.law.cornell.edu/uscode/text/26/408)), whereas **Line 14 instructions** add it to **current Line 14** (conservative; matches prior Line 14). CPA must pick one path and ensure basis is counted once. |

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
| **`1366-ORD-1`** | `IRC_1366_704d_PassThroughBasis` | `Form7203Default` (nondeductible expenses reduce basis before losses unless `§ 1.1367-1(g)` elected) | [26 C.F.R. § 1.1367-1(f)–(g)](https://www.law.cornell.edu/cfr/text/26/1.1367-1) (`T.D. 8852`, 64 FR 71648); [26 C.F.R. § 1.1366-2](https://www.law.cornell.edu/cfr/text/26/1.1366-2); [Form 7203 Inst.](https://www.irs.gov/instructions/i7203) |
| **`38-CARRYOVER-SCOPE`** | `IRC_038_GeneralBusinessCredit` | `StatuteCurrentYearOnly` (only current-year GBC can carry back 1 year; prior carryforwards stay forward-only) | [26 U.S.C. § 39(a)(1)](https://www.law.cornell.edu/uscode/text/26/39); [26 U.S.C. § 38(a)/(d)](https://www.law.cornell.edu/uscode/text/26/38); [Form 3800 Inst.](https://www.irs.gov/instructions/i3800) |
| **`53-L18-NEGATIVE-SIGN`** | `IRC_053_PriorYearAmtCredit` | `SignedAllowNegative` (negative Form 8801 Line 18 reduces prior MTC carryforward) | [26 U.S.C. § 53(b)/(d)(1)(B)(i)](https://www.law.cornell.edu/uscode/text/26/53); [Form 8801 Inst. L16–21](https://www.irs.gov/instructions/i8801) |
| **`6654-PRIOR-ZERO-CITIZENSHIP`** | `IRC_6654_EstimatedTaxPenalty` | `EnforceE2CitizenshipForZeroTax` (NRA/dual-status cannot use `$0` prior-year safe harbor) | [26 U.S.C. § 6654(e)(2)(C)/(d)(1)(B)(ii)](https://www.law.cornell.edu/uscode/text/26/6654); [26 C.F.R. § 1.6654-2(a)(1)(i)](https://www.law.cornell.edu/cfr/text/26/1.6654-2); [Form 2210 Inst.](https://www.irs.gov/instructions/i2210); [Pub. 505](https://www.irs.gov/publications/p505) |
| **`911-TRADE-BUSINESS-NET-PROFIT-BASIS`** | `IRC_911_ForeignEarnedIncome` | `AfterHalfSeTax` (30% cap applied after deducting 1/2 SE tax) | [26 U.S.C. § 911(d)(2)(B)](https://www.law.cornell.edu/uscode/text/26/911); [26 U.S.C. § 164(f)(2)](https://www.law.cornell.edu/uscode/text/26/164); [26 C.F.R. § 1.911-3(b)(2)](https://www.law.cornell.edu/cfr/text/26/1.911-3); [Form 2555 Inst. L20](https://www.irs.gov/instructions/i2555); [Pub. 54](https://www.irs.gov/publications/p54) |

## Sections 72(t), 4973 and 4974: retirement account penalties

Three choices depart from statute, regulation, form. Each links a source outside the form that was opened and read.

### `72T2A5-YEAR-OF-AGE-55`: leaving a job in the year of the 55th birthday

- **Statute,** § 72(t)(2)(A)(v): a distribution "made to an employee after separation from service after attainment of age 55".
- **Form 5329, exception 01:** the separation "occurs in or after the year you reach age 55".
- **Choice: the year.** IRS Notice 87-13, Q&A-20, is the source of the form's rule: the separation "occurred during or after the calendar year in which the employee attained age 55".
  - No copy of the notice itself could be opened. A [2001 discussion between plan advisers](https://benefitslink.com/boards/topic/8580-exception-to-early-wd-penalty) quotes that sentence word for word.
  - [Notice 98-49](https://www.irs.gov/pub/irs-drop/n-98-49.pdf), Q&A C-2: the guidance on § 72(t) "was provided in Part D of Notice 87-13. These rules continue to apply except as modified above."
  - [The Tax Adviser, April 2011](https://www.thetaxadviser.com/issues/2011/apr/blankenship-apr2011/) states the rule as "at least age 55 during the calendar year of retirement" and cites the notice.
- **Against it:** the [conference report on the Tax Reform Act of 1986](https://www.finance.senate.gov/imo/media/doc/Confrpt99-8412.pdf), pages II-456 and II-457: "In all cases, the exception applies only if the participant has attained age 55 on or before separation from service." The notice is more generous than Congress described. A taxpayer can rely on a published notice, and the IRS has kept this one since 1987.
- **Dollars:** a person leaves in March at age 54, turns 55 in November and takes $40,000 from the 401(k). Tax $0; under the other reading $4,000.

### `4973F2B-TRADITIONAL-IRA-COUNTED-TWICE`: the room for last year's Roth IRA excess

- **Statute,** § 4973(f)(2)(B): the Roth IRA limit "over the amount contributed by the individual to all individual retirement plans". The limit of § 408A(c)(2) already had the traditional IRA contributions taken off, so the words take them off twice.
- **Regulation,** [26 CFR § 1.408A-3](https://www.law.cornell.edu/cfr/text/26/1.408A-3), A-7: the excess is a deemed Roth IRA contribution in a later year "to the extent that the Roth IRA owner does not actually make regular IRA contributions". That takes them off once.
- **Choice: once,** as the regulation and the form do.
- **Dollars:** last year's excess is $5,000, and this year the person puts $1,500 in a traditional IRA. Once: the room is $5,500 and the tax is $0. Twice: the room is $4,000, $1,000 of excess stays, and the tax is $60.

### `408AC3-SURVIVING-SPOUSE`: the Roth IRA income limit of a surviving spouse

- **Statute,** § 408A(c)(3)(B)(ii): the higher threshold is for "a taxpayer filing a joint return", the lower one for "any other taxpayer". A surviving spouse files no joint return.
- **Form 5329, line 19:** $236,000 "if married filing jointly or qualifying surviving spouse".
- **Choice: the higher threshold.** [Notice 2024-80](https://www.irs.gov/pub/irs-drop/n-24-80.pdf) sets the 2025 amount "for married taxpayers filing a joint return or for taxpayers filing as a qualifying widow(er)" at $236,000.
- **Dollars:** a surviving spouse with $200,000 puts $7,000 in a Roth IRA. Tax $0; under the other reading all $7,000 is excess and the tax is $420.

### The choices that follow the statute

These are in the standard order. No published source was found for the form's side.

- **`5329-PRIOR-EXCESS-CARRY`:** the statute carries last year's excess with no condition; the form carries it only when last year's tax was above $0. An earlier version of this ledger cited *Zimmerman v. Commissioner*, 71 T.C. 367, for this point. That opinion could not be opened, so it is not used.
- **`4973F2A-ROTH-ENTIRE-BALANCE`:** the statute takes off what the Roth IRAs paid out. The form takes off all of last year's excess when the person withdrew everything, also after a loss. Example: excess $1,000, the last $800 withdrawn, then $7,000 contributed for the year. Statute: $200 stays, tax $12. Form: $0.
- **`72T2H-TIN-OF-A-CHILD-WHO-DIED`:** the statute requires the child's TIN. The form accepts a statement when the child died before a TIN was obtained. [Notice 2020-68](https://www.irs.gov/pub/irs-drop/n-20-68.pdf), Q&A D-2, repeats the statute and gives no exception. On $5,000 the statute's result is $500 and the form's is $0.
- **`4973D1-ARCHER-EMPLOYER-BAR`:** with an employer contribution to an Archer MSA, the person can deduct nothing, so all of the person's own contribution is excess. The Form 5329 line 39 text counts only the part over the limit.
- **`4973D2-ARCHER-COMPENSATION-CAP`:** the room for last year's Archer MSA excess is the limit of § 220(b)(1). The form also applies the cap at the compensation, § 220(b)(4).
- **`4974D-WAIVER-ON-THE-TAX-LINE`:** the tax is 25 percent of the shortfall that is not waived. The instructions, read word for word, put that shortfall itself on the tax line.
