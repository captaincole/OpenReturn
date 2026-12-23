# Federal conflicts: the choice and its evidence

[../CONFLICTS.md](../CONFLICTS.md) has the rules: the statute comes first, then the regulations, then the form and its instructions. A choice that departs from that order links published evidence here. Each entry has the id of its record in the code. **OPEN** marks a question for a tax professional.

| Conflict | Module | Choice | Sources |
|---|---|---|---|
| **`911-TRADE-BUSINESS-NET-PROFIT-BASIS`** | `IRC_911_ForeignEarnedIncome` | `AfterHalfSeTax` (30% cap applied after deducting 1/2 SE tax) | [26 U.S.C. § 911(d)(2)(B)](https://www.law.cornell.edu/uscode/text/26/911); [26 U.S.C. § 164(f)(2)](https://www.law.cornell.edu/uscode/text/26/164); [26 C.F.R. § 1.911-3(b)(2)](https://www.law.cornell.edu/cfr/text/26/1.911-3); [Form 2555 Inst. L20](https://www.irs.gov/instructions/i2555); [Pub. 54](https://www.irs.gov/publications/p54) |

## Sections 1(j), 3 and 1(h): the tax on taxable income

Modules `IRC_001j_RateSchedule.dfy` (the rates and the Tax Table) and `IRC_001h_CapitalGains.dfy` (gains and dividends). Two conflicts, and both choices follow the order statute, regulation, form. One is open.

### How the Tax Table is figured (not a conflict)

- **The law:** § 3(a)(1), "the amounts of the tax shall be computed on the basis of the rates prescribed by section 1", in tables "in such form as he determines appropriate". No official text of 2025 was found that says how one amount stands for a row of $50. Searched: the Form 1040 instructions, Pub. 17 and Pub. 505 of 2025, 26 CFR § 1.3-1 (which speaks of the tables before 1971), and the web.
- **The rule in the module:** the tax at the rates of § 1 on the middle of the row, to the nearest dollar.
- **Its source:** the IRS on the table of 1985, in the [Statistics of Income Bulletin](https://www.irs.gov/pub/irs-soi/85inintxr.pdf): "The amount of tax shown in the Tax Table was equal to the tax on the midpoint of the income bracket (generally each bracket was $50 wide), as calculated from the appropriate tax rate schedule, rounded to the nearest whole dollar."
- **The test:** `sweep001.ts` reads all 2,062 rows of the 2025 table from the instructions. The rule gives each of the four printed amounts of every row.
- **Dollars:** single, $85,200. The table: $13,664. The rates alone: $13,658.

### `1H-ROUND-ONCE`: line 16 has two lawful amounts

- **The better reading:** the tax at each rate keeps its cents, and Form 1040 line 16 is rounded once. [26 U.S.C. § 6102(c)](https://www.law.cornell.edu/uscode/text/26/6102): the whole-dollar rule "shall not be applicable to items which must be taken into account in making the computations necessary to determine the amount required to be shown on a form, but shall be applicable only to such final amount". [26 CFR § 301.6102-1(c)](https://www.law.cornell.edu/cfr/text/26/301.6102-1) says the same. The two tax worksheets are kept "for your records" and are no form of the return. The instructions also say "include cents when adding the amounts and round off only the total".
- **Also lawful:** each worksheet line in whole dollars, as the engine does. 26 CFR § 301.6102-1(a) leaves "the extent to which" amounts are rounded to the instructions, and they say that who rounds "must round all amounts". The IRS filled in this worksheet that way: in [Pub. 929 for 2004](https://www.irs.gov/pub/irs-prior/p929--2004.pdf), line 9 is 5% of $750, and prints 38; in [Pub. 929 for 2006](https://www.irs.gov/pub/irs-prior/p929--2006.pdf), 5% of $687 prints 34. In those examples both methods give the same total, so they show the practice and do not decide a dollar.
- **The check accepts these two amounts and no other.** There is no tolerance. When they are $2 apart, the dollar between them is a violation.
- **How far apart:** $1 or $2, and never more, which a lemma proves. It takes two or more parts with cents: $100,000 or more of ordinary income with gain, or gain at two rates on any income.
- **Dollars:** three scenarios differ, by $1. A joint return with $112,762 of ordinary income and $9,350 of gain: $14,635.64 and $1,402.50 are $16,038.14, so $16,038. Line by line: $14,636 and $1,403, $16,039.
- **Section 911(f):** both Foreign Earned Income Tax Worksheets are worksheets too, so `IRC_911_ForeignEarnedIncome` takes the same two amounts for each. Regular tax, single, $90,001 of taxable income and $126,001 excluded: $23,096 and $23,097. Minimum tax, $50,001 above the exemption and $100,005 excluded: $13,000 and $13,001.
- **Form 6251, Part III, is not the same case.** Its lines print on a form of the return, so each is in whole dollars (§ 6102(a)), in `IRC_055_AMT` and also when section 911(f) uses that part.

### `1J5-SEPARATE-15-PERCENT`: where the 15 percent rate ends on a separate return (OPEN)

- **The text:** § 1(j)(5)(B)(ii)(I), "in the case of a joint return or surviving spouse, $479,000 (½ such amount in the case of a married individual filing a separate return)". Paragraph (C) raises "each of the dollar amounts in clauses (i) and (ii)" and rounds the increase down to a multiple of $50.
- **Followed:** half of $479,000, raised by itself: $300,000. [Rev. Proc. 2024-40, section 2.03](https://www.irs.gov/pub/irs-drop/rp-24-40.pdf), and the worksheets.
- **Not followed:** half of the raised joint amount: $600,050 / 2 = $300,025.
- **For the choice:** for the zero rate the statute says "½ of the amount in effect for the taxable year under subclause (I)", and here only "½ such amount". The Secretary has printed the half raised by itself wherever the two differ since 2023: $276,900 beside $553,850 ([Rev. Proc. 2022-38](https://www.irs.gov/pub/irs-drop/rp-22-38.pdf)) and $291,850 beside $583,750 ([Rev. Proc. 2023-34](https://www.irs.gov/pub/irs-drop/rp-23-34.pdf)). One cost-of-living adjustment gives $300,000 and all other amounts of 2025, which a lemma proves.
- **Against it:** for 2019 the Secretary printed the statute's words with the raised amount: "$488,850 in the case of a joint return or surviving spouse (½ such amount in the case of a married individual filing a separate return)" ([Rev. Proc. 2018-57, section 3.03](https://www.irs.gov/pub/irs-drop/rp-18-57.pdf)). No source found explains the change.
- **OPEN.** The tax differs by $1.25 at most, 5 percent of $25. After rounding, line 16 differs by $1 or $2: a separate return with $250,601 of ordinary income and $60,000 of gain has $66,788 or $66,786.

## Section 24: the child tax credit

Module `IRC_024_ChildTaxCredit.dfy`. The library holds § 24 as [Pub. L. 119-21 § 70104](https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm) amended it, for "taxable years beginning after December 31, 2024" (§ 70104(f)). For 2018 to 2024 the same law had $2,000 where it now has $2,200, and asked the filer for no social security number. So the module has the amounts of 2025 only, and reports a violation on a return for another year.

All ten choices follow the order statute, regulation, form, so none departs from it. Nine are open for a tax professional. In each, the engine follows the form, the instructions or the usual practice.

Searched for each: the statute with its notes in the library's source file, 26 CFR § 1.24-1 (the only regulation), every regulation in the library that names the credit, the conference report and the Joint Committee's explanation of Pub. L. 115-97, Rev. Proc. 2024-40, the 2025 Schedule 8812 and its instructions, and the web.

### `24-C1-DIED-BEFORE-17`: a child who died before the 17th birthday (OPEN)

- **Followed:** § 24(c)(1), a child "who has not attained age 17". [Rev. Rul. 2003-72](https://www.irs.gov/irb/2003-33_IRB), on § 24 too: "a child attains a given age on the anniversary of the date that the child was born". A child who died before that day did not attain the age.
- **Not followed:** the year of birth alone, which is how the engine reads "under age 17 at the end of 2025" in the Schedule 8812 instructions. The instructions do not speak of a child who died.
- **The nearest rule:** 26 CFR § 1.151-1(c)(2), on the age of 65: "In no event shall the additional exemption for old age be allowed with respect to a spouse who dies before attaining the age of 65 even though such spouse would have attained the age of 65 before the close of the taxable year". The 2025 instructions for Form 1040, line 12d, have the same rule.
- **The words "as of the close of the calendar year"** stood in (c)(1) before Pub. L. 108-311 (2004), and a [2018 draft](https://republicans-waysandmeansforms.house.gov/UploadedFiles/Tax_Technical_and_Clerical_Corrections_Act_Discussion_Draft.pdf) would have put them back. They ask the same question on another day: the child has still not attained the age.
- **OPEN:** no authority on § 24 itself was found for this case.
- **Dollars:** born on December 12, 2008, died on March 1, 2025. Followed: $2,200. Not followed, and the engine: $500.

### `24-B1-HOUSING-DEDUCTION`: the foreign housing deduction (OPEN)

- **Followed:** § 24(b)(1), "any amount excluded from gross income under section 911". The housing amount of a person with no employer-provided amounts is a deduction (§ 911(c)(4)(A)).
- **Not followed:** Schedule 8812 line 2b, which adds Form 2555 line 50.
- **The full discussion** is at `25A-D2-HOUSING-DEDUCTION`. It is the same question on the same words, and so is `36B-D2-HOUSING-DEDUCTION`.
- **Dollars:** head of household, income $195,058 and a housing deduction of $17,757, one child. Followed: $2,200. Not followed: $1,550.

### `24-B1-DENIED-DEDUCTIONS`: the exclusion before or after the denied deductions (OPEN)

This is the full discussion for `25A-D2-DENIED-DEDUCTIONS` and `36B-D2-DENIED-DEDUCTIONS` too. The three statutes say "increased by any amount excluded from gross income under section 911" (§§ 24(b)(1), 25A(d)(2) and 36B(d)(2)(B)(i)); the first two add §§ 931 and 933. The regulations repeat the words: 26 CFR § 1.25A-1(c)(2), and § 1.36B-1(e)(2)(i), "Amounts excluded from gross income under section 911". No difference between the three was found.

- **Followed:** the amount excluded. On Form 2555 that is line 43.
- **Not followed:** Form 2555 line 45, which is line 43 less the deductions that § 911(d)(6) denies because they belong to the excluded income (line 44). Schedule 8812 line 2b, Worksheets 2-1 and 3-1 of Pub. 970 and Worksheet 1-1 of Form 8962 add line 45.
- **American Samoa and Puerto Rico:** the forms do not say net. Form 4563 line 15 is "the amount you may exclude from your gross income", and line 2a of Schedule 8812 is the "income from Puerto Rico that you excluded". The net income of a business there is the engine's reading.
- **For the statute's words:** Congress writes the subtraction when it means it, and limits it to one rule. § 911(f)(1), last sentence: "For purposes of this paragraph, the amount excluded under subsection (a) shall be reduced by the aggregate amount of any deductions or exclusions disallowed under subsection (d)(6)" (`usc-26-2025::sec::s911::f-1-cont`). § 1411(d) adds the excess of the amount excluded over those deductions (`usc-26-2025::sec::s1411::d`).
- **For the form:** adjusted gross income is already higher by the denied deductions, so the statute's words count them twice. No ruling or commentary found decides it for these three sections.
- **Dollars, § 24:** head of household, one child, $108,940 excluded and $21,197 of denied deductions. Followed: income $234,012, credit $450. Not followed, and the engine: income $212,815, credit $1,550.

### `24-H4-DEPENDENT-NUMBER`: a number for every dependent (OPEN)

- **Followed:** § 24(h)(4)(A), $500 "for each dependent of the taxpayer (as defined in section 152)". § 24(e)(1) asks for a number only "with respect to any qualifying child", and § 24(c)(1) ends that term at age 17. 26 CFR § 1.24-1(a) says the same and names no number.
- **Not followed:** the instructions, which ask for a number issued by the due date for each dependent.
- **For the statute's words:** the National Taxpayer Advocate's [2025 Purple Book, recommendation 58](https://taxpayeradvocate.irs.gov/wp-content/uploads/2024/12/ARC24_PurpleBook_08_MiscRecs_58.pdf): "Congress did not require that the dependents have taxpayer identification numbers (TINs), but the IRS has imposed this requirement."
- **For the instructions:** the Joint Committee's [explanation of Pub. L. 115-97](https://www.govinfo.gov/content/pkg/CPRT-115JPRT33137/pdf/CPRT-115JPRT33137.pdf), page 45: "the taxpayer must include such individual's TIN", with footnote 226, "A technical correction may be necessary to reflect this intent." The same Purple Book quotes the IRS Chief Counsel, who reads (e)(1) as reaching every dependent.
- **The House bill** asked for "the name and taxpayer identification number of each qualifying child and dependent" ([H.R. Rep. 115-466](https://www.congress.gov/115/crpt/hrpt466/CRPT-115hrpt466.pdf), page 226). The conference agreement (page 227) asks for a social security number for each qualifying child, and says that "This requirement does not apply to a non-child dependent". It names no other number.
- **Why the choice stands:** the correction was [drafted in 2018](https://republicans-waysandmeansforms.house.gov/UploadedFiles/Tax_Technical_and_Clerical_Corrections_Act_Discussion_Draft.pdf) as a new § 24(h)(4)(D) and not enacted. Pub. L. 119-21 changed (h)(1) and (2) and replaced (h)(5) and (7) in 2025, and did not add it.
- **Dollars:** a parent with no number. Followed: $500. Not followed: $0.

### `24-H7-BORN-AND-DIED`: a child who was born and died in the year (OPEN)

- **Followed:** § 24(h)(7)(A)(ii), no credit unless the return has "the social security number of such qualifying child".
- **Not followed:** the instructions, which take a copy of the birth certificate, death certificate or hospital records instead.
- **On the instructions:** the [2025 Purple Book, recommendation 57](https://taxpayeradvocate.irs.gov/wp-content/uploads/2024/12/ARC24_PurpleBook_08_MiscRecs_57.pdf), calls this "an administrative exception" and says that "it is unclear on what basis the IRS has the legal authority" for it. [PMTA 2019-02](https://www.irs.gov/pub/lanoa/pmta-2019-02.pdf) says that § 24(h)(7) requires all taxpayers to give the number, and does not speak of this case.
- **In practice** the IRS allows the credit. A parent who follows the instructions gets it.
- **Dollars:** one child. Followed: $0. Not followed: $2,200.

### `24-H5-OTHER-DEPENDENTS`: which credit the reduction for income takes first (OPEN)

- **Followed:** § 24(h)(5), "such subsection shall be applied without regard to paragraph (4)". The refundable amount starts from the credit for the children alone, less the whole reduction of (b)(1).
- **Not followed:** Schedule 8812 line 16a, which starts from line 12. Line 12 has the $500 credits in it, so they take the reduction first.
- **For the statute's words:** for 2021 the credit was refundable up to "the amount of such credit which would be so determined without regard to subsection (h)(4)" ([26 U.S.C. § 24, 2021 edition](https://www.govinfo.gov/content/pkg/USCODE-2021-title26/html/USCODE-2021-title26-subtitleA-chap1-subchapA-partIV-subpartA-sec24.htm), (i)(1)(B)). The IRS put those words on the [2021 Schedule 8812](https://www.irs.gov/pub/irs-prior/f1040s8--2021.pdf): line 14a is "the smaller of line 7 or line 12", the $500 credits, and line 14b is the rest. So the reduction came off the children's credit first, as here. With the amounts of the example below, line 14a is $500 and line 14b is $1,200.
- **Against them:** Part II-A of the same 2021 form, for (h)(5) itself, kept line 16a, which starts from line 12. No source found names the difference.
- **Dollars:** single, one child and one parent, income $220,000, no tax. Followed: $2,200 less $1,000, so $1,200. Not followed: $1,700. They differ only with income over the threshold and less tax than the $500 credits. The lemma `OtherDependentsMatterOnlyWithAReduction` shows the first condition.

### `24-H5-SUCH-SUBSECTION`: two readings of the same words (OPEN)

- **Followed:** "such subsection" is the one just named, "subsection (d)(1)(A)". So the $500 is left out of the amount in (A), and still uses up tax in (B). Schedule 8812 has worked so since 2018.
- **Not followed:** "such subsection" is all of subsection (d), so the $500 is left out of (B) too.
- **Published sources:** none found for either.
- **Dollars:** one child and one parent, tax $1,000, earned income $60,000. Followed: $1,000 against the tax and $1,700 refunded. Not followed: $1,200 refunded.

### `24-D1B-THREE-CHILDREN`: a child without a social security number (OPEN)

- **Followed:** § 24(d)(1)(B)(ii), "3 or more qualifying children". § 24(c) defines the term by age and citizenship. § 24(h)(7) allows no credit "with respect to any qualifying child" without the number, so it still calls the child one.
- **Not followed:** Schedule 8812, which asks whether line 16b is $5,100 or more, three children with the number.
- **For the form:** § 24(h)(4)(C) says that such a child "shall be treated as a dependent to whom subparagraph (A) applies", and (A) is about a dependent "other than a qualifying child". The module reads (C) as a rule for the $500 only: it names no other use, and (h)(7) still says "qualifying child".
- **Published sources:** none found.
- **Dollars:** three children, one with an ITIN, wages of $4,000 and no earned income credit. Followed: $306, the social security taxes. Not followed: $225.

### `24-D3-FORM-2555`: a filer of Form 2555 who excludes nothing

- **Followed:** § 24(d)(3), a taxpayer who "elects to exclude any amount from gross income under section 911".
- **Not followed:** Schedule 8812 and its instructions, "If you file Form 2555, you cannot claim the additional child tax credit". A self-employed person who claims only the housing deduction files that form.
- **For the statute's words:** § 32(c)(1)(C) takes the earned income credit from a person "who claims the benefits of section 911". That is wider, and § 24(d)(3) does not say it.
- **Published sources:** none found for this case.
- **Dollars:** one child, $30,000 earned abroad, a housing deduction and no tax. Followed: $1,700. Not followed: $0.

### `24-K3-AMERICAN-SAMOA`: a resident of American Samoa (OPEN)

- **Followed:** § 24(k)(3)(C). In a year for which the Treasury approved American Samoa's plan, a person who is eligible under it has no credit here. In another year the resident has the credit, with rules like those for Puerto Rico, so also the social security taxes with fewer than three children. The [CRS report on the credit](https://www.congress.gov/crs_external_products/R/PDF/R41873/R41873.32.pdf), note 4, says the same.
- **Not followed:** the [IRS page on American Samoa](https://www.irs.gov/individuals/bona-fide-residents-of-american-samoa-tax-credits): a resident "generally cannot claim" the additional child tax credit or the credit for other dependents on Form 1040. It has no section on the $2,200 credit, and names no year and no plan.
- **OPEN, a fact:** no source found says whether a plan was approved for 2025. The engine does not ask. It allows the credit, and not the social security taxes.
- **Dollars:** one child, tax $2,963. With no plan: $2,200. With a plan: $0. With U.S. wages of $4,000, no tax and no plan: $306, and the engine gives $225.

## Section 25A: the education credits

Module `IRC_025A_Education.dfy`. The library holds § 25A as Pub. L. 119-21 amended it. That Act changed only the identification rule, (g)(1), for years after 2025.

Six choices depart from the order statute, regulation, form. Four of them have a published source outside the forms. For `25A-D1-RATIO-PRECISION` the form is the only support, and `25A-I-JANUARY-1-BIRTHDAY` has a ruling against it; both entries say so. The other six choices follow the order; they are listed because the texts differ or can be read in two ways. Four are open for a tax professional: `25A-D2-HOUSING-DEDUCTION`, `25A-D2-DENIED-DEDUCTIONS`, `25A-G8-STATEMENT-EACH-SCHOOL` and `25A-I-JANUARY-1-BIRTHDAY`.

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
- **Support:** only the form. No regulation, ruling or case found speaks of rounding this ratio. [26 CFR § 301.6102-1](https://www.law.cornell.edu/cfr/text/26/301.6102-1) does not settle it: paragraph (a) lets a form ask for whole dollars, which covers lines 7 and 18, and paragraph (c) leaves out "items which must be taken into account in making the computations", which a ratio is.
- **Why the choice stands:** the form takes nothing from the statute. The range is $10,000 or $20,000, so five places always give the exact ratio (the lemma `FivePlacesAreExact`), and the check accepts five places. A return with three places is one that the IRS asks for, so the check must accept it too.
- **Dollars:** single, income $81,234, credit $2,500. Three places: 0.877, so $2,193. Four places give the exact ratio, 0.8766: $2,191.50, so $2,192.

### `25A-D2-HOUSING-DEDUCTION`: income added back

- **Followed:** § 25A(d)(2), "any amount excluded from gross income under section 911", with the same words in 26 CFR § 1.25A-1(c)(2). § 911(c)(4)(A) makes the housing amount of a person with no employer-provided amounts "a deduction allowable in computing adjusted gross income". A deduction is not an exclusion.
- **Not followed:** Worksheets 2-1 and 3-1 of Pub. 970, which also add back the foreign housing deduction (Form 2555 line 50).
- **The contrary view:** [CCA 201313023](https://www.irs.gov/pub/irs-wd/1313023.pdf): the forms "work together to ensure that the housing deduction and housing exclusion are effectively treated the same", and another result "was not the intent of the statute". It is about the tax rates of § 911(f). It does not speak of § 25A or of modified adjusted gross income.
- **On § 24(b)(1), which has the same words:** the [IRS practice unit JTO/P/09_06_06-17](https://www.irs.gov/pub/fatca/int_practice_units/jto_p_09_06_06_17.pdf) says that "the excluded amount must be added back" when a person "excludes foreign earned income". It does not name the deduction.
- **OPEN: for a tax professional.** No source found applies the CCA's reason to § 25A, § 24 or § 36B. `24-B1-HOUSING-DEDUCTION` and `36B-D2-HOUSING-DEDUCTION` are the same question. `911F-HOUSING-DEDUCTION` takes the other side for the tax of § 911(f), where the CCA is on point.
- **Dollars:** single, income $78,000 and a housing deduction of $5,000, credit $2,500. Followed: $2,500. Not followed: $1,750. The engine reports a gap on every return with Form 2555.

### `25A-D2-DENIED-DEDUCTIONS`: the exclusion before or after the denied deductions (OPEN)

- **Followed:** § 25A(d)(2) and 26 CFR § 1.25A-1(c)(2), "any amount excluded from gross income under section 911, 931, or 933".
- **Not followed:** Worksheets 2-1 and 3-1 of Pub. 970, which add Form 2555 line 45. The full discussion is at `24-B1-DENIED-DEDUCTIONS`.
- **Dollars:** a graduate student in American Samoa, income $37,554 and $51,600 excluded, of which $5,450 is denied deductions, lifetime learning credit $800. Followed: $68. Not followed, and the engine: $504.

### `25A-B2D-CONVICTION-YEAR`: a drug conviction after the year ends

- **Followed:** [26 CFR § 1.25A-3(d)(1)(iv)](https://www.law.cornell.edu/cfr/text/26/1.25A-3), no conviction "as of the end of the taxable year for which the credit is claimed". The example in paragraph (e)(2) decides the case: tuition paid in December 1998 for a term that begins in January 1999, and the student is eligible if not convicted "as of December 31, 1998".
- **Not followed:** § 25A(b)(2)(D), "before the end of the taxable year with or within which such period ends", which is 2026 for a term of early 2026.
- **Dollars:** up to $2,500 for a student convicted in 2026.

### `25A-F1C-NONACADEMIC-FEES`: a required activity fee

- **Followed:** [26 CFR § 1.25A-2(d)(2)(iii) and (d)(6) Example 3](https://www.law.cornell.edu/cfr/text/26/1.25A-2): a student activity fee counts when it is required for enrollment or attendance. [T.D. 9034](https://www.govinfo.gov/content/pkg/FR-2002-12-26/pdf/02-32453.pdf) kept this test after comments.
- **Its limit:** paragraph (d)(3) of the same section. Room and board, insurance, medical expenses "(including student health fees)" and transportation never count, "regardless of whether the fee must be paid".
- **Not followed:** § 25A(f)(1)(C), "does not include student activity fees, athletic fees, insurance expenses, or other expenses unrelated to an individual's academic course of instruction".
- **Dollars:** tuition of $3,000 and a required activity fee of $500. Followed: $2,375. Not followed: $2,250. With a required health fee of $500: $2,250 in both.

### `25A-I-POSSESSION-RESIDENT`: no refundable part for a resident of a possession

- **Followed:** Pub. L. 111-5 § 1004(c)(2), as amended, printed as a note under [26 U.S.C. § 25A](https://www.govinfo.gov/content/pkg/USCODE-2023-title26/html/USCODE-2023-title26-subtitleA-chap1-subchapA-partIV-subpartA-sec25A.htm): the refundable part "shall not apply to a bona fide resident of any possession of the United States". [Pub. 1321](https://www.irs.gov/pub/irs-pdf/p1321.pdf): "Bona fide residents of Puerto Rico will receive the refundable part of this credit from the Puerto Rico Treasury Department."
- **Not followed:** § 25A(i) alone, which names only a child under § 1(g). Form 8863 and its instructions do not name the resident either.
- **Stricter still:** an [IRS page](https://www.irs.gov/individuals/bona-fide-residents-of-the-commonwealth-of-puerto-rico-tax-credits) says that such a resident "generally cannot claim AOTC" on Form 1040 at all. The Act takes away only the refundable part, so the module keeps the credit against the tax.
- **Dollars:** tuition of $4,000. Followed: $0 refundable, and up to $2,500 against the tax. The engine: $1,000 refundable.

### `25A-I-HALF-OF-SUPPORT`: earned income of exactly half

- **Followed:** § 1(g)(2)(A)(ii)(II), earned income that "does not exceed one-half" of the support. **Not followed:** the line 7 instructions, "less than one-half". The Form 8615 instructions follow the statute. **Dollars:** up to $1,000 refundable, only when it is exactly half.

### `25A-I-JANUARY-1-BIRTHDAY`: the age at the end of the year

- **Followed:** a person born on January 1 attains an age on the day before. The 2025 instructions for Form 8615, the form of § 1(g), print it ("January 1, 2002 ... 24"). [26 CFR § 1.151-1(c)(2)](https://www.law.cornell.edu/cfr/text/26/1.151-1) states the same rule, but only for the age of 65.
- **Not followed:** the birthday itself.
- **The contrary view:** [Rev. Rul. 2003-72](https://www.irs.gov/pub/irs-drop/rr-03-72.pdf): "a child attains a given age on the anniversary of the date that the child was born". It covers § 151, whose age tests (19, and 24 for a student) are now in § 152(c)(3), and § 1(g)(2)(A)(ii)(I) borrows them. The ruling does not name § 1. The Form 8615 instructions are newer than the ruling, are written for § 1(g), and favor the filer.
- **OPEN: for a tax professional.**
- **Dollars:** a full-time student born on January 1, 2002, with little earned income and a living parent: $1,000 of a $2,500 credit is refundable. By the birthday itself: $0.

### `25A-G8-STATEMENT-EACH-SCHOOL`: two schools, and one Form 1098-T (OPEN)

- **Followed:** one statement is enough for all of the student's expenses. [§ 25A(g)(8)](https://www.law.cornell.edu/uscode/text/26/25A): no credit "unless the taxpayer receives a statement". The rule for the employer number, (g)(1)(B), names "any institution to which the taxpayer paid" expenses. Paragraph (8) has no such words.
- **Support:** the Form 8863 instructions: "You may include qualified tuition and related expenses that are not reported on Form 1098-T", with proof of payment. The [proposed regulations of 2016](https://www.govinfo.gov/content/pkg/FR-2016-08-02/html/2016-18032.htm), § 1.25A-1(f)(1), have the same sentence, and ask for "a statement furnished by an eligible educational institution". Their rule for the employer number asks for that of "each eligible educational institution". They are not final.
- **Not followed:** the expenses of a school that sent no statement, and has no excuse, do not count. For it: a statement holds the payments of one school (§ 6050S(b)(2) and (d)), Form 8863 line 22(2) asks "from this institution", and the steps for a missing form are steps with that school.
- **OPEN: for a tax professional.** No text speaks of a student with two schools. Searched: § 25A and § 6050S, 26 CFR 1.25A-1 to 1.25A-5 and 1.6050S-1, the proposed regulations of 2016 and their examples (each has one school), Pub. 970, the Form 8863 instructions, and the web.
- **Dollars:** $2,000 to each of two schools, one Form 1098-T, no request to the other school. Followed: $2,500. Not followed: $2,000. The engine follows the same reading (`8863/QUESTIONS.md`, item 7).

### `25A-B1-REGULATION-OUTDATED`: the amounts of 2002

- **Followed:** the statute, 100 percent of $2,000 and 25 percent of the next $2,000. **Not followed:** 26 CFR § 1.25A-3(a)(1), 100 percent of $1,000 and 50 percent of the next $1,000. The regulation is older than Pub. L. 111-5 and Pub. L. 115-141.

## Section 38: the general business credit (`IRC_038_GeneralBusinessCredit`)

Nine of the ten records follow the standard order: the statute decides. The tenth, `45F-MAXIMUM-2025`, departs from the text in the library and has published evidence. One is open for a tax professional: `41G-SUM-OF-FRACTIONS`.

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

### `38-PASSIVE-RECAPTURE-ONCE`

- Statute, § 50(a)(5): the carryovers "shall be adjusted" for a recapture. Form 8582-CR instructions, prior year unallowed credits: "You must adjust a prior year unallowed credit if you had to recapture any part of the credit". So the passive limit starts from what is left, and Form 3800 Part IV column (e) is after the recapture.
- Form 3800 instructions, Part IV column (i): subtract columns (g) and (h) from columns (e) and (f). Column (h) is the same recapture again.
- Chosen: the statute, one adjustment. Example: a passive carryover of $10,000 with $4,000 recaptured, and all of the other $6,000 allowed under § 469. $6,000 meets the limit of § 38(c). With no limit left, $6,000 goes to 2026; column (i) gives $2,000. The engine reports a gap for such a return.

### `41G-SUM-OF-FRACTIONS` (OPEN)

- When it matters: two businesses have a profit and something else has a loss, so the incomes of the businesses add to more than the taxable income.
- Statute, § 41(g): each credit is limited to the tax on "that portion of a person's taxable income" that belongs to the business. Portions of one income are not more than the whole. Form 3800 instructions, lines 1c and 4i: "The sum of the fractions used for determining the limits can't exceed 1".
- Not followed: [26 CFR § 1.53-3(c)](https://www.law.cornell.edu/cfr/text/26/1.53-3), which § 1.41-7(c) applies to § 41(g). It figures the fraction of each entity by itself and names no stop. Its examples each have one entity.
- Chosen: the sum stops at 1, and each fraction is cut in proportion. The stop follows the statute. The proportion does not come from a text: a filer could also cut the fractions in another way, for example in the order of the credits. The engine cuts in proportion too (`3800/QUESTIONS.md`, item 6).
- Example: taxable income $500,000, tax $125,000, two businesses with $300,000 each and a credit of $70,000 each. In proportion: a limit of $62,500 each, $125,000 in all. Each by itself: $75,000 each, so $140,000 in all, more than the tax.
- **OPEN: for a tax professional.** Searched, with nothing on the point: 26 CFR 1.41-7 and 1.53-3 with every example, the instructions for Forms 3800 and 6765, and the web ([The Tax Adviser, May 2012](https://www.thetaxadviser.com/issues/2012/may/clinic-story-03.html), has one entity).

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

Nine places where the texts differ. Six choices depart from the statute's text in our library, and each has published evidence. Three follow the standard order: the patron floor and the patron's wages at zero QBI, which stay open questions, and the rounding of shares.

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

### `199A-B7-WAGES-AT-ZERO-QBI`: open question, the statute is followed

The losses of other businesses can use up all the QBI of a patron's business. § 199A(b)(7)(B) still takes 50 percent of the wages that belong to the cooperative's payments, and 26 CFR § 1.199A-1(e)(7) repeats it. Line 4 of Schedule D (Form 8995-A) is "the portion of W-2 wages from Form 8995-A, line 4", and that line is zero when the QBI on line 2 is zero. So on the form lines 4, 5 and 6 are all zero. The module follows the statute on all three lines. (Before this entry it printed zero on lines 4 and 5 and $900 on line 6, which no reading allows.)

- The instructions for Schedule C, line 1, column (c), give the form's reason: such wages "aren't allowed in computing your QBI limitations". The patron reduction is not one of those limitations.
- A farm with QBI of $50,000, of which $10,000 from the cooperative with $25,000 of wages, and a loss of $60,000 carried in: lines 4 to 6 are $25,000, $12,500 and $900, or $0, $0 and $0. The deduction is $0 both ways, because the sum of the amounts stops at zero.
- Dollars differ when the farm's own QBI is exactly zero. A farm that breaks even, with $11,500 of QBI from the cooperative, next to a business that gives $20,000: $18,965 by the statute and $20,000 by the form. The engine follows the form.
- A business whose own QBI is a loss has no reduction here: 26 CFR § 1.199A-1(d)(2)(iii)(A) says that its wages "are not taken into account".
- Searched on 2026-12-22, with nothing on this point: 26 CFR §§ 1.199A-1 and 1.199A-7 with their examples, the part of the preamble of T.D. 9947 on § 199A(b)(7), and the instructions for Form 8995-A. A CPA should confirm it together with the floor above.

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

For `55-L8-LEFT-BLANK`: a single filer with $640 of foreign tax and a $1,000 business credit. Form 6251 line 7 is $18,521 and line 10 is more, so line 8 is blank and line 9 repeats $18,521. The AMT foreign tax credit is $595, so Form 3800 line 14 takes $17,926. The engine does the same.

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

### `170-F12A-CLAIMED-VALUE`: which vehicles need Form 1098-C

- **The question:** § 170(f)(12)(A) starts for a vehicle "the claimed value of which exceeds $500". The words can mean the deduction claimed or the fair market value.
- **Followed:** the deduction claimed. [Notice 2005-44](https://www.irs.gov/pub/irs-drop/n-05-44.pdf) sorts vehicles into "Deductions in excess of $500" (section 3) and "Deductions of $500 or less" (section 4). In its Example 4 a car worth $800 is sold for $400. With only the acknowledgment of § 170(f)(8), the donor "may be allowed a deduction not to exceed $500". The [Instructions for Form 1098-C](https://www.irs.gov/pub/irs-pdf/i1098c.pdf) say that without the acknowledgment of § 170(f)(12) "the donor cannot claim a deduction of more than $500 for that vehicle".
- **Not followed:** Pub. 526, Cars, Boats, and Airplanes: "a claimed FMV of more than $500", and "If you don't attach Form 1098-C (or other statement), you can't deduct your contribution".
- **What the module does:** with no form it allows at most $500, not zero. A taxpayer can always claim less; the module checks the most that the law allows, as it does for a low sale price.
- **Dollars:** a car worth $800 with a basis of $400, sold by the church for $300, and no form. Followed: $400. Not followed: $0. The engine asks for the form and gives no amount.
- **Not in the facts:** a gift of $250 or more needs the acknowledgment of § 170(f)(8). Neither the module nor the engine asks for it.

## Section 36B: the premium tax credit

Module `IRC_036B_PremiumTaxCredit.dfy`. The module follows another text than the plain words of § 36B in our library in each conflict below but three, and gives the source. In `36B-D2-HOUSING-DEDUCTION`, `36B-D2-DENIED-DEDUCTIONS` and the last one it follows the plain words. Sources read for the two effective dates:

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

### `36B-D2-HOUSING-DEDUCTION`: the foreign housing deduction (OPEN)

- **Followed:** § 36B(d)(2)(B)(i), "any amount excluded from gross income under section 911", and 26 CFR § 1.36B-1(e)(2)(i). **Not followed:** line 3 of Worksheet 1-1 of the Form 8962 instructions, which adds Form 2555 line 50.
- **The full discussion** is at `25A-D2-HOUSING-DEDUCTION`. **OPEN: for a tax professional.**
- **Dollars:** see the next entry. The engine reports a gap on a return with Form 2555.

### `36B-D2-DENIED-DEDUCTIONS`: the exclusion before or after the denied deductions (OPEN)

- **Followed:** the same words. **Not followed:** line 3 of Worksheet 1-1, which adds Form 2555 line 45.
- **The full discussion** is at `24-B1-DENIED-DEDUCTIONS`. **OPEN: for a tax professional.**
- **Dollars, both entries:** one person, income $30,000, $6,000 excluded, $1,000 of denied deductions, a housing deduction of $3,000 and a policy of $900 a month. Followed: income $36,000, credit $9,518. By line 3: income $38,000, credit $9,250.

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

### `72T2H-REPAYMENT-ORDER`: a repayment takes its share of the income (OPEN)

**OPEN: for a tax professional.** The module follows the statute. The engine follows a published IRS worksheet.

A birth or adoption, emergency, domestic abuse or terminal illness distribution can be repaid. § 72(t)(2)(H)(v)(IV) then treats it, "to the extent of the amount of the contribution", as a rollover under § 408(d)(3). Income and basis go back together, in their shares. The basis was never used, so line 14 of this year keeps it.

Line 3e of the Line 15c Worksheet takes every repayment off the income first, and line 6 carries the basis in it to the next form. Example 1 of the instructions: $12,500 paid out, $10,000 of it income, $3,000 of a $5,000 birth distribution repaid. Line 15c is $7,000 by the worksheet and $7,600 by the statute. By the statute $600 of basis stays on line 14.

**An IRA distribution is repaid to an IRA only. This is not open.** § 72(t)(2)(H)(v)(II) limits what a person repays to a plan "which is not an individual retirement plan" to the distributions "made from such plan". (I)(vi), (K)(v) and (L)(iv) take over the rule. [Notice 2020-68](https://www.irs.gov/pub/irs-drop/n-20-68.pdf), part D, says the same: "not to exceed the aggregate amount of all qualified birth and adoption distributions made to the individual from the plan". So the module has no repayment of IRA money to an employer plan. In a common rollover to a plan § 408(d)(3)(A)(ii) also stops at the part "includible in gross income", so basis never goes there. An earlier version let a repayment to a plan put basis back on line 14: with $10,000 paid out, $8,000 of it income, and $10,000 "repaid" to a 401(k), it gave line 15c $0 and $2,000 of basis back. Now line 15c is $8,000 and no basis comes back. The engine does not ask where a repayment went.

- For the share: [Notice 87-16](https://webarchive.library.unt.edu/eot2008/20090508061638/http://www.irs.gov/pub/irs-tege/notice87_16.pdf), question D3. May a person keep the basis and roll over only the taxable portion? No: "the amount withdrawn less the amount rolled over is the amount actually distributed. This amount would be used in the pro rata calculation".
- For the share: [Pub. 590-B](https://www.irs.gov/publications/p590b), Early Distribution Repayments: "If you are repaying less than the full distribution, you must figure the part of the distribution that was taxable when distributed. This will be the amount you lower your income". Its ratio is another one: basis over the value at the end of the year, without the distributions.
- Against it: [Notice 2020-50](https://www.irs.gov/pub/irs-drop/n-20-50.pdf) and [Notice 2005-92](https://www.irs.gov/pub/irs-drop/n-05-92.pdf), section 4.D of each. A recontribution of a coronavirus or a Katrina distribution reduces the amount in gross income by "the amount of the recontribution". No example in them has basis.

### `408D9E-HSA-BASIS`: a transfer to a health savings account can use basis

The line 7 instructions leave out the whole transfer. § 408(d)(9)(E) counts it as income only as far as all the IRAs hold income; the rest is basis. A $5,000 IRA with $3,000 of basis and a $4,300 transfer: $2,000 is income and not taxed, $2,300 of basis leaves, and $700 is left. By the instructions $3,000 of basis would stay for an IRA of $700. The engine leaves the whole transfer out.

### `408D2C-WORKSHEET-1-1`: only the nondeductible part counts

[Pub. 590-B](https://www.irs.gov/publications/p590b), Worksheet 1-1, counts every contribution for the year as basis when part of it may not be deductible. Its example (Rose) makes $460 of a $5,000 conversion nontaxable. By § 408(d)(2)(C), with her $800 of nondeductible contributions, it is $160. The engine reports a gap for this case.

### `408O2-LINE1-LIMIT`: nothing above the yearly limit is basis

The line 1 instructions subtract the deduction from the contributions. § 408(o)(2)(A) and (B) cap the result at what § 219 allows without its phase-out, less the deduction. [Notice 87-16](https://webarchive.library.unt.edu/eot2008/20090508061638/http://www.irs.gov/pub/irs-tege/notice87_16.pdf), part II, and Pub. 590-A ("the difference between your total permitted contributions and your IRA deduction") say the same.

### `408O4-LINE14-FLOOR` and `408D2-REG-ZERO-BASIS`

The statute is followed in both. The reasons are in the records of `IRC_408_ProRataIraBasis.dfy`.

## Sections 62(a)(2)(D), 219 and 221: educator expenses, the IRA deduction and student loan interest (`IRC_062_Adjustments`)

26 CFR § 1.219-1 and § 1.219-2 describe the law of 1980: 15 percent of compensation, $1,500, and no deduction at all for a person with a plan. The statute replaced those rules. What still holds there is the meaning of compensation (§ 1.219-1(c)(1)).

### `219G-SURVIVING-SPOUSE`: the income range of a surviving spouse

- **Statute,** § 219(g)(3)(B) and (g)(2)(A)(ii): the higher start is for "a taxpayer filing a joint return", the lower one for "any other taxpayer", and the range is $20,000 "in the case of a joint return". A surviving spouse files no joint return.
- **Worksheet line 2 and Pub. 590-A,** Table 1-2: $126,000 to $146,000 for a "qualifying surviving spouse".
- **Choice: the joint range.** The IRS read it so in the first year of the rule. [Notice 87-16](https://www.tzlcpas.com/not8716a.htm), Q&A A5: "in those cases in which the survivor meets the filing status requirements under section 2(a) of the Code, the survivor will use the same $40,000 applicable dollar limitation used by married taxpayers filing jointly". [Notice 2024-80](https://www.irs.gov/pub/irs-drop/n-24-80.pdf) sets the amount for 2025 "for taxpayers who are active participants filing a joint return or as a qualifying widow(er)" at $126,000. Neither notice names the width of the range; the worksheet does.
- **Searched:** the amendments of § 219(g) ([notes](https://www.law.cornell.edu/uscode/text/26/219)): none names a surviving spouse. The regulations have nothing on § 219(g). No committee report on the point was found.
- **The neighbors:** `408AC3-SURVIVING-SPOUSE` decides the same question the same way. Section 221(b)(2)(B) also says "in the case of a joint return", and there the worksheet gives a surviving spouse the $85,000 of a single person, as the words do.
- **Dollars:** a surviving spouse with a plan at work, $100,000 of income and a $7,000 contribution. Followed: $7,000. By the words: $0.

### `219G4-HEAD-OF-HOUSEHOLD`: a married head of household

- **The words:** § 7703(b) lets a married person with a child at home, apart from the spouse for the last 6 months, file as head of household. It makes that person "not married" for the provisions "which refer to this subsection", and § 219(g) does not refer to it. So § 219(g)(3)(B)(iii) starts the range at zero, unless the spouses lived apart all year ((g)(4)), and the spouse's plan counts.
- **Choice: the range of an unmarried person,** $79,000 to $89,000. [Notice 2024-80](https://www.irs.gov/pub/irs-drop/n-24-80.pdf): the deduction "is phased out for single individuals and heads of household who are active participants" in that range. Table 1-2 of Pub. 590-A says the same.
- **Dollars:** $84,000 of wages, a plan at work, contribution $7,000. Followed: $3,500. By the words: $0.

### `219F1-STATUTORY-EMPLOYEE`: Form W-2 with box 13 checked

- **The words:** § 401(c)(2)(A)(iii) counts the pay of such a driver, home worker or salesperson as net earnings, so after the expenses on Schedule C.
- **Choice: box 1 in full.** Rev. Proc. 91-18 treats "the amount properly shown in box 10 (Wages, tips, other compensation) less any amount properly shown in box 14 (nonqualified plans)" of the 1990 Form W-2 as a safe harbor. The procedure itself could not be opened; the [Pension Digest of April 1991](https://www.pension-specialists.com/epdigest/pdf/1991_04.pdf) quotes it. Pub. 590-A repeats the rule. Neither names a statutory employee.
- **Dollars:** box 1 of $6,000, expenses of $2,500, contribution $7,000. Followed, and the engine: $6,000. By the words: $3,500.

### `219F1-OLD-ALIMONY`: alimony as compensation

- **Followed:** alimony under an agreement made before 2019 is compensation. Section 11051(b)(3)(C) of Pub. L. 115-97 struck the sentence that said so, and applies to an agreement "executed after Dec. 31, 2018", or modified later to say so ([effective date note](https://www.law.cornell.edu/uscode/text/26/219)). [26 CFR § 1.408A-3](https://www.law.cornell.edu/cfr/text/26/1.408A-3), A-4, and Pub. 590-A count it.
- **Not followed:** the library's § 219(f)(1), which no longer has the sentence.
- **Dollars:** wages of $1,000 and alimony of $5,000, contribution $7,000. Followed: $6,000. Not followed: $1,000. The engine's worksheet counts the alimony too, but line 20 is a gap on this return: it reads Form 5329, whose limit is a gap with alimony.

### `219F1-SELF-EMPLOYMENT-EARNINGS`: a business profit as compensation

- **Followed:** the profit (Schedule SE line 3), less the deductible part of the tax and less the plan deduction. § 401(c)(2)(A)(vi) takes net earnings "with regard to the deduction allowed to the taxpayer by section 164(f)", and § 1402(a)(12) has its 7.65 percent "in lieu of" that deduction. So a person has one of the two.
- **Not followed:** worksheet line 9 read with the lines of Schedule SE: 92.35 percent of the profit, less the deductible part again.
- **Support:** Pub. 590-A ("the net earnings from your trade or business ... reduced by" the two deductions), and the IRS page [Calculating your own retirement plan contribution](https://www.irs.gov/retirement-plans/self-employed-individuals-calculating-your-own-retirement-plan-contribution-and-deduction), whose example subtracts half of the tax from a Schedule C net profit of $100,000.
- **With earnings that § 911 excludes,** only the part of the two deductions that belongs to the other earnings comes off: § 401(c)(2)(A)(iv) leaves out "the deductions properly allocable to" excluded items. [26 CFR § 1.911-6(a)](https://www.law.cornell.edu/cfr/text/26/1.911-6) shares them pro rata. A profit of $50,000, $40,000 of it excluded, and $3,532 on line 15: $10,000 less $706, so the full $7,000 can be deducted. Line 15 in full would leave $6,468.
- **Dollars:** a profit of $7,500 and no other pay, contribution $7,000. Followed: $6,970. Not followed, and the engine's line 20: $6,396. The engine's Form 5329 follows Pub. 590-A (its decision `5329-4`).

### `219B1-PLAN-CONTRIBUTIONS`: a § 501(c)(18) plan and the IRA limit

- **Followed:** § 219(b)(1) limits the deduction "under subsection (a)", which by (e)(2) holds the plan contributions too, and (b)(3) lets those have their own limit "notwithstanding paragraph (1)". The IRA contributions have what is left. [Pub. 590-A](https://www.irs.gov/publications/p590a): "This limit is reduced by any contributions made to a section 501(c)(18) plan on your behalf."
- **Not followed:** the IRA Deduction Worksheet, which has no line for it. The engine has none either.
- **Dollars:** wages of $40,000, $1,000 to such a plan and $7,000 to an IRA. Followed: $6,000 on line 20. Not followed: $7,000.
- **The same limit elsewhere:** for this year's traditional IRA contributions, § 4973(b)(1)(B) (`IRC_072t_4973_RetirementPenalties`) and the sweep of Form 8606 take the plan contributions off too. The Roth IRA limit has other words: `408AC2-PLAN-CONTRIBUTIONS`. In the example $1,000 of the $7,000 is excess and the tax is $60.
- **A couple,** § 219(c)(1)(B)(ii)(I): "the amount allowed as a deduction under subsection (a) to such spouse" holds the spouse's plan contributions, for the same reason. One spouse has $12,000 of pay, $3,000 to the plan and $4,000 to an IRA. The other has no pay and contributes $7,000, and can deduct $5,000. Pub. 590-A takes off "the IRA deduction" of the spouse, which would leave $8,000.

### `219C-WORKSHEET-LINE-10`: the compensation of a couple

- **Followed:** § 219(c)(2)(B), only the spouse with less compensation counts the other's.
- **Not followed:** worksheet line 10, the compensation of both for each spouse, when it is at least their two limits. Worksheet 1-2 of Pub. 590-A follows the statute.
- **Dollars:** both have $7,500, one is 50 or older, and they contribute $8,000 and $7,000. Followed: $14,500. Not followed: $15,000.
- **The engine** reports a gap on line 20 when the taxpayer contributes. When only the spouse contributes it leaves the line blank, with no gap: an error of the engine. With $60,000 of the taxpayer's wages and $7,000 from the spouse the law gives $7,000, and the engine $0.

### `219F6-ROTH-CONTRIBUTIONS`: Roth IRA contributions and an excess of an earlier year (OPEN)

- **Followed:** the room under the limit is what is left after the contributions to every IRA. § 219(f)(6)(A) says "contributions to an individual retirement plan", and § 408A(a) treats a Roth IRA as one. The instructions for Form 5329, line 10, do the same.
- **Not followed:** Worksheet 1-5 of Pub. 590-A, which takes off "amounts contributed to your traditional IRAs".
- **For the choice:** § 4973(b)(2)(C) takes off the Roth IRA contributions when it lowers the excess. By the other reading a part is deducted now and stays in the excess of the next year, when it could be deducted again.
- **Against it:** § 4973(b)(2)(C) names the Roth IRA, and § 219(f)(6) does not. No ruling or commentary found decides it.
- **Dollars:** $6,000 of an earlier excess is left, and $1,500 went to a traditional IRA and $2,000 to a Roth IRA. Followed, and the engine: $5,000. Not followed: $7,000.

### `219F6-PHASED-OUT-LIMIT`: which limit the earlier excess fills

- **Followed:** § 219(f)(6)(A), "the maximum amount allowable as a deduction under this section", so after the reduction of (g). Worksheet 1-5 of Pub. 590-A starts from "Maximum IRA deduction for the current year".
- **Not followed:** Form 5329 line 10, the limit before that reduction, which § 4973(b) prescribes for its own purposes only. Its instructions carry the amount to the IRA Deduction Worksheet.
- **Why it is not open:** "this section" holds (g), § 4973(b) had to say "without regard to section 219(g)" to get the other result, and Worksheet 1-5 agrees with the statute.
- **Dollars:** a plan at work, income $84,000, $5,000 of an earlier excess, $1,000 to a traditional IRA and $2,000 to a Roth IRA. Followed: $1,500. Not followed, and the engine: $3,500. With no Roth IRA contribution the two agree.

### `219G3A-WORKSHEET-1-1`: what comes back into the income

- **Amounts as the return has them are not enough.** § 219(g)(3)(A)(i) applies § 86 first, and (ii) leaves out the deduction. So the social security benefits in this income are those figured without the IRA deduction, as in [Pub. 590-A](https://www.irs.gov/publications/p590a), Appendix B, Worksheet 1, and not line 6b. In the same way line 4b is figured with every contribution as basis ([Pub. 590-B](https://www.irs.gov/publications/p590b), Worksheet 1-1). § 469(i)(3)(E) figures its own income without this deduction, so its losses stand. The module figures the benefits; line 4b is an input.
- **Dollars, § 86:** single, 50 or older, a plan at work, $45,000 of wages, $50,000 of benefits, contribution $8,000. $35,100 of the benefits is in this income, so it is $80,100 and the deduction is $7,120. Line 9 of that return is $74,048, which alone would give $8,000. The engine reports a gap.
- **Followed:** § 219(g)(3)(A)(ii), "without regard to sections 85(c), 135, 137, 221, and 911 or the deduction allowable under this section". The deduction for a § 501(c)(18) plan (line 24f) is a deduction of § 219. Without § 135 nothing reduces the educator expenses.
- **Not followed:** Worksheet 1-1 of Pub. 590-A, which adds back line 20 and leaves line 24f and the reduced line 11 as they are.
- **Section 911:** the words are "without regard to", so the income goes up by the exclusion less the denied deductions, and by the housing deduction. Worksheet 1-1, lines 3 and 4, says the same. Sections 24, 25A and 36B have other words: see `221-B2C-REGULATION`.
- **Dollars:** a plan at work and $84,000 of wages, $1,000 of it paid to a § 501(c)(18) plan. Followed: a limit of $3,500. Not followed, and the engine: $4,200.

### `221-B2C-REGULATION`: income excluded under §§ 911, 931 and 933

- **Followed:** § 221(b)(2)(C)(i), adjusted gross income "without regard to ... sections 85(c) 911, 931, and 933". Without them the income is in, the deductions that they deny are allowed, and the foreign housing deduction of § 911(c)(4) is gone. For § 911 Worksheet 4-1 of Pub. 970 has these amounts (lines 5 and 6). For §§ 931 and 933 it adds the "income ... you are excluding", with no word on the denied deductions.
- **Not followed:** [26 CFR § 1.221-1(d)(2)](https://www.law.cornell.edu/cfr/text/26/1.221-1), adjusted gross income "increased by any amount excluded from gross income under section 911, 931, or 933".
- **The neighbors:** those are the words of §§ 24(b)(1), 25A(d)(2) and 36B(d)(2)(B)(i), and there the modules follow them: the gross amount, and no housing deduction (`24-B1-DENIED-DEDUCTIONS`, `24-B1-HOUSING-DEDUCTION`). Sections 219 and 221 say something else, so the result differs. The rule is the same: the words of the statute.
- **Dollars:** income of $80,000 after a housing deduction of $1,000, $12,000 excluded and $2,000 denied, interest $2,500. Followed: income $91,000, deduction $1,500. By the regulation: $92,000 and $1,333.

### `221-B2B-RATIO-PLACES`: the ratio that lowers the deduction

- **Statute,** § 221(b)(2)(B): "the same ratio", with no rounding. **Worksheet line 7:** "a decimal (rounded to at least three places)".
- **Choice: the filer's decimal,** with three or more places, or the exact ratio. The check takes from the filer how the ratio was figured, and then requires the exact rounding. The IRS asks for the decimal, so a check must not reject it, and more places come to the exact ratio.
- **Support:** the [worksheet](https://www.irs.gov/instructions/i1040gi) and Worksheet 4-1 of [Pub. 970](https://www.irs.gov/publications/p970). [26 CFR § 1.72-4(a)(2)](https://www.law.cornell.edu/cfr/text/26/1.72-4) rounds the ratio of § 72 the same way. `25A-D1-RATIO-PRECISION`, `408-LINE10-RATIO-PRECISION` and `408AC3-ROTH-RATIO-PLACES` decide the same words the same way. § 219(g)(2) has no such line: its worksheet multiplies by 70 or 35 percent, which is exact.
- **Dollars:** interest $2,000, income $90,600. The exact ratio, and the engine: $1,253. With 0.373: $1,254. Both pass. $1,255 does not, and neither does a ratio with two places.

### `62D2-JOINT-EXCLUSION`: two educators and one exclusion (OPEN)

- **The question:** § 62(d)(2) allows expenses "only to the extent the amount of such expenses exceeds the amount excludable under section 135". A joint return has one exclusion, and neither the statute nor the line 11 instructions say whose expenses it reduces.
- **Followed, and the engine:** it comes off the expenses of both together, once. **Not followed:** off each educator's own expenses.
- **Dollars:** $500 and $300 of expenses and $200 excluded. Followed: $600. Not followed: $400. No published source was found.

### Points with one answer

- **The rounding to $10,** § 219(g)(2)(C): the statute rounds the reduction down and the worksheet rounds the limit up. For $7,000 and $8,000 that is one amount (lemma `RoundingTheReductionDownRoundsTheLimitUp`). `408AC3-TEN-DOLLAR-ROUNDING` differs because a Roth IRA's maximum can be an odd amount of compensation.
- **Pub. 590-A, Worksheet 1-2, Example 1** prints $6,825 for a joint income of $126,500. Its own line 4 says to go up to a multiple of $10, so $6,830, as the statute gives.
- **Nontaxable pay in Form W-2 box 1** is not compensation: § 219(b)(1)(B) counts what is includible in gross income. [IRS information letter 2015-0026](https://www.irs.gov/pub/irs-wd/15-0026.pdf) says so of Medicaid waiver payments. The engine counts them. The sweeps of §§ 408A and 4973 and of Form 8606 use the same compensation: with $2,500 of such pay in $6,000 of wages and $6,000 contributed, the excess is $2,500 and the tax $150.
- **Cents:** § 6102(c) and 26 CFR § 301.6102-1(c) round the amount of the line and nothing before it. The engine is $1 low on an exact 50 cents and $1 high just under it. The first can be defended: the 1040 instructions say "you must round all amounts", and a filer who rounds line 8 of the worksheet gets the engine's amount.
- **Born on January 1, 1976:** the sweeps take age 50 from the birthday, so this person is 49 at the end of 2025. `25A-I-JANUARY-1-BIRTHDAY` shows that the texts on such a birthday differ. No scenario has one.

## § 911 (`IRC_911_ForeignEarnedIncome`)

Fourteen places where two texts differ. Five choices depart from the order statute, regulation, form; each has a source below. Two are open for a tax professional. The other records follow the order, and their reasons are in the module.

### `911-RATIO-PLACES`: lines 36 and 40 take the fraction

Lines 35 and 39 of Form 2555 print a decimal "rounded to at least three places", and lines 36 and 40 multiply by that line. The statute computes the limit "on a daily basis", and the regulations multiply by the fraction (26 CFR § 1.911-3(d)(2), § 1.911-4(d)(3)). The fraction is followed.

- [26 CFR § 1.911-3(f)](https://www.law.cornell.edu/cfr/text/26/1.911-3), example 2: "$37,192 ($75,000 × 181/365)". Three places give $37,200.
- IRS page [Figuring the foreign earned income exclusion](https://www.irs.gov/node/1480), for 2025: "Your maximum exclusion for 2025 is $49,863 (140/365 x $130,000)." Three places give $49,920.
- The engine multiplies by three places (decision A28). For the made-up taxpayer `romanda`, 306 days: line 40 is $108,986 by the law and $108,940 in the engine.

The same page has an example for line 44: "($130,000 ÷ $150,000) x ($50,000 + $7,065) = $49,456". It supports `911-LINE44-SHARE-PLACES` (the exact share; four places give $49,458) and `911-LINE44-SELF-EMPLOYMENT-TAX` (half of the self-employment tax is in it).

### `911-DAILY-AMOUNT-CENTS`: $56.99 and $106.85 a day

§ 911(c)(1) and (2) take a percentage of the amount "(computed on a daily basis)" and do not say that the amount for a day is rounded to the cent.

- [Notice 2025-16](https://www.irs.gov/pub/irs-drop/n-25-16.pdf), section 3, by the authority of § 911(c)(2)(B): the table has a column "daily/365 days" in dollars and cents.
- IRS practice unit [Foreign Housing Exclusion](https://www.irs.gov/pub/fatca/int_practice_units/jto9431.06_16.pdf), example 1: "$43.48 per day x 275 days" is $11,957, and "$81.53 per day x 275 days" is $22,421.
- The examples of 26 CFR § 1.911-4(f) do not round the amount for a day (example 4: $39,689 × .16 × 124/365 is $2,157). They apply the older base amount, 16 percent of a salary, from before the statute said "computed on a daily basis".

### `911-RESIDENCE-TEST-ALIENS`: resident aliens from treaty countries

§ 911(d)(1)(A) names citizens only.

- IRS practice unit [Foreign Housing Deduction](https://www.irs.gov/pub/fatca/int_practice_units/jto_p_09_06_06_17.pdf) states the rule for a citizen or national of a country with an income tax treaty, and cites Rev. Rul. 91-58 for it. The text of the ruling itself was not found online.
- The unit [Tax Home for Purposes of IRC Section 911](https://www.irs.gov/pub/fatca/int_practice_units/JTO_C_009_06_05_10.pdf) says the same.

### `911-REVOCATION-SCOPE`: which election a revocation bars

§ 911(e)(2): the taxpayer "may not make another election under this section". [26 CFR § 1.911-7(b)(1)](https://www.law.cornell.edu/cfr/text/26/1.911-7): "A revocation must be made separately with respect to each election", and the individual may not "again make the same election until the sixth taxable year". § 911(a) makes the two elections separately, so the regulation says what "another election" is.

### `911-NET-LOSS-NO-LIMIT`: material capital and a net loss

§ 911(d)(2)(B) and 26 CFR § 1.911-3(b)(2) limit earned income to 30 percent of the net profits. Of no profits, that is 0.

- [Brewster v. Commissioner, 67 T.C. 352 (1976)](https://case-law.vlex.com/vid/brewster-v-comm-r-895584423), on its first decision, 55 T.C. 251 (1970), affirmed 473 F.2d 160 (D.C. Cir. 1972): the limitation "only applies to a business realizing net profits". It read the same words in the law of that time. The regulation is later than the case and does not discuss a loss.
- [Pub. 54](https://www.irs.gov/publications/p54), chapter 5, example 4: "Because you incurred a net loss, the earned income limit of 30% of your net profit does not apply."
- "Net profits" are one amount in both rules, after half of the self-employment tax (`911-TRADE-BUSINESS-NET-PROFIT-BASIS`). By an optional method of Schedule SE that half can be more than the profit. Example: gross income $10,000, expenses $9,800, half of the tax $510, a reasonable allowance of $5,000. No net profits are left, so the $5,000 is earned income. A limit of 30 percent of nothing would give $0. The engine reports a gap when capital is material.

### `911F-HOUSING-DEDUCTION`: the housing deduction in the tax worksheets (OPEN)

**OPEN: for a tax professional.** § 911(f)(1) figures the tax with "the amount excluded under subsection (a)" added to taxable income. The housing deduction is allowed by subsection (c)(4)(A). It is a deduction, and not an amount excluded under subsection (a). The worksheets of Form 1040 and Form 6251 add it too: "Form 2555, lines 45 and 50".

- For the worksheets: [CCA 201313023](https://www.irs.gov/pub/irs-wd/1313023.pdf), on this question. The worksheet adds "the housing exclusion, housing deduction, and foreign earned income exclusion", so that the exclusion and the deduction give the same tax. A plain deduction "was not the intent of the statute". The advice does not quote § 911(f), and it is no precedent (§ 6110(k)(3)).
- For the worksheets: IRS practice unit [Foreign Earned Income Exclusion - Audit Techniques](https://www.irs.gov/pub/fatca/int_practice_units/int_p_222.pdf), step 6: the rates "that would have applied had neither of the exclusion(s) nor the housing deduction been claimed".
- Against them: the words of the statute. No court decision or regulation on § 911(f) was found.
- On the same deduction in modified adjusted gross income, the modules follow the words of the statute: see `25A-D2-HOUSING-DEDUCTION`.

### `911-TAX-HOME-DURING-RESIDENCE`: a residence longer than the foreign tax home (OPEN)

**OPEN: for a tax professional.** The module and the engine follow [26 CFR § 1.911-2(a)(1)](https://www.law.cornell.edu/cfr/text/26/1.911-2): the tax home is in a foreign country "throughout" the period of bona fide residence. The IRS page [Tax home in foreign country](https://www.irs.gov/node/356) says the same.

- Against it: 26 CFR § 1.911-3(d)(3) and the line 31 instructions count the period during which both tests are met, and § 911(d)(1) has no "throughout". By that reading, the part of a residence with a foreign tax home counts when it includes an entire taxable year.
- Example: a residence since November 15, 2023, and a foreign tax home since February 1, 2024. For 2025 there is no exclusion; by the other reading there are 365 days.
- No text that settles the case was found. The practice units and the two IRS pages do not discuss it.

### The housing limits of the next notice: the taxpayer's choice

This is no conflict of texts. [Notice 2026-25](https://www.irs.gov/pub/irs-drop/n-26-25.pdf), section 4: a person with housing in 2025 "may apply" the limits for 2026 in place of those for 2025. The default is the limit for 2025. In the module the choice is an input (`usesNextNotice`). The engine never asks, and its return without the choice is right.

- London: $67,000 by default, $68,600 with the choice.
- Manchester has no row for 2025, so the default is $39,000. The 2026 table has $44,200 for all cities of the United Kingdom other than those it names, and Manchester is not named. For the made-up taxpayer `bair` the housing exclusion is $18,200 by default and $18,726 with the choice.
- Section 4 speaks of locations where the 2026 limit is higher than the one "in the Table of Adjusted Limitations for 2025". A city with no row in that table is not named there; section 6 opens the 2026 limits with no such words.

---

## Sections 1366, 1367 and 704(d): basis in an S corporation and a partnership

Module `IRC_1366_704d_PassThroughBasis.dfy`. Three choices depart from the words of the statute: `1366-ORD-1` and `704D2-REPAID`, where a regulation decides, and `1366-D1B-NONDEDUCTIBLES`, where the form and published guidance do. The other eight follow the standard order. `sweep1366.ts` prints each case where the engine gives another result.

Searched for each: every example of 26 CFR §§ 1.1366-1 to 1.1366-5, 1.1367-1, 1.1367-2, 1.704-1(d), 1.705-1, 1.731-1, 1.732-1 and 1.752-1, T.D. 8852, Rev. Rul. 2008-16, Form 7203 with its instructions, the instructions for both Schedules K-1, and the web for commentary.

### `1366-ORD-1`: stock basis and nondeductible expenses

- **Followed:** the regulation, [26 CFR § 1.1366-2(a)(4)(i)](https://www.law.cornell.edu/cfr/text/26/1.1366-2). The limit takes "decreases in basis under section 1367(a)(2) (A), (D) and (E)" into account. An election under [§ 1.1367-1(g)](https://www.law.cornell.edu/cfr/text/26/1.1367-1) turns the order round.
- **Not followed:** the words of § 1366(d)(1)(A), "determined with regard to paragraphs (1) and (2)(A) of section 1367(a)". They leave out (D) and (E).
- **Why it departs from the standard order:** the Treasury decided this point in [T.D. 8852, 64 FR 71641 (1999)](https://www.federalregister.gov/documents/full_text/text/1999/12/22/99-32697.txt), and commentary applies it: [The Tax Adviser, April 2010](https://www.thetaxadviser.com/issues/2010/apr/scorporationbasisreductionsfornondeductibleexpenses/), Example 1. No source found asks for the other reading. A shareholder can elect it.
- **Dollars:** that example, stock basis $5,000, a loss of $9,000 and nondeductible expenses of $6,000. Followed: $0 of the loss. Not followed: $5,000.

### `1366-D1B-NONDEDUCTIBLES`: debt basis and nondeductible expenses (OPEN)

**OPEN: for a tax professional.** The words of the statute and of the regulation go one way. The form and every published source found go the other way.

- **Followed:** Form 7203. Line 28 takes nondeductible expenses above stock basis off the loans, and the losses are limited to line 29.
- **Not followed:** § 1366(d)(1)(B), debt basis "determined without regard to any adjustment under paragraph (2) of section 1367(b) for the taxable year". [26 CFR § 1.1366-2(a)(4)(ii)](https://www.law.cornell.edu/cfr/text/26/1.1366-2) says the same of § 1367(b)(2)(A), which holds the reduction for those expenses.
- **Why it departs from the standard order:** three sources outside the form publish its order.
  - The IRS, [S corporation stock and debt basis](https://www.irs.gov/businesses/small-businesses-self-employed/s-corporation-stock-and-debt-basis): "Non-deductible expenses reduce a shareholder's stock and/or debt basis before loss and deduction items."
  - The University of Illinois Tax School, [2016 workbook, chapter 2](https://resources.taxschool.illinois.edu/taxbookarchive/2016/A2_S_Corporation_Shareholder_Issues.pdf), Example 10: the loan basis takes "nondeductible expenses in excess of stock basis" at tier 3 ($0 in the example) and the losses at tier 4.
  - The California Franchise Tax Board, [S Corporation Manual, chapter 9](https://www.ftb.ca.gov/tax-pros/procedures/s-corp-handbook/s-corp-chapter-9.pdf), Problem 8b: expenses of $50,000 use $10,000 of stock basis and $10,000 of debt basis, and none of the losses is allowed.
- **Still open:** none of the three discusses the words of § 1366(d)(1)(B), and T.D. 8852 does not either.
- **Dollars:** stock basis $0, a note of $10,000 with its full basis, a loss of $10,000 and nondeductible expenses of $8,000. Followed: $2,000 of the loss. Not followed: $10,000. In both, the note has no basis left.
- **Correction:** an earlier version of this entry followed the statute and said that no commentary was found. The first two sources were missed.

### `50C-CREDIT-BEFORE-LOSSES`: a credit that reduces stock basis (OPEN)

**OPEN: for a tax professional.** The module follows the regulation. The form and the engine take the credit first.

- **Followed:** [26 CFR § 1.1366-2(a)(4)(i)](https://www.law.cornell.edu/cfr/text/26/1.1366-2): the limit takes "into account only increases in basis under section 1367(a)(1) ... and decreases in basis under section 1367(a)(2) (A), (D) and (E)". The reduction for a credit is under § 50(c)(5), so it does not lower the limit, with or without an election.
- **On the form:** line 11 "can't exceed the amount on line 10". So the credit stays on line 8c only while line 10 still covers the losses and the basis that goes to the loans. When it does not, the module puts the credit on line 13, after them, as the instructions do under an election. An earlier version kept it on line 8c, and then line 11 could be above line 10.
- **Not followed:** Form 7203, which puts the credit on line 8c, ahead of the losses. Under an election the instructions move it to line 13, after the losses, and then the two agree.
- **Against it:** read as strictly, the same "only" would leave out what the shareholder contributed in the year, and line 2 of the form counts that. No source on the point was found.
- **Dollars:** stock basis $10,000, a credit reduction of $4,000, a loss of $10,000 and no election. Followed: $10,000. Not followed: $6,000.

### `1366-D1B-RESTORATION`: basis that this year's income puts back

- **Followed:** the statute, which leaves out "any adjustment" of § 1367(b)(2). **Not followed:** the regulation, which leaves out only the reduction in (2)(A).
- **Dollars:** none when no shares were sold. A net increase then means that stock basis covers all the losses (`Theorem_NetIncreaseCoversTheLosses`). The readings can differ when shares sold took that basis. Example: no stock basis, a $10,000 note with no basis, 90 of 100 shares sold on September 27, income of $10,000, a loss of $2,000, and $6,000 paid later on the shares that are left. The note is restored by $2,000. Followed: $0 of the loss. Not followed: $2,000.

### `1366-G-LINE28-1`: the election and the loans

- **Followed:** [26 CFR § 1.1367-1(g)](https://www.law.cornell.edu/cfr/text/26/1.1367-1): losses first, and what carries over is the amount "in excess of the shareholder's basis in stock and indebtedness". The engine decided the same (`7203-1`).
- **Not followed:** the line 28 instructions, "the portion of line 13 that is attributable to the ... election or line 27", ahead of line 30.
- **Dollars:** stock basis $800, nondeductible expenses of $800, a note of $1,000 with its full basis. Followed: the note keeps $1,000. Not followed: $200, and the $800 reduced both.

### `1367-B2-OTHER-SECTIONS`: credits and other amounts on Part I

- **Followed:** § 1367(b)(2) and [26 CFR § 1.1367-2(b)(1) and (c)(1)](https://www.law.cornell.edu/cfr/text/26/1.1367-2). Only the items of § 1367(a) reduce or restore debt basis, and only the items of (a)(2)(D) and (E) carry over under the election.
- **Not followed:** the formulas for lines 23 and 28 in the instructions, which use whole lines of Part I. Lines 3i, 3l, 3m, 8c and 13 also hold amounts of §§ 50(c) and 961, and the basis of shares sold. § 50(c)(5) adjusts "stock in an S corporation" and does not name a loan. The engine follows the formulas.
- **Dollars:** income of $10,000, a credit that reduces stock basis by $4,000, and a $20,000 note with a basis of $12,000, of which $5,000 is repaid. Followed: the note is restored in full, and there is no gain. Not followed: $6,000 is restored, and the gain is $500.

### `1367-D1-SOLD-SHARES`: shares sold in the year

- **Followed:** [26 CFR § 1.1367-1(d)(1)](https://www.law.cornell.edu/cfr/text/26/1.1367-1): the adjustments to the shares sold "are effective immediately prior to the disposition". The engine decided the same (`7203-2`).
- **Not followed:** Form 7203, which takes the basis of those shares off on line 13, after the losses on line 11.
- **A loan in the same year:** debt basis "must be restored before any net increase is applied to restore the basis of a shareholder's stock" ([26 CFR § 1.1367-2(c)(1)](https://www.law.cornell.edu/cfr/text/26/1.1367-2), and Example 5). So the shares sold bear their part of line 12. No text says how the shares divide it; the module uses the part that § 1377(a) gives them of each item. Half of $10,000 of stock basis is sold on July 1, income is $10,000, and a $20,000 note has a basis of $5,000. The shares sold and the shares kept each stay at $5,000, and the note goes to $15,000. The engine gives $8,327, $10,000 and $6,673.

### `704D3-GIFTS-AND-TAXES`: gifts and foreign taxes of a partnership

- **Followed:** § 704(d)(3)(A). **Not followed:** 26 CFR § 1.704-1(d)(2), whose list of losses is older than that paragraph.
- **Dollars:** basis $10,000, a loss of $10,000 and a cash gift of $5,000. Followed: $6,667 of the loss and $3,333 of the gift. Not followed: all of both.

### `704D2-REPAID`: when a partner's carried loss is allowed

- **Followed:** the regulation, [26 CFR § 1.704-1(d)(1)](https://www.law.cornell.edu/cfr/text/26/1.704-1): "to the extent that the partner's adjusted basis for his partnership interest at the end of any such year exceeds zero".
- **Not followed:** the words of § 704(d)(2), "at the end of the partnership year in which such excess is repaid to the partnership".
- **Why it departs from the standard order:** the regulation is on this subsection, and paragraph (d)(4) of it works both cases. Example 1 allows a carried loss from a share of income, and Example 2 from a share of new debt.
- **Dollars:** Example 1, a carried loss of $4,000 and $3,000 of new basis from income. Followed: $3,000. Not followed: $0.

### `704D1-DEPLETION-AND-CREDITS`: what comes off a partner's basis before the losses

- **Followed:** § 704(d)(1), "the adjusted basis of such partner's interest in the partnership at the end of the partnership year". § 705(a)(3) lowers that basis by oil and gas depletion, and § 50(c)(5)(A) by a credit. The partner's worksheet takes depletion before the losses too (line 13). It has no line for the credit.
- **Not followed:** 26 CFR § 1.704-1(d)(2), which names only § 705(a)(2) before the losses.
- **Dollars:** basis $10,000, depletion of $4,000 and a loss of $10,000. Followed: $6,000 of the loss. Not followed: $10,000.

### `731-LATER-MONEY`: property, and money of another day (OPEN in part)

- **Followed:** the order of time. § 732(a)(2) takes off, ahead of the property, only the money "distributed in the same transaction". § 731(a)(1) tests money against the basis "immediately before the distribution", and § 733 has by then taken off earlier property. [26 CFR § 1.731-1(a)(1)(ii)](https://www.law.cornell.edu/cfr/text/26/1.731-1) puts "advances or drawings of money or property" on "the last day of the partnership taxable year", so a draw comes after property of an earlier day.
- **Not followed:** the order of the worksheet, all the money of the year on line 8a and then property with the "remaining outside basis" on line 8c. Its own instructions say that some distributions need the basis "at the point in time of the transaction or distribution rather than in the order and amounts specified".
- **A smaller share of debt** is money too (§ 752(b)). [Rev. Rul. 2003-56](https://www.irs.gov/pub/irs-drop/rr-03-56.pdf) restates Rev. Rul. 94-4: it is an advance or drawing "to the extent of the partner's distributive share of income", "taken into account at the end of the partnership taxable year". The California Franchise Tax Board, [Partnership Technical Manual, section 5060](https://www.ftb.ca.gov/tax-pros/procedures/partnership-manual/chapter-5000.pdf), works an example: of $50, the $40 up to the income share counts on December 31, and $10 on June 30, with a gain of $10.
- **A liquidation:** the interest "will not be considered as liquidated until the final distribution has been made" ([26 CFR § 1.761-1(d)](https://www.law.cornell.edu/cfr/text/26/1.761-1)). So no money of the year comes after the property that ends it.
- **Property alone is never a gain** (`Theorem_GainIsMoneyAboveBasis`). It uses basis that a later payment of money then does not have.
- **Dollars:** basis $10,000, land with a basis of $5,000 to the partnership in June, and $7,000 drawn. Followed: the land takes $5,000 and $2,000 of the draw is gain. Not followed: the land takes $3,000 and there is no gain. When the $7,000 is paid ahead of the land or with it, both readings give $3,000 and no gain. The engine follows the order of time too (`moneyBefore` in the Form 7217 facts).
- **OPEN:** property can itself be an advance of income. Then it and the draw are both on the last day, and no text found says whether they are one transaction. The facts state it. Searched: the examples of the sections above, Pub. 541, the instructions for Form 7217 and for Schedule K-1, and the web.
- **Not checked:** the income of the year. For a distribution that is no advance, "immediately before" can leave out income that the partner has only at the year end, as in the Franchise Tax Board's example. The facts have no dates for income, and the engine uses the basis of the year end (its decision `passThrough-1`).

---

## Sections 72(t), 4973 and 4974: retirement account penalties

Five choices depart from statute, regulation, form. Each links a source outside the form that was opened and read.

### `72T2A5-YEAR-OF-AGE-55`: leaving a job in the year of the 55th birthday

- **Statute,** § 72(t)(2)(A)(v): a distribution "made to an employee after separation from service after attainment of age 55".
- **Form 5329, exception 01:** the separation "occurs in or after the year you reach age 55".
- **Choice: the year.** IRS Notice 87-13, Q&A-20, is the source of the form's rule: the separation "occurred during or after the calendar year in which the employee attained age 55".
  - [Private letter ruling 200215032](https://www.irs.gov/pub/irs-wd/0215032.pdf), page 5, states the rule of the notice (1987-1 C.B. 432, 441) in almost the same words. It applies the rule to a person who planned to retire shortly before the 55th birthday, in the same calendar year: "no portion of the Plan distribution" takes the 10 percent tax.
  - [Notice 98-49](https://www.irs.gov/pub/irs-drop/n-98-49.pdf), Q&A C-2: the guidance on § 72(t) "was provided in Part D of Notice 87-13. These rules continue to apply except as modified above."
  - [The Tax Adviser, April 2011](https://www.thetaxadviser.com/issues/2011/apr/blankenship-apr2011/) states the rule as "at least age 55 during the calendar year of retirement" and cites the notice.
- **Against it:**
  - The [conference report on the Tax Reform Act of 1986](https://www.finance.senate.gov/imo/media/doc/Confrpt99-8412.pdf), pages II-456 and II-457: "In all cases, the exception applies only if the participant has attained age 55 on or before separation from service."
  - *Laue v. Commissioner*, T.C. Summ. Op. 2020-14: the participant "must have attained the age of 55 before separation from service". It is a summary opinion, so it is not a precedent. That taxpayer had left the job years before 55, and the opinion does not mention the notice. [Summary, University of Illinois tax workbook 2020, page B224](https://resources.taxschool.illinois.edu/taxbookarchive/2020/B4_Rulings_and_Cases.pdf).
- The notice is more generous than Congress described. The IRS has applied it since 1987, and a taxpayer can rely on a published notice.
- **Dollars:** a person leaves in March at age 54, turns 55 in November and takes $40,000 from the 401(k). Tax $0; under the other reading $4,000.

### `72T2-EXCEPTED-INCOME-BEFORE-BASIS`: an exception for a part of a distribution with basis

- **Statute,** § 72(t)(1) and (2)(E): the tax is on the part of a distribution that is in income. Distributions are excepted "to the extent such distributions do not exceed the qualified higher education expenses". The words do not say whether the excepted dollars are the taxable ones.
- **Choice: the taxable dollars first.** [IRS Publication 970](https://www.irs.gov/publications/p970), chapter 8, example 2: $3,200 paid from an IRA, $1,000 of it taxable, and $800 of expenses. The tax is "on $200, the taxable part of their distribution ($1,000) that is more than their AQEE ($800)". In example 1, with $500 taxable, there is no tax. Both examples are proved in the module.
- **Not followed:** an equal share of income in each excepted dollar. It gives $75 in example 2 and $38 in example 1.
- **Reach:** the publication speaks of education only. The other exceptions use the same words or a limit on an amount, and no text gives another order for them, so the module uses one order for all. Searched: Pub. 575 and 590-B, Notices 2020-68 and 2024-55, 26 CFR § 1.408A-6 and the web.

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

### `408AC2-PLAN-CONTRIBUTIONS`: a § 501(c)(18) plan and the Roth IRA limit

- **Followed:** § 408A(c)(2): "the maximum amount allowable as a deduction under section 219 with respect to such individual", less the contributions "to all other individual retirement plans". That maximum holds the plan contributions (§ 219(e)(2)), and such a plan is not an individual retirement plan. So the plan does not lower the Roth IRA limit.
- **The regulation,** [26 CFR § 1.408A-3](https://www.law.cornell.edu/cfr/text/26/1.408A-3), A-3(a): the dollar amount "or, if less, that individual's compensation for the year". Chapter 2 of [Pub. 590-A](https://www.irs.gov/publications/p590a) says the same. Neither names the plan.
- **Not followed:** the instructions for Form 5329, line 19, start from the "contribution limit for traditional IRAs", and chapter 1 of Pub. 590-A reduces that limit by the plan contributions. The regulation's "the same as the maximum for traditional IRAs" can be read that way too.
- **Last year's excess,** § 4973(b)(2)(C), has the words of § 408A(c)(2)(A), so it gets the whole maximum as its room. This year's contributions have what the plan leaves, because § 4973(b)(1)(B) takes the deduction "for such contributions". No published source was found on either point.
- **Dollars:** $40,000 of wages, $1,000 to the plan, $7,000 to a Roth IRA. Followed, and the engine: no tax. Not followed: $60.

### `408AC3-WORKSHEET-2-1`: the income for the Roth IRA limit

- **Followed:** § 408A(c)(3)(B)(i), "in the same manner as under section 219(g)(3), except that any amount included in gross income under subsection (d)(3) shall not be taken into account". [26 CFR § 1.408A-3](https://www.law.cornell.edu/cfr/text/26/1.408A-3), A-5, says the same. So the module takes the income of § 219(g)(3)(A) from `IRC_062_Adjustments`, with the conversions out first: § 86 applies without the IRA deduction, and every deduction of § 219 is left out. Line 4b is figured again too, with each contribution of the year as basis, and a conversion comes out at its part of that amount. See `219G3A-WORKSHEET-1-1`.
- **Not followed:** Worksheet 2-1 of [Pub. 590-A](https://www.irs.gov/publications/p590a), which starts from line 11a, with lines 4b and 6b as filed, and adds back Schedule 1 lines 20 and 21. Its note lets a filer figure the income again for social security, only when it is over the end of the range.
- **Dollars, § 86:** a separate filer who lived with the spouse, $3,000 of wages, $10,000 of benefits, $2,000 deducted for a traditional IRA, $500 to a Roth IRA. Followed: income $9,800, a limit of $200, a tax of $18. Not followed: $8,100, $570 and $0. For every other filer the range starts so high that 85 percent of any usual benefits is in income by both. The engine reports a gap on such a return.
- **Dollars, § 501(c)(18):** single, $150,500 of wages, $1,000 of it to the plan, $7,000 to a Roth IRA. Followed: a limit of $6,770 and a tax of $14. Not followed, and the engine: $0.

### `408AC3-ROTH-RATIO-PLACES`: the ratio that lowers the Roth IRA limit

- **Statute,** § 408A(c)(3)(A): the limit goes down by "the same ratio" as the income over the start bears to the range, with no rounding.
- **Worksheet 2-2,** [Pub. 590-A](https://www.irs.gov/publications/p590a), line 5: a decimal "rounded to at least three places".
- **Choice: the rounded decimal.** The module takes the number of places from the return, 3 or more. [26 CFR § 1.72-4(a)(2)](https://www.law.cornell.edu/cfr/text/26/1.72-4) rounds the ratio of § 72 the same way. See `IRC_408_ProRataIraBasis`, which decides the same question for Form 8606.
- **Dollars:** modified AGI of $150,022 gives a limit of $7,000 with three places and $6,990 with the exact ratio: $1 of tax.

### `408AC3-TEN-DOLLAR-ROUNDING`: which amount goes to a multiple of $10

- **Followed:** § 408A(c)(3)(A), which applies § 219(g)(2)(C) "to any reduction under this subparagraph". An amount of the reduction that is not a multiple of $10 "shall be rounded to the next lowest $10". This is the standard order.
- **Not followed:** [26 CFR § 1.408A-3](https://www.law.cornell.edu/cfr/text/26/1.408A-3), A-3(b): "the maximum amount is rounded up to the next higher multiple of $10". Worksheet 2-2 of [Pub. 590-A](https://www.irs.gov/publications/p590a), line 8, rounds the limit up too. The engine follows the worksheet.
- **When they differ:** only when the compensation sets the maximum and is not a multiple of $10 (lemma `Conflict_TenDollars_DiffersOnlyForAnOddMaximum`). The regulation is from the time of a $2,000 maximum, and no example of it has such a compensation. Searched for more: the conference report of 1986 on § 219(g) was not found, and Notice 87-16 could not be read.
- **Dollars:** wages of $3,339 and modified AGI of $157,500, the middle of the range. Followed: a limit of $1,679. Not followed: $1,670. With $1,679 contributed the tax is $0 or $1.

### The choices that follow the statute

These are in the standard order. No published source was found for the form's side.

- **`5329-PRIOR-EXCESS-CARRY`:** the statute carries last year's excess with no condition; the form carries it only when last year's tax was above $0. An earlier version of this ledger cited *Zimmerman v. Commissioner*, 71 T.C. 367, for this point. That opinion could not be opened, so it is not used.
- **`4973F2A-ROTH-ENTIRE-BALANCE`:** the statute takes off what the Roth IRAs paid out. The form takes off all of last year's excess when the person withdrew everything, also after a loss. Example: excess $1,000, the last $800 withdrawn, then $7,000 contributed for the year. Statute: $200 stays, tax $12. Form: $0.
- **`72T2H-TIN-OF-A-CHILD-WHO-DIED`:** the statute requires the child's TIN. The form accepts a statement when the child died before a TIN was obtained. [Notice 2020-68](https://www.irs.gov/pub/irs-drop/n-20-68.pdf), Q&A D-2, repeats the statute and gives no exception. On $5,000 the statute's result is $500 and the form's is $0.
- **`4973D1-ARCHER-EMPLOYER-BAR`:** with an employer contribution to an Archer MSA, the person can deduct nothing, so all of the person's own contribution is excess. The Form 5329 line 39 text counts only the part over the limit.
- **`4973D2-ARCHER-COMPENSATION-CAP`:** the room for last year's Archer MSA excess is the limit of § 220(b)(1). The form also applies the cap at the compensation, § 220(b)(4).
- **`4974D-WAIVER-ON-THE-TAX-LINE`:** the tax is 25 percent of the shortfall that is not waived. The instructions, read word for word, put that shortfall itself on the tax line.

## Sections 83, 421 to 424 and 56(b)(3): shares received for work

One choice departs from the statute's words, and a regulation decides it. Two are open questions. The others follow the standard order.

### `422C2-SELLING-COSTS`: the commission on an early sale

- **Statute,** § 422(c)(2): the wages "shall not exceed the excess (if any) of the amount realized on such sale or exchange over the adjusted basis". A commission lowers an amount realized ([26 CFR § 1.263(a)-1(e)](https://www.law.cornell.edu/cfr/text/26/1.263(a)-1)).
- **Regulation,** [26 CFR § 1.422-1(b)(2)(i)](https://www.law.cornell.edu/cfr/text/26/1.422-1): "the amount includible (determined without reduction for brokerage fees or other costs paid in connection with the disposition)".
- **Choice: the price before costs.** The costs are then a capital loss.
  - [T.D. 9144](https://www.irs.gov/irb/2004-36_IRB/ar10.html) says the same of the uncapped amount: "without regard to any reduction for any brokerage fees or other costs". It does not discuss the limit itself.
  - [myStockOptions, "Final ISO Regulations Affect Stock Plan Design, Optionholders, And Advisors (Part 1)"](https://www.mystockoptions.com/articles/final-iso-regulations-affect-stock-plan-design-optionholders-and-advisors-part-1): many companies once used "the normal use of the tax term 'amount realized'". Under the final regulations the wages are "based on the difference between the gross selling price and the exercise price".
- **Dollars:** price $100, value at exercise $200, sold for $150 with a fee of $5. Wages $50 and a capital loss of $5; under the other reading wages $45 and no loss.

### `422-UNVESTED-VALUE`: shares bought before they vest and sold early

- **Regulation,** [26 CFR § 1.422-1(b)(3), Example 2](https://www.law.cornell.edu/cfr/text/26/1.422-1): § 83(a) measures the wages, with the value on the day the shares vest.
- **Pub. 525,** "Holding period requirement not satisfied": "the amount by which the stock's FMV when you exercised the option exceeded the option price".
- **Choice: the regulation** (standard order). [T.D. 9144](https://www.irs.gov/irb/2004-36_IRB/ar10.html), under the heading on disqualifying dispositions, keeps the rule against comments that asked for the value at exercise. It also says that an election under § 83(b) works for the minimum tax only. [KPMG, "Incentive Stock Options", May 2, 2016](https://assets.kpmg.com/content/dam/kpmg/pdf/2016/05/tnf-wnit-iso-may-2-2016.pdf), page 4, reads both the same way.
- **Dollars:** the example has wages of $125. The publication's words give $100.

### `422C2-LOSS-NOT-RECOGNIZED`: a wash sale, or a sale to a related person

- **Statute,** § 422(c)(2)(B), and [26 CFR § 1.422-1(b)(2)(ii)](https://www.law.cornell.edu/cfr/text/26/1.422-1): the limit is only for a sale on which a loss would be recognized.
- **Pub. 525:** "If you have a loss from the sale, it's a capital loss and you don't have any ordinary income."
- **Choice: the statute.** Example 3(iii) of the regulation has a wash sale: wages of $100, where the publication's words give $50.

### `56B3-SAME-YEAR-DISP`: which year counts for the minimum tax

- **Statute,** [§ 56(b)(3)](https://www.law.cornell.edu/uscode/text/26/56): § 422(c)(2) applies when "the disposition and the inclusion for purposes of this part are within the same taxable year".
- **Form 6251 instructions, line 2i:** no adjustment when "you disposed of that stock in the same year" as the exercise.
- **Choice: the statute.** The two differ only for shares that vest in a later year than the exercise.
- **Senate report:** [S. Rep. 100-445](https://www.finance.senate.gov/imo/media/doc/srpt100-445.pdf), pages 114 and 115 of the PDF, on the bill that became § 56(b)(3): "if a taxpayer acquires stock pursuant to the exercise of an incentive stock option and disposes of the stock in the same taxable year, the tax treatment under the regular tax and the minimum tax will be the same". The instructions use the same case. The report does not say what happens when the shares vest in a later year. It says only that for shares under a lapse restriction the amounts are included "in accordance with the rules of section 83".
- **Dollars:** exercise in 2024 for $10,000, vested in 2025 at $50,000, sold early in 2025 for $30,000. The statute: wages of $20,000 for both taxes and no adjustment. The instructions: $40,000 on line 2i, and a capital loss of $20,000 for the minimum tax of which $3,000 counts.

### `56B3-FORFEITED-IN-YEAR`: unvested shares bought back in the year of the exercise

- **The case:** an early exercise with the election for the minimum tax. The corporation takes the shares back at cost in the same year.
- **Limit applies:** § 56(b)(3) uses § 422(c)(2) when the disposition and the inclusion are in one year. § 422(c)(2) is for "a sale or exchange with respect to which a loss (if sustained) would be recognized". [26 CFR § 1.83-2(a)](https://www.law.cornell.edu/cfr/text/26/1.83-2): the forfeiture "shall be treated as a sale or exchange upon which there is realized a loss".
- **Against it:** § 83(b)(1): "no deduction shall be allowed in respect of such forfeiture". A limit on the income is not a deduction, so the module does not read it as a bar. When the shares are taken back in a later year there is no limit, and the income of the election stays.
- **Dollars:** $10,000 paid, worth $25,000, bought back for $10,000. Income for the minimum tax $0; under the other reading $15,000.

### `422-LATE-VESTING-TERM` (OPEN): when the holding period starts

The question is for a tax professional. Option shares vest after the exercise and are kept past both holding periods.

- **From the exercise** (the module's choice): § 83(f) starts the period at the vesting only for property to which § 83(a) applies, and § 83(e)(1) takes a transaction under § 421 out of § 83. [Pub. 525](https://www.irs.gov/publications/p525), "Holding period requirement": "Your holding period for the property you acquire when you exercise an option begins on the day after you exercise the option."
- **From the vesting:** [Morrison & Foerster, January 16, 2026](https://www.mofo.com/resources/insights/260116-early-exercise-of-isos-why-it-doesn-t-work): "we generally advise clients that the capital gains period for ISO shares acquired upon early exercise would not begin until the applicable vesting date". [T.D. 9144](https://www.irs.gov/irb/2004-36_IRB/ar10.html) says so for an early sale only.
- **Dollars:** exercise in 2023, vested in April 2025, sold in August 2025 with a gain of $100,000. The gain is long-term, or short-term under the other reading.

### `56B3-HOLDING-PERIOD-MET` (OPEN)

The question is for a tax professional. Shares are bought before they vest, vest more than a year later, and are sold in the year they vest, after both holding periods. § 56(b)(3) says that § 422(c)(2) "shall apply in any case where the disposition and the inclusion ... are within the same taxable year". § 422(c)(2) is by its own words only for a sale inside the holding periods. The module applies it with its own conditions, so there is no limit here. Exercise at $10,000, vested at $50,000, sold at $30,000: line 2i is $40,000 and line 2k is -$23,000. With the limit, line 2i would be $20,000 and line 2k -$20,000. The difference is $17,000 of income for the minimum tax.

Searched, with no answer: the regulations under §§ 56, 83 and 422 in our library, T.D. 9144, Pub. 525, the KPMG paper above, and the web.

## Section 469: passive activity losses

`IRC_469_PassiveLoss` records seven conflicts. Six follow the standard order. `469-G1-SCHEDULE-E-COLUMN` departs from it, and changes no tax. Read for all: § 469, 26 CFR §§ 1.469-1 to 1.469-11 with every example, the 2025 Form 8582 with its instructions, and Pub. 925.

The earlier record `469-I3A-ROUNDING` is gone. It was not a conflict: the statute and Form 8582 line 8 give the same amount when the result is rounded once. Income of $100,001 leaves $24,999.50, which is $25,000 on the return.

### `469-I3E-SELF-EMPLOYMENT-TAX`: modified adjusted gross income

- **Followed:** § 469(i)(3)(E)(iii), "the amounts allowable as a deduction under sections 219, 221, and 250". **Not followed:** the 2025 Form 8582 instructions, line 6, and Pub. 925, which also leave out "the deduction allowed for the deductible part of self-employment taxes". That deduction is § 164(f). The engine follows the instructions.
- **OPEN: for a person.** The statute stands by the standard order only. No regulation, ruling or commentary was found that decides it. The IRS keeps the item on its list: the 2026 [instructions](https://www.irs.gov/pub/irs-pdf/i8582.pdf) (line 6) and the 2026 [Pub. 925](https://www.irs.gov/pub/irs-pdf/p925.pdf), both dated December 15, 2026, print "Deductible part of self-employment tax".
- **Correction:** an earlier version of this entry said that the IRS took the item off for 2026. That text was on an IRS web page last updated on December 3, 2026. The final documents do not have it.
- **Dollars:** a rental loss of $20,000, other income of $118,000 and a self-employment profit of $20,000. Followed: income of $136,587 and an allowance of $6,707. Not followed: $138,000 and $6,000.

### `469-I3E-IRA-DISTRIBUTIONS`, and the educator expenses: two amounts that depend on another item

- **Educator expenses:** without § 135 nothing is "excludable under section 135", so § 62(d)(2) lowers no educator expenses. The module takes back what Form 8815 took off Schedule 1 line 11, as the engine does. A joint return with two educators, $300 each, and $1,000 of excluded bond interest: income $138,400 and an allowance of $5,800. With line 11 as filed it would be $139,000 and $5,500.
- **IRA distributions, `469-I3E-IRA-DISTRIBUTIONS`:** line 4b stays as filed. [Pub. 590-B](https://www.irs.gov/publications/p590b), Worksheet 1-1, counts each contribution of the year as basis, but only to find the income of § 219(g)(3)(A), before the deduction is known. § 469(i)(3)(E)(iii) puts back an amount that is known, "the amounts allowable as a deduction", and basis is what the return designates (§ 408(o)(2)(C)). The Form 8582 [instructions](https://www.irs.gov/instructions/i8582), line 6, take "all the amounts used to figure adjusted gross income" and leave out only the deductible contributions. Example: $10,000 paid out of an IRA with $4,000 of basis and $20,000 left, and $7,000 contributed and deducted. Line 4b is $8,667 and the income $126,667, in the module and in the engine. By the worksheet they would be $6,333 and $124,333.

### `469-I1-ATTRIBUTABLE`: the rentals' part of the loss

- § 469(i)(1) covers the part of the passive activity loss "attributable to" the rentals with active participation. It does not say how to find that part when another activity has a loss too.
- **Followed:** the net loss of the rentals, up to the whole passive activity loss, as Form 8582 lines 1d, 3 and 4 do. **Not followed:** a ratable share.
- **Published evidence:** the conference report on the Tax Reform Act of 1986, [H.R. Rep. 99-841, volume II, page II-141](https://www.finance.senate.gov/imo/media/doc/Confrpt99-8412.pdf): "The $25,000 allowance is applied by first netting income and loss from all of the taxpayer's rental real estate activities in which he actively participates. If there is a net loss for the year from such activities, net passive income (if any) from other activities is then applied against it, in determining the amount eligible for the $25,000 allowance." Its example is in the sweep.
- **Dollars:** a rental loss of $10,000, another passive loss of $10,000 and other passive income of $10,000. Followed: an allowance of $10,000. Not followed: $5,000.

### `469-J4-LOSS-FROM-AN-ACTIVITY`: shares between activities

- **Followed:** [26 CFR § 1.469-1T(f)(2)(i)(B)](https://www.law.cornell.edu/cfr/text/26/1.469-1T): the loss from an activity is its deductions less its income. **Not followed:** Form 8582 Part VII, which takes the loss of Part V alone for a loss carried from a year without active participation, while this year's income of the same rental is in Part IV. The engine follows the form.
- **Dollars:** a rental with income of $9,000 and $10,000 carried, next to a rental with a loss of $9,000. They share $5,000. Followed: $500 and $4,500. Not followed: $2,632 and $2,368. The total is the same, so only the amounts that each rental carries differ.

### `469-J4-WITHIN-ACTIVITY`: shares between two forms of one activity

- **Followed:** [26 CFR § 1.469-1T(f)(2)(ii)(A)](https://www.law.cornell.edu/cfr/text/26/1.469-1T) decides it: "a ratable portion of each passive activity deduction ... is disallowed", by the amount of the deduction over all deductions of the activity. [26 CFR § 1.163(j)-3(c)(5)(v)](https://www.law.cornell.edu/cfr/text/26/1.163(j)-3) works it out: with income of $500, deductions of $60 and $600 and a loss of $160, $14.55 and $145.45 are disallowed.
- **Not followed:** Form 8582 Part IX, which first takes the income on a form off the losses on that form. Pub. 925 prints the regulation's rule and then says to use Part IX. The engine follows the form. It is a convention of the form, not an error of the engine.
- **Dollars (scenario `mierin`), disallowed:** the condo $6,881 on Schedule E, $397 on Form 4797 line 2 and $212 on line 10, against $6,285, $786 and $419 on the form. The cottage $1,039 on Schedule E and $271 on Form 4797 line 2, against $0 and $1,310. Schedule E line 26 is $2,420 against $785, and Form 4797 line 18b is -$2,420 against -$785. Adjusted gross income is the same.

### `469-G1-SCHEDULE-E-COLUMN`: the released loss of earlier years

This is row 1 of `docs/rule-decisions.md` and of `docs/law-findings.md`. It is about the part of the loss that earlier years disallowed.

- **Followed:** the Schedule E instructions: "Enter on a separate line in column (g) of line 28 your total prior-year unallowed losses not reported on Form 8582". Column (g) is "Passive loss allowed". A person decided this on 2026-11-24, and the engine does it.
- **Not followed:** § 469(g)(1)(A), by which the loss above the net income of the other passive activities "shall be treated as a loss which is not from a passive activity", which is column (i). Example 2 of the Form 8582 instructions enters it there.
- **Why it departs from the standard order:** the statute names no column, and lines 32 and 41 are the same. [26 U.S.C. § 6011(a)](https://www.law.cornell.edu/uscode/text/26/6011) has each person make a return "according to the forms and regulations prescribed by the Secretary", so the instructions of the schedule decide its entries.
- **Dollars:** none.

### `469-G1-THIS-YEARS-LOSS-COLUMN`: the released loss of this year

- **Followed:** § 469(g)(1)(A): the loss is not from a passive activity, so it goes in column (i). Example 2 of the Form 8582 instructions enters this year's $3,330 there. The Schedule E instructions send only the prior-year part to column (g).
- **Not followed:** column (g) for this year's loss, as the engine does. The heading of the column, "Passive loss allowed", is the only text for it.
- **OPEN: for a person,** as a second part of row 1.
- **Dollars:** none. Scenario `bayle`: $6,000 of this year in column (g), and scenario `mahan`: $198.

### `469-J10-HOME-INCOME`: a rented home with a carried loss

- **Followed:** § 469(j)(10): in a year when § 280A(c)(5) applies to the home, "any income, deduction, gain, or loss allocable to such use shall not be taken into account for purposes of this section". [26 CFR § 1.469-2(c)(7)(vii)](https://www.law.cornell.edu/cfr/text/26/1.469-2) takes the income out of passive activity gross income too. So the income does not absorb a loss of earlier years.
- **Not followed:** § 469(f)(1)(A), which sets the carried loss of a former passive activity against the income from the activity. Paragraph (j)(10) is the special rule for the home, and "this section" includes (f)(1). An earlier version of the module followed (f)(1).
- **Reading:** the carried loss itself still counts among the passive losses of the year, so other passive income or the allowance can use it. It arose in a year when § 280A(c)(5) did not apply.
- **Dollars:** $5,000 of income and $3,000 carried. Followed: the $3,000 is carried on. Not followed: it is deducted. The engine gives no amount: it asks for the rental again, and the return stays unfinished.

## Section 1091: wash sales

`IRC_1091_WashSales` records eight conflicts. Four follow a ruling or a procedure of the IRS against the letter of the statute. Three follow the statute. One is open (`1091A-REPLACEMENT-ALREADY-SOLD`). None changes a line of the engine, which takes the disallowed loss as stated. Read for all: § 1091 with its amendments, 26 CFR §§ 1.1091-1 and 1.1091-2 with every example, § 1223(3), Pub. 550, and the 2025 instructions for Schedule D, Form 8949 and Form 1099-B.

### `1091A-SAME-PURCHASE`: shares do not replace themselves

- **Followed:** Rev. Rul. 56-602, [Cumulative Bulletin 1956-2, pages 527 and 528](https://www.govinfo.gov/content/pkg/GOVPUB-T22-e5a7b9df0e427aee17af4db3c5f552fc/pdf/GOVPUB-T22-e5a7b9df0e427aee17af4db3c5f552fc-2.pdf) (page 545 of the file): a loss on part of the shares "purchased in one lot by the taxpayer less than 30 days before the sale will not be disallowed ... merely because the sale is of a part of that lot". Its example: 200 shares are bought and 100 are sold at a loss. The loss is allowed unless the person acquires "additional shares".
- **Not followed:** the letter of § 1091(a), by which the purchase of the sold shares is itself an acquisition in the 30 days before the sale.
- **What the ruling does not cover:** it speaks of one lot, so the module takes two purchases on one day as two lots. When one order is filled in parts, the person states one `purchase`.
- **Dollars:** 100 shares bought for $10,000 and sold 14 days later for $7,000, with no other purchase. Followed: a loss of $3,000. Not followed: $0.

### `1091A-IRA-PURCHASE` and `1091D-IRA-BASIS`: the IRA buys the stock

- **Followed:** [Rev. Rul. 2008-5](https://www.irs.gov/irb/2008-03_IRB): "The loss on the Sale of stock is disallowed under § 1091. A's basis in the individual retirement account or Roth IRA is not increased by virtue of § 1091(d)."
- **Not followed:** the letter of § 1091(a), "the taxpayer has acquired", and of § 1091(d), which has no exception for the basis.
- **Dollars (the ruling's example):** a loss of $400 is disallowed, and the basis in the account stays $600. The $400 is never deducted.

### `1091A-MONEY-MARKET-FUND`: a redemption at a loss

- **Followed:** [Rev. Proc. 2023-35](https://www.irs.gov/pub/irs-drop/rp-23-35.pdf), section 4: "the IRS will not treat the redemption as part of a wash sale". Section 3 covers every money market fund.
- **Not followed:** § 1091(a), which has no exception.
- The 2025 Schedule D instructions still say "a floating-NAV (net asset value) money market fund". That is the scope of [Rev. Proc. 2014-45](https://www.irs.gov/pub/irs-drop/rp-14-45.pdf), which the 2023 procedure superseded.

### `1091A-SPOUSE-PURCHASE`: the spouse buys the stock

- **Followed:** § 1091(a) and 26 CFR § 1.1091-1(a): "the taxpayer has acquired".
- **Published evidence:** [*Gummey v. Commissioner*, 26 B.T.A. 894 (1932)](https://cetient.com/case/4492755/gummey-v-commissioner), on the wash sale rule of 1928: "In computing the tax due under a single joint return filed by husband and wife, each should be treated as an individual taxpayer in applying the provisions of section 118".
- **Commentary:** [an article by KPMG authors, Journal of Taxation of Financial Products, 2022](https://golf.kpmg.us/kpmg-us/content/dam/kpmg/pdf/2022/wash-sale-transactions-current-law-and-proposals-jotfp-aug-2022.pdf), says that the courts read "taxpayer" without related parties. Its note 9 cites the same case, misspelled as "Grummey": "a husband and wife are not the same taxpayer for federal tax purposes, even if they file a joint return". The [report of the New York State Bar Association Tax Section](https://nysba.org/wp-content/uploads/2022/01/1456-Report-on-Proposed-Wash-Sale-Rules.pdf) (No. 1456) says that "there is no related party wash sale rule under current law". Of the opinions named here, only *Gummey* was opened.
- **The other way, on the facts:** note 10 of the article cites *Brochon*, 30 B.T.A. 404 (1934), and *Morse*, 34 B.T.A. 943 (1936). The husband bought through his own account, or the wife's account was in substance his. The loss was disallowed because one taxpayer did both. The module takes such a purchase as the taxpayer's own (an input).
- **Community property:** each spouse owns half of a purchase made with community funds, which matters in California. [The Tax Adviser](https://www.thetaxadviser.com/issues/2012/mar/casestudy-mar2012/) says of an in-law's purchase in such a state that it "may be effective for only half of the loss". The module takes half of the shares for each spouse (an input). In the example below the loss is then $1,000.
- **Not followed:** Pub. 550: "If you sell stock and your spouse or a corporation you control buys substantially identical stock, you also have a wash sale."
- **OPEN: for a person.** The IRS prints its position every year. A planned purchase by a spouse can also lose the loss under § 267 (*McWilliams v. Commissioner*, 331 U.S. 694).
- **Dollars:** stock bought for $10,000 and sold for $8,000, and the spouse buys the same number of shares the next day. Followed: a loss of $2,000. Not followed: $0, and $2,000 more basis for the spouse.

### `1091A-TRADER`: a trader who is not a dealer

- **Followed:** § 1091(a): only a dealer, in the ordinary course of that business, is exempt. **Not followed:** 26 CFR § 1.1091-1(a)(1), which exempts any sale "in connection with the taxpayer's trade or business" of a person who is not a corporation.
- The regulation is older than the statute's text. [Pub. L. 98-369, § 106(b)](https://www.law.cornell.edu/uscode/text/26/1091) (see "Amendments, 1984") replaced the sentence for sales after December 31, 1984.

### `1091A-REPLACEMENT-ALREADY-SOLD`: a replacement that is not held any more

**OPEN: for a person.** No ruling was found that decides it. The check accepts a return that follows any one of the three readings for all its sales, so it does not prove such a return right or wrong. A violation shows the amounts of the first reading.

1. **The purpose in Rev. Rul. 56-602:** Congress wanted to stop a loss taken "while giving up his position in a security for only a few days or not at all". Only shares held after the day of the loss sale count (`HeldAfterThatDay`, the recorded choice).
2. **The letter of § 1091(a):** the taxpayer "has acquired" the shares, held or not (`AcquiredIsEnough`).
3. **The order of 26 CFR § 1.1091-1(b):** the sales of one day come one after the other, and only shares still held at that moment count (`HeldInOrderOfSales`).

| Two lots of 100 shares | Reading 1 | Reading 2 | Reading 3 |
| --- | --- | --- | --- |
| Bought May 1 ($1,000) and May 10 ($900), both sold on May 20 for $800 each | -$200 and -$100 | -$300 and $0 | $0 and -$300 |
| Bought December 10 ($1,000), sold January 5 ($800); and bought December 20 ($900), sold December 30 ($850) | -$250 in January, $0 in December | $0 in January, -$250 in December | the same as reading 1 |

**Why not the letter.** The letter was the recorded choice before. It contradicts itself in both rows, because the two lots replace each other. In the second row the December sale has a loss of $50, which goes into the basis of the January lot. The January loss is then $250, and it goes into the basis of the December lot. That raises the December loss to $300, in a year that is closed, and $250 of it is deducted. But by the same letter the December lot was replaced, so "no deduction shall be allowed" for any of it. To disallow all $300 raises the January loss again, and so on: no amounts satisfy § 1091(a) and (d) together. Under reading 1 this cannot happen: the whole loss of a replaced share is always disallowed (lemma `WholeLossIsDisallowed`).

The total is the same in all three (lemma `LossIsOnlyPostponed`). The tax can differ when the sales have a different term or fall in different years, as in the second row.

[Fairmark](https://fairmark.com/investment-taxation/capital-gain/wash/wash-sales-and-replacement-stock/) argues for less than all three: shares bought earlier than the ones sold should never count. The page says that an IRS ruling on shares bought on margin counts them when they are still held. It names no number.

### `8949-LINE-2-CENTS`: cents in the totals

- **Followed:** each column adds the cents and rounds the total once. [26 U.S.C. § 6102(c)](https://www.law.cornell.edu/uscode/text/26/6102) keeps the cents of "items which must be taken into account in making the computations". [26 CFR § 301.6102-1(c)](https://www.law.cornell.edu/cfr/text/26/301.6102-1) gives this case: "each item of receipt must be taken into account at its exact amount, including cents, in computing the amount of total receipts". The 2025 Schedule D instructions say "include cents when adding the amounts and round off only the total".
- **Not followed:** the letter of Form 8949, line 2: "Add the amounts in columns (d), (e), (g), and (h)". The rows print whole dollars.
- **What follows from it:** column (h) of line 2 is (d) less (e) plus (g) of the totals, as the Form 8949 instructions for line 2 ask. The engine does the same (its decision 8949-3).
- **Dollars:** two sales for $10.40 each print $10 and $10. Followed: a total of $21. Not followed: $20.

### What a row of Form 8949 can show

- One row can hold several lots: "you may report the sale on one row and enter 'VARIOUS' in column (b)" (Form 8949 instructions, column (b)). A lot with a loss of $500, all disallowed, and a lot with a gain of $1,500 give proceeds of $25,000, a basis of $24,000, $500 with code W, and a gain of $1,500. This is a right return.
- So a code W amount above the loss of its row is not an error by itself. It is a question for the intake: which lot has the loss? The engine takes the amount as given.
- Only the sign is tested, on a row with no other code: "enter the amount of the nondeductible loss as a positive number".

## Section 1031: like-kind exchanges

`IRC_1031_LikeKindExchange` records ten conflicts. Three depart from the standard order (`1031-EXCHANGE-EXPENSES-OFFSET`, `1031-LIABILITY-NETTING`, `1031-SEVERAL-PROPERTIES-NETTING`) and rest on the evidence below. Read for all: § 1031, §§ 1245(a), (b)(4), (d) and 1250(d)(4), (h), 26 CFR §§ 1.1031(a)-1 to 1.1031(k)-1 with the examples that decide a dollar, §§ 1.1245-1, 1.1245-4, 1.1245-5 and 1.1250-3(d), the 2025 Form 8824 with its instructions, and Pub. 544.

### `1031-RECAPTURE-BOOT-CAP`: recapture above the money received

- **Followed:** §§ 1245(b)(4) and 1250(d)(4)(A), which set limits above the money received. §§ 1245(d) and 1250(h) say that they apply "notwithstanding any other provision of this subtitle". **Not followed:** the limit of § 1031(b) alone. The form and the engine agree with the statute.
- **Example of the regulation:** [26 CFR § 1.1245-5(a)(2)](https://www.law.cornell.edu/cfr/text/26/1.1245-5): Jones receives no money and recognizes $2,500 under § 1245(a)(1).
- **Case:** *Gerhardt v. Commissioner*, 160 T.C. No. 9 (2023): § 1245 taxed the gain on hog buildings and equipment that were exchanged for property without § 1245 parts, although § 1031 was met. The opinion was not opened. Read: [Boutin Jones](https://boutinjones.com/hog-buildings-are-like-kind-to-cape-property-yes-but-the-strange-nexus-of-section-1031-and-section-1245/), which reports the holding.

### `1031-EXCHANGE-EXPENSES-OFFSET`: a broker's commission

- § 1031(b) limits the gain to "the sum of such money". It does not name expenses.
- **Followed:** expenses come off the money first, and the rest goes to basis. **Not followed:** the money counts in full.
- **Published evidence:** [Pub. 544](https://www.irs.gov/publications/p544), "Exchange expenses": "subtract the expenses from the cash or FMV of the non-like-kind property". Its example has $10,000 of cash, $5,000 of expenses and a recognized gain of $5,000, not $10,000. The IRS ruled so in Rev. Rul. 72-456, 1972-2 C.B. 468. Its own text was not found online; a [practitioner's guide](https://www.ipx1031.com/resources/quartaro/reference-book.pdf) states it: commissions "are offset against cash received in computing gain and are added to the basis of the Replacement Property".

### `1031-LIABILITY-NETTING`: mortgages on both sides

- **Not followed:** § 1031(d), last sentence, read alone: a liability that the other party assumes is "money received by the taxpayer", with no offset.
- **Followed:** [26 CFR § 1.1031(b)-1(c)](https://www.law.cornell.edu/cfr/text/26/1.1031(b)-1) and [§ 1.1031(d)-2](https://www.law.cornell.edu/cfr/text/26/1.1031(d)-2), Example 2: liabilities assumed, cash paid and other property given offset it. Cash received is not offset. The form and the engine do the same.
- **Dollars (D in Example 2):** a mortgage of $80,000 given up, one of $150,000 taken over, and $40,000 of cash. Followed: $40,000 recognized. Not followed: $120,000.

### `1031-SEVERAL-PROPERTIES-NETTING`: more than one property on a side

- **Not followed:** § 1031(b), read alone: all the money and other property received.
- **Followed:** [26 CFR § 1.1031(j)-1](https://www.law.cornell.edu/cfr/text/26/1.1031(j)-1): the gain is limited to the shortfall in like-kind value, so money and other property given offset what is received. Since 2018 only real property qualifies, so an exchange has one group, unless land in the United States and land abroad are both given and received.
- **Dollars (U in Example 5):** U gives two properties and a grader, and receives one property and a railroad car worth $1,000. Followed: $0 on the land. By lines 15 to 20 of the form: $1,000. The form's instructions send such an exchange to an attached statement.
- The engine's fact holds one property on each side, so it cannot describe this exchange. The results differ only when money or other property goes both ways (`Lemma_NettingMattersOnlyBothWays`).

### `1031-HOME-EXCLUSION-GAIN-LEFT`: a former home, and money above the gain

- **Followed:** § 121(a): the excluded gain is not income, so § 1031(b) can recognize only the rest. [Rev. Proc. 2005-14](https://bradfordtaxinstitute.com/Endnotes/Rev_Proc_2005-14.pdf), section 4.02(1): "Section 121 must be applied to gain realized before applying § 1031".
- **Not followed:** the Form 8824 instructions, "Property Used as Home", step 2: the smaller of line 15 less the exclusion, or line 19 in full. The engine follows them.
- **Dollars:** basis $200,000, land worth $180,000 and $300,000 of cash received, $250,000 excluded. The gain is $280,000, so $30,000 is left. Followed: $30,000 taxed. Not followed: $50,000, and a basis $20,000 above the value of the land. The six examples of the revenue procedure do not reach this case.

### `1031-1245-PARTS-OWN-LIMIT`: recapture on the § 1245 parts

- **Followed:** § 1245(a)(1) and [26 CFR § 1.1245-1(a)(1), (a)(5)](https://www.law.cornell.edu/cfr/text/26/1.1245-1): the gain is figured for the § 1245 property alone, on its share of the amount realized. [26 CFR § 1.1245-4(d)(4)](https://www.law.cornell.edu/cfr/text/26/1.1245-4): the § 1245 property given up is replaced first by the § 1245 property received. Its example (Smith) is a theorem of the module.
- **Not followed:** Form 8824 line 21, which takes the gain of the whole exchange and all the property received that is not § 1245 property. The engine follows it (decision A4). Pub. 544 does too: its second example does not say what the § 1245 parts were worth.
- **Dollars:** a building with § 1245 parts worth $55,000 ($35,000 of depreciation) for one with parts of the same value, and no money. Followed: nothing recognized. Not followed: $35,000 of ordinary income.
- **Published commentary agrees:** the [Journal of Accountancy, August 2005](https://www.journalofaccountancy.com/issues/2005/aug/thebestofbothworlds/): Joan Brown gives $1 million of § 1245 property with $430,000 of depreciation, receives $700,000 of it, and recaptures $300,000, "the difference". By line 21 she recaptures $430,000. [The Tax Adviser, February 2021](https://www.thetaxadviser.com/newsletters/2021/feb/final-sec-1031-regulations-cost-segregation-studies/): the taxpayer avoids recapture "because there is at least an equal amount ($80,000) of five-year components in the replacement property".
- **Money counts as property acquired.** The table in 26 CFR § 1.1250-3(d)(6)(iv), to which § 1.1245-4(d)(7) sends, lists cash under "Acquired".
- **A loss on the whole, a gain on the parts:** basis $300,000, value $220,000, parts worth $55,000 with $35,000 of depreciation and no basis left. Followed: $35,000 of ordinary income, "determined separately for each item of section 1245 property" (§ 1.1245-1(a)(1)). Not followed: $0, because line 21 stops at line 19.
- **Not decided:** scenarios `dobraine` and `kwamesa`. The engine does not ask what the bins were worth. Its $18,000 is right from $68,951 up, and line 21 is $0 up to $50,699. This is a question for the intake.

### `1031-1245-BASIS-RESIDUE`: the basis of § 1245 property and other property

- **Followed:** [26 CFR § 1.1245-5(a)(2)](https://www.law.cornell.edu/cfr/text/26/1.1245-5): the property received that is not § 1245 property takes "the fair market value thereof, and the residue" goes to the § 1245 property. **Not followed:** the Form 8824 instructions, lines 25a to 25c, by fair market value. The engine follows them.
- **Dollars (Jones, with a basis of $4,000 and $8,500 of depreciation):** $3,500 recognized and a basis of $7,500. Followed: $3,500 and $4,000. Not followed: $2,100 and $5,400. No tax this year.
- **Scope:** the example gives § 1245 property alone. When other property is given up too, no text says how the residue is found, and the module shares by value. The other property never takes more than the whole basis.

### `1031-F4-EXCEPTIONS`: a related person sold property into the exchange, and an exception applies

- **Followed:** § 1031(f)(2) lists the exceptions "for purposes of paragraph (1)(C)", so a death or an involuntary conversion does not lift § 1031(f)(4). A showing that tax avoidance was not a principal purpose does: paragraph (4) asks whether the exchange was "structured to avoid the purposes of this subsection".
- **Not followed:** the Form 8824 instructions, line 7, and the note on the form, which accept each exception of line 11. The engine follows them.
- **OPEN: for a person.** The engine's fact says that the related person sold the property into the exchange. It does not say that the exchange was structured to avoid the subsection, and an estate may sell for other reasons. No commentary was found.
- **Dollars:** a gain of $120,000, and a sister's estate sold the land into the exchange. Followed: $120,000. Not followed: $0.

### Two facts that the engine does not ask

These are not conflicts between texts. Each example has a gain of $120,000. The law taxes it, and the engine taxes $0.

- **The new property came before the transfer.** 26 CFR § 1.1031(k)-1(a): the taxpayer transfers property "and subsequently receives" the other. [Pub. 544](https://www.irs.gov/publications/p544): the rules "do not generally apply" when the new property comes first, except through a titleholder under Rev. Proc. 2000-37, for 180 days at most. The module takes the arrangement as a fact.
- **Land outside the United States.** § 1031(h). The engine prints the description, which names the country, and no rule reads it.

### `1031-1250-BASIS-SPLIT`: the building's share of the basis

- **Followed:** § 1250(d)(4)(D), last sentence, and [26 CFR § 1.1250-3(d)(4) with (d)(2)(iii)](https://www.law.cornell.edu/cfr/text/26/1.1250-3): the building counts for its value less the recapture put off. **Not followed:** the Form 8824 instructions, lines 25a to 25c, "proportionate to their FMVs". The engine follows them.
- **Dollars (Finley in the instructions):** $5,000 is put off. Followed: line 25a $130,233 and line 25b $44,767. Not followed: $131,250 and $43,750. No tax this year. The 2026 [instructions](https://www.irs.gov/pub/irs-prior/i8824--2026.pdf) print the same example, and no text was found that explains it.

### `1031-F1-EXCLUDED-GAIN`: a related person sells after the exchange of a former home

- **Followed:** § 1031(f)(1) ends the "nonrecognition of gain or loss under this section". A gain that § 121 excluded was not put off under § 1031. **Not followed:** the Form 8824 instructions, line 7, "Report the deferred gain or (loss) from line 24": line 24 still holds the excluded gain. The engine follows them.
- **Dollars (Example 1 of the revenue procedure, with a sale by a sister):** gain $280,000, $250,000 excluded. Followed: $30,000. Not followed: $280,000.

## Sections 1291 to 1298: passive foreign investment companies

`IRC_1291_1296_PFIC` records five conflicts. Four follow the standard order. `1296J1B-ELECTION-YEAR` departs from it, and changes no tax. Read for all: §§ 1291 to 1298, 6621 and 6622, the final regulations with their examples (26 CFR §§ 1.1291-1, -9, -10, 1.1293-1, 1.1294-1T, 1.1295-1, 1.1296-1, 1.1297-3, 1.1298-1, 1.1298-3, 301.6621-1, 301.6622-1), and the 2025 Form 8621 with its instructions.

**The proposed regulations of 1992 are not law.** The main rules for § 1291 (sections 1.1291-1 to -8 of [57 Fed. Reg. 11024, April 1, 1992](https://www.govinfo.gov/content/pkg/FR-1992-04-01/pdf/FR-1992-04-01.pdf)) were for the most part never made final. This section quotes them only to show how the Treasury read the statute then.

Two earlier records are gone. They were not conflicts:

- `8621-1291C3-INTEREST-BASE`: § 1291(g)(1)(C)(ii) itself reduces the increase in tax by the foreign tax, so the interest runs on the net increase. The form says the same.
- `8621-1296J-FIRST-YEAR-MTM`: § 1296(j)(1) is an exception that the statute writes for its own subsection (a). The regulation and the instructions say the same.

The earlier `8621-1291B2-AVG-DIVISOR` is part of `1291B3C-SHORT-YEAR` now: line 15c prints "3.0", and its instructions divide by the number of years when there are fewer. `8621-WHOLE-DOLLAR-LINES` replaces `8621-1291B2-125PCT-ROUNDING`, and its choice is the other one, as in `36B-B2-WHOLE-DOLLARS`.

**Not a conflict: distributions after a purging election in the same year.** § 1291(b)(2)(A)(i) counts "the amount of the distributions in respect of the stock received by the taxpayer during the taxable year". Section 1291(d)(1) says that "this section shall not apply with respect to any distribution" of a company that was a QEF in each PFIC year, and the purge starts the holding period again ([26 CFR § 1.1291-10(g)](https://www.law.cornell.edu/cfr/text/26/1.1291-10)). So a distribution after the purge is not in the total. Example: a limit of $5,000, $10,000 received on March 31, a deemed sale on July 1, and $10,000 received on September 30, 2025. The excess is $5,000. The engine counts both distributions, with an excess of $15,000.

### `1291B3C-SHORT-YEAR`: distributions of a part year

- **The texts:** § 1291(b)(3) opens with "Under regulations prescribed by the Secretary". Its subparagraph (C) says that "if the taxpayer does not hold the stock during the entire taxable year, distributions received during such year shall be annualized".
- **Followed:** no adjustment. No regulation is final, so no text says how to annualize. The [Form 8621 instructions](https://www.irs.gov/instructions/i8621), line 15c, divide by the number of tax years of the holding period, a part year included. They name § 1291(b)(3) "for adjustments" and give no method.
- **Not followed:** to extrapolate the distributions of a part year to a whole year.
- **What the Treasury proposed (not law):** 57 Fed. Reg. at 11027 calls extrapolation a method that was "rejected because they tended to produce distorted results". Section 1.1291-2(d)(1) would let the holder count what the fund paid in the whole year of purchase, "No other annualization rule will apply", so none for the year of a sale. A holder can state that amount on line 15b, here and in the engine.
- **OPEN:** whether subparagraph (C) binds without a regulation. No ruling or case on this paragraph was found.
- **Dollars:** stock bought on December 31, 2021, a yearly average of $4,000, $5,000 received on March 31 and all sold on June 30, 2025. Followed: no excess distribution. Not followed: a limit of $2,479, an excess of $2,521, and $862 of tax plus $137 of interest on it.

### `8621-WHOLE-DOLLAR-LINES`: cents between the lines

- **Followed:** whole dollars on each line, and the next line from the printed one. [26 CFR § 301.6102-1(a)](https://www.law.cornell.edu/cfr/text/26/301.6102-1) rounds an amount on a form as its instructions say, under [26 U.S.C. § 6102(a)](https://www.law.cornell.edu/uscode/text/26/6102). Those of Form 8621 say to "round off all amounts" or to use cents for all. The shares of each day and year are on a separate statement, and keep their cents.
- **Not followed:** § 6102(c), by which subsection (a) does not apply "to items which must be taken into account in making the computations".
- **Contrary text:** paragraph (c) of the same regulation says it too: paragraph (a) does "not apply to items which must be taken into account in making the computations necessary to determine such amounts". The form prints each line and figures the next one from it, so each is an amount to report. A holder may use cents on the whole form under § 6102(b).
- **Dollars:** an average of $450 and $3,000 received. Followed: a limit of $563 and an excess of $2,437. Not followed: $562.50 and $2,438.

### `1296J1B-ELECTION-YEAR`: is the election year a year that must be a QEF year

- **Followed:** [26 CFR § 1.1296-1(i)(1)](https://www.law.cornell.edu/cfr/text/26/1.1296-1): § 1291 takes the first year of the election "if such foreign corporation was a PFIC for any taxable year, prior to such first taxable year, during the United States person's holding period". Example 1 of paragraph (c)(7) has stock bought in 1990 of a company that is a PFIC from 2005. The election for 2005 gives $200 of gain under § 1296, not under § 1291.
- **Not followed:** § 1296(j)(1)(B), word for word. It asks for a QEF in each PFIC year that includes a part of the holding period. The election year is such a year, and marked stock is never a QEF then (26 CFR § 1.1295-1(i)(3)).
- **Why it departs from the standard order:** the regulation is final, it says when the statute's rule starts, and its example decides this case.
- **Dollars:** none in total. With no earlier PFIC year, § 1291(a)(1)(B) makes the whole gain ordinary income of the year, as § 1296(c)(1)(A) does. Only the lines of the form differ (10c, or 15f and 16b).

### `1296J1B-EACH-PFIC-YEAR`: a QEF election that came late

- **Followed:** § 1296(j)(1)(B) and [26 CFR § 1.1296-1(i)(1)](https://www.law.cornell.edu/cfr/text/26/1.1296-1): a QEF in each PFIC year of the holding period.
- **Not followed:** the Form 8621 instructions, Election C, which name § 1291 only when "no QEF election is in effect". They say "in general", and point to the statute and the regulation. The engine follows the statute.
- **Dollars:** stock bought on December 31, 2021, a QEF from 2023, marked for 2025 with a gain of $20,000. Followed: $4,997 of ordinary income, $5,551 of tax and $885 of interest. Not followed: $20,000 of ordinary income.

### `1291A1B-FISCAL-COMPANY`: a company with a fiscal year

- **Followed:** § 1291(a)(1)(B)(ii): ordinary income for "any period in the taxpayer's holding period before the 1st day of the 1st taxable year of the company ... for which it was a passive foreign investment company". The proposed definition of a year before the PFIC years, "a taxable year (or portion thereof) of the shareholder", reads it the same way (section 1.1291-1(b)(3), not law).
- **Not followed:** the Form 8621 instructions, which speak of "the shareholder's tax years in its holding period before the foreign corporation qualified as a PFIC". The engine takes whole years of the holder. Its fact states the first PFIC year, and the dates of the company's year for a fiscal company. The sweep takes the day from those dates; the engine only prints them.
- **Dollars:** stock bought on December 31, 2020 and sold on September 30, 2025 with a gain of $20,000. The company's years start on July 1, and its first PFIC year in 2022. Followed: $9,446 of ordinary income, $3,905 of tax and $554 of interest. The engine: $7,359, $4,677 and $746.
