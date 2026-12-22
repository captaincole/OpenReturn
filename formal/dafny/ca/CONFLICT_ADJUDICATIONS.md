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
| 1 | **`CA-3804CR-SMLLC-CAP`** (removed: § 17039(g) and the form agree, see section 5) | `CA_RTC_17052_10_PteCredit.dfy` | `StatuteNoSmllcCap` -> **`InstructionSmllcCap`** | [Cal. R&TC § 23038(b)(2)(B)(iii)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=23038.); [Cal. R&TC § 17039(g)(1)–(3)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17039.); [2025 FTB 3804-CR Inst. E](https://www.ftb.ca.gov/forms/2025/2025-3804-cr-instructions.html) |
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
| **`CA-3804CR-OVERPAY-DISALLOW`** | `CA_RTC_17052_10_PteCredit` | `DisallowExcessOnly` (`§ 17052.10(e)(1)(B)` is procedural math-error authority for excess only; valid 9.3% credit stands) | [Cal. R&TC § 17052.10(a)/(b)(2)/(e)(1)(B)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17052.10.); [FTB PTE Help/FAQs](https://www.ftb.ca.gov/file/business/credits/pass-through-entity-elective-tax/help.html) |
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

## 5. § 17052.10: the pass-through entity elective tax credit

Module `CA_RTC_17052_10_PteCredit`. Each source linked here was opened and says what the entry quotes. The Franchise Tax Board's site refused to open for this work, so its help page is not used as evidence. Its forms and instructions are in the library.

### CA17052_10-FISCAL-YEAR

- **Followed:** the credit is on the owner's return for the year in which the entity's year ends. § 17052.10(b)(2) gives it on the share of income "as determined under this part". §§ 17851 and 17087.5 adopt IRC §§ 706(a) and 1366(a)(1): the entity's year "ending within or with" the owner's year. 26 CFR § 1.706-1(a)(2) has the example of a year that ends on May 31, 2002, and is on the 2002 return.
- **Not followed:** the instructions for form FTB 3804-CR, column (c), "applicable to the same taxable year", read as the year in which both years begin.
- **Evidence:** § 17052.10(d), added in 2025, gives the credit for a fiscal year that begins in 2025 to the owner's year that begins in 2026. [Grant Thornton, July 24, 2025](https://www.grantthornton.com/insights/alerts/tax/2025/salt/a-e/ca-extends-pte-tax-amends-apportionment-for-banks-07-24): the owner of such an entity "is allowed the credit for its tax year beginning in 2026". [Spidell, California's Passthrough Entity Tax (2023)](https://spidell.com/spidellweb/public/webinars/materials/ca_passthrough_entity_2023_online.pdf), page 15: the owner claims the credit "in the tax year that the entity's fiscal year ends". Its example is an S corporation with a year that ends on June 30: the credit for the 2022 tax is on the 2023 return.

### CA17052_10-UNPAID-BALANCE

- **Followed:** the owner's credit stands when the entity made the June 15 payment and owes a balance. § 17052.10(b)(2) gives 9.3 percent of income "subject to the election". (e)(1)(A) and § 19904(b) name the June 15 payment only, and § 19900(b)(2) lets the state collect the rest from the entity.
- **Not followed:** the instructions for form FTB 3804-CR. Column (c): an owner "can only claim a credit for payment of the tax made by the electing qualified PTE". General Information E: no credit when the entity "did not pay the elective tax as required".
- **Evidence:** [Spidell (2023)](https://spidell.com/spidellweb/public/webinars/materials/ca_passthrough_entity_2023_online.pdf), pages 11 and 12: the entity that paid too little owes the rest "and the entity will be subject to late-payment penalties and interest". In its example the entity pays $2,790 more with its return, and each partner's credit goes up by $930. It does not discuss a balance that is never paid.

### CA-3804CR-OVERPAY-DISALLOW

- **Followed:** an entity that pays too much does not end its owners' credits. The amount is 9.3 percent of each owner's share (§ 17052.10(b)(2)). Subdivision (e) says how the Board assesses a disallowance and takes no credit away.
- **Not followed:** (e)(1)(B) read as the loss of the whole credit.
- The payments and the tax are the entity's. An S corporation with $1,000,000 of income pays $93,000, and each of two equal owners has $46,500. Nobody has paid too much.

### CA17039-FILM-CREDIT-ORDER

- **Followed:** the motion picture credit of § 17053.98.1 (code 248) comes before this credit. § 17039.4(j): "Notwithstanding anything to the contrary in this part", the credits listed in subdivision (c) "shall be applied after any business credits". This credit is in (c)(5). § 17053.98.1 is in Chapter 2 and not on the list, so it is a business credit.
- **Not followed:** § 17039(a), which has this credit in (7) and that one in (10).
- **It explains the form:** Schedule P (540) puts code 248 in Section B2 and this credit in Section B4. Its instructions repeat the rule of § 17039.4(j).
- **From 2030** the limit of § 17039.4 ends, and the order of § 17039(a) decides again.
- It moves no tax in the year. It decides which credit is carried over.

### CA17039-PTE-MINIMUM-TAX

- **Followed:** § 17039(c)(1)(AD): this credit can take the tax below the tentative minimum tax. Form FTB 3804-CR and Schedule P (540) say the same.
- **Not followed:** the instructions for Form 540, "the total amount you may claim for all credits is limited by tentative minimum tax". They are a general sentence before the list of credits.

### CA17039-G-ONE-LIMIT

- **Followed:** one limit for all the credits that come through a disregarded LLC, carryovers too. The credits take it in the order of § 17039(a), so this credit takes what the others leave.
- **Not followed:** the whole limit for each section's credit. § 17039(g)(2) says "any credit", and each credit form states the limit for its own credit.
- **Evidence:** the Franchise Tax Board's [2025 booklet for Form 568](https://www.zillionforms.com/2025/I2542200960.PDF) (a copy), PDF page 13: "The difference in tax is $2,000, which is the C corporation's credit limitation on all LLC credits". The owner there is a corporation; § 23036(i) has the same words as § 17039(g). The booklet is not in the library.
- **Example:** an LLC adds $3,000 of tax, and a $2,500 credit (form FTB 3592) and this credit of $2,000 come through it. Followed: $3,000. Not followed: $4,500. The engine uses $4,500 (its decision `facts-6`).

### CA19904-NO-JUNE-15

- **Followed:** an entity whose taxable year has no June 15 can elect with no payment by that date. § 19904(a)(2)(A) asks for the payment by "June 15th during the taxable year of the election".
- **Not followed:** § 19904(b) read alone: no payment, no election.
- **Evidence:** [Spidell (2023)](https://spidell.com/spidellweb/public/webinars/materials/ca_passthrough_entity_2023_online.pdf), page 14: an entity "not in existence on June 15, 2023" is "not required to make a prepayment". It pays the whole tax on March 15.

### CA17052_10-TRUST-BENEFICIARY

- **Followed:** a trust can pass the credit to a beneficiary, who claims it (form FTB 3804-CR, General Information B; Schedule K-1 (541), line 13d).
- **Not followed:** § 17052.10(b)(3)(A), which gives the credit to the partner, shareholder or member. That is the trust.
- **Evidence:** [Spidell (2023)](https://spidell.com/spidellweb/public/webinars/materials/ca_passthrough_entity_2023_online.pdf), page 5: "The FTB has confirmed that trusts are qualified taxpayers eligible to claim the credit and that the trust may pass along the Passthrough Entity Elective Tax Credit through to its beneficiaries."

### Settled by the statute

- **A disregarded LLC's credit:** § 17039(g)(2) and form FTB 3804-CR state the same limit, and it reaches "any credit carryover from prior years". The old record `CA-3804CR-SMLLC-CAP` compared the form with § 17052.10 alone.
- **The $5,000,000 limit on business credits:** § 17039.4(c)(5) leaves this credit out.
- **A postponed June 15 payment:** § 18572 adopts IRC § 7508A. For a business in Los Angeles County the state moved the payments due on March 15 and June 15, 2025, to October 15, 2025 ([BDO](https://www.bdo.com/insights/tax/california-announces-tax-relief-for-those-affected-by-la-county-wildfires); [Western CPE](https://www.westerncpe.com/etax-alerts/irs-state-of-california-fires-tax-relief-california-los-angeles-county-fire-wind-disaster-january-2025/)).
- **Spouses who file separate returns:** § 17039(e)(3) allows the credit to one of them, or half to each. The engine takes the part of this return as stated and does not check it.

---

## 6. §§ 17072 to 17280 on Schedule CA (540): California's differences from federal income and deductions

Module `CA_RTC_17072_ScheduleCA_Conformity`. Sections 1 to 3 above do not cover it. Each source linked here was opened and says what the entry quotes, except the one marked in CA17144_5-INSOLVENT-HOMEOWNER.

**The date of the Code.** § 17024.5(a)(1)(Q): "For taxable years beginning on or after January 1, 2025 | January 1, 2025". The federal act of July 4, 2025 (Public Law 119-21) came later, so it does not apply. Many sections written for the act of 2017 still say that a federal change "shall not apply", for example §§ 17076(c), 17204, 17220(c), 17225(b) and 17250.1(b).

### CA17140_5-TRIBAL-MILITARY-PAY

- **Followed:** a tribal member who lives on a reservation takes military pay off federal adjusted gross income before each percentage limit.
- **Not followed:** § 17024.5(h)(2)(A) read alone, which uses the amount on the federal return. § 17140.5(d)(2) takes military pay off it, but only for a servicemember "not domiciled in this state".
- **Evidence:** [50 U.S.C. § 4001](https://www.law.cornell.edu/uscode/text/50/4001)(f): "An Indian servicemember whose legal residence or domicile is a Federal Indian reservation shall be taxed by the laws applicable to Federal Indian reservations and not the State where the reservation is located." It is federal law, so it is above the state section. § 17140.5(c)(4) repeats it: that pay is "deemed to be income derived wholly from federal Indian reservation sources". FTB Pub. 1001 (2025), in its table of differences, states the result: these persons "must refigure any AGI percentage calculation(s) by first subtracting military compensation from federal AGI".
- No scenario reaches it.

### CA17225-DEBT-ABOVE-1000000

- **Followed:** the part of a loan to buy the home above $1,000,000 is home equity debt, up to $100,000. **Not followed:** *Pau v. Commissioner*, T.C. Memo. 1997-43.
- **Evidence:** [Rev. Rul. 2010-25](https://www.irs.gov/pub/irs-drop/rr-2010-25.pdf): "Indebtedness incurred by a taxpayer to acquire, construct, or substantially improve a qualified residence can constitute home equity indebtedness to the extent it exceeds $1 million". "The Internal Revenue Service will not follow the decisions in Pau v. Commissioner and Catalano v. Commissioner." California keeps the two debt limits of § 163(h)(3)(B) and (C), because § 17225(b) takes subparagraph (F) away. No California source on the ruling was found.

### CA17132_9-JOINT-RETURN (open for a tax professional)

- **Followed:** one limit of $20,000 for a joint return, for each of the two kinds of military pay. **Not followed:** one limit for each spouse.
- **Evidence:** the text does not settle it. § 17132.9(a) limits what "a qualified taxpayer" receives, and (b)(1)(A) defines that taxpayer "in the case of a surviving spouse or spouses filing a joint return". The [act](https://www.castandcrew.com/wp-content/uploads/2025/07/CA-SB-132-Chaptered.pdf) (Stats. 2025, SB 132, §§ 12 and 13) has the same words. FTB Pub. 1032 (2025) reads it as one limit: "The exclusion is capped at $20,000 for a surviving spouse, spouses filing a joint return, and any other individual". No ruling was found.

### Settled by the statute

- **CA17220-LINE-5E-COLUMN-A:** column A is the federal amount, which falls above $500,000 of income. The face prints the $40,000 only. California's deduction is the same.
- **CA17215_4-HSA-MEDICAL-FLOOR, CA17215_4-LINE-8F, CA17215_4-HSA-DIVIDENDS:** § 17215.4 takes section 223 away. So a bill that the account paid is an ordinary medical expense, under one floor. All of line 8f leaves income, also the income of Form 8889, Part III. Pub. 1001 says that the amount "less interest and dividend income previously taxed by California" is not taxable; the statute has no such exception.
- **CA17250_1-CONSERVATION-LIMIT:** the 30 percent limit is the one for capital gain property. The instructions state it for every conservation gift.
- **CA17053_87-COLLEGE-ACCESS:** no deduction for the contribution, so column B takes out what the federal deduction holds of it.
- **CA17024_5-PARTNERS-AGI:** § 17024.5(h)(2)(B) names the income of one federal return for both partners.
- **CA17276_24-DISASTER-LOSS:** § 17207.14(c) frees the loss from the disaster, not the taxpayer's other losses.
- **CA17144_5-INSOLVENT-HOMEOWNER (closed):** California ended § 108(a)(1)(E) only. The insolvency exclusion of § 108(a)(1)(B) still applies to a home loan. The Franchise Tax Board says so for discharges of 2014 and later. Its page [Mortgage forgiveness debt relief](https://www.ftb.ca.gov/file/personal/income-types/mortgage-forgiveness-debt-relief.html) lists the conditions that keep the canceled debt out of income, and one is: "The taxpayer was insolvent when the discharge occurred." The site refuses automated reading, so the quote here comes from a search extract of the page and from the review that found it. The instructions for line 8c do not mention insolvency.
- **CA17140_3-529-EARNINGS:** § 17140.3(d)(2)(C) and (f)(2) make the distribution income "in the manner as provided under Section 72", so only the earnings are income. FTB Pub. 1005 (2025) agrees: "the earnings portion of a non-qualified distribution from an IRC Section 529 account is includable in California taxable income". The instructions for line 8z add the whole amount.
- **CA17140_5-STUDENT-LOAN-ZERO:** § 17140.5(d)(2) takes the military pay of a servicemember not domiciled in California off each limit based on adjusted gross income. The worksheet stops when the federal deduction is zero, also when only the military pay made it zero.
