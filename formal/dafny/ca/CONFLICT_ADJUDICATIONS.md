# California (FTB) Pass-3 Conflict Adjudication Ledger

> **Scope:** All **18** genuinely contested California (R&TC / FTB) statutory conflicts surfaced across the **18** Tier-1+ California Dafny 4.11 modules in `formal/dafny/ca/` (**`70`** unique active in-code annotations registered in `CaChecker.ActiveRuleConflicts()` with `0` duplicates: `31` `choice`, `12` `partial_override`, `8` `delegated_table`, `7` `partial_conflict`, `6` `effective_date`, `4` `scrivener`, `2` `form_mechanics`; `34` surfaced by `listConflicts.mjs --ca --substantive`).
>
> **Methodology:** Per [../CONFLICTS.md](../CONFLICTS.md) (**Pass 3**) and [../README.md](../README.md) (law-to-model fidelity outside Z3), **Gemini Neon (High)** independently researched each contested conflict via live web search against primary California authority (**Cal. R&TC**, **18 CCR**, 2025 FTB Form Instructions & Publications, FTB PTE FAQs, and binding SBE / OTA precedent). Every `RuleChoice` and `RuleOverride` is verified wired into code reachable from `Check_*` by `checkWiring.mjs` and cites compiled `CaSourceIds` constants (`436` blocks across `27` R&TC sections).

## Scorecard

| Verdict | Count | Action |
|---|---:|---|
| **`FLIP_DEFAULT`** | **3** | Flipped `ACTIVE_*_RULE` default in `.dfy` + re-verified Z3 (Form 3526 now passes `sweepCa.ts` directly under `DEFAULT_POLICY`) |
| **`CONFIRMED` + Statutory Refinement** | **1** | Refined `CA-17085-ROTH-AGE595-2025` to `Age595CompletelyExempt` (`Treas. Reg. § 1.408A-6, Q&A-5(b)`) |
| **`CONFIRMED`** | **12** | Verified blind Pass-1 default against primary external authority |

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

## 3. Twelve `CONFIRMED` Defaults

| Conflict ID | Module | Confirmed Rule | Authoritative Primary Citations |
|---|---|---|---|
| **`CA-3804CR-OVERPAY-DISALLOW`** | `CA_RTC_17053_98_PteCredit` | `DisallowExcessOnly` (`§ 17052.10(e)(1)(B)` is procedural math-error authority for excess only; valid 9.3% credit stands) | [Cal. R&TC § 17052.10(a)/(b)(2)/(e)(1)(B)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17052.10.); [FTB PTE Help/FAQs](https://www.ftb.ca.gov/file/business/credits/pass-through-entity-elective-tax/help.html) |
| **`CA-17062-L17-LOSS`** | `CA_RTC_17062_AMT` | `ExcludePositiveOnly` (Sch P Line 17 small-business AMTI exclusion floored at `$0` for net losses) | [Cal. R&TC § 17062(b)(4)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17062.); [2025 FTB Sch P (540) Inst. L17](https://www.ftb.ca.gov/forms/2025/2025-540-p-instructions.html) |
| **`CA-3510-LINE30-SIGNED-NETTING`** | `CA_RTC_17063_PriorYearAmtCredit` | `SignedNetting` (negative Form 3510 Line 30 nets against Line 31 carryover, mirroring federal Form 8801 L18) | [Cal. R&TC § 17063(a)–(b)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17063.); [26 U.S.C. § 53(b)/(d)(1)(B)](https://www.law.cornell.edu/uscode/text/26/53); [2025 FTB 3510 Inst. L30/32](https://www.ftb.ca.gov/forms/2025/2025-3510-instructions.html) |
| **`ca-17054-MFJ-ONE-DEP-BAR`** | `CA_RTC_17054_ExemptionCredits` | `PerIndividualBar` (MFJ with 1 dependent spouse keeps 1 personal exemption credit) | [Cal. R&TC § 17054(a)/(b)/(h)/(i)(4)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17054.); [2025 FTB 540 Inst. L6–7](https://www.ftb.ca.gov/forms/2025/2025-540-instructions.html) |
| **`ca-17054-MFS-BLIND-SPOUSE`** | `CA_RTC_17054_ExemptionCredits` | `RequireStatuteSpouseBlindTest` (MFS blind spouse must have no gross income and not be a dependent) | [Cal. R&TC § 17054(e)–(f)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17054.); [2025 FTB 540 Inst. L8](https://www.ftb.ca.gov/forms/2025/2025-540-instructions.html) |
| **`CA3461-CARRYOVER-14B-VS-15`** | `CA_RTC_17551_ExcessBusinessLoss` | `AllowCarryoverUpToIncomePlusThreshold` (prevents Spidell's "disappearing carryover" flaw) | [Cal. R&TC § 17560.5(b)(3)–(5)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17560.5); [2025 FTB 3461 Inst.](https://www.ftb.ca.gov/forms/2025/2025-3461-instructions.pdf); [2025 Sch CA Inst. L8p/8z](https://www.ftb.ca.gov/forms/2025/2025-540-ca-instructions.html) |
| **`CA3461-FILING-THRESHOLD-QSS`** | `CA_RTC_17551_ExcessBusinessLoss` | `QssUsesSingleThreshold313k` (`$313,000` for QSS in TY 2025; `$626,000` strictly for MFJ/RDP joint) | [26 U.S.C. § 461(l)(3)(A)(ii)(II)](https://www.law.cornell.edu/uscode/text/26/461); [Cal. R&TC § 17046](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=RTC&sectionNum=17046); [Rev. Proc. 2024-40 § 2.32](https://www.irs.gov/pub/irs-drop/rp-24-40.pdf); [2025 FTB 3461 Inst. L15](https://www.ftb.ca.gov/forms/2025/2025-3461-instructions.pdf) |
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

## 5. § 17561: passive activity losses and credits

`CA_RTC_17561_PassiveLoss` records twelve conflicts. No choice departs from the standard order. Read for all: § 17561, § 17024.5, IRC § 469 with its amendments, 26 CFR §§ 1.469-1T to 1.469-3T, the 2025 forms FTB 3801 and FTB 3801-CR with their instructions, federal Form 8582 with its instructions, and FTB Pubs. 737, 1001, 1031 and 1100. No amendment of 2025 changes IRC § 469, so its text on January 1, 2025 is the text in our copy. Each source linked here was opened and says what the entry quotes.

Sections 1 to 3 do not cover this module. The earlier entry on S corporations is gone: they file Form 100S, which the module does not cover.

**Real estate professionals are no conflict.** § 17561(a) says that IRC § 469(c)(7) "shall not apply", and the instructions say "all rental activities are passive activities". The Office of Tax Appeals applies it the same way in two opinions that are not precedents: [Appeal of Boodaie, 2020-OTA-282](https://ota.ca.gov/wp-content/uploads/sites/54/2020/10/18011178_Boodaie_Opinion_OTA_Revised_100220Swm.pdf), page 10, and [Appeal of Allen, 2026-OTA-200](https://ota.ca.gov/wp-content/uploads/sites/54/2026/05/C.-Allen-Decd-and-A.-Allen.pdf), pages 5 and 6. The election to group rentals as one activity "is not relevant" either.

### `CA17561-C-SALE-GAIN`: a whole activity sold at a gain

- § 17561(c) sets the activity's loss "plus any loss realized on that disposition" against the net income "from all passive activities (determined without regard to losses described in paragraph (1))". It does not say where a gain on the sale goes.
- **Followed:** the gain first reduces the loss of the activity that was sold. **Not followed:** the gain is income of all passive activities, so the whole carried loss is released and the gain also covers losses of other activities.
- **Published evidence:** these are the words of IRC § 469(g)(1)(A) from 1988 to 1996. Congress replaced them for all years after 1986. [H.R. Rep. 104-586](https://www.govinfo.gov/content/pkg/CRPT-104hrpt586/html/CRPT-104hrpt586.htm), on section 1704(e): the language "is not entirely clear where the activity is disposed of at a gain", and the loss is figured "taking into account all income, gain, and loss, including gain or loss recognized on the disposition". [26 CFR § 1.469-2T(c)(2)(i)(A)(1)](https://www.law.cornell.edu/cfr/text/26/1.469-2T), which § 17024.5(d) applies: the gain "is treated as gross income from such activity". Form FTB 3801 uses the federal instructions, which do that.
- **Against it:** California kept the old words when it moved to the federal law of 1998 and later. No ruling, bill analysis or decision on § 17561(c) was found. Searched: the web, three opinions of the Office of Tax Appeals that apply § 17561, and two analyses of Senate Bill 711, the 2025 conformity act.
- **Dollars:** a gain of $20,000, $60,000 carried, and another passive loss of $50,000. Followed: $50,000 disallowed. Not followed: $30,000. With no other passive loss the two agree.

### `CA17561-A-PROFESSIONAL-AGI`: the income limit of a real estate professional

- The $25,000 allowance goes down with federal adjusted gross income (§ 17024.5(h)(2)(A)), figured "without regard to ... any passive activity loss or any loss allowable by reason of subsection (c)(7)" (IRC § 469(i)(3)(E)(iv)).
- **Followed:** each rental loss of this year that the federal return allowed the professional goes back, and each rental profit stays in. [26 CFR § 1.469-9(j)(1)](https://www.law.cornell.edu/cfr/text/26/1.469-9): such losses "are not taken into account in determining adjusted gross income for purposes of section 469(i)(3)". Line 6 of form FTB 3801 takes this amount from federal Form 8582, and the engine does the same. A carried loss does not go back: in the regulation's example (j)(2), line 6 is $50,000 and the allowance $25,000. The module proves the example for any amounts.
- **Not followed:** § 17561(a) takes subsection (c)(7) out of California law. The rentals are then passive, and only the net loss of all the passive activities goes back.
- **OPEN: for a person.** No California ruling or commentary was found.
- **Dollars:** wages of $138,000, a passive royalty of $5,000, a rental loss of $18,100 and a rental profit of $12,000. Followed: $155,000 and no allowance. Not followed: $138,000 and $6,000.

### `CA3801-LINE6-SELF-EMPLOYMENT-TAX`: modified adjusted gross income

- **Followed:** IRC § 469(i)(3)(E)(iii), "the amounts allowable as a deduction under sections 219, 221, and 250". **Not followed:** line 6, which takes the amount of federal Form 8582, whose instructions also leave out "the deduction allowed for the deductible part of self-employment taxes". The engine follows the instructions.
- **OPEN: for a person,** with the federal entry `469-I3E-SELF-EMPLOYMENT-TAX`. The statute stands by the standard order only.
- **Dollars:** a self-employment profit of $20,000, wages of $90,000 and rental losses of $36,000. Followed: income of $108,587 and an allowance of $20,707. Not followed: $110,000 and $20,000.

### `CA3801-MFS-CAP`: line 8 of a separate return

- **Followed:** [IRC § 469(i)(5)(A)(i)](https://www.law.cornell.edu/uscode/text/26/469), $12,500 for spouses who lived apart all year. **Not followed:** line 8 of form FTB 3801, "Do not enter more than $25,000". Line 12 of form FTB 3801-CR has $12,500. The engine uses $12,500.

### `CA3801-LINE4-ATTRIBUTABLE`: the rentals' part of the loss

- IRC § 469(i)(1) covers the part of the loss "attributable to" the rentals and does not say how to find it.
- **Followed:** the net loss of the rentals, up to the whole passive activity loss, as lines 1d, 3 and 4 do. **Not followed:** a ratable share.
- **Published evidence:** [H.R. Rep. 99-841, volume II, page II-141](https://www.finance.senate.gov/imo/media/doc/Confrpt99-8412.pdf): "The $25,000 allowance is applied by first netting income and loss from all of the taxpayer's rental real estate activities in which he actively participates."

### `CA3801-PART-VII-LOSS` and `CA3801-PART-IX-ITEMS`: shares of the disallowed loss

- § 17024.5(d) applies the federal regulations. **Followed:** [26 CFR § 1.469-1T(f)(2)](https://www.law.cornell.edu/cfr/text/26/1.469-1T): between activities, by the net loss of each; within an activity, "a ratable portion of each passive activity deduction". **Not followed:** Part VII, which takes the loss of each part of the form, and Part IX, which takes the net loss on each form. The engine follows Part VII. It puts no activity with losses on two forms on form FTB 3801, and leaves Part IX blank.
- **Dollars:** a rental with $4,600 of income and $12,000 carried from an inactive year, next to a rental loss of $16,600. They share $16,000. Followed: $5,638 and $10,362. Not followed: $7,500 and $8,500. The total is the same.

### `CA3801-LINE3-INCOME`: lines 10 and 11 when line 3 is not a loss

- **Followed:** the instructions for line 3, "all of your losses are allowed", so the form stops there. **Not followed:** the words on line 3, "Otherwise, enter -0- on line 9 and go to line 10".
- **Dollars:** none. The rejected reading prints more losses allowed than there are.

### `CA3801CR-LIHC-17561D`: the low-income housing credit

- **Followed:** § 17561(d)(1): the dollar limit of IRC § 469(i)(2) "for the credit allowed under Section 17058 ... shall not apply". The instructions repeat it. **Not followed:** line 17, "Add line 6 and line 16", which has no place for it. The engine follows the statute.
- **Dollars:** a credit of $9,000 with a tax of $1,000 on passive income. Followed: $9,000. Not followed: $1,000.

### `CA3801CR-LINE7-ZERO`: more tax on passive income than credits

- **Followed:** IRC § 469(d)(2) and the instructions for line 7: "enter the amount from line 5 on line 17". **Not followed:** the words on line 17, which give line 6. The engine follows the instructions.
- **Dollars:** credits of $1,000 and $5,000 on line 6. Followed: $1,000. Not followed: $5,000.

### `CA3801CR-LINE13-NO-3801`: one limit for losses and credits

- A return does not need form FTB 3801 when the allowance covers a rental loss in full (General Information B). Line 13 of form FTB 3801-CR then has no amount to take from it.
- **Followed:** [IRC § 469(i)(2) and (i)(3)(D)(i)](https://www.law.cornell.edu/uscode/text/26/469): the limit is for "the aggregate amount", and applies "first, to the passive activity loss". **Not followed:** line 13, "Enter the amount, if any, from line 9 of form FTB 3801", read word for word.
- **Dollars:** income of $100,000, a rental loss of $20,000, a research credit of $2,000 from the rental and taxable income of $80,000. Followed: $5,000 of the limit is left, and $465 of the credit is allowed. Not followed: $2,000. The engine files form FTB 3801 for every passive loss, so its line 13 has the amount. With a decision not to file that form it follows the words of line 13: in the sweep's example it allows $744 too much credit.

### `CA17561-HOME-INCOME`: a rented home with a carried loss

- **Followed:** [IRC § 469(j)(10)](https://www.law.cornell.edu/uscode/text/26/469): in a year when § 280A(c)(5) applies, the income of the use "shall not be taken into account for purposes of this section". [26 CFR § 1.469-2(c)(7)(vii)](https://www.law.cornell.edu/cfr/text/26/1.469-2) takes it out of passive activity gross income. So it does not absorb a loss of earlier years, and the loss is carried on.
- **Not followed:** IRC § 469(f)(1)(A), read to cover the home as a former passive activity. The federal module `IRC_469_PassiveLoss` reads it so today.
- **Dollars:** $5,000 of income and $3,000 carried, with income too high for the allowance. Followed: $3,000 is carried on. Not followed: it is deducted.
