# California (FTB) Pass-3 Conflict Adjudication Ledger

> **Scope:** All **18** genuinely contested California (R&TC / FTB) statutory conflicts surfaced across the **18** Tier-1+ California Dafny 4.11 modules in `formal/dafny/ca/` (**`70`** unique active in-code annotations registered in `CaChecker.ActiveRuleConflicts()` with `0` duplicates: `31` `choice`, `12` `partial_override`, `8` `delegated_table`, `7` `partial_conflict`, `6` `effective_date`, `4` `scrivener`, `2` `form_mechanics`; `34` surfaced by `listConflicts.mjs --ca --substantive`).
>
> **Methodology:** Per [../CONFLICTS.md](../CONFLICTS.md) (**Pass 3**) and [../README.md](../README.md) (law-to-model fidelity outside Z3), **Gemini Neon (High)** independently researched each contested conflict via live web search against primary California authority (**Cal. R&TC**, **18 CCR**, 2025 FTB Form Instructions & Publications, FTB PTE FAQs, and binding SBE / OTA precedent). Every `RuleChoice` and `RuleOverride` is verified wired into code reachable from `Check_*` by `checkWiring.mjs` and cites compiled `CaSourceIds` constants (`436` blocks across `27` R&TC sections).

## Scorecard

| Verdict | Count | Action |
|---|---:|---|
| **`FLIP_DEFAULT`** | **3** | Flipped `ACTIVE_*_RULE` default in `.dfy` + re-verified Z3 (Form 3526 now passes `sweepCa.ts` directly under `DEFAULT_POLICY`) |
| **`CONFIRMED` + Statutory Refinement** | **1** | Refined `CA-17085-ROTH-AGE595-2025` to `Age595CompletelyExempt` (`Treas. Reg. § 1.408A-6, Q&A-5(b)`) |
| **`CONFIRMED`** | **14** | Verified blind Pass-1 default against primary external authority |

---

## 1. Three `FLIP_DEFAULT` Fixes Applied

| # | Conflict ID | Module | Flipped Default (`Before` -> `After`) | Primary Legal Authority |
|---|---|---|---|---|
| 1 | **`CA-3804CR-SMLLC-CAP`** | `CA_RTC_17053_98_PteCredit.dfy` | `StatuteNoSmllcCap` -> **`InstructionSmllcCap`** | [Cal. R&TC § 23038(b)(2)(B)(iii)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=23038.); [Cal. R&TC § 17039(g)(1)–(3)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17039.); [2025 FTB 3804-CR Inst. E](https://www.ftb.ca.gov/forms/2025/2025-3804-cr-instructions.html) |
| 2 | **`CA3461-LINE11-CAP-LOSS-MFS`** | `CA_RTC_17551_ExcessBusinessLoss.dfy` | `Flat3000PerInstruction` -> **`HalveTo1500ForMFS`** | [26 U.S.C. § 1211(b)(1)](https://www.law.cornell.edu/uscode/text/26/1211); [Cal. R&TC § 18151](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=18151); [2025 CA Sch D (540) Inst. L9](https://www.ftb.ca.gov/forms/2025/2025-540-d-instructions.html) |
| 3 | **`CA3526-CAPGAIN-AUTO`** | `CA_RTC_17201_InvestmentInterest.dfy` | `AutoIncludeAllCapGain` -> **`RequireExplicitElection`** | [Cal. R&TC § 17201(a)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17201.); [26 U.S.C. § 163(d)(4)(B)(iii)](https://www.law.cornell.edu/uscode/text/26/163); [2025 FTB Form 3526 Inst. L4e](https://www.ftb.ca.gov/forms/2025/2025-3526.pdf) |

---

## 2. One Statutory Refinement Applied

| Conflict ID | Module | Refinement | Primary Legal Authority |
|---|---|---|---|
| **`CA-17085-ROTH-AGE595-2025`** | `CA_RTC_17085_EarlyDistPenalty.dfy` | `Age595ExemptUnlessRecapture` -> **`Age595CompletelyExempt`** (age 59½+ pays `$0` early-distribution tax even within a 5-year conversion recapture window) | [Cal. R&TC § 17085(c)(1)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17085.); [26 U.S.C. § 72(t)(2)(A)(i)](https://www.law.cornell.edu/uscode/text/26/72); [26 U.S.C. § 408A(d)(3)(F)(i)](https://www.law.cornell.edu/uscode/text/26/408A); [26 C.F.R. § 1.408A-6, Q&A-5(b) & Ex. 7](https://www.law.cornell.edu/cfr/text/26/1.408A-6); [2025 FTB 3805P Inst.](https://www.ftb.ca.gov/forms/2025/2025-3805p-instructions.html) |

---

## 3. Fourteen `CONFIRMED` Defaults

| Conflict ID | Module | Confirmed Rule | Authoritative Primary Citations |
|---|---|---|---|
| **`CA-3804CR-OVERPAY-DISALLOW`** | `CA_RTC_17053_98_PteCredit` | `DisallowExcessOnly` (`§ 17052.10(e)(1)(B)` is procedural math-error authority for excess only; valid 9.3% credit stands) | [Cal. R&TC § 17052.10(a)/(b)(2)/(e)(1)(B)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17052.10.); [FTB PTE Help/FAQs](https://www.ftb.ca.gov/file/business/credits/pass-through-entity-elective-tax/help.html) |
| **`CA-17062-L17-LOSS`** | `CA_RTC_17062_AMT` | `ExcludePositiveOnly` (Sch P Line 17 small-business AMTI exclusion floored at `$0` for net losses) | [Cal. R&TC § 17062(b)(4)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17062.); [2025 FTB Sch P (540) Inst. L17](https://www.ftb.ca.gov/forms/2025/2025-540-p-instructions.html) |
| **`CA-3510-LINE30-SIGNED-NETTING`** | `CA_RTC_17063_PriorYearAmtCredit` | `SignedNetting` (negative Form 3510 Line 30 nets against Line 31 carryover, mirroring federal Form 8801 L18) | [Cal. R&TC § 17063(a)–(b)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17063.); [26 U.S.C. § 53(b)/(d)(1)(B)](https://www.law.cornell.edu/uscode/text/26/53); [2025 FTB 3510 Inst. L30/32](https://www.ftb.ca.gov/forms/2025/2025-3510-instructions.html) |
| **`ca-17054-MFJ-ONE-DEP-BAR`** | `CA_RTC_17054_ExemptionCredits` | `PerIndividualBar` (MFJ with 1 dependent spouse keeps 1 personal exemption credit) | [Cal. R&TC § 17054(a)/(b)/(h)/(i)(4)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17054.); [2025 FTB 540 Inst. L6–7](https://www.ftb.ca.gov/forms/2025/2025-540-instructions.html) |
| **`ca-17054-MFS-BLIND-SPOUSE`** | `CA_RTC_17054_ExemptionCredits` | `RequireStatuteSpouseBlindTest` (MFS blind spouse must have no gross income and not be a dependent) | [Cal. R&TC § 17054(e)–(f)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17054.); [2025 FTB 540 Inst. L8](https://www.ftb.ca.gov/forms/2025/2025-540-instructions.html) |
| **`CA3461-CARRYOVER-14B-VS-15`** | `CA_RTC_17551_ExcessBusinessLoss` | `AllowCarryoverUpToIncomePlusThreshold` (prevents Spidell's "disappearing carryover" flaw) | [Cal. R&TC § 17560.5(b)(3)–(5)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17560.5); [2025 FTB 3461 Inst.](https://www.ftb.ca.gov/forms/2025/2025-3461-instructions.pdf); [2025 Sch CA Inst. L8p/8z](https://www.ftb.ca.gov/forms/2025/2025-540-ca-instructions.html) |
| **`CA3461-FILING-THRESHOLD-QSS`** | `CA_RTC_17551_ExcessBusinessLoss` | `QssUsesSingleThreshold313k` (`$313,000` for QSS in TY 2025; `$626,000` strictly for MFJ/RDP joint) | [26 U.S.C. § 461(l)(3)(A)(ii)(II)](https://www.law.cornell.edu/uscode/text/26/461); [Cal. R&TC § 17046](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17046); [Rev. Proc. 2024-40 § 2.32](https://www.irs.gov/pub/irs-drop/rp-24-40.pdf); [2025 FTB 3461 Inst. L15](https://www.ftb.ca.gov/forms/2025/2025-3461-instructions.pdf) |
| **`CA3801-SCORP-ALLOWANCE`** | `CA_RTC_17561_PassiveLoss` | `AllowSCorp25k` (CA uniquely grants Form 100S S-Corps individual-style `§ 469` + `$25k` rental allowance) | [Cal. R&TC § 23802(f)(3)(A)–(B)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=23802); [2025 FTB 3801 Inst.](https://www.ftb.ca.gov/forms/2025/2025-3801-instructions.html); [2025 FTB 3801-CR Inst.](https://www.ftb.ca.gov/forms/2025/2025-3801-cr-instructions.html) |
| **`CA3801-MFS-CAP`** | `CA_RTC_17561_PassiveLoss` | `Cap12500Irc469i5` (`$12,500` cap for MFS living apart all year) | [26 U.S.C. § 469(i)(5)(A)–(B)](https://www.law.cornell.edu/uscode/text/26/469); [Cal. R&TC § 17561](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17561); [2025 FTB 3801 Inst.](https://www.ftb.ca.gov/forms/2025/2025-3801-instructions.html); [2025 IRS Form 8582 Inst. L8](https://www.irs.gov/pub/irs-pdf/i8582.pdf) |
| **`CA3885A-MFS-SPLIT`** | `CA_RTC_17250_Depreciation` | `AggregateThenHalveLimit` (aggregate both spouses' costs against `$200k` first, then split `$25k` 50/50) | [Cal. R&TC § 17255(a)–(b)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17255); [26 U.S.C. § 179(b)(4)](https://www.law.cornell.edu/uscode/text/26/179); [26 C.F.R. § 1.179-2(b)(6)(i)–(ii)](https://www.law.cornell.edu/cfr/text/26/1.179-2); [2025 FTB 3885A Inst.](https://www.ftb.ca.gov/forms/2025/2025-3885a-instructions.html) |
| **`CA-18001-RESIDENT-OTHER-TAX-RATIO`** | `CA_RTC_18001_OtherStateTaxCredit` | `ApplyOtherStateRatioToResidents` (Sch S L8–11 isolates double-taxed CA-source income in other state) | [Cal. R&TC § 18001(a)/(a)(1)/(a)(3)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=18001.); [18 CCR §§ 18001-1, 18001-2](https://www.law.cornell.edu/regulations/california/18-CCR-18001-2); [2025 FTB Sch S Inst. L8–11](https://www.ftb.ca.gov/forms/2025/2025-540-s-instructions.html) |
| **`CA-18001-DENOMINATOR-BASE`** | `CA_RTC_18001_OtherStateTaxCredit` | `AdjustedGrossIncome` (CA AGI & Other-State AGI, not taxable income) | *Appeal of John H. & Olivia A. Poole*, SBE (Oct. 1, 1963) & *Appeal of Lowell D. & Mary E. Mead*, SBE (Dec. 16, 1964) ([OTA Opinions](https://ota.ca.gov/opinions/)); [18 CCR § 18001-2(c)](https://www.law.cornell.edu/regulations/california/18-CCR-18001-2); [2025 FTB Sch S Inst. L4/L9](https://www.ftb.ca.gov/forms/2025/2025-540-s-instructions.html) |
| **`CA-17085-DISASTER-RECOVERY-2025`** | `CA_RTC_17085_EarlyDistPenalty` | `DisasterExceptedRecoveryDisallowed` (Code 24 exempts SECURE 2.0 `$22k` disaster distributions; legacy 2008 recovery-assistance distributions stay nonconforming) | [Cal. R&TC § 17085(c)(1)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17085.) (SB 711, Stats. 2025 Ch. 231 & SB 1435); [26 U.S.C. § 72(t)(2)(M)/(11)](https://www.law.cornell.edu/uscode/text/26/72); [2025 FTB 3805P Inst. Code 24](https://www.ftb.ca.gov/forms/2025/2025-3805p-instructions.html) |
| **`CA5805-DEMINIMIS-19136C`** | `CA_RTC_19136_17041g_EstTaxKiddie` | `IncludeAmtInCurrentYear` (AMT `§ 17062` + BHST `§ 17043` included in both current & prior `$500/$250` de minimis tests) | [Cal. R&TC § 19136(c)(2)/(d)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=19136.); [Cal. R&TC § 17043(b)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17043.); [2025 FTB 5805 Inst. Part II L1/L4](https://www.ftb.ca.gov/forms/2025/2025-5805-instructions.html) |

---

## 4. §§ 17041, 17048 and 17055: the tax of residents and nonresidents

Modules `CA_RTC_17041_TaxBrackets` and `CA_RTC_17041_NR_NonresidentRatio`. Sections 1 to 3 above do not cover them. Each source linked here was opened and says what the entry quotes.

### CA17041-TOP-RATES

- **Followed:** 10.3, 11.3 and 12.3 percent, from the California Constitution, article XIII, § 36(f)(2) and (3).
- **Not followed:** § 17041(a)(1) and (c)(1), which print 9.3 percent as the last rate.
- **Evidence:** Proposition 55, [text of proposed laws, 2016](https://vig.cdn.sos.ca.gov/2016/general/en/pdf/text-proposed-laws.pdf), PDF page 16, § 36(f)(2): "For any taxable year beginning on or after January 1, 2012, and before January 1, 2031 ... the income tax bracket and the rate of 9.3 percent set forth in paragraph (1) of subdivision (a) of Section 17041 of the Revenue and Taxation Code shall be modified". The rates start over $250,000, $300,000 and $500,000 (head of household: $340,000, $408,000 and $680,000), and (B) recomputes them under § 17041(h). Paragraph (C)(ii): they "shall be deemed to be established and imposed under Section 17041". The [2026 ballot text](https://vig.cdn.sos.ca.gov/2026/general/pdf/prop3-text-proposed-laws.pdf), PDF page 6, prints the same words as the law then in force.
- The Revenue and Taxation Code does not refer to § 36.

### CA17041NR-RATE-DIGITS

- **Followed:** the rate on line 36 has four digits after the decimal, and line 37 uses it.
- **Not followed:** the exact quotient. § 17041(b)(2) says "a rate (expressed as a percentage)" and not how exact it is.
- **Evidence:** [Appeal of Williams, 2023-OTA-041P](https://ota.ca.gov/wp-content/uploads/sites/54/2023/02/21047552-Williams-Opinion-112222wm-1.pdf), a precedential opinion of the Office of Tax Appeals, page 4: "California taxable income of $72,968 x 0.0707" is $5,159, and "FTB properly followed the steps". The exact quotient of $8,146 and $115,300 gives $5,155. [FTB Pub. 1100](https://www.ftb.ca.gov/forms/2025/2025-1100-publication.pdf), example 1: $48,572 x .0377 = $1,831, where the exact quotient gives $1,830.

### CA17304-DEDUCTION-DIGITS

- **Followed:** the deduction percentage has four digits after the decimal.
- **Not followed:** the exact ratio of § 17304.
- **Evidence:** [Appeal of Williams](https://ota.ca.gov/wp-content/uploads/sites/54/2023/02/21047552-Williams-Opinion-112222wm-1.pdf), note 5: $75,581 divided by $119,429 "equals 0.6329, which is then multiplied by" the deduction. [FTB Pub. 1100](https://www.ftb.ca.gov/forms/2025/2025-1100-publication.pdf), example 1: $24,000 x .8095 = $19,428, where the exact ratio gives $19,429.

### CA17055-CREDIT-DIGITS

- **Followed:** the credit percentage has four digits after the decimal.
- **Not followed:** the exact ratio of § 17055(a).
- **Evidence:** [Appeal of Williams](https://ota.ca.gov/wp-content/uploads/sites/54/2023/02/21047552-Williams-Opinion-112222wm-1.pdf), note 7: $72,968 divided by $115,300 "= 0.6329, which is multiplied by the exemption".

### CA17304-FOURTH-DIGIT

- **Followed:** the fourth digit is rounded. **Not followed:** "Carry the decimal to four places" read as cutting off the other digits.
- **Evidence:** in [Appeal of Williams](https://ota.ca.gov/wp-content/uploads/sites/54/2023/02/21047552-Williams-Opinion-112222wm-1.pdf) the quotients are 0.63285 and 0.07065, and the opinion uses 0.6329 and 0.0707.

### CA17055-RATIO-ABOVE-ONE (open for a tax professional)

- **Followed:** § 17055(a), which does not limit the ratio to 1. **Not followed:** lines 38 and 54, "If more than 1, enter 1.0000".
- **Evidence:** Tax News, September/October 2002, on Assembly Bill 1115, [page 7 of a copy](https://www.taxtopics.net/AB1115.pdf): "For prorated credits, the ratio is not limited to 1.00. However, the actual prorated credit amount cannot exceed the specific dollar limit applicable to the credit." Tax News is the name of the Franchise Tax Board's newsletter for preparers; the copy does not name its publisher. The [Act](https://leginfo.ca.gov/pub/01-02/bill/asm/ab_1101-1150/ab_1115_bill_20011014_chaptered.html) (Stats. 2001, ch. 920) writes "(not to exceed 1.00)" in § 17304 and not in § 17055.
- **The dollar limit:** the most that the credit's own section gives a full-year resident. It is the credit's own amount for an exemption, $610 for § 17054.5, and $1,973 for § 17054.7 (2 percent of the AGI limit). The theorem `Theorem_NoCreditAboveAResidents` proves it.
- **Against it:** the form has had its limit since at least 2015, and no ruling was found. The rule matters only on a return with a loss from another state and a credit on lines 51 to 53.

### CA17054_7-SENIOR-MAXIMUM (open for a tax professional)

- **Followed:** § 17054.7(a), 2 percent of taxable income, with no maximum. **Not followed:** the $1,860 of the worksheet for line 53.
- **Evidence:** the Legislature struck the maximum.
  - The Franchise Tax Board's [indexing memorandum](https://www.caltax.org/regulatory-issues/ftb/2026-PIT-Indexing-Memo.pdf): Stats. 1990, ch. 1154, gave "2% of taxable income, not to exceed $750. Due to legislation SB 673 (Chap. 93-877) the stated dollar amount and the related indexing provision were eliminated. Indexing was restarted for the 1993 taxable year."
  - [Stats. 1993, ch. 877](https://leginfo.ca.gov/pub/93-94/bill/sen/sb_0651-0700/sb_673_bill_931006_chaptered), § 12, prints the section with no maximum, as it reads now. It recomputes the AGI limit only.
  - [Senate Bill 86](https://leginfo.ca.gov/pub/93-94/bill/sen/sb_0051-0100/sb_86_bill_930607_amended_asm), a bill of the same year with the same text: "This bill would eliminate the $750 maximum credit limitation".
- **Against it:** the Legislative Analyst's [1999 report](https://www.lao.ca.gov/1999/tax_expenditure_299/tep_299_incometax4.html) says "not to exceed $860 in 1998" and "The maximum credit amount is indexed annually for inflation". It cites no law for that, and the 1993 Act removed the indexing. The digest of ch. 877 calls its changes to this section "technical, nonsubstantive". The Board still publishes a maximum each year.
- It matters only above $93,000 of taxable income, as on a separate return when the spouse itemizes. No scenario is there.

### CA17048-LUMP-SUM

- **Followed:** § 17048(b)(1), which takes a person with the tax on a lump-sum distribution out of the tax table. **Not followed:** the instructions for line 31, which send every income of $100,000 or less to the table.
- **Evidence for the instructions:** none found. Searched: the 2025 instructions for Form 540, Form 540NR and Schedule G-1, FTB Pub. 1100, and the web. The former regulation on tax tables, 18 CCR § 17048, is repealed.

### Settled by the statute

- **CA17048-TABLE-IN-LIEU:** § 17048(a) applies the table "in lieu of" § 17041.
- **CA17041-START-AMOUNT:** § 17041(h) makes the Board recompute the brackets, so its printed start amounts, to the cent, are the brackets.
- **CA17041-SCHEDULE-CENTS:** the texts agree. Step 4 of the Board's schedules rounds the amount from step 3 to the cent, and then the tax to the dollar. The [schedules for Form 540](https://www.ftb.ca.gov/forms/2025/2025-540-tax-rate-schedules.pdf) print the same step. § 18623(c) keeps the whole-dollar rule for the final amount and says nothing about cents. So the tax on $100,020 (single) is $5,741. No text rounds another product to the cent.
- **A nonresident alien keeps the standard deduction:** IRC § 63(c)(6)(B) gives none, but § 17024.5(b)(10) makes a reference to nonresident aliens "not applicable for purposes of this part".

---

## 5. §§ 17551, 18031, 18031.5 and 18032: installment sales and like-kind exchanges

Module `CA_RTC_18031_InstallmentLikeKind`. R&TC § 17551(a) adopts IRC § 453, and § 17024.5(d) adopts its regulations. Read for all: IRC §§ 453, 453A and 1239, the full text of [26 CFR § 15a.453-1](https://www.ecfr.gov/current/title-26/section-15a.453-1), 26 CFR § 1.453-9, IRS Pub. 537, the 2025 forms FTB 3805E and FTB 3840 with their instructions, and FTB Pub. 1100. Two conflicts depart from the standard order, the first two.

### CA3805E-GPR-ROUNDING

- **Followed:** line 24 multiplies the payments by line 19, as the return prints it, with 4 or more places. **Not followed:** the exact proportion of IRC § 453(c), which names no rounding.
- **Evidence:** [26 CFR § 15a.453-1(b)(5)](https://www.ecfr.gov/current/title-26/section-15a.453-1), example 4: "the gross profit ratio is 75.21547%. Accordingly, of the $500,000 cash down payment received by E in 1981, $376,077 (75.21547% of $500,000) is gain". So the regulation multiplies by a rounded ratio, of 7 places. IRS [Pub. 537](https://www.irs.gov/publications/p537), "Selling Price Reduced", also takes a rounded percentage of a payment, 46.67%.
- **Dollars:** the engine always prints 4 places. In the regulation's example that gives $376,100, which is $23 more than the regulation. The FTB instructions allow both: "a decimal rounded to at least 4 digits".

### CA3805E-DEBT-OVER-BASIS-RECAPTURE

- **Followed:** the debt that the buyer takes over is compared with the basis, the selling expenses and the recapture income. **Not followed:** § 15a.453-1(b)(2)(iii) and (b)(3)(i), read alone: the basis and the selling expenses.
- **Evidence:** IRS [Pub. 537](https://www.irs.gov/publications/p537), "Depreciation Recapture Income": "The recapture income reported in the year of sale is included in your installment sale basis in determining your gross profit". Its contract price adds the debts that "exceed your adjusted basis for installment sale purposes". The regulation is from 1981, and Congress added § 453(i) in 1984. No committee report on this point was found.
- **Dollars:** price $200,000, basis $40,000, debt $100,000 and recapture $30,000. The debt is $60,000 above the basis. As followed, the year of sale has $30,000 of recapture and $30,000 of gain, which is the $60,000. With the regulation read alone it has $78,750. The gain of all years is $160,000 both ways.

### CA3805E-MARKETABLE-RESALE-WINDOW

- **Followed:** IRC § 453(e)(2)(A), which keeps the resale rule for marketable securities with no time limit. **Not followed:** line 3 of the form, "the year of sale and 2 years after". Line 29a agrees with the statute, and so does the engine.

### CA3805E-LINE25-36-CAP

- **Followed:** each line has its own limit, as the form's words "the part of line 24" say and as the federal instructions for line 25 say. **Not followed:** one limit for the two lines. The ordinary income of the year is the same.

### CA18031_5-EXCHANGE-ACROSS-2025

- **Followed:** § 18031.5(b)(1), "the taxable year in which the exchange begins", with (b)(2), which ends the income test "for taxable years beginning on or after January 1, 2025". An exchange of personal property that begins in December 2024 is tested, and its gain can be put off.
- **Not followed:** the 2025 instructions for form FTB 3840 and the Board's [page on exchanges](https://www.ftb.ca.gov/file/personal/reporting-like-kind-exchanges.html): "completed before January 1, 2025".
- **Searched for an explanation:** the Board's [analysis of SB 711](https://www.ftb.ca.gov/tax-pros/law/legislation/2025-2026/SB711-FINAL.pdf), provision 2. It says that the bill adds "a sunset date" and repeats "the taxable year in which the exchange begins". It does not discuss an exchange across the year.

### CA18032-PERSONAL-PROPERTY (open for a tax professional)

- **Followed:** § 18032(a), "the exchange of property in this state". **Not followed:** the Board's rule that only an exchange of real property needs the form.
- **Against it:** [FTB Pub. 1100](https://www.ftb.ca.gov/forms/2025/2025-1100-publication.pdf), page 6: "Taxpayers who exchange only personal property assets are not required to file form FTB 3840." The [2019](https://www.ftb.ca.gov/forms/2019/2019-3840-instructions.html) and [2024](https://www.ftb.ca.gov/forms/2024/2024-3840-instructions.html) instructions say the same. None gives a reason. § 18032(a) lets the Board set the "form and manner", and (c) speaks of its rules under this section. No tax depends on the form.

### CA18032-NOTHING-PUT-OFF

- **Followed:** § 18032(a), which asks for the return when gain or loss "is not recognized". **Not followed:** "All taxpayers who conduct an IRC Section 1031 exchange". The module accepts a form that shows nothing put off. The engine files one.

### CA3840-LINE8-EXCLUDED-GAIN

- **Followed:** § 18032(a), gain not recognized "because of Section 1031 of the Internal Revenue Code". [Rev. Proc. 2005-14](https://www.irs.gov/pub/irs-drop/rp-05-14.pdf), section 4.02: "Section 121 must be applied to gain realized before applying § 1031", and money counts "only to the extent the boot exceeds the gain excluded".
- **Not followed:** line 8 as "the amount from Side 1, line 19". Line 19 copies Form 8824 line 24, which still holds the excluded gain. The engine follows the instructions.
- **Dollars:** a former home with $260,000 of gain, $230,000 of it excluded, and $10,000 of cash: $30,000 is put off, and the engine prints $260,000. It is an information line, so no tax of 2025 changes. A nonresident who later sells the property received would look at it.

### One text, two readings

- **CA3840-LINE3-CONSIDERATION:** line 3 is the price of the property given up. What the taxpayer added (cash, a debt, other property) bought the rest of what was received, so it comes off. In a sale through an intermediary that is the price on the closing statement. The engine does the same.
- **CA3840-SAME-YEAR-FINAL:** an exchange whose gain is also recognized in 2025 is a Final form. The engine does the same.
