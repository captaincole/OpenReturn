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
| **`5329-PRIOR-EXCESS-CARRY`** | `IRC_072t_4973_RetirementPenalties` | `CarryUnconditionalPerStatute` (`$0` year-end FMV caps tax, not excess carryforward) | [26 U.S.C. § 4973(a)/(b)(2)/(f)(2)](https://www.law.cornell.edu/uscode/text/26/4973); *Zimmerman v. Comm'r*, 71 T.C. 367, 371 (1978), aff'd 614 F.2d 1294 (2d Cir. 1979); [Form 5329 Inst.](https://www.irs.gov/instructions/i5329) |
| **`1366-ORD-1`** | `IRC_1366_704d_PassThroughBasis` | `Form7203Default` (nondeductible expenses reduce basis before losses unless `§ 1.1367-1(g)` elected) | [26 C.F.R. § 1.1367-1(f)–(g)](https://www.law.cornell.edu/cfr/text/26/1.1367-1) (`T.D. 8852`, 64 FR 71648); [26 C.F.R. § 1.1366-2](https://www.law.cornell.edu/cfr/text/26/1.1366-2); [Form 7203 Inst.](https://www.irs.gov/instructions/i7203) |
| **`38-CARRYOVER-SCOPE`** | `IRC_038_GeneralBusinessCredit` | `StatuteCurrentYearOnly` (only current-year GBC can carry back 1 year; prior carryforwards stay forward-only) | [26 U.S.C. § 39(a)(1)](https://www.law.cornell.edu/uscode/text/26/39); [26 U.S.C. § 38(a)/(d)](https://www.law.cornell.edu/uscode/text/26/38); [Form 3800 Inst.](https://www.irs.gov/instructions/i3800) |
| **`53-L18-NEGATIVE-SIGN`** | `IRC_053_PriorYearAmtCredit` | `SignedAllowNegative` (negative Form 8801 Line 18 reduces prior MTC carryforward) | [26 U.S.C. § 53(b)/(d)(1)(B)(i)](https://www.law.cornell.edu/uscode/text/26/53); [Form 8801 Inst. L16–21](https://www.irs.gov/instructions/i8801) |
| **`6654-PRIOR-ZERO-CITIZENSHIP`** | `IRC_6654_EstimatedTaxPenalty` | `EnforceE2CitizenshipForZeroTax` (NRA/dual-status cannot use `$0` prior-year safe harbor) | [26 U.S.C. § 6654(e)(2)(C)/(d)(1)(B)(ii)](https://www.law.cornell.edu/uscode/text/26/6654); [26 C.F.R. § 1.6654-2(a)(1)(i)](https://www.law.cornell.edu/cfr/text/26/1.6654-2); [Form 2210 Inst.](https://www.irs.gov/instructions/i2210); [Pub. 505](https://www.irs.gov/publications/p505) |
| **`911-TRADE-BUSINESS-NET-PROFIT-BASIS`** | `IRC_911_ForeignEarnedIncome` | `AfterHalfSeTax` (30% cap applied after deducting 1/2 SE tax) | [26 U.S.C. § 911(d)(2)(B)](https://www.law.cornell.edu/uscode/text/26/911); [26 U.S.C. § 164(f)(2)](https://www.law.cornell.edu/uscode/text/26/164); [26 C.F.R. § 1.911-3(b)(2)](https://www.law.cornell.edu/cfr/text/26/1.911-3); [Form 2555 Inst. L20](https://www.irs.gov/instructions/i2555); [Pub. 54](https://www.irs.gov/publications/p54) |

---

## 4. § 55 (`IRC_055_AMT`)

Three choices depart from the statute's text in our library, and each has published evidence. Three follow the standard order; they are listed because the texts differ.

### `55-EFFDATE-2025`: the exemption phase-out for 2025

Our library prints § 55(d)(4) with the 50 percent rate and the $1,000,000 amount. The module uses 25 percent and $1,252,700 ($626,350 for other filers) for 2025.

- [Pub. L. 119-21, § 70107](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm). Subsection (c) adds the 50 percent rate. Subsection (d): "The amendments made by this section shall apply to taxable years beginning after December 31, 2025."
- [Rev. Proc. 2024-40, § 2.11](https://www.irs.gov/pub/irs-drop/rp-24-40.pdf). It prints the 2025 exemption amounts, the 28 percent step, the threshold phaseout amounts and the complete phaseout amounts ($1,800,700, $978,750 and $900,350). The last ones hold only with a 25 percent rate.

### `55C1-LUMP-SUM-TAX`: the Form 4972 tax is not regular tax

§ 55(c)(1) says that the regular tax is the regular tax liability of § 26(b), and names no exception for the tax on a lump-sum distribution. Line 10 of Form 6251 leaves that tax out. The module follows line 10.

- [Pub. L. 104-188, § 1401](https://www.govinfo.gov/content/pkg/PLAW-104publ188/html/PLAW-104publ188.htm). Subsection (b)(3) struck the words "shall not include any tax imposed by section 402(d) and" from § 55(c)(1). Subsection (c)(2): "The amendments made by this section shall not apply to any distribution for which the taxpayer is eligible to elect the benefits of section 1122(h) (3) or (5) of the Tax Reform Act of 1986." Form 4972 is for those distributions only, so the struck words still apply to them.

### `55B3-GAIN-OVER-TAXABLE-INCOME`: gain above regular taxable income

§ 55(b)(3)(B) gives the 0 percent rate to "an amount equal to the excess described in section 1(h)(1)(B)". Read alone, that excess is never more than taxable income. Line 21 of Form 6251 starts from the maximum zero rate amount itself, so it can be more. The module follows the form.

- [Pub. L. 108-311, § 406(d)](https://www.govinfo.gov/content/pkg/PLAW-108publ311/html/PLAW-108publ311.htm). It struck "the amount on which a tax is determined under" from § 55(b)(3)(B) and inserted "an amount equal to the excess described in". The reading that stops at taxable income is the law before this change.
- [H. Rept. 108-696, "Capital gains and AMT"](https://www.govinfo.gov/content/pkg/CRPT-108hrpt696/html/CRPT-108hrpt696.htm). The amount is "the excess of the maximum amount of taxable income that may be taxed at a rate of less than 25 percent under the regular tax ... over the taxable income reduced by the adjusted net capital gain". Its example has taxable income of $35,000, a gain of $82,000 and a taxable excess of $56,100. All $56,100 gets the lowest rate; before the change, $35,000 did. The report counts a negative ordinary income as zero, as line 20 does.
- [IRS INFO 2007-0032](https://www.irs.gov/pub/irs-wd/07-0032.pdf). The change "increased the amount of AMT capital gain permitted to be taxed at the lowest capital gain rate". It helps a taxpayer with "capital gains in excess of taxable income".

The 15 percent amount (line 29) is an inference. [Pub. L. 112-240, § 102(b)(2)](https://www.govinfo.gov/content/pkg/PLAW-112publ240/html/PLAW-112publ240.htm) wrote § 55(b)(3)(C)(ii) in the same words, "the excess described in section 1(h)(1)(C)(ii)", after the 2004 change, and line 29 treats both amounts the same way. No source was found that explains the 15 percent amount.

### `55-L8-LEFT-BLANK`, `57A2E-PRODUCER-LIMIT` and `860EA4C-ATNOLD-BASE`

The statute is followed in each. The reasons are in the records of `IRC_055_AMT.dfy`.
