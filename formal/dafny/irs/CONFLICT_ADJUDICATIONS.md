# Federal (IRS) Pass-3 Conflict Adjudication Ledger

> **Scope:** All **19** genuinely contested Federal (IRC / IRS) statutory conflicts surfaced across the **53** Tier-1+ Federal Dafny 4.11 modules in `formal/dafny/irs/` (`79` total active in-code annotations registered in `IrsChecker.ActiveRuleConflicts()`).
>
> **Methodology:** Per [../CONFLICTS.md](../CONFLICTS.md) (**Pass 3**), **Gemini Neon (High)** independently researched each conflict via live web search against primary enacted law (**26 U.S.C.** through OBBBA Pub. L. 119-21, **26 C.F.R.**, IRS Revenue Rulings / Rev. Procs / Notices / 2025 Form Instructions & Publications, and Tax Court / appellate precedent).
>
> **Registry hygiene updates (post-PR #1174 review):**
> - Renamed **`8606-1`** -> **`408D-PRIOR-15C-BASIS`** (`IRC_408_ProRataIraBasis.dfy`) and **`8959-F3`** -> **`1401B2B-SCRIVENER-3101`** (`IRC_3101_AdditionalMedicare.dfy`) so conflict IDs cite the controlling statute rather than form-box shorthand.
> - Grounded `§ 38(c)(6)(E)` directly in `IRC_038_GeneralBusinessCredit.dfy` and removed two non-conflict `38-*` records (total active records `81 -> 79` at that time; section 4 lists the eight records of the module now).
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
| 1 | **`170MT-B1B-OFFSET`** *(reclassified `effective_date`)* | `IRC_170_MultiTierCharity.dfy` | The library's text -> **the text in force for 2025** | See [the section on § 170](#section-170-gifts-to-charity) |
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
| **`170MT-G-ORDER`** | `IRC_170_MultiTierCharity` | Cash to public charities first (60%), then property (50%) | See [the section on § 170](#section-170-gifts-to-charity) |
| **`179-LINE1-WS1-2025`** | `IRC_179_168_Depreciation` | `StatuteFlatMax` (`$2,500,000` on Form 4562 Line 1, preserving prior carryovers) | [26 U.S.C. § 179(b)(1)/(b)(3)(B)](https://www.law.cornell.edu/uscode/text/26/179); [26 C.F.R. § 1.179-3(a)–(c)](https://www.law.cornell.edu/cfr/text/26/1.179-3); [2025 Form 4562 Inst.](https://www.irs.gov/instructions/i4562) |
| **`56B3-SAME-YEAR-DISP`** | `IRC_083_422_EquityComp` | `§ 56(b)(3)`: disposition & AMT inclusion in same tax year | [26 U.S.C. § 56(b)(3)](https://www.law.cornell.edu/uscode/text/26/56); [26 U.S.C. § 422(c)(2)](https://www.law.cornell.edu/uscode/text/26/422); [26 C.F.R. § 1.422-1(b)(3) Ex. 2](https://www.law.cornell.edu/cfr/text/26/1.422-1); [2025 Form 6251 Inst.](https://www.irs.gov/instructions/i6251) |
| **`121-C1-JOINT-PARTIAL`** | `IRC_121_HomeSaleExclusion` | `PerSpouseSum` (`$250k`-base sum per spouse) | [26 U.S.C. § 121(b)(2)(B)/(c)(1)](https://www.law.cornell.edu/uscode/text/26/121); [26 C.F.R. § 1.121-2(a)(3)(ii)](https://www.law.cornell.edu/cfr/text/26/1.121-2); [26 C.F.R. § 1.121-3(g)](https://www.law.cornell.edu/cfr/text/26/1.121-3); [IRS Pub. 523 WS 1](https://www.irs.gov/publications/p523) |
| **`152-B2-JOINT-REFUND-QR`** | `IRC_152_DependentEligibility` | `ApplyToBothQCAndQR` (refund-only joint-return exception covers QR too) | [26 U.S.C. § 152(b)(2)/(c)(1)(E)](https://www.law.cornell.edu/uscode/text/26/152); `Rev. Rul. 54-567` (1954-2 C.B. 108); `Rev. Rul. 65-34` (1965-1 C.B. 86); [Prop. Reg. 82 FR 6370](https://www.federalregister.gov/citation/82-FR-6370); [IRS Pub. 501](https://www.irs.gov/publications/p501) |
| **`5329-PRIOR-EXCESS-CARRY`** | `IRC_072t_4973_RetirementPenalties` | `CarryUnconditionalPerStatute` (`$0` year-end FMV caps tax, not excess carryforward) | [26 U.S.C. § 4973(a)/(b)(2)/(f)(2)](https://www.law.cornell.edu/uscode/text/26/4973); *Zimmerman v. Comm'r*, 71 T.C. 367, 371 (1978), aff'd 614 F.2d 1294 (2d Cir. 1979); [Form 5329 Inst.](https://www.irs.gov/instructions/i5329) |
| **`1366-ORD-1`** | `IRC_1366_704d_PassThroughBasis` | `Form7203Default` (nondeductible expenses reduce basis before losses unless `§ 1.1367-1(g)` elected) | [26 C.F.R. § 1.1367-1(f)–(g)](https://www.law.cornell.edu/cfr/text/26/1.1367-1) (`T.D. 8852`, 64 FR 71648); [26 C.F.R. § 1.1366-2](https://www.law.cornell.edu/cfr/text/26/1.1366-2); [Form 7203 Inst.](https://www.irs.gov/instructions/i7203) |
| **`38-CARRYOVER-SCOPE`** | `IRC_038_GeneralBusinessCredit` | `CurrentYearCreditOnly` (only the credit of the year is unused credit of the year; an older carryforward is not). See section 4 | [26 U.S.C. § 39(a)(1)](https://www.law.cornell.edu/uscode/text/26/39); [26 U.S.C. § 38(a)/(d)](https://www.law.cornell.edu/uscode/text/26/38); [Form 3800 Inst.](https://www.irs.gov/instructions/i3800) |
| **`53-L18-NEGATIVE-SIGN`** | `IRC_053_PriorYearAmtCredit` | `SignedAllowNegative` (negative Form 8801 Line 18 reduces prior MTC carryforward) | [26 U.S.C. § 53(b)/(d)(1)(B)(i)](https://www.law.cornell.edu/uscode/text/26/53); [Form 8801 Inst. L16–21](https://www.irs.gov/instructions/i8801) |
| **`6654-PRIOR-ZERO-CITIZENSHIP`** | `IRC_6654_EstimatedTaxPenalty` | `EnforceE2CitizenshipForZeroTax` (NRA/dual-status cannot use `$0` prior-year safe harbor) | [26 U.S.C. § 6654(e)(2)(C)/(d)(1)(B)(ii)](https://www.law.cornell.edu/uscode/text/26/6654); [26 C.F.R. § 1.6654-2(a)(1)(i)](https://www.law.cornell.edu/cfr/text/26/1.6654-2); [Form 2210 Inst.](https://www.irs.gov/instructions/i2210); [Pub. 505](https://www.irs.gov/publications/p505) |
| **`911-TRADE-BUSINESS-NET-PROFIT-BASIS`** | `IRC_911_ForeignEarnedIncome` | `AfterHalfSeTax` (30% cap applied after deducting 1/2 SE tax) | [26 U.S.C. § 911(d)(2)(B)](https://www.law.cornell.edu/uscode/text/26/911); [26 U.S.C. § 164(f)(2)](https://www.law.cornell.edu/uscode/text/26/164); [26 C.F.R. § 1.911-3(b)(2)](https://www.law.cornell.edu/cfr/text/26/1.911-3); [Form 2555 Inst. L20](https://www.irs.gov/instructions/i2555); [Pub. 54](https://www.irs.gov/publications/p54) |

---

## 4. The general business credit (`IRC_038_GeneralBusinessCredit`)

Seven of the eight records follow the standard order: the statute decides. The eighth, `45F-MAXIMUM-2025`, departs from the text in the library and has published evidence.

The first years of the specified credits (§ 38(c)(4)(B)) are dates, not conflicts. The notes to [26 U.S.C. § 38](https://www.law.cornell.edu/uscode/text/26/38) print Pub. L. 110-28 § 8214(b): the change applies to "credits determined under sections 45B and 51 ... in taxable years beginning after December 31, 2006". The notes to [26 U.S.C. § 48](https://www.law.cornell.edu/uscode/text/26/48) print Pub. L. 110-343 § 103(f)(2): "credits determined under section 46 ... in taxable years beginning after the date of the enactment of this Act" (October 3, 2008).

### `38-CARRYOVER-SCOPE`

- Statute, § 39(a)(1): the excess is carried only "to the extent attributable to the amount of the current year business credit".
- Form 3800 instructions: unused credit is the carryforwards plus the current credits, less the credit allowed. The Form 6765 line 35 worksheet figures that amount.
- Chosen: the statute. Example: a general carryforward of $30,000, of which $8,593 is used, and a specified research credit of $20,950, of which $19,882 is used. The unused credit of the year is $1,068. The worksheet gives $22,475.
- Searched, and silent on the point: [Notice 2017-23](https://www.irs.gov/irb/2017-16_IRB) and the Joint Committee's [explanation of the 2015 Act](https://www.govinfo.gov/content/pkg/CPRT-114JPRT98305/html/CPRT-114JPRT98305.htm). Both repeat the statute: the carryforward "from the taxable year".

### `38-PAYROLL-PORTION`

- Statute, § 41(h)(1): the payroll tax credit portion "shall not be treated ... as a credit determined under subsection (a)".
- Form 3800 line 37: the smaller of line 29 or line 36, and line 36 still holds the portion.
- Chosen: the statute. The two agree while the class has at least the portion unused.

### `41H-UNUSED-41G-EXCESS`

- § 41(h)(2) allows a payroll tax credit of the least of (A) the election, (B) "the credit determined under subsection (a)" and (C) "the business credit carryforward under section 39 carried from the taxable year". § 41(g) limits the amount under subsection (a) to the tax on the business, so (B) is 0 for a business with a loss. Both readings agree on that.
- Open point: whether (C) counts the excess over § 41(g). The second sentence of § 41(g) carries it "under the rules of section 39". But § 39(a)(1) defines a carryforward from the "current year business credit", and § 38(b)(4) counts the credit that § 41(g) has limited.
- Chosen: the excess is not in (C). The Form 6765 worksheet does the same. The excess still goes to other years for income tax. Notice 2017-23 and the Joint Committee's explanation do not discuss § 41(g).

### `38-PART-IV-COLUMN-G`

- Statute, § 39(c), and the caption of the column: the amount applied against tax.
- Instruction: line 7 of the column equals Part II lines 33, 34 and 35.
- Chosen: the statute and the caption. The engine does the same.

### `38-RECAPTURED-CARRYOVER`

- Statute, § 50(a)(5): the carryovers "shall be adjusted" for a recapture.
- Instruction for line 4: enter column (f), which is before the recapture in column (h).
- Chosen: the statute. The engine does the same.

### `38-LINE-14-AMT-FTC`

- Statute, § 55(b)(1)(A): the tentative minimum tax is reduced by the alternative minimum tax foreign tax credit.
- Form 6251 instructions: leave line 8 blank when line 10 is at least line 7, so line 9 has no reduction.
- Chosen: the statute. The engine does the same.

### `39-COLUMN-I-LAST-YEAR`

- Statute, § 39(a)(1)(B): a carryforward "to each of the 20 taxable years following the unused credit year".
- Form 3800 Part IV column (i), "Carryforward to 2026": a subtraction with no test of the year.
- Chosen: the statute. Example: $13,449 of a 2005 credit is left after 2025. The statute carries $0 to 2026. The form prints $13,449. A credit of 2028 with a 3-year carryback does go on from 2025 to 2026 (§ 39(a)(2)(B) and (4)(B)), and both readings agree on it.

### `45F-MAXIMUM-2025`

- Statute as the library prints it, § 45F(b): "shall not exceed $500,000".
- Form 3800 instructions, line 1k: $150,000.
- Chosen: the instructions. This is an effective date, not a different rule. The notes to [26 U.S.C. § 45F](https://www.law.cornell.edu/uscode/text/26/45F) give the text before the amendment, "shall not exceed $150,000", and Pub. L. 119-21 § 70401(g): the amendments "shall apply to amounts paid or incurred after December 31, 2025".

## § 199A (`IRC_199A_QBI`)

Eight places where the texts differ. Six choices depart from the statute's text in our library, and each has published evidence. Two follow the standard order: the patron floor, which stays an open question, and the rounding of shares.

### `199A-EFFDATE-2026-RANGE`: the phase-in range for 2025

Our library prints § 199A(b)(3)(B) and (d)(3) with a range of $75,000 ($150,000 on a joint return). The module uses $50,000 ($100,000) for 2025.

- [Pub. L. 119-21, § 70105](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm). Subsection (a) strikes "$50,000 ($100,000 in the case of a joint return)" and inserts the larger amounts. Subsection (c): "The amendments made by this section shall apply to taxable years beginning after December 31, 2025." The same date covers the $400 minimum deduction of § 199A(i).

### `199A-LOSS-NETTING`: the loss of one business and the wage limit of another

§ 199A(b)(1)(A) adds the amounts of the businesses, so a loss is a negative amount after the wage limit. The module follows 26 CFR § 1.199A-1(d)(2)(iii): the losses reduce the QBI of the businesses with income, in proportion, before the wage limit. In Example 9 of the regulation the deduction is $140,000; the sum of separate amounts is $80,000 ($200,000, zero, and 20% of the $600,000 loss).

- [T.D. 9847, 84 Fed. Reg. 2952](https://www.govinfo.gov/content/pkg/FR-2019-02-08/html/2019-01025.htm). "The statute does not address the ordering for how the W-2 wages and UBIA of qualified property limitations should be applied when taxpayers have both positive and negative QBI from different businesses. The final regulations clarify that in such cases the negative QBI should offset positive QBI prior to applying the wage and capital limitations."
- The same preamble settles the order for a specified service business: its QBI "must be reduced by the applicable percentage before the application of the netting and carryover rules".
- Against this choice: [JCS-1-18](https://www.govinfo.gov/content/pkg/CPRT-115JPRT33137/html/CPRT-115JPRT33137.htm), the Joint Committee's explanation of the 2017 Act, read the statute the other way before the final regulation (Examples 6 to 8: a loss "is a reduction to the deduction" of 20 percent, after the wage limit). The final regulation came later, and the forms follow it.

### `199A-NEGATIVE-REIT-PTP`: a net loss from publicly traded partnerships

§ 199A(b)(1)(B) adds 20 percent of the aggregate amount, also when it is below zero, and gives it no carryover. The module follows 26 CFR § 1.199A-1(d)(3)(iii): the component is zero, and the loss carries forward.

- [T.D. 9847, 84 Fed. Reg. 2952](https://www.govinfo.gov/content/pkg/FR-2019-02-08/html/2019-01025.htm) prints the rule. Example 4 of 26 CFR § 1.199A-1(d)(4) applies it: a $10,000 partnership loss does not reduce the QBI component, and "F must also carry forward the ($10,000) qualified loss".

### `199A-NET-CAPITAL-GAIN-ELECTION`: gains and dividends elected as investment income

§ 199A(a)(2)(B) takes the net capital gain "as defined in section 1(h)", and § 1(h)(2) and (11)(D)(i) take out the amounts elected on Form 4952 line 4g. The module follows 26 CFR § 1.199A-1(b)(3), which leaves them in. An election of $10,000 changes the income limit by $2,000.

- [T.D. 9847, 84 Fed. Reg. 2952](https://www.govinfo.gov/content/pkg/FR-2019-02-08/html/2019-01025.htm). "This reduction does not change the definition of net capital gain for purposes of section 1(h)." And: "Consequently, capital gains and qualified dividends treated as investment income are net capital gain for purposes of determining the section 199A deduction."

### `199A-B7-NEGATIVE-QBI`: a loss allocable to a cooperative's qualified payments

§ 199A(b)(7) takes the lesser of 9 percent of the QBI and 50 percent of the wages allocable to the payments. When that QBI is a loss, the lesser is below zero and would raise the deduction. The module gives no reduction.

- [T.D. 9947, 86 Fed. Reg. 5544](https://www.govinfo.gov/content/pkg/FR-2021-01-19/html/2021-00667.htm). "Commenters also inquired as to how negative QBI allocable to qualified payments affects the section 199A(b)(7) reduction. The Treasury Department and the IRS considered this comment and determined that there would be no section 199A(b)(7) reduction in such a case." Its example has QBI of negative $10, "resulting in a $0 section 199A(b)(7) reduction".

### `199A-B7-PATRON-FLOOR`: open question, the statute is followed

§ 199A(b)(7) reduces the amount of a patron's business and prints no "not below zero". Line 15 of Form 8995-A says "If zero or less, enter zero", for each business. The two differ when the reduction is more than the amount. That can happen without any netting: a farm has QBI of $20,000, of which $100,000 from the cooperative and a loss of $80,000 from other sales, and $50,000 of wages for the cooperative's crop. Its amount is $4,000 and its reduction $9,000. With another business that gives $20,000, the statute's sum is $15,000 and the form's is $20,000. The engine follows the form.

- For a floor on the sum, not on each business, see the next entry.
- Searched on 2026-12-21, with nothing on a floor for each business: every example of 26 CFR §§ 1.199A-1 to -7, the preambles of T.D. 9847 and T.D. 9947, the proposed regulations of June 2019, JCS-1-18, JCX-6-18 and the web. A CPA should confirm this one.

### `199A-B1A-SUM-FLOOR`: the sum of the amounts is not below zero

§ 199A(b)(1)(A) adds the amounts of the businesses and prints no floor. A negative sum would reduce the 20 percent of REIT dividends and partnership income. The module stops the sum at zero.

- [JCS-1-18](https://www.govinfo.gov/content/pkg/CPRT-115JPRT33137/html/CPRT-115JPRT33137.htm), note 166, on "the sum of the deductible amounts determined for each qualified trade or business": "This amount cannot be less than zero. A technical correction may be necessary to reflect this intent."

### `199A-SHARE-ROUNDING`: percentages that share out the losses

26 CFR § 1.199A-1(d)(2)(iii)(A) shares the losses "in proportion to the relative amounts of net QBI" and names no rounding. [Example 11 of 26 CFR § 1.199A-1(d)(4)](https://www.law.cornell.edu/cfr/text/26/1.199A-1) rounds the percentages to 57.14 and 42.86, and gets $45,722 and $34,278. The exact shares are $8 away. The module accepts both: exact shares, or percentages rounded to two places or more and then used exactly. The engine uses exact shares.

## Section 55: the minimum tax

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

## Section 170: gifts to charity

Module `IRC_170_MultiTierCharity.dfy`. The library holds § 170 as Pub. L. 119-21 amended it. A 2025 return follows the text before that Act. Three conflicts come from this. Sources read for them:

- The Act: [Pub. L. 119-21 § 70425](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm), 139 Stat. 235 to 237. Subsection (c): "The amendments made by this section shall apply to taxable years beginning after December 31, 2025."
- The text before the Act: [26 U.S.C. § 170, 2023 edition](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapB-partVI-sec170.htm).

### `170MT-G-ORDER`: cash or property first

- **Followed:** cash to public charities first, up to 60%; then property, up to 50% less that cash. The text in force for 2025: cash "shall not exceed 60 percent of the taxpayer's contribution base" ((b)(1)(G)(i)), and (A) applies "by reducing (but not below zero) the contribution limitation ... by the aggregate contributions allowed under this subparagraph" ((G)(iii)(II)). [Pub. 526 (2025)](https://www.irs.gov/publications/p526) Worksheet 2 lines 12 to 17 does the same.
- **Not followed:** the library's (G)(i), "60 percent ... over ... contributions taken into account under subparagraph (A)". [§ 70425(b)(1) of the Act](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm) added those words for years after 2025.
- **Also against it:** the Joint Committee wanted property first already for 2018 and wrote that "a technical correction may be needed to reflect this intent" ([JCS-1-18, footnote 253](https://www.govinfo.gov/content/pkg/CPRT-115JPRT33137/html/CPRT-115JPRT33137.htm)). Congress made the change for years after 2025 only.
- **Dollars:** the Committee's example, income $100,000, property $50,000 and cash $10,000. Followed: $50,000. Not followed: $60,000.

### `170MT-B1B-OFFSET`: cash and the room for other donees

- **Followed:** all cash to public charities takes room from gifts to other donees. The text in force for 2025: (B)(ii) is "the excess of 50 percent ... over the amount of charitable contributions allowable under subparagraph (A)", and (G)(iii)(II) reads (A) there as "both subparagraph (A) and this subparagraph".
- **Not followed:** the library's (B)(ii)(II), which leaves out cash up to 10% of the base. [§ 70425(b)(2)(B) of the Act](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm) added it for years after 2025.
- **Dollars:** income $100,000, cash $50,000 to a church and $10,000 to a foundation. Followed: $50,000. Not followed: $60,000.

### `170MT-EFFDATE-FLOOR`: the 0.5 percent floor

- **Followed:** no floor for 2025.
- **Not followed:** the library's (b)(1)(I). [§ 70425(a)(1) of the Act](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm) added it for years after 2025.
- **Dollars:** income $100,000: $500 of every return's gifts.

### `170-D1A-CAPITAL-GAIN-ROOM`: room for a 50 percent carryover

- **Followed:** the regulation, [26 CFR § 1.170A-10(b)(2)](https://www.law.cornell.edu/cfr/text/26/1.170A-10): "the amount of charitable contributions of 30-percent capital gain property actually made in a taxable year succeeding the contribution year shall be determined by first applying the 30-percent limitation".
- **Not followed:** the plain words of § 170(d)(1)(A)(i), "the sum of the charitable contributions described in subsection (b)(1)(A)", which take the whole contribution.
- **Why it departs from the standard order:** the Treasury's regulation on this subsection answers this exact question, and it favors the taxpayer. The part above 30% is carried forward, so it is not deducted this year.
- **Dollars:** income $100,000, stock $45,000 to a church, a property carryover of $20,000. Followed: $30,000 and $20,000, together $50,000. Not followed: $30,000 and $5,000.

### `170-B1B-CARRIED-CAPITAL-GAIN`: a capital gain carryover and other donees

- **Followed:** the whole carryover takes room from gifts to other donees, also the part above its own 30% limit. The regulation decides it: [26 CFR § 1.170A-8](https://www.law.cornell.edu/cfr/text/26/1.170A-8), paragraph (c)(2)(ii), "but without applying the 30-percent limitation", and paragraph (f) Example 12, where the cash is limited "to $0 ([50% of $40,000] −$20,000 carryover of 30-percent capital gain property from 1970)". Pub. 526, Carryovers, Example 2 subtracts "the sum of your current and carryover contributions" too.
- **Not followed:** the words of § 170(d)(1)(A) alone, by which a carryover is a contribution of this year "only to the extent" that it is treated as paid this year.
- **Dollars (Example 12):** income $40,000, a stock carryover of $20,000, cash of $5,000 to a foundation. Followed: $12,000 and $0. Not followed: $12,000 and $5,000.
- **Correction:** an earlier version of this entry followed the other reading and said that no published source decides the case. Example 12 does.

### `170-B1B-REGULATION-OUTDATED`: the 20 percent limit in the regulations

- **Followed:** the statute, 30% with a carryover of 5 years. **Not followed:** 26 CFR § 1.170A-8(c)(2)(i), 20%, and § 1.170A-10(a)(1), no carryover. The regulations state the law of 1970.
- **Dollars:** income $100,000, cash of $30,000 to a foundation. Followed: $30,000. Not followed: $20,000.

### `170-B1C3-ELECTION-SCOPE`: which gifts the election reduces

- **Followed:** the statute, "all contributions of capital gain property ... made by the taxpayer during the taxable year". The regulation says "all his charitable contributions of 30-percent capital gain property" (26 CFR § 1.170A-8(d)(2)(i)(A)). **Not followed:** Pub. 526, "all capital gain property contributed to 50% limit organizations". The engine follows Pub. 526.
- **History:** Pub. L. 98-369 § 301(c)(2)(B) (1984) put "described in subparagraph (A)" in the heading and in clause (i) of (C), when Congress moved gifts to other donees to the new (D). It left clause (iii) unchanged ([amendment notes, 26 U.S.C. § 170, 2023 edition](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapB-partVI-sec170.htm)). That can mean that the election still reaches every donee, or that the change to (iii) was forgotten.
- **OPEN: for a tax professional.** Searched: the statute, 26 CFR §§ 1.170A-8 and 1.170A-10 with every example, the 1984 amendment notes, Pub. 526, and the web for commentary. The regulations are older than 1984. No source found applies the election to another donee after 1984. *Estate of Bullard v. Commissioner* came up in the search and could not be opened; it concerns 1977.
- **Dollars:** the election, and listed stock worth $10,000 with a basis of $2,000 given to a foundation. Followed: $2,000. Not followed: $10,000.

### `170-F11B-500-TEST`: when Form 8283 is needed

- **Followed:** the statute, more than $500 for one property with its similar items. **Not followed:** the header of Form 8283, more than $500 for all property. The engine files the form in both cases, which passes under both.
- **Dollars:** none on Schedule A.

## Section 36B: the premium tax credit

Module `IRC_036B_PremiumTaxCredit.dfy`. The module follows another text than the plain words of § 36B in our library in each conflict below but the last, and gives the source. Sources read for the two effective dates:

- The Act: [Pub. L. 119-21](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm), §§ 71301 to 71305, 139 Stat. 321 to 325.
- The text before the Act: [26 U.S.C. § 36B, 2023 edition](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapA-partIV-subpartC-sec36B.htm).

### `36B-C1B-ALIEN-RULE`: income below the poverty line, and an alien who cannot get Medicaid

- **Followed:** the credit is allowed for 2025. [The Act, § 71302(b)](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm): the repeal of (c)(1)(B) "shall apply to taxable years beginning after December 31, 2025". The regulation still states the rule: [26 CFR § 1.36B-2(b)(5)](https://www.law.cornell.edu/cfr/text/26/1.36B-2).
- **Not followed:** the library's text, which shows (c)(1)(B) as repealed.
- **Dollars:** income $14,000, a policy of $500 and a benchmark of $550 a month. Followed: $6,000. Not followed: $0.

### `36B-C1B-FAMILY-MEMBER`: which alien

- **Followed:** [26 CFR § 1.36B-2(b)(5)](https://www.law.cornell.edu/cfr/text/26/1.36B-2), "the taxpayer or a member of the taxpayer's family is an alien lawfully present in the United States". It is in the final regulation of 2012 in the same words ([T.D. 9590](https://www.govinfo.gov/content/pkg/FR-2012-05-23/html/2012-12421.htm)).
- **Not followed:** the [statute before the Act](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapA-partIV-subpartC-sec36B.htm), (c)(1)(B)(ii): "the taxpayer is an alien lawfully present in the United States".
- **Dollars:** a citizen with income of $14,000, a child who is such an alien, and a policy of $500 a month. Followed: $6,000. Not followed: $0.

### `36B-F2B-REPAYMENT-LIMIT`: the limit on the repayment

- **Followed:** the limits of 2025. [The Act, § 71305(c)](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm): the repeal of (f)(2)(B) "shall apply to taxable years beginning after December 31, 2025". [Rev. Proc. 2024-40, § 2.07](https://www.irs.gov/pub/irs-drop/rp-24-40.pdf) prints the 2025 amounts: $375, $975 and $1,625 for an unmarried person, and $750, $1,950 and $3,250 for all others.
- **Not followed:** the library's (f)(2), which has no limit.
- **Dollars:** a single person at 200 percent of the poverty line with an excess of $1,500. Followed: $975. Not followed: $1,500.

### `36B-B3A-WHOLE-PERCENT`: decimals of the percent of the poverty line

- **Followed:** Worksheet 2 of the instructions, "drop any numbers after the decimal point". The statute and the regulation do not say how to round. The regulation's examples use whole percents: in [26 CFR § 1.36B-4(b)(5) Example 1](https://www.law.cornell.edu/cfr/text/26/1.36B-4), $35,000 for a family of three is "183 percent", with a percentage of 5.52. The [2012 poverty line](https://www.govinfo.gov/content/pkg/FR-2012-01-26/html/2012-1603.htm) for three was $19,090, so the exact figure is 183.34 percent, which gives 5.53.
- **Not followed:** the exact percent, by the words "on a sliding scale in a linear manner" of (b)(3)(A)(i).
- **What the examples do not settle:** most of them drop the decimals (277.5 is 277 in Example 4), and some round up (244.5 is 245 in Example 5). Worksheet 2 is the only text that states a rule. § 36B does not delegate a table.
- **Dollars:** income $36,100, one person (239.7 percent). Followed: a yearly share of $1,285. Not followed: $1,296.

### `36B-B2-WHOLE-DOLLARS`: cents in the monthly amounts

- **Followed:** whole dollars on lines 8a and 8b and in every column. [26 CFR § 301.6102-1(a)](https://www.law.cornell.edu/cfr/text/26/301.6102-1): "any amount required to be reported on such form shall be entered at the nearest whole dollar amount", to the extent that the form's instructions set. The instructions of lines 8a and 8b round, and they say that the electronic form takes "entries of dollars only". [26 U.S.C. § 6102(a)](https://www.law.cornell.edu/uscode/text/26/6102) gives the authority.
- **Not followed:** exact amounts until the total. [26 CFR § 1.36B-4(a)(4) Example 7](https://www.law.cornell.edu/cfr/text/26/1.36B-4) figures that way.
- **Contrary text:** 26 CFR § 301.6102-1(c) says that paragraph (a) does not apply "to items which must be taken into account in making the computations", as § 6102(c) does. A taxpayer may choose cents under § 6102(b).
- **Dollars:** Example 7 gives $5,521. In whole dollars it gives $5,516. The first example of the sweep gives $4,158 in whole dollars and $4,159 in cents.

### `36B-D2-NEGATIVE-INCOME`: household income below zero

- **Followed:** 0 on line 3 ([instructions](https://www.irs.gov/instructions/i8962)). **Not followed:** the plain sum of (d)(2)(A), which can be below zero.
- **Dollars:** none, so no source outside the form is needed. `Theorem_NegativeIncomeChangesNoCredit` proves it: the 2025 percentage is 0 for every income below the poverty line.

### `36B-D2-ELECTED-CHILD`: a child's income on Form 8814

- **Followed:** [26 CFR § 1.36B-1(e)(1)(i)](https://www.law.cornell.edu/cfr/text/26/1.36B-1), "including the modified adjusted gross income of a child for whom an election under section 1(g)(7) is made". Line 2b of the instructions adds the first $2,700, the child's tax-exempt interest and nontaxable social security.
- **Not followed:** the words of (d)(2). The first $2,700 is not in the parent's adjusted gross income, and the child is not "required to file a return".
- **Dollars:** a head of household with one child, income of $42,000, a premium and a benchmark premium of $900 a month, and $2,700 left out. Followed: $9,584. Not followed: $9,876.

### `36B-C1C-SEPARATE-RETURN`: a victim of abuse who files a separate return

- **Followed:** [26 CFR § 1.36B-2(b)(2)(ii) to (v)](https://www.law.cornell.edu/cfr/text/26/1.36B-2), which treats a victim of domestic abuse or abandonment as meeting the joint return rule. **Not followed:** (c)(1)(C), "only if the taxpayer and the taxpayer's spouse file a joint return".
- **Dollars:** the whole credit.

### `36B-C1A-EXCHANGE-ESTIMATE`: income that turns out below the poverty line

- **Followed:** [26 CFR § 1.36B-2(b)(6)](https://www.law.cornell.edu/cfr/text/26/1.36B-2): the Exchange's estimate at enrollment counts when advance payments were made. **Not followed:** (c)(1)(A), household income that "equals or exceeds 100 percent" for the taxable year.
- **Dollars:** income $14,000, advance payments of $6,000 for a policy of $6,000. Followed: a credit of $6,000 and no repayment. Not followed: no credit and a repayment of $375.

### `36B-C2A-EVENT-DATE`: a child born during the month

- **Followed:** [26 CFR § 1.36B-3(c)(2)](https://www.law.cornell.edu/cfr/text/26/1.36B-3): enrollment from the date of a birth, an adoption, a placement or a court order counts "as of the first day of that month". **Not followed:** (c)(2)(A)(i), covered "as of the first day of such month".
- **Dollars:** one month of the credit.

### `36B-C2A-PART-PAYMENT`: a month paid only in part

- **Followed:** [26 CFR § 1.36B-3(c)(1)(ii) and (c)(4)](https://www.law.cornell.edu/cfr/text/26/1.36B-3): the month counts when the amount paid "is sufficient to avoid termination of the individual's coverage", for example in the first month of a grace period. The unpaid part comes off the premium ((d)(1)(i)(B)). The rule applies to years from 2025 ((n)(3) and (4)).
- **Not followed:** (c)(2)(A)(ii), the premium "for such month is paid by the taxpayer (or through advance payment of the credit ...)".
- **Dollars:** a premium of $450 with $400 unpaid in the first month of a grace period, and $420 of room under the benchmark plan. Followed: $50. Not followed: $0.

### `36B-C4C-SELF-ONLY-BENEFIT`: the test of an affordable small employer arrangement

- **Followed:** [Notice 2017-67, Answer 65](https://www.irs.gov/pub/irs-drop/n-17-67.pdf): the self-only benefit "is used to determine whether the QSEHRA constitutes affordable coverage, regardless of whether the permitted benefit provided to a particular eligible employee is for self-only or family coverage". Answer 66 reduces the credit by the benefit that the employee gets. **Not followed:** (c)(4)(C)(i)(II), "1/12 of the employee's permitted benefit".
- **Dollars (Answer 65's example):** premium $500, self-only benefit $330 and family benefit $670 a month, income $20,000. Followed: not affordable, so the credit is reduced by $670. Not followed: affordable, so there is no credit.

### `36B-F2B-NOT-LAWFULLY-PRESENT`: advance payments for a person who is not lawfully present

- **Followed:** the limit covers the whole excess. The [statute before the Act](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapA-partIV-subpartC-sec36B.htm), (f)(2)(B)(i): the increase "shall in no event exceed" the amount of the table for a taxpayer below 400 percent. 26 CFR § 1.36B-4(a)(3)(i) says the same and names no exception. This is the standard order.
- **Not followed:** [Pub. 974](https://www.irs.gov/publications/p974), Worksheet B, and line 28 of the instructions: "the repayment limitation does not apply to APTC paid for individuals who are not lawfully present".
- **OPEN: for a tax professional.** No source found gives the legal ground of the exception. Searched: the preambles of T.D. 9590 (2012) and of the 2026 proposed regulations, 26 CFR §§ 1.36B-1 to 1.36B-4 with every example, and the web. [42 U.S.C. § 18082(d)](https://www.govinfo.gov/content/pkg/USCODE-2023-title42/html/USCODE-2023-title42-chap157-subchapIV-partB-sec18082.htm) allows no "Federal payments, credits, or cost-sharing reductions" for these people. It says nothing about repayment.
- **Dollars (Pub. 974, Andrew and Anne):** an excess of $2,232 and a Table 5 amount of $1,950. Followed: $1,950. Not followed: a limit of $2,850, because $900 is for Anne, so $2,232.
- **An error in that example:** Pub. 974 prints a credit of $4,336 and an excess of $2,400. The credit leaves out September through December. Its own amounts give $42 for each of those months ($400 less $358), so the credit is $4,504 and the excess is $2,232.

## § 408 and § 408A (`IRC_408_ProRataIraBasis`)

One choice departs from the statute's words (`408-LINE10-RATIO-PRECISION`) and has published evidence. The others follow the standard order. They are listed because the texts differ. `sweep408.ts` prints each case where the engine gives another result.

Searched for each: every example of 26 CFR 1.408A-4, 1.408A-5 and 1.408A-6, 26 CFR 1.408-4 and 1.72-4, Pub. 590-A and 590-B, Notices 87-16, 2005-92, 2020-50, 2020-68 and 2024-55, and the 2024, 2025 and draft 2026 instructions for Form 8606.

### `408-LINE10-RATIO-PRECISION`: a rounded decimal, not the exact fraction

§ 72(e)(8)(B) gives the basis part "the same ratio" as basis bears to the balance. Line 10 of Form 8606 rounds the ratio "to at least 3 places". The module takes the number of places from the return, 3 or more, and requires the exact rounding to that number.

- [26 CFR § 1.72-4(a)(2)](https://www.law.cornell.edu/cfr/text/26/1.72-4). The regulation rounds the ratio of § 72 the same way: "79.1 percent (79.06 rounded to the nearest tenth)", which is 0.791, and applies the rounded ratio to the amount received.
- [Notice 87-16](https://webarchive.library.unt.edu/eot2008/20090508061638/http://www.irs.gov/pub/irs-tege/notice87_16.pdf), part III. Its first example makes $1,714.30 of $5,000 nontaxable. That is 0.34286 × $5,000; the exact fraction gives $1,714.29.

### `408D-PRIOR-15C-BASIS`: this year's line 2 (the engine: line 14, decision `8606-1`)

Line 6 of an earlier Line 15c Worksheet is basis that a repayment put back. The Total Basis Chart adds it to line 2. The line 14 instructions add it to line 14, where it lowers tax from next year only. § 408(d)(2)(C) computes the investment in the contract "as of the close of the calendar year in which the taxable year begins", and by then the money is back in the IRA. Line 22 of the same instructions treats the Roth amount this way: it goes on this year's line.

**What the engine decided:** decision `8606-1` in `engine/src/federal/8606/DECISIONS.md` (2026-11-29) follows the line 14 text, "the rule written for the amount". That decision was made without the statute: its row says "Not in the library: the federal law file is not installed." With $10,000 on line 2, a $1,000 carryover, $20,000 paid out and $80,000 left, the engine makes $2,000 nontaxable this year and the module $2,200. The drafts of the 2026 instructions keep both texts, so no later IRS text settles it.

### `72T2H-REPAYMENT-ORDER`: a repayment to an IRA takes its share of the income (OPEN)

**OPEN: for a tax professional.** The module follows the statute. The engine follows a published IRS worksheet.

A birth or adoption, emergency, domestic abuse or terminal illness distribution can be repaid. § 72(t)(2)(H)(v)(IV) then treats it, "to the extent of the amount of the contribution", as a rollover under § 408(d)(3). Where the money goes decides the rest:

- **To an IRA:** income and basis go back together, in their shares. The basis was never used, so line 14 of this year keeps it.
- **To an employer plan:** § 408(d)(3)(H) treats that part "as from income on the contract". The income goes first, up to the income in the distribution.

Line 3e of the Line 15c Worksheet takes every repayment off the income first, and line 6 carries the basis in it to the next form. Example 1 of the instructions: $12,500 paid out, $10,000 of it income, $3,000 of a $5,000 birth distribution repaid. Line 15c is $7,000 by the worksheet, $7,000 by the statute with a 401(k), and $7,600 by the statute with an IRA. In the last case $600 of basis stays on line 14.

- For the share: [Notice 87-16](https://webarchive.library.unt.edu/eot2008/20090508061638/http://www.irs.gov/pub/irs-tege/notice87_16.pdf), question D3. May a person keep the basis and roll over only the taxable portion? No: "the amount withdrawn less the amount rolled over is the amount actually distributed. This amount would be used in the pro rata calculation".
- For the share: [Pub. 590-B](https://www.irs.gov/publications/p590b), Early Distribution Repayments: "If you are repaying less than the full distribution, you must figure the part of the distribution that was taxable when distributed. This will be the amount you lower your income". Its ratio is another one: basis over the value at the end of the year, without the distributions.
- Against it: [Notice 2020-50](https://www.irs.gov/pub/irs-drop/n-20-50.pdf) and [Notice 2005-92](https://www.irs.gov/pub/irs-drop/n-05-92.pdf), section 4.D of each. A recontribution of a coronavirus or a Katrina distribution reduces the amount in gross income by "the amount of the recontribution". No example in them has basis.

The engine's facts do not say where a repayment went. The sweep takes an IRA, because the engine takes the repayment off the year-end value of the IRAs.

### `408D9E-HSA-BASIS`: a transfer to a health savings account can use basis

The line 7 instructions leave out the whole transfer. § 408(d)(9)(E) counts it as income only as far as all the IRAs hold income; the rest is basis. A $5,000 IRA with $3,000 of basis and a $4,300 transfer: $2,000 is income and not taxed, $2,300 of basis leaves, and $700 is left. By the instructions $3,000 of basis would stay for an IRA of $700. The engine leaves the whole transfer out.

### `408D2C-WORKSHEET-1-1`: only the nondeductible part counts

[Pub. 590-B](https://www.irs.gov/publications/p590b), Worksheet 1-1, counts every contribution for the year as basis when part of it may not be deductible. Its example (Rose) makes $460 of a $5,000 conversion nontaxable. By § 408(d)(2)(C), with her $800 of nondeductible contributions, it is $160. The engine reports a gap for this case.

### `408O2-LINE1-LIMIT`: nothing above the yearly limit is basis

The line 1 instructions subtract the deduction from the contributions. § 408(o)(2)(A) and (B) cap the result at what § 219 allows without its phase-out, less the deduction. [Notice 87-16](https://webarchive.library.unt.edu/eot2008/20090508061638/http://www.irs.gov/pub/irs-tege/notice87_16.pdf), part II, and Pub. 590-A ("the difference between your total permitted contributions and your IRA deduction") say the same.

### `408O4-LINE14-FLOOR` and `408D2-REG-ZERO-BASIS`

The statute is followed in both. The reasons are in the records of `IRC_408_ProRataIraBasis.dfy`.
