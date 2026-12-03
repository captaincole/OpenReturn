# Schedule SE — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-se`
- **Audit date:** 2026-11-27
- **Kept findings:** 3 Class 1 / 2 Class 2 / 1 Class 3 / 1 Class 4 (7 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-se-F1** (high confidence). Line 8a leaves out railroad retirement (tier 1) compensation of a railroad W-2 the engine accepts.

- Text, `irs-1040sse-face-2025::sec::face-part-i::b02`: "Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and railroad retirement (tier 1) compensation. If $176,100 or more, skip lines 8b through 10, and go to line 11"
- Text, `usc-26-2025::sec::s1402::b-cont`: "(B) includes compensation which is subject to the tax imposed by section 3201 or 3211"
- Engine: Adds boxes 3 and 7 of the taxpayer's W-2s only. A comment says 'No fact gives railroad retirement (tier 1) compensation', but the W-2 fact holds box 14 entries, and Schedule 3 line 11 already detects a railroad W-2 by its box 14 labels and reports a gap (schedule-3/excessSocialSecurity.ts:36-58). Schedule SE has no such guard: a railroad W-2 with no box 3 gives line 8a = 0.
- Effect: A railroad employee with $180,000 of tier 1 compensation and a Schedule C profit of $20,000: line 6 is $18,470; line 10 must be $0 and the engine gives $2,290, so line 12 is $2,290 too high and line 13 is $1,145 too high.
- Who meets this: Rare: a railroad employee with a side business or farm. Wrong whenever tier 1 compensation plus net earnings pass what is left of $176,100.
- Code: `engine/src/federal/schedule-se/bindings.ts:96-98; engine/src/federal/schedule-se/resolveInfo.ts:172-189`

**schedule-se-F2** (medium confidence). A spouse's business on a joint return: answering the open must-file question drops the spouse's self-employment tax with no gap.

- Text, `irs-1040sse-inst-2025::sec::joint-returns::b01`: "If both spouses have self-employment income, each must"
- Text, `usc-26-2025::sec::s6017::text`: "shall not be computed on the aggregate income but shall be the sum of the taxes computed under such chapter on the separate self-employment income of each spouse"
- Engine: A spouse-owned business or farm on a joint return leaves the Schedule SE must-file answer open (the guard). The only way to close it is the explicit decision decisions.scope.must_file_schedule_se. With true, the form holds the taxpayer's amounts only; with false, no Schedule SE. In both cases Schedule 2 line 4 is the taxpayer's line 12 or blank, never unsupported, while the spouse's Schedule C profit is on the return. Other forms do report this case as a gap (2441/lines.ts:42, 7206/plans.ts:31); Schedule SE and Schedule 2 line 4 do not.
- Effect: Joint return, the spouse's Schedule C line 31 is $50,000, and the decision is recorded: the spouse's tax is 46,175 x 15.3% = $7,065, and Schedule 2 line 4 leaves it out; Schedule 1 line 15 is $3,533 too low.
- Who meets this: Common return (a joint return where the spouse is self-employed), but only after someone records the explicit decision; until then the return is not ready.
- Code: `engine/src/federal/schedule-se/resolveInfo.ts:40,55-63,75-86; engine/src/federal/schedule-2/bindings.ts:201-202`
- Note from the check: The open question is a guard. The gap is that the only way to close it gives a return with no tax for the spouse and no reported gap.

**schedule-se-F3** (medium confidence). Stale comments say no fact gives partnership earnings; the K-1 fact holds box 14 code A, and Schedule SE answers 'does not file' for a partner.

- Text, `irs-1040sse-face-2025::sec::face-part-i::b01`: "Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box 14, code A (other than farming)"
- Text, `usc-26-2025::sec::s1402::a`: "plus his distributive share (whether or not distributed) of income or loss"
- Engine: Lines 1a and 2 read Schedule F and Schedule C only. The comments 'no fact gives partnership (K-1) earnings' (bindings.ts:87) and 'partnership earnings ... have no facts yet' (resolveInfo.ts:26-28) are stale: the partnership box table reads box 14 code A as self_employment_earnings (passThrough/partnershipBoxes.ts:195). The item has no route, so Schedule E line 41 is unsupported and names it (passThrough/routing.ts:209-215). That is the guard. Schedule SE itself does not show it: with no business or farm its must-file answer is a decided 'no', and with a Schedule C its lines 3 to 13 compute without the K-1 amount.
- Effect: No dollars on a finished return: Schedule E line 41 is a gap, so the return is not complete. On Schedule SE alone, a general partner with $100,000 in box 14 code A and a $10,000 Schedule C shows line 12 of $1,413 where $15,543 is due.
- Who meets this: Common for the target user (a general partner or LLC member with a K-1).
- Code: `engine/src/federal/schedule-se/bindings.ts:87-88; engine/src/federal/schedule-se/resolveInfo.ts:25-31,75-86`
- Note from the check: Guarded on Schedule E line 41; the finding is the stale comment and the must-file answer.

## Class 2: two texts disagree and the engine follows one

**schedule-se-F4** (high confidence). Foreign earned income exclusion: the regulation takes excluded income out of net earnings; the statute and the instructions do not, and the engine follows them.

- Text, `irs-1040sse-inst-2025::sec::u-s-citizens-or-resident-aliens-living-outside::b01`: "Foreign earnings from self-employment can't be reduced by your foreign earned income"
- Text, `usc-26-2025::sec::s1402::a-11`: "the exclusion from gross income provided by section 911(a)(1) shall not apply"
- Text, `cfr-26-2025::sec::s1.1402(a)-2::a-p2`: "Income which is excludable from gross income under any provision of subtitle A of the Internal Revenue Code is not taken into account in determining net earnings from self-employment"
- Engine: Line 2 is Schedule C line 31 with no reduction for Form 2555. This is the statute (section 1402(a)(11)) and the instructions. The regulation is older than the statute.
- Effect: A citizen abroad with $100,000 of Schedule C profit, all excluded on Form 2555: the engine gives line 12 of $14,129 (line 10 $11,451, line 11 $2,678); the regulation as written gives $0.
- Who meets this: Rare: self-employed abroad with Form 2555.
- Code: `engine/src/federal/schedule-se/bindings.ts:87-88`
- Note from the check: The regulation is older than the statute.

**schedule-se-F5** (low confidence). Community income: the regulation gives a business's earnings to the husband; the statute and the instructions give them to the spouse who carries it on, and the engine uses the recorded owner.

- Text, `irs-1040sse-inst-2025::sec::community-income::b01`: "If only one spouse participates in the business, all of the income from"
- Text, `usc-26-2025::sec::s1402::a-5`: "shall be treated as the gross income and deductions of the spouse carrying on such trade or business"
- Text, `cfr-26-2025::sec::s1.1402(a)-8::a`: "all of the gross income, and the deductions attributable to such income, shall be treated as the gross income and deductions of the husband unless the wife exercises substantially all of the management and control"
- Engine: A business or farm belongs to its recorded owner (ownerOf, farmOwnerOf); the engine has no sex or management-and-control input. This matches the statute and the instructions. The regulation is older than the statute's present wording.
- Effect: Community property state, joint return, the wife (the taxpayer) owns a business with $50,000 profit and the husband has W-2 wages above $176,100: the engine gives her line 12 of $7,065; the regulation as written puts the earnings on his Schedule SE, where line 10 is $0 and the tax is $1,339.
- Who meets this: Only by the regulation's reading, which neither the statute nor the instructions follow.
- Code: `engine/src/federal/schedule-se/resolveInfo.ts:39,112`
- Note from the check: The regulation is older than the statute.

## Class 3: a text is unclear, in error, or not in the library

**schedule-se-F6** (high confidence). The 2025 wage base of $176,100 is not checkable against the law in the library.

- Text, `irs-1040sse-face-2025::sec::face-part-i::b02`: "7 $176,100"
- Text, `usc-26-2025::sec::s1402::b-1`: "the contribution and benefit base (as determined under section 230 of the Social Security Act) which is effective for the calendar year"
- Engine: A constant of 176100, used on lines 8a (skip test), 9 and 10. It matches the amount printed on the form face. The statute states no figure: the amount is set each year under section 230 of the Social Security Act, which the library does not hold.
- Effect: No dollars: the engine's amount equals the form's.
- Who meets this: Every Schedule SE with line 4c of $400 or more.
- Code: `engine/src/federal/schedule-se/bindings.ts:12`

## Class 4: a possible loophole

**schedule-se-F7** (low confidence). Line 1b takes a stated CRP amount; nothing checks that the taxpayer received social security benefits.

- Text, `irs-1040sse-face-2025::sec::face-part-i::b01`: "If you received social security retirement or disability benefits, enter the amount of Conservation Reserve Program payments included on Schedule F, line 4b"
- Text, `usc-26-2025::sec::s1402::a-1`: "including payments under section 1233(a)(2) of the Food Security Act of 1985 (16 U.S.C. 3833(a)(2)) to individuals receiving benefits under section 202 or 223"
- Engine: Line 1b is the farm fact's crpPaymentsWhileReceivingSocialSecurity. Schedule F refuses an amount above its program payments (schedule-f/lines.ts:50), but the engine never compares the answer with a Form SSA-1099 or any benefits fact on the return.
- Effect: A farmer with $10,000 of CRP payments and no social security benefits who states the amount: line 3 is $10,000 too low and self-employment tax is about $1,413 too low.
- Who meets this: Rare: a farm with CRP payments. Holds only if a taxpayer can state the amount while the return shows no benefits; no text in the library names a document that proves the condition, so the texts cannot settle whether a check is required.
- Code: `engine/src/federal/schedule-se/bindings.ts:85-86; engine/src/federal/schedule-se/resolveInfo.ts:112-128`

## Candidates the check rejected

None.
