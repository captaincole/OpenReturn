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
| 1 | **`170MT-B1B-OFFSET`** *(reclassified `effective_date`)* | `IRC_170_MultiTierCharity.dfy` | The library's text -> **the text in force for 2025** | See [the section on § 170](#section-170-gifts-to-charity) |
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
| **`170MT-G-ORDER`** | `IRC_170_MultiTierCharity` | Cash to public charities first (60%), then property (50%) | See [the section on § 170](#section-170-gifts-to-charity) |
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

## Section 25A: the education credits

Module `IRC_025A_Education.dfy`. The library holds § 25A as Pub. L. 119-21 amended it. That Act changed only the identification rule, (g)(1), for years after 2025.

Six choices depart from the order statute, regulation, form. Each has published evidence below. The other four follow the order; they are listed because the texts differ.

Searched for each: the statute with its notes in the library's source file, every example of 26 CFR 1.25A-1 to 1.25A-5, T.D. 9034, Pub. 970 (2025), Pub. 1321, Pub. 570, the 2025 instructions for Forms 8863 and 8615, and the web.

### `25A-G1-EFFDATE-SSN`: a social security number, from 2026

- **Followed:** a taxpayer identification number, so an ITIN is enough for 2025. [Pub. L. 119-21 § 70606](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm), subsection (c): "The amendments made by this section shall apply to taxable years beginning after December 31, 2025."
- **The text for 2025:** [26 U.S.C. § 25A, 2023 edition](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapA-partIV-subpartA-sec25A.htm), (g)(1)(A) and (B). The IRS also [dates the new rule to tax year 2026](https://www.irs.gov/tax-professionals/eitc-central/new-social-security-number-requirements-for-education-tax-credits).
- **Not followed:** the library's (g)(1)(A), a social security number.
- **Dollars:** a filer and a student with an ITIN, income $50,000, tuition $4,000. Followed: $2,500. Not followed: $0.

### `25A-G1-LIFETIME-TIN-DATE`: when the student's number was issued

- **Followed:** the lifetime learning credit needs the student's name and number on the return (26 CFR § 1.25A-1(e)). The [text for 2025](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapA-partIV-subpartA-sec25A.htm) asks for a number issued by the due date only "with respect to the American Opportunity Tax Credit" ((g)(1)(B)(i)).
- **Not followed:** Table 1 of the Form 8863 instructions, which asks for it for both credits. The list of who cannot claim the lifetime learning credit in chapter 3 of Pub. 970 has no such rule.
- **Dollars:** tuition of $4,000 and a number issued after the due date. Followed: $800. Not followed: $0. The engine does not ask when a number was issued.

### `25A-D1-RATIO-PRECISION`: a rounded decimal, not the exact ratio

- **Followed:** lines 6 and 17, "a decimal (rounded to at least three places)". The module takes the number of places from the return, three or more, and requires the exact rounding to that number.
- **Not followed:** § 25A(d)(1), "the same ratio", with no rounding.
- **Evidence:** no source about § 25A itself, outside the form, speaks of rounding. The Treasury rounds the ratio of another section in the same way: [26 CFR § 1.72-4(a)(2)](https://www.law.cornell.edu/cfr/text/26/1.72-4), "79.1 percent (79.06 rounded to the nearest tenth)". The filer can use as many places as he wants, so the exact result is never out of reach.
- **Dollars:** single, income $81,234, credit $2,500. Three places: 0.877, so $2,193. Four places give the exact ratio, 0.8766: $2,191.50, so $2,192.

### `25A-D2-HOUSING-DEDUCTION`: income added back

- **Followed:** § 25A(d)(2), "any amount excluded from gross income under section 911", with the same words in 26 CFR § 1.25A-1(c)(2).
- **Not followed:** Worksheets 2-1 and 3-1 of Pub. 970, which also add back the foreign housing deduction. § 911(c)(4)(A) makes it a deduction, not an exclusion. No published reason for the worksheets was found.
- **Dollars:** single, income $78,000 and a housing deduction of $5,000, credit $2,500. Followed: $2,500. Not followed: $1,750. The engine reports a gap on every return with Form 2555.

### `25A-B2D-CONVICTION-YEAR`: a drug conviction after the year ends

- **Followed:** [26 CFR § 1.25A-3(d)(1)(iv)](https://www.law.cornell.edu/cfr/text/26/1.25A-3), no conviction "as of the end of the taxable year for which the credit is claimed". The example in paragraph (e)(2) decides the case: tuition paid in December 1998 for a term that begins in January 1999, and the student is eligible if not convicted "as of December 31, 1998".
- **Not followed:** § 25A(b)(2)(D), "before the end of the taxable year with or within which such period ends", which is 2026 for a term of early 2026.
- **Dollars:** up to $2,500 for a student convicted in 2026.

### `25A-F1C-NONACADEMIC-FEES`: a required activity fee

- **Followed:** [26 CFR § 1.25A-2(d)(2)(iii) and (d)(6) Example 3](https://www.law.cornell.edu/cfr/text/26/1.25A-2): a student activity fee counts when it is required for enrollment or attendance. [T.D. 9034](https://www.govinfo.gov/content/pkg/FR-2002-12-26/pdf/02-32453.pdf) kept this test after comments.
- **Not followed:** § 25A(f)(1)(C), "does not include student activity fees, athletic fees, insurance expenses, or other expenses unrelated to an individual's academic course of instruction".
- **Dollars:** tuition of $3,000 and a required fee of $500. Followed: $2,375. Not followed: $2,250.

### `25A-I-POSSESSION-RESIDENT`: no refundable part for a resident of a possession

- **Followed:** Pub. L. 111-5 § 1004(c)(2), as amended, printed as a note under [26 U.S.C. § 25A](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapA-partIV-subpartA-sec25A.htm): the refundable part "shall not apply to a bona fide resident of any possession of the United States". [Pub. 1321](https://www.irs.gov/pub/irs-pdf/p1321.pdf): "Bona fide residents of Puerto Rico will receive the refundable part of this credit from the Puerto Rico Treasury Department."
- **Not followed:** § 25A(i) alone, which names only a child under § 1(g). Form 8863 and its instructions do not name the resident either.
- **Stricter still:** an [IRS page](https://www.irs.gov/individuals/bona-fide-residents-of-the-commonwealth-of-puerto-rico-tax-credits) says that such a resident "generally cannot claim AOTC" on Form 1040 at all. The Act takes away only the refundable part, so the module keeps the credit against the tax.
- **Dollars:** tuition of $4,000. Followed: $0 refundable, and up to $2,500 against the tax. The engine: $1,000 refundable.

### `25A-I-HALF-OF-SUPPORT`: earned income of exactly half

- **Followed:** § 1(g)(2)(A)(ii)(II), earned income that "does not exceed one-half" of the support. **Not followed:** the line 7 instructions, "less than one-half". The Form 8615 instructions follow the statute. **Dollars:** up to $1,000 refundable, only when it is exactly half.

### `25A-I-JANUARY-1-BIRTHDAY`: the age at the end of the year

- **Followed:** a person born on January 1 attains an age on the day before. The 2025 Form 8615 instructions print it for § 1(g) ("January 1, 2002 ... 24"), and [26 CFR § 1.151-1(c)(2)](https://www.law.cornell.edu/cfr/text/26/1.151-1) states it for the age of 65.
- **Not followed:** the birthday itself. [Rev. Rul. 2003-72](https://www.irs.gov/pub/irs-drop/rr-03-72.pdf) uses it for §§ 21, 23, 24, 32, 129, 131, 137 and 151. § 1 is not in that list.
- **Dollars:** a full-time student born on January 1, 2002, with little earned income and a living parent: $1,000 of a $2,500 credit is refundable. By the birthday itself: $0.

### `25A-B1-REGULATION-OUTDATED`: the amounts of 2002

- **Followed:** the statute, 100 percent of $2,000 and 25 percent of the next $2,000. **Not followed:** 26 CFR § 1.25A-3(a)(1), 100 percent of $1,000 and 50 percent of the next $1,000. The regulation is older than Pub. L. 111-5 and Pub. L. 115-141.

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
