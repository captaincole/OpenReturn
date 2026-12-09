# Schedule J — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-j`
- **Audit date:** 2026-12-02
- **Kept findings:** 1 Class 1 / 1 Class 2 / 7 Class 3 / 1 Class 4 (10 total)
- **Worked examples in the instructions:** 3

## Class 1: the texts agree and the engine does something else or less

**schedule-j-F8** (medium confidence). Base-year QDCG shortcut for line 2b fails to guard Form 4952 line 4g elections.

- Text, `irs-1040sj-inst-2025::sec::line-12::b01`: "If your elected farm income includes net capital gain, you must use the 2023 Schedule D Tax Worksheet to figure the tax on the amount on line 11."
- Text, `irs-1040sj-inst-2025::sec::line-12::b01`: "When completing the Schedule D Tax Worksheet, you must allocate 1/3 of the amount on Schedule J, line 2b, (and 1/3 of the amount on line 2c, if any) to 2023."
- Text, `irs-1040sj-inst-2025::sec::2023-qualified-dividends-and-capital-gain-tax-worksheet-line-12::b01`: "Use this worksheet only if both of the following apply. • Your elected farm income on your 2025 Schedule J, line 2a, doesn't include any net capital gain. • You (a) entered qualified dividends on your 2023 Form 1040, 1040-SR, or 1040-NR, line 3a; (b) entered capital gain distributions"
- Text, `irs-1040sj-inst-2025::sec::line-16::b01`: "If your elected farm income includes net capital gain, you must use the 2024 Schedule D Tax Worksheet to figure the tax on the amount on line 15."
- Text, `usc-26-2025::sec::s1::h-2`: "(2) Net capital gain taken into account as investment income.—For purposes of this subsection, the net capital gain for any taxable year shall be reduced (but not below zero) by the amount which the taxpayer takes into account as investment income under section 163(d)(4)(B)(iii)."
- Engine: In baseYearTax.ts:81-84, the engine guards the 2022–2024 Schedule D Tax Worksheet as unsupported only when share.unrecapturedSection1250Gain > 0 or fact.usedScheduleDTaxWorksheet === true (defined in farmIncomeAveraging.ts:124-128 solely for 28% rate gain or unrecaptured section 1250 gain). Otherwise, even when line 2b > 0 and fact.investmentIncomeElection (Form 4952 line 4g) > 0, it runs the base-year QDCG calculation with preferential = ownPreferentialIncome(base) + share.netCapitalGain, where ownPreferentialIncome floors (qualifiedDividends + capitalGain - investmentIncomeElection) at 0 before adding share.netCapitalGain and does not model Form 4952 line 4e. Because the floor occurs before adding share.netCapitalGain (and qualified dividends and net capital gain are pooled), any Form 4952 line 4g exceeding the base year's own qualified dividends + net capital gain fails to reduce the allocated line 2b share on Schedule D Tax Worksheet line 9, and cases where capitalGain < Form 4952 line 4e while qualifiedDividends > 0 diverge from Schedule D Tax Worksheet lines 3–10.
- Effect: For a 2023 Single filer with Schedule J line 11 = $120,000 (24% ordinary / 15% capital gain bracket), 2023 qualified dividends $0, 2023 Schedule D net capital gain $0 (e.g., $5,000 investment LTCG on Form 4952 line 4e offset by $5,000 non-investment STCL), 2023 Form 4952 line 4g = $5,000, and 2025 Schedule J line 2b = $30,000 ($10,000 allocated to 2023, line 2c = $0): the engine computes ownPreferentialIncome = $0 and preferential = $10,000, yielding line 12 tax of $21,300 ($19,800 ordinary on $110,000 + $1,500 at 15%), whereas the 2023 Schedule D Tax Worksheet (line 7 = $10,000, line 8 = $5,000, line 9 = $5,000) yields $21,750 ($21,000 ordinary on $115,000 + $750 at 15%), understating line 12 and line 23 by $450.
- Who meets this: rare: requires a farm income averaging election with line 2b net capital gain plus a base-year Form 4952 line 4g election where base-year Schedule D net capital gain is below Form 4952 line 4e (all inputs except Form 4952 line 4e are already accepted by the engine without a guard).
- Code: `engine/src/federal/schedule-j/baseYearTax.ts:37`
- Note from the check: Verified in baseYearTax.ts:37-41, 81-84: affects all three base years (lines 8, 12, and 16), not only lines 12 and 16. When line 2b > 0 and base-year Form 4952 line 4g > 0, ownPreferentialIncome pools QD+CG and floors at 0 before adding share.netCapitalGain without modeling Form 4952 line 4e or guarding the required Schedule D Tax Worksheet.

## Class 2: two texts disagree and the engine follows one

**schedule-j-F2** (high confidence). Line 4 removes lines 2b and 2c from 2025 capital gain worksheets, resolving conflict between literal 2025 worksheet instructions and Schedule J base-year allocation.

- Text, `irs-1040sj-inst-2025::sec::line-4::b01`: "Figure the tax on the amount on line 3 using: • The 2025 Tax Table, Tax Computation Worksheet, or Qualified Dividends and Capital Gain Tax Worksheet from the 2025 Instructions for Form 1040 or the 2025 Instructions for Form 1040-NR; • The 2025 Foreign Earned Income Tax Worksheet from the 2025 Instructions for Form 1040; or • The Schedule D Tax Worksheet in the 2025 Instructions for Schedule D. Enter the tax on line 4."
- Text, `irs-1040sd-inst-2025::sec::schedule-d-tax-worksheet::b02`: "7. Enter the smaller of line 15 or line 16 of Schedule D . . . . . . . . . . . . . . . . . . . . . . . . . . . . 7."
- Text, `irs-1040sj-inst-2025::sec::line-8::b01`: "When completing the Schedule D Tax Worksheet, you must allocate 1/3 of the amount on Schedule J, line 2b, (and 1/3 of the amount on line 2c, if any) to 2022."
- Text, `irs-pub-225-2025::sec::elected-farm-income-efi::b02`: "If your EFI includes both ordinary income and capital gains, you must use tax rates from each base year to com- pute tax on an equal portion of each type of in- come."
- Text, `usc-26-2025::sec::s1301::a`: "(1) a tax computed under such section on taxable income reduced by elected farm income"
- Engine: Following IRC § 1301(a)(1), Pub. 225, and Schedule J's base-year allocation on lines 8, 12, and 16 (DECISION in form.ts:74-86), the engine subtracts line 2b from the 2025 QDCG worksheet's net capital gain (and from Schedule D lines 15 and 16 on the 2025 Schedule D Tax Worksheet) and subtracts line 2c from Schedule D line 19, rather than following the literal 2025 Form 1040 QDCG and Schedule D Tax Worksheet instructions that pull unreduced Schedule D lines 15, 16, and 19 without mentioning Schedule J.
- Effect: For a Single 2025 filer with $100,000 taxable income ($60,000 ordinary + $40,000 farm net capital gain) electing line 2a = $30,000 and line 2b = $30,000 (line 3 = $70,000), the engine computes line 4 as $9,620 ($8,120 tax on $60,000 ordinary + $1,500 at 15% on the $10,000 remaining net capital gain), whereas literally using the unreduced $40,000 Schedule D net capital gain on the 2025 QDCG worksheet gives $6,613 ($3,365 on $30,000 + $0 on $18,350 + $3,248 at 15% on $21,650) — $3,007 lower, giving the elected $30,000 capital gain preferential rates twice.
- Who meets this: common
- Code: `engine/src/federal/schedule-j/form.ts:88`
- Note from the check: Verified in form.ts:74-96 and qdcgInputs.ts:53, 94-109 (author DECISION row A93): subtracts lines 2b and 2c from 2025 capital gain worksheets per IRC § 1301(a)(1), Pub. 225, and Schedule J base-year allocation rather than literal unreduced 2025 worksheet instructions.

## Class 3: a text is unclear, in error, or not in the library

**schedule-j-F4** (high confidence). 2025 Schedule J instructions reference obsolete Form 8903 (repealed IRC § 199 DPAD).

- Text, `irs-1040sj-inst-2025::sec::specific-instructions::b03`: "• Form 8903, Domestic Production Activities Deduction, but only to the extent that deduction is attributable to your farming or fishing business; and"
- Text, `usc-26-2025::sec::s199a::g-1-A`: "(g) Deduction for income attributable to domestic production activities of specified agricultural or horticultural cooperatives (1) Allowance of deduction (A) In general.—In the case of a taxpayer which is a specified agricultural or horticultural cooperative"
- Engine: The engine takes electedFarmIncome as a stated input (lines.ts:26) and does not implement Form 8903; IRC § 199 was repealed and only cooperative/patron IRC § 199A(g) exists in the 2025 IRC.
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-j/lines.ts:26`

**schedule-j-F5** (high confidence). 2023 Taxable Income Worksheet example contains a $200 arithmetic error (-$12,400 + $6,000 = -$6,200 instead of -$6,400).

- Text, `irs-1040sj-inst-2025::sec::line-3-2::b02`: "The farmer enters $12,400 as a negative amount on Schedule J, line 9. The farmer enters $6,000 on Schedule J, line 10, and a negative $6,200 on Schedule J, line 11."
- Text, `irs-1040sj-face-2025::sec::face-page-1::b02`: "11 Combine lines 9 and 10. If less than zero, enter as a negative amount"
- Text, `cfr-26-2025::sec::s1.1301-1::d-2-ii`: "If F and F's spouse elected to income average in 2002, and made the adjustments described in paragraph (d)(3) of this section to account for the 2001 election, their 1999 base year taxable income for the 2002 election would be −$150."
- Engine: Following the form face's arithmetic and Treas. Reg. § 1.1301-1(d)(2)(ii) (DECISION in lines.ts:77-83), combinedWithShare computes baseIncome + share (lines.ts:85), entering -$6,400 on line 11 rather than the instructions example's erroneous -$6,200.
- Effect: $0 change in 2025 tax (line 12 is $0 for any negative line 11); $200 lower 2023 base-year taxable income (-$6,400 vs. -$6,200) carried forward if the taxpayer elects Schedule J in 2026.
- Who meets this: rare
- Code: `engine/src/federal/schedule-j/lines.ts:85`

**schedule-j-F6** (high confidence). 2022 Taxable Income Worksheet example mislabels refigured carryover year ('2021 capital loss carryover to 2022') and calls the 2023 NOL carryback a 'carryover'.

- Text, `irs-1040sj-inst-2025::sec::line-3::b02`: "However, when the farmer carried back the 2023 NOL ($9,000 of which was carried to 2022), the farmer refigured the 2021 capital loss carryover to 2022 as $7,000."
- Text, `irs-1040sj-inst-2025::sec::2022-taxable-income-worksheet-line-5::b01`: "2. If there is a loss on your 2022 Schedule D, line 21, add that loss (as a positive amount) and your 2022 capital loss carryover to 2023. Subtract from that sum the amount of the loss on your 2022 Schedule D, line 16, and enter the result"
- Engine: capitalLossNotAllowed (lines.ts:137-142) implements the worksheet's formula using the 2022 capital loss carryover to 2023 (line21Loss + carryover - line16Loss), producing the same numerical results ($3,000 on worksheet line 2 and $0 on Schedule J line 5).
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/schedule-j/lines.ts:137`

**schedule-j-F7** (high confidence). 2022 QDCGTW eligibility bullet erroneously cites '2021 Form 1040-NR, line 3a' instead of '2022 Form 1040-NR, line 3a'.

- Text, `irs-1040sj-inst-2025::sec::2022-qualified-dividends-and-capital-gain-tax-worksheet-line-8::b01`: "Use this worksheet only if both of the following apply. • Your elected farm income on your 2025 Schedule J, line 2a, doesn't include any net capital gain. • You (a) entered qualified dividends on your 2022 Form 1040, line 3a, or 2021 Form 1040-NR, line 3a;"
- Engine: ownPreferentialIncome (baseYearTax.ts:37-41) uses base year 2022's qualified dividends (base.fact.qualifiedDividends) for Form 1040 returns; Form 1040-NR is not modeled.
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-j/baseYearTax.ts:37`

**schedule-j-F9** (high confidence). 2025 Schedule J instructions print an erroneous $32,528.00 base tax (instead of $32,580.00) in 2023 Schedule Y-1.

- Text, `irs-1040sj-inst-2025::sec::line-12::b02`: "Schedule Y-1—Use if your 2023 filing status was Married filing jointly or Qualifying widow(er)."
- Text, `irs-1040sj-inst-2025::sec::line-12::b03`: "$0 $22,000 ........... 10% $0 $0 $15,700 ........... 10% $0 22,000 89,450 $2,200.00 + 12% 22,000 15,700 59,850 $1,570.00 + 12% 15,700 89,450 190,750 10,294.00 + 22% 89,450 59,850 95,350 6,868.00 + 22% 59,850 190,750 364,200 32,528.00 + 24% 190,750 95,350 182,100 14,678.00 + 24% 95,350"
- Text, `irs-1040sj-inst-2025::sec::line-12::b03`: "364,200 462,500 74,208.00 + 32% 364,200 182,100 231,250 35,498.00 + 32% 182,100 462,500 693,750 105,664.00 + 35% 462,500 231,250 578,100 51,226.00 + 35% 231,250 693,750 ............ 186,601.50 + 37% 693,750 578,100 ........... 172,623.50 + 37% 578,100"
- Engine: In earlierYearRates.ts:103 and earlierYearTax.ts:27-37, the engine stores the 2023 MFJ/QSS bracket tops [22000, 89450, 190750, 364200, 462500, 693750] (from Rev. Proc. 2022-38, not in the library) and computes bracket tax cumulatively from the statutory rates (10%–37%). This yields the mathematically correct base tax of $32,580.00 ($10,294.00 + 22% × ($190,750 − $89,450), matching the next row's $74,208.00 = $32,580.00 + 24% × ($364,200 − $190,750)) rather than the $32,528.00 typo printed in the 2025 Schedule J instructions.
- Effect: For a 2023 MFJ or QSS filer with Schedule J line 11 = $200,000 (no preferential income), the engine computes line 12 tax of $34,800 ($32,580 + 24% × $9,250), whereas following the printed 2025 Schedule J instructions table literally produces $34,748 ($32,528 + 24% × $9,250), $52 less.
- Who meets this: common among MFJ/QSS Schedule J filers whose 2023 combined income on line 11 falls between $190,750 and $364,200.
- Code: `engine/src/data/earlierYearRates.ts:103`

**schedule-j-F10** (high confidence). Line 13 worked example in 2025 Schedule J instructions violates post-TCJA IRC section 172 NOL limits.

- Text, `irs-1040sj-inst-2025::sec::line-3-3::b01`: "The taxable income on the farmer's 2024 Form 1040, line 15, would have been a negative $1,000 if the farmer could have entered a negative number on that line. This amount includes an NOL deduction on the farmer's 2024 Schedule 1 (Form 1040), line 8a, of $5,150. The $5,150 is the portion of the 2023"
- Text, `irs-1040sj-inst-2025::sec::line-3-3::b02`: "The NOL deduction for 2024 of $5,150 was reduced to zero because it didn't exceed the farmer's modified taxable income of $7,150. Modified taxable income is figured by adding back the $3,000 net capital loss deduction to taxable income (figured without regard to the NOL deduction) of $4,150."
- Text, `usc-26-2025::sec::s172::a`: "(B) the lesser of— (i) the aggregate amount of net operating losses arising in taxable years beginning after December 31, 2017, carried to such taxable year, or (ii) 80 percent of the excess (if any) of— (I) taxable income computed without regard to the deductions under this section"
- Text, `usc-26-2025::sec::s172::b-2`: "(C) for taxable years beginning after December 31, 2020, be reduced by 20 percent of the excess (if any) described in subsection (a)(2)(B)(ii) for such taxable year."
- Engine: The engine does not compute prior-year Form 1040 NOL limitations or modified taxable income; lines.ts:137-156 and baseYears.ts:84-92 run the 2024 Taxable Income Worksheet arithmetic directly on the taxpayer's stated belowZero inputs (belowZero, scheduleDLine21Loss, capitalLossCarryover, scheduleDLine16Loss, netOperatingLoss). Given the example's stated worksheet inputs, the engine reproduces the worksheet result (line 1 = $1,000, line 2 = $1,000, line 3 = $0, line 4 = $1,000, line 5 = $0 -> line 13 = $0, line 14 = $6,000, line 15 = $6,000), while the instruction example's assumption of a $5,150 2023 NOL deduction against $4,150 pre-NOL 2024 taxable income violates IRC section 172(a)(2)(B) (80% cap = $3,320) and section 172(b)(2)(C) (20% reduction to modified taxable income).
- Effect: no dollars on 2025 Schedule J inside the engine (prior-year taxable income and NOL carryover are stated facts from the 2024 return; the outdated pre-TCJA error is in the instruction text's 2024 background facts).
- Who meets this: rare: affects only taxpayers following the instruction example's outdated pre-TCJA section 172 narrative when determining prior-year NOL absorption outside Schedule J.
- Code: `engine/src/federal/schedule-j/lines.ts:149`

**schedule-j-F11** (high confidence). Lines 19-21 instructions mischaracterize Form 8814 tax as outside IRC section 1 and omit the operative rule.

- Text, `irs-1040sj-inst-2025::sec::lines-19-20-and-21::b01`: "For example, your "tax" line may, in addition to the tax imposed by section 1, include amounts from Form 8814 or 4972; amounts from the recapture of an education credit; or a repayment amount for any excess of advance monthly payments of the health coverage tax credit."
- Text, `irs-1040sj-face-2025::sec::face-page-2::b01`: "* Only include tax reported on this line that is imposed by section 1 of the Internal Revenue Code. See instructions."
- Text, `usc-26-2025::sec::s1::g-7-B`: "(ii) the tax imposed by this section for such year with respect to such parent shall be the amount equal to the sum of— (I) the amount determined under this section after the application of clause (i), plus (II) for each such child, 10 percent of the lesser of"
- Text, `cfr-26-2025::sec::s1.1301-1::f-5`: "In a base year, however, the tax on a minor child's investment income is not affected by a farm income averaging election."
- Engine: Takes the taxpayer's stated sectionOneTax fact (baseYears.ts:84-87), documented in farmIncomeAveraging.ts:108-113 to exclude Form 8814 tax, Form 4972 tax, education credit recapture, and HCTC repayment, following the instructions and Treas. Reg. § 1.1301-1(f)(5).
- Effect: No dollars under the engine's implementation (which aligns with both the instructions and Treas. Reg. § 1.1301-1(f)(5)); however, a literal reading of the form face footnote combined with IRC § 1(g)(7)(B)(ii) without the instructions would include Form 8814's 10% child tax (e.g., $130 for a child with $2,600 of unearned income in 2024) on line 21 while line 16 excludes it, understating Schedule J line 23 by $130.
- Who meets this: Rare: requires a taxpayer electing farm income averaging who also filed Form 8814 in a base year.
- Code: `engine/src/federal/schedule-j/baseYears.ts:84`
- Note from the check: Engine aligns with both instructions and Treas. Reg. § 1.1301-1(f)(5); genuine statutory misstatement in lines-19-20-and-21::b01 characterizing Form 8814 tax as outside IRC § 1 despite § 1(g)(7)(B)(ii) (the missing leading sentence in the corpus block may be a corpus-ingestion artifact).

## Class 4: a possible loophole

**schedule-j-F3** (high confidence). Stated elected farm income (line 2a), farm net capital gain (line 2b), and unrecaptured section 1250 gain (line 2c) are never checked against actual farming or fishing income on the return.

- Text, `irs-1040sj-inst-2025::sec::specific-instructions::b01`: "This includes all income, gains, losses, and deductions attributable to your farming or fishing business. If you conduct both farming and fishing businesses, you must figure your elected farm income by"
- Text, `irs-1040sj-inst-2025::sec::specific-instructions::b03`: "• 2025 Schedule 1 (Form 1040), line 15, deductible part of self-employment tax, but only to the extent that deduction is attributable to your farming or fishing business;"
- Text, `irs-1040sj-inst-2025::sec::line-2b::b01`: "The amount you enter on line 2b can't exceed the smaller of your total net capital gain or the net capital gain attributable to your farming or fishing business."
- Text, `irs-1040sj-inst-2025::sec::line-2c::b01`: "Enter on line 2c the smaller of line 2b or the unrecaptured section 1250 gain attributable to your farming or fishing business, if any."
- Text, `cfr-26-2025::sec::s1.1301-1::e-2-i`: "minus any farm and fishing deductions or losses (including loss carryovers and carrybacks) that are allowed as a deduction in computing the individual's taxable income."
- Engine: line2a (lines.ts:26-28) caps the stated electedFarmIncome only at Form 1040 line 15 (total 2025 taxable income) and floors at 0; it never verifies that the taxpayer has a farming or fishing business or caps line 2a against actual net farming/fishing taxable income from Schedule F, Form 4835, Schedule C, Schedule D, Schedule E Part II, Form 4797, Form 8949, less farm-attributable Schedule 1 line 15 deductible SE tax (all modeled in the engine). Similarly, line2b (lines.ts:38-45) caps only at line 2a and total net capital gain without checking farming/fishing attribution, and line2c (lines.ts:51-54) caps only at line 2b without checking Schedule D line 19 or farming/fishing attribution.
- Effect: A Single 2025 filer with $200,000 taxable income ($20,000 Schedule F net farm profit less $1,413 deductible SE tax = $18,587 electible farm income, plus $181,413 non-farm W-2 wages) and $10,000 taxable income in each of 2022–2024 owes $38,560 on Schedule J line 23 when properly capped at $18,587; if the stated electedFarmIncome fact is $120,000, the engine accepts it unchecked and computes $28,498 — improperly reducing 2025 tax by $10,062.
- Who meets this: common
- Code: `engine/src/federal/schedule-j/lines.ts:26`
- Note from the check: Verified in lines.ts:26-54: lines 2a and 2b flow unchecked to Form 1040 line 16 without verifying farming/fishing income on Schedule F, Form 4835, Schedule C, K-1s, or Form 4797 (line 2c > 0 currently hits the base-year Schedule D Tax Worksheet unsupported guard in baseYearTax.ts:81).

## Candidates the check rejected

- **schedule-j-F1**: Line 4 silently converts unsupported Schedule D lines 18 and 19 (28% rate gain and unrecaptured section 1250 gain) to $0 instead of guarding. Rejected: Exact duplicate of 1040-F44: Schedule J line 4 delegates to the shared taxOnIncome -> scheduleDWorksheet helper at engine/src/federal/1040/qdcgInputs.ts:94, where positiveOrZero coerces unsupported Schedule D lines 18 and 19 to 0 and falls back to QDCG. Fixing 1040-F44 resolves both Form 1040 line 16 and Schedule J line 4 with no distinct Schedule J bug.
