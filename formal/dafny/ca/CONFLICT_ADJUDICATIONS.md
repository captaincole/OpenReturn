# California (FTB) Pass-3 Conflict Adjudication Ledger

> **Scope:** All **18** genuinely contested California (R&TC / FTB) statutory conflicts surfaced across the **18** Tier-1+ California Dafny 4.11 modules in `formal/dafny/ca/` (`70` total active in-code annotations).
>
> **Methodology:** Per [../CONFLICTS.md](../CONFLICTS.md) (**Pass 3**), **Gemini Neon (High)** independently researched each conflict via live web search against primary California authority (**Cal. R&TC**, **18 CCR**, 2025 FTB Form Instructions & Publications, FTB PTE FAQs, and binding SBE / OTA precedent).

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
