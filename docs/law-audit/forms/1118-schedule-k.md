# Form 1118-SCHEDULE-K — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `1118-schedule-k`
- **Audit date:** 2026-12-03
- **Kept findings:** 0 Class 1 / 6 Class 2 / 2 Class 3 / 0 Class 4 (8 total)
- **Worked examples in the instructions:** 2

## Class 2: two texts disagree and the engine follows one

**1118-schedule-k-F1** (high confidence). Schedule K instructions name Form 1118 Part II line 11 for the credit limitation, while Form 1118 face and IRC §§ 904(c), 904(k), and 960(c)(1) use line 13.

- Text, `irs-1118-schk-inst-2025::sec::who-must-file::b01`: "Excess limitation. If the corporation's foreign tax credit limitation (Schedule B, Part II, line 11) exceeds its current year foreign taxes available for credit (the sum of Schedule B, Part II, lines 1 through 4), the corporation has excess limitation."
- Text, `irs-1118-schk-inst-2025::sec::line-6::b01`: "(i.e., the amount by which the sum of lines 1 through 4 of Form 1118, Schedule B, Part II, exceeds the amount on Form 1118, Schedule B, Part II, line 11). Also enter the same amount in the "Totals" column (column (xiv))."
- Text, `irs-1118-face-2025::sec::face-part-ii::b02`: "11 Multiply line 9 by line 10 12 Increase in limitation (section 960(c)) 13 Credit limitation (add lines 11 and 12) (see instructions) 14 Separate foreign tax credit (enter the smaller of line 6 or line 13). Enter here and on the appropriate line of Part III"
- Text, `usc-26-2025::sec::s960::c-1-cont`: "the limitation under section 904 for the taxable year in which such distributions or amounts are received shall be increased by the lesser of the amount of such taxes paid, or deemed paid, or accrued with respect to such distributions or amounts or the amount in the excess limitation account as of the beginning of such taxable year."
- Text, `usc-26-2025::sec::s904::k`: "(k) Cross references.—For increase of limitation under subsection (a) for taxes paid with respect to amounts received which were included in the gross income of the taxpayer for a prior taxable year as a United States shareholder with respect to a controlled foreign corporation, see section 960(c)."
- Engine: Follows the 2025 Form 1118 face and IRC §§ 904(c), 904(k), and 960(c)(1) by reading Form 1118, Schedule B, Part II, line 13 (line 11 plus any line 12 section 960(c) limitation increase) as the credit limitation (DECISION 1118-schedule-k-1).
- Effect: With Form 1118 Part II line 11 = $5,000, line 12 (section 960(c) increase) = $1,000 (line 13 = $6,000), current-year taxes = $5,000, and prior carryover on line 3 = $2,000: the engine (line 13) computes $1,000 excess limitation, -$1,000 on line 4, and $1,000 on line 8; following the Schedule K instructions (line 11) gives $0 excess limitation, blank on line 4, and $2,000 on line 8 ($1,000 difference on lines 4 and 8, or on lines 6 and 8 if current-year taxes are $6,000).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-k/figures.ts:142`
- Note from the check: Verified in figures.ts:134-143, lines.ts:142-143, DECISIONS.md (1118-schedule-k-1), and 1118/scheduleB.ts:186-188,204-207: Schedule K instructions (Rev. Dec. 2018, who-must-file::b01 and line-6::b01) name Form 1118, Schedule B, Part II, line 11 for the credit limitation, omitting any section 960(c) limitation increase on line 12, whereas the 2025 Form 1118 face (face-part-ii::b02) and IRC §§ 904(c), 904(k), and 960(c)(1) use line 13 (line 11 plus line 12). Engine follows Form 1118 face and statute by reading line 13.

**1118-schedule-k-F2** (high confidence). Schedule K instructions call for the sum of Form 1118 Part II lines 1 through 4, whereas Form 1118 face and 26 CFR § 1.904-2(c)(1) subtract line 3 reductions.

- Text, `irs-1118-schk-inst-2025::sec::who-must-file::b01`: "Excess foreign taxes. If the corporation's current year foreign taxes available for credit (the sum of Schedule B, Part II, lines 1 through 4) exceed its foreign tax credit limitation (Schedule B, Part II, line 11), the corporation has excess foreign taxes."
- Text, `irs-1118-face-2025::sec::face-part-ii::b01`: "3 Reductions of taxes paid, accrued, or deemed paid (enter total from Schedule G, Part I) 4 Taxes reclassified under high-tax kickout 5 Enter the sum of any carryover of foreign taxes (from Schedule K, line 3, column (xiv), and from Schedule I, Part III, line 3) plus any carrybacks to the current tax year 6 Total foreign taxes (combine lines 1a through 5)"
- Text, `cfr-26-2025::sec::s1.904-2::c-1`: "The term unused foreign tax means, with respect to each separate category for any taxable year, the excess of the amount of creditable foreign tax paid or accrued, or deemed paid under section 902 (as in effect on December 21, 2017) or section 960, in such year, over the applicable foreign tax"
- Engine: Follows Form 1118 face and 26 CFR § 1.904-2(c)(1) by subtracting Schedule B, Part II, line 3 reductions from lines 1a, 1b, 2, and 4 rather than adding positive line 3 (DECISION 1118-schedule-k-2).
- Effect: With $50,000 on Form 1118 Part II line 1a, $10,000 in Schedule G reductions on line 3, and a $45,000 credit limitation on line 13: the engine computes $40,000 in current-year taxes ($5,000 excess limitation, blank on line 6); literally summing positive line 3 per the Schedule K instructions would yield $60,000 in current-year taxes ($15,000 excess foreign taxes on line 6, a $20,000 swing — twice the reduction — on line 4 or line 6 and line 8).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-k/figures.ts:141`
- Note from the check: Verified in figures.ts:141, DECISIONS.md (1118-schedule-k-2), and 1118/scheduleB.ts:164-170: Schedule K instructions (who-must-file::b01 and line-6::b01) define current-year foreign taxes as 'the sum of Schedule B, Part II, lines 1 through 4', whereas Form 1118 face (face-part-ii::b01) enters Schedule G reductions on line 3 as a positive amount subtracted in line 6 and 26 CFR § 1.904-2(c)(1) excludes disallowed/reduced taxes (a literal sum creates a 2 × line 3 swing on lines 4, 6, and 8). Engine follows Form 1118 face and regulation by subtracting line 3.

**1118-schedule-k-F3** (high confidence). Schedule K instructions omit Schedule I (section 907(f)) carryovers from current-year taxes, while IRC § 907(f)(3)(B) treats them as current-year taxes for section 904(c).

- Text, `irs-1118-schk-inst-2025::sec::who-must-file::b01`: "Excess limitation. If the corporation's foreign tax credit limitation (Schedule B, Part II, line 11) exceeds its current year foreign taxes available for credit (the sum of Schedule B, Part II, lines 1 through 4), the corporation has excess limitation."
- Text, `irs-1118-inst-2025::sec::line-5::b01`: "The amount of foreign income taxes carried forward to the current tax year is the amount from Schedule K (Form 1118), line 3, column (xiv), plus the amount from Schedule I (Form 1118), Part III, line 3."
- Text, `usc-26-2025::sec::s907::f-3`: "(B) For purposes of determining the amount of taxes paid or accrued in any taxable year which may be deemed paid or accrued in a preceding or succeeding taxable year under section 904(c), any tax deemed paid or accrued in such preceding or succeeding taxable year under this subsection shall be considered to be tax paid or accrued in such preceding or succeeding taxable year."
- Engine: Follows the Schedule K instructions: computes excessLimitation from Form 1118, Schedule B, Part II, lines 1a–4 and line 13 only, without subtracting Schedule I (Form 1118), Part III, line 3 (which Form 1118 adds on Part II, line 5), so Schedule K line 4 takes the full excess limitation.
- Effect: With credit limitation (line 13) = $10,000, current-year taxes (lines 1a–4) = $4,000, Schedule I Part III line 3 (section 907(f) carryover) = $3,000, and Schedule K line 3 (section 904(c) carryover) = $5,000: Form 1118 line 14 credits $10,000 of $12,000 total taxes, and the engine absorbs all $5,000 on Schedule K line 4 (-$5,000) leaving $0 on line 8; under IRC § 907(f)(3)(B), the $3,000 section 907(f) carryover reduces excess limitation to $3,000, so Schedule K line 4 is -$3,000 and line 8 carries $2,000 forward ($2,000 lost carryforward on line 8).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-k/lines.ts:142`
- Note from the check: Verified in figures.ts:141-142, lines.ts:142, QUESTIONS.md item 6, 1118/links.ts:104-119, and 1118/copy.ts:56-79: Form 1118 combines Schedule K line 3 col. (xiv) and Schedule I Part III line 3 on Part II line 5, while Schedule K instructions (who-must-file::b01) define excess limitation using only Part II lines 1–4 without subtracting Schedule I Part III line 3, conflicting with IRC § 907(f)(3)(B) which treats § 907(f) carryovers as taxes paid or accrued in the year to which carried for § 904(c) purposes. Engine follows Schedule K instructions (Schedule K takes the full excess limitation on line 4).

**1118-schedule-k-F4** (high confidence). Line 4 form face requires negative numbers while instructions' example enters positive numbers.

- Text, `irs-1118-schk-face-2025::sec::face-page-1::b02`: "4 Foreign tax carryover used in current tax year (enter as a negative number)"
- Text, `irs-1118-schk-inst-2025::sec::line-4-2::b02`: "Corporation A enters $80 on line 4, column (i); $60 on line 4, column (ii); $110 on line 4, column (iii); the $250 subtotal on the line 4, column (vii); the $250 subtotal on line 4, column (viii); and the $250 total on line 4, column (xiv)."
- Engine: Follows the form face by entering positive line 4 carryover utilized as a negative number (asNegative(used)) so that line 8 ('Combine lines 3 through 7') subtracts utilized amounts.
- Effect: In the instructions' example ($250 excess limitation; line 3 balances of $80 in col. (i), $60 in col. (ii), $130 in col. (iii)), the engine enters -$80, -$60, and -$110 (-$250 total) on line 4, leaving $20 on line 8; entering positive $80, $60, and $110 (+$250) per the instructions' example and combining lines 3 through 7 on line 8 would yield $520 on line 8 ($500 overstatement of carryforward; no change to current-year credit).
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-k/lines.ts:113`
- Note from the check: Verified in lines.ts:99,107-116,169-175 against irs-1118-schk-face-2025::sec::face-page-1::b02 and irs-1118-schk-inst-2025::sec::line-4-2::b01-b02: the form face instructs entering line 4 as a negative number so line 8 ('Combine lines 3 through 7') subtracts utilized carryover, whereas the instructions' formula and Corporation A example enter positive numbers ($80, $60, $110, $250) with no line 8 subtraction rule. Engine follows the form face (distinct IRS texts/code parallel to 1116-schedule-b-F5).

**1118-schedule-k-F5** (high confidence). Line 5 form face requires a negative number while instructions direct entering the positive sum of lines 3 and 4.

- Text, `irs-1118-schk-face-2025::sec::face-page-1::b02`: "5 Foreign tax carryover expired unused in current tax year (enter as a negative number)"
- Text, `irs-1118-schk-inst-2025::sec::line-5::b01`: "For the 10th preceding tax year (column (i)), combine lines 3 and 4 and enter the result on line 5, column (i)."
- Engine: Follows the form face by negating the positive unused remainder of column (i) (asNegative(expired), DECISION 1118-schedule-k-3) so that combining lines 3 through 7 on line 8 zeroes out column (i).
- Effect: With line 3, col. (i) = $100 and line 4, col. (i) = -$40, the engine enters -$60 on line 5, col. (i) (leaving $0 in col. (i) on line 8); entering the unnegated combination (+$60) per the instructions would produce +$120 in line 8, cols. (vii), (viii), and (xiv) instead of $0 ($120 overstatement of carryforward; no change to current-year credit).
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-k/lines.ts:164`
- Note from the check: Verified in lines.ts:155,164 and DECISIONS.md (1118-schedule-k-3) against irs-1118-schk-face-2025::sec::face-page-1::b02 and irs-1118-schk-inst-2025::sec::line-5::b01: the instructions direct combining lines 3 and 4 and entering the (positive) result on line 5, column (i), conflicting with the form face ('enter as a negative number') and line 8 ('Combine lines 3 through 7'). Engine follows the form face (distinct IRS texts/code parallel to 1116-schedule-b-F6).

**1118-schedule-k-F6** (high confidence). Line 7 form face requires a negative number while instructions' note and example treat line 7 as positive.

- Text, `irs-1118-schk-face-2025::sec::face-page-2::b01`: "7 Actual or estimated amount of line 6 to be carried back to prior tax year (enter as a negative number)"
- Text, `irs-1118-schk-inst-2025::sec::line-7::b01`: "Note. When this line 7 carryback amount is subtracted from line 6, the difference is the amount of the foreign tax carryover generated in the current tax year which will be carried forward to the subsequent tax year."
- Text, `irs-1118-schk-inst-2025::sec::line-2a::b01`: "Corporation A enters $20 on line 7 as the estimated amount of line 6 to be carried back to the 2017 tax year. Corporation A enters $80 on line 8 as the carryover amount for following years."
- Engine: Follows the form face by entering positive carryback as a negative number (asNegative(carriedBack)) so that line 8 ('Combine lines 3 through 7') equals line 6 minus the carryback.
- Effect: In the line 2a example ($100 on line 6 and $20 carried back to the prior year), the engine enters -$20 on line 7, producing $80 on line 8; entering +$20 per the line 2a example and combining lines 3 through 7 on line 8 would yield $120 instead of $80 ($40 overstatement of carryforward; no change to current-year credit).
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-k/lines.ts:166`
- Note from the check: Verified in lines.ts:159,166 against irs-1118-schk-face-2025::sec::face-page-2::b01 and irs-1118-schk-inst-2025::sec::line-7::b01,line-2a::b01: the form face requires entering line 7 as a negative number so line 8 ('Combine lines 3 through 7') adds lines 6 and 7, whereas the instructions' Line 7 Note states line 7 is 'subtracted from line 6' and the Line 2a example enters positive '$20' on line 7. Engine follows the form face (distinct IRS texts/code parallel to 1116-schedule-b-F7).

## Class 3: a text is unclear, in error, or not in the library

**1118-schedule-k-F7** (high confidence). Schedule K instructions are unclear on mandatory 1-year carryback and prior-year excess limitation net of earlier carryovers.

- Text, `irs-1118-schk-inst-2025::sec::lines-5-through-8::b01`: "the corporation will generate a foreign tax carryover in the current tax year which can be carried back to the prior tax year and/or carried forward to future tax years"
- Text, `irs-1118-schk-inst-2025::sec::line-7::b01`: "Note. In order to carry back amounts to the first preceding tax year, that first preceding tax year must be an excess limitation year (as defined on page 1)."
- Text, `usc-26-2025::sec::s904::c`: "shall be deemed taxes paid or accrued to foreign countries or possessions of the United States in the first preceding taxable year and in any of the first 10 succeeding taxable years, in that order and to the extent not deemed taxes paid or accrued in a prior taxable year,"
- Text, `cfr-26-2025::sec::s1.904-2::c-3-i`: "(B) The portion of any unused foreign tax for a taxable year preceding the excess credit year that is absorbed as taxes deemed paid or accrued in the excess limitation year under paragraphs (a) and (d) of this section."
- Engine: Applies mandatory 1-year carryback up to the stated unused excess limitation of the first preceding tax year (Math.min(excessTaxes, atLeast(0, inputs.priorYearExcessLimitation))), where priorYearExcessLimitation represents excess limitation remaining unused after earlier carryovers, aligning with IRC § 904(c) and 26 CFR § 1.904-2(b), (c)(3)(i)(B).
- Effect: With $100 of current-year excess foreign taxes (line 6) and $40 of unused excess limitation in the 1st preceding year (out of $70 gross excess limitation after $30 of earlier carryovers): the engine enters -$40 on line 7 and $60 on line 8; treating carryback as optional would leave line 7 blank and overstate line 8 carryforward by $40, while using gross prior-year excess limitation ($70) would overstate line 7 carryback by $30 and understate line 8 carryforward by $30.
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-k/lines.ts:159`
- Note from the check: Verified in lines.ts:159, figures.ts:183-188, and facts/kinds/corporateForeignTaxCarryover.ts:48-54 against irs-1118-schk-inst-2025::sec::lines-5-through-8::b01,line-7::b01, usc-26-2025::sec::s904::c, and cfr-26-2025::sec::s1.904-2::b,c-3-i: the instructions ambiguously state the carryover 'can be carried back ... and/or carried forward' and define prior-year excess limitation by cross-referencing page 1's gross definition, whereas IRC § 904(c) and 26 CFR § 1.904-2(b), (c)(3)(i)(B) mandate carrying back first up to prior-year excess limitation net of earlier carryovers absorbed. Engine follows the statute and regulation.

**1118-schedule-k-F8** (high confidence). Schedule K instructions' Additional Information cites repealed Temporary Regulations section 1.904-2T.

- Text, `irs-1118-schk-inst-2025::sec::additional-information::b01`: "For more information, see section 904(c) and Regulations section 1.904-2 and Temporary Regulations section 1.904-2T."
- Engine: Implements final 26 CFR § 1.904-2 (10-year carryforward, 1-year carryback, chronological FIFO absorption, and section 951A/RBT 951A exclusion); Temporary Regulations section 1.904-2T no longer exists in the 2025 CFR.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-k/lines.ts:21`
- Note from the check: Verified in lines.ts:21, irs-1118-schk-inst-2025::sec::additional-information::b01, and 2025 26 CFR (federal.db holds only cfr-26-2025::sec::s1.904-2): the instructions' Additional Information cites repealed Temporary Regulations section 1.904-2T. Engine implements final 26 CFR § 1.904-2; no dollar impact.

## Candidates the check rejected

None.
