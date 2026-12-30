# Conflict Adjudications

[../../CONFLICTS.md](../../CONFLICTS.md) has the rules: the statute comes first, then the regulations, then the form and its instructions. A choice that departs from that order links published evidence here. Each entry has the id of its record in the code. **OPEN** marks a question for a tax professional.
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

