# Schedule SE: open questions

Each item is a place where the form and its instructions do not settle a rule, sorted in three groups.

## Two texts conflict

- schedule-se-1 (DECISIONS.md): line 17 with gross nonfarm income over $10,860. Pub. 334's table says $7,840; the form's lines 14 to 17 cap it at $7,240. The engine follows the form. The DECISION comment is in `lines.ts`.

## Should we do this now

Each default below is applied now; none has a conflicting text.

1. Line 3 when an optional method skips every part. Source: "Skip lines 1a and 1b if you use the farm optional method in Part II", "Skip line 2 if you use the nonfarm optional method" (`irs-1040sse-face-2025::sec::face-part-i::b01`); line 3 is "Combine lines 1a, 1b, and 2". Default: line 3 and line 4a print 0 when a method skips every part, so EIC Worksheet B line 1a and Form 2441 read a number. With only church employee income, line 3 stays blank: "skip lines 1 through 4b. Enter -0- on line 4c" (`irs-1040sse-inst-2025::sec::instructions-for-part-i::b01`). Changes dollars: no. Done.
2. Line 5b and its $100 test. Source: "Multiply line 5a by 92.35% (0.9235). If less than $100, enter -0-" (the form); "church employee income of $108.28 or more" (`irs-1040sse-inst-2025::sec::who-must-file-schedule-se::b01`). Default: line 5a is whole dollars, the product is rounded to the dollar, then tested. $108 of line 5a gives $100, so $108.28 of income owes the tax. Changes dollars: yes, at the edge only: line 5a of $108 (income $107.50 to $108.27) gives $100, about $15 of tax, when the person files for another reason. Done.
3. An elected method whose tests fail. Source: "You may use this method only if" (the form, Part II); "You must use the regular method to the extent you don't use one or both of the optional methods" (`irs-pub-225-2025::sec::methods-for-figuring-net::b02`). Default: the engine checks every test it can (gross income, net profits, 72.189%, the earlier years, the five-year limit, and "you can't report less than your actual net earnings from nonfarm self-employment", `irs-1040sse-inst-2025::sec::instructions-for-part-ii::b04`, `::b05`). A method that fails is not applied, and its part stays on line 1a or line 2. Changes dollars: only for a wrong election. Done.
4. Both methods and line 16. When the farm method uses most of the $7,240, line 17 can fall below the actual nonfarm net earnings. "you can't report less than your actual net earnings from nonfarm self-employment alone" (`::instructions-for-part-ii::b05`). Default: the nonfarm method is then not applied (item 3). The person could instead drop the farm method; the engine does not choose for them. Changes dollars: only in that case. Done.
5. Line A. Source: "you filed Form 4361, but you had $400 or more of other net earnings from self-employment, check here" (`irs-1040sse-face-2025::sec::face-part-i::b01`). Default: checked when the stated Form 4361 answer is true and line 4c is $400 or more. Church employee income does not count as "other net earnings". Unchecked prints blank. Changes dollars: no. Done.
6. The exempt ministerial earnings. Source: "if you filed Form 4361 and received IRS approval, you will be exempt from paying SE tax on those net earnings" (`irs-1040sse-inst-2025::sec::ministers-members-of-religious-orders-and::b01`). Default: the person names the Schedule C businesses that are ministry work (`self_employment.form_4361_exempt_businesses`), and line 2 leaves them out. The engine asks for the list when Form 4361 is approved and a business exists. Changes dollars: yes, the SE tax on those businesses; the person states it. Done.
7. Church employee income is a stated amount. The W-2 shows it in box 1 with box 3 empty, but no W-2 box says the employer elected out of social security (`irs-1040sse-inst-2025::sec::employees-of-churches-and-church::b01`). Changes dollars: no. Done.
8. Gross income for the optional methods. Gross farm income is Schedule F line 9 of the person's farms; gross nonfarm income is Schedule C line 7 of the businesses on line 2 (the form, Part II, notes 1 and 4). A partnership K-1 adds its box 14 code B or code C, and its code A counts in the net profits (item 11). A business that sells goods has no line 7 in the engine (line 4, cost of goods sold, is not figured), so the nonfarm method is a gap for it. Changes dollars: no. Done.
9. Who files while an elected method waits. Source: "Even if you had a loss or a small amount of income from self-employment, it may be to your benefit to file Schedule SE and use either 'optional method'" (`irs-1040sse-inst-2025::sec::who-must-file-schedule-se::b01`). Default: while an elected method waits for an answer (the earlier years, a farm's line 9), Schedule SE files, so the form asks for the answer instead of the must-file decision. Once the answers are in, the usual rule decides. Changes dollars: no. Done.
10. Schedule 8812 line 18a with church employee income. The Earned Income Worksheet subtracts "the amount from Schedule 1 (Form 1040), line 15" (`irs-1040s8-inst-2025::sec::earned-income-worksheet::b04`). That worksheet is not modeled, so line 18a was already a gap for every Schedule SE filer with line 3; a church employee with line 3 blank is now the same gap (`schedule-8812/earnedIncomeGap.ts`). Done.
11. Partnership earnings, Schedule K-1 (Form 1065) box 14 code A (law audit schedule-se-F3, 2026-12-08). Sources: the form's lines 1a and 2 (`irs-1040sse-face-2025::sec::face-part-i::b01`), `irs-1040sse-inst-2025::sec::partnership-income-or-loss::b01`, `irs-1065k1-inst-2025::sec::box-14-self-employment-earnings::b02`. Code A goes on the line of the person its holding names (`partnerships.ts`), as printed for a limited partner. Defaults, none written in the texts:
    - Farm or not: a K-1 with code B (gross farming or fishing income) and no code C is a farm partnership (line 1a); with code C or neither, line 2; with both, the line is a gap, since code A does not split. Changes dollars: no (line 3 is the same), only the optional methods and the CRP test.
    - A loss: "enter only the deductible amount". The engine takes the loss times the part of the K-1's business losses (not portfolio, not gifts) the basis, at-risk and passive limits allow this year, as Form 8995 scales QBI. Changes dollars: yes, when a limit holds back part of a loss.
    - A general partner's reductions: unreimbursed partnership expenses are 0 (the engine claims none: Schedule E has no row for them); a section 179 deduction (box 12, or one carried at the basis limit) or oil and gas depletion (box 20 code T) is a gap, since the engine figures neither for a K-1. With such an item and no item G answer, the line waits on the K-1 fact.
    - Who files while a K-1's line waits or is a gap: the question stays open, as for a farm whose line 34 is a gap. Changes dollars: no. Done.

Not done now, each for one reason:

- A minister's salary and housing allowance that owe SE tax (no Form 4361) go on line 2 (`::ministers-members-of-religious-orders-and::b01`). No fact gives them; line 2 takes only Schedule C. Not now: it needs a new stated amount and a change to Form 1040 line 27b.
- A partnership's Conservation Reserve Program payments on line 1b (Schedule K-1 (Form 1065) box 20 code AQ). Not now: box 20 code AQ has no route, so the K-1 is a gap on Schedule E line 41.
- Form 7206 line 4: "If you used either optional method ... enter the amount attributable to that business from Schedule SE ... line 4b" (`irs-7206-face-2025::sec::face-page-1::b04`). Form 7206 still reads the business's net profit. Not now: Form 7206 is another form's folder.
- EIC Worksheet B Part 2 (no Schedule SE): "Don't include ... any amount exempt from self-employment tax as the result of the filing and approval of Form 4029 or Form 4361" (`irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b01`). Part 2 still adds every Schedule C profit. Not now: another form's folder.
- Schedule 2 line 4's Form 4361 box ("If you filed Form 4361, received IRS approval, and had no other income subject to self-employment tax, check box 1", `irs-1040-inst-2025::sec::line-4-3::b01`) and Form 4029 box stay unsupported on Schedule 2, and Form 1040 line 27b (clergy) on Form 1040. Not now: other forms' folders.
- The Earned Income Worksheet of Schedule 8812 (item 10). Not now: Schedule 8812's folder.

## Pattern change: proposals for a discussion

- Split line 13 among its sources for QBI. Before: Form 8995 and 8995-A take all of line 13 as the deductible part of SE tax of a business (`federal/qbi/lines.ts`), so with church employee income QBI is too low by the wages' part. After: each source's share of line 6 (line 4c parts by business, line 5b for wages) goes to its own source; no instruction gives the split (`irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b15`).
- A spouse's Schedule SE on a joint return. Done (law audit schedule-se-F2, 2026-12-02): one copy per person who files (`person.ts`, `copies.ts`, spec.ts `copies`), each with its owner's businesses, farms, answers (the spouse's under `self_employment.spouse.`) and wage base. Schedule 1 line 15, Schedule 2 line 4, Form 8959 line 8, the IRA deduction, Forms 2441, 5074, 8606 and 8689, the EIC Worksheet B and the QBI forms read each copy. Form 2210 Schedule AI Part II with two copies and Form 8990 line 22 with a spouse's business stay named gaps (Form 7206 now splits line 5 and line 7 by plan owner). A spouse's K-1 box 14 earnings go on the spouse's copy (item 11).

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Line A | stated rule (the form) |
| Lines 1a, 1b, 2 skipped for an optional method | stated rule (the form) |
| Line 4b | stated rule (the form) |
| Lines 4c, 5a, 5b (church employee income) | stated rule; line 5b rounding is our reading (item 2) |
| Line 15 (farm optional method) | published example with numbers (Pub. 225) |
| Lines 16, 17 (nonfarm optional method) | published examples with numbers (Pub. 334, seven examples) |
| Eligibility tests | stated rule; statute 1402(a) and (l) agree |
