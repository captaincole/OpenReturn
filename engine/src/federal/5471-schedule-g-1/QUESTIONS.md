# Schedule G-1 (Form 5471): open questions

Schedule G-1 reports one cost sharing arrangement (CSA) of a foreign corporation. The engine prints one copy per arrangement, from the part fact `foreign_corporation.<slug>.schedule_g_1` (`facts/kinds/foreignCorporationCostSharing.ts`). The header comes from the corporation's Form 5471 fact. The schedule sends no amount to Form 1040. The instructions publish no example with numbers. The regulations were read for lines 5b and 7b (below); neither conflicts with the instructions.

## Two texts conflict

1. **5471-schedule-g-1-1: line 5b is the RAB share of the present value.** The form face asks for "the present value of the platform contributions in U.S. dollars" (`irs-5471-schg1-face-2025::sec::face-page-1::b01`); the instructions ask for "the foreign corporation's RAB share of the total present value of all platform contributions" (`irs-5471-inst-2025::sec::schedule-g-1::b03`). The engine follows the instructions (`DECISIONS.md`, `lines.ts`). Dollars: $2,750,000 at 40% prints $1,100,000. Regulations section 1.482-7(b)(1)(ii) has each other controlled participant make "arm's length payments (PCT Payments)" for a platform contribution (`cfr-26-2025::sec::s1.482-7::b-1-ii`); it does not say what the line holds.

## Should we do this now

1. **Which share line 5b uses.** Done: the line 4 share, the share at the end of the year (`::schedule-g-1::b02`). The instructions name the "RAB share" and no date; a share updated during the year could have priced a contribution at the earlier share. Changes dollars only when the share changed during the year.
2. **Line 7b with a share updated during the year.** Done: each period's IDCs at that period's share, and line 7a adds the periods. The line asks for "the amount of IDCs allocated to the foreign corporation for the tax year based on the foreign corporation's RAB share" (`::schedule-g-1::b06`), and line 4 allows "more than one RAB share during the tax year" (`::b02`). Regulations section 1.482-7(b)(1)(iv), Example 3, bears 40% of $3,000,000 of IDCs at a 40% RAB share (`cfr-26-2025::sec::s1.482-7::b-1-iv-ex3`). With one share all year, 7b is 7a times the share.
3. **Line 6a for an individual.** Done: an absent answer prints 0, a stated amount prints as stated. The line asks for "the total amount of stock-based compensation deductions claimed by the filer" (`irs-5471-schg1-face-2025::sec::face-page-1::b02`), and an individual grants no stock. No dollars on the return.
4. **Whose deductions line 6b holds.** Done: the stated amount, not capped at line 6a. The line says "the total amount of deductions for the tax year for stock-based compensation that was granted during the term of the CSA", without "by the filer". With the election it holds "the total amount of stock-based compensation taken into account as an IDC" (`::schedule-g-1::b05`), an arrangement amount. No dollars on the return.
5. **Statements the engine does not write.** Not now: the engine writes no attached statement for Form 5471, so each case is a named gap (`unsupported`). Line 5b needs "a brief statement of the reason(s) it is not possible to include a present value estimate" for some transactions (`::b03`); the stock-based compensation election needs a statement with Form 5471 (`::b05`), so line 6b is a gap. No dollars on the return.
6. **Question 7 No and arrangements stated.** Done: Form 5471 Schedule G question 7 decides; with "No", no Schedule G-1 prints, even when the part fact lists arrangements. With Schedule G not stated yet, a stated part fact files the schedule. No dollars.
7. **A share outside 0% to 100%.** Done: an input error; lines 4, 5b and 7b become gaps, and line 7a still adds. No dollars.
8. **Line 1 rows.** Not now: the description wraps at 120 characters per row over 4 rows (read on the rendered PDF). A longer description makes line 1 a gap, because the engine writes no attached sheet. Each arrangement is its own copy (`spec.ts`), so the number of arrangements has no limit.
9. **Line 4 prints as stated** ("40", "42.5"). Done, as Form 5471 prints its percentages (`federal/5471/QUESTIONS.md`, item 8). The box has no decimal rule.
10. **Lines 2, 3, 5a and 6c are stated answers.** Done. Line 3 ("in effect before January 5, 2009") could come from the arrangement's start date, but a grandfathered arrangement is a legal question (Regulations section 1.482-7(m)); the filer answers it.

## Pattern change

None. The schedule uses the parent's part-fact helpers, the copies mechanism of `spec.ts` and the parent's chart of required schedules; it adds no new layer and no new input document.

## Links to join

| Schedule G-1 line | Comes from |
| --- | --- |
| Whether the schedule files | Form 5471 Schedule G question 7 (`otherInformation.costSharingArrangement`), read today |
| Header | The Form 5471 fact (name, EIN, reference ID), read today |
| Line 5b, 7a, 7b amounts | The arrangement's cost sharing records; no other schedule holds them |
| Cost sharing payments | Separate Schedule M lines 5 and 20 report the cost sharing transaction payments (`irs-5471-inst-2025::sec::lines-5-and-20::b01`); a join could check them against line 7b |

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 14 cases from the blank form and the instructions only: lines 4, 5b, 6a, 7a and 7b of 10 arrangements (one share all year, shares updated during the year, half-dollar rounding, platform contributions from an earlier year, a filer's stock-based compensation deductions), and the number of copies for 4 filers (three arrangements, question 7 "No", a Category 5b filer only, two corporations). Every value matched the engine, with no blank-against-zero differences. Its doubts are decision 5471-schedule-g-1-1 and items 1, 2 and 3 above.
- **PolicyEngine-US 2.155.1 (commit c44636b2b7).** It does not model Form 5471, cost sharing arrangements or controlled foreign corporations, so it checks no line of this schedule. No disagreement on a constant or a formula.
- **IRS Direct File.** Not compared: Direct File's scope is simple returns, and it has no Form 5471 logic.
- **Chart of categories** (instructions page 8, read on the PDF): Schedule G and separate Schedule G-1 have the same marks, Categories 1c, 3, 4, 5a and 5c.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header | Stated rule (`::schedule-g-1::b02`), from the Form 5471 fact |
| Who files, copies | Stated rule (`irs-5471-face-2025::sec::face-part-ii::b08`, `::schedule-g-1::b01`, the chart on page 8) |
| Line 1 | Stated answer; row wrap is own reading |
| Lines 2, 3, 5a, 6c | Stated answers |
| Line 4 | Stated rule (`::schedule-g-1::b02`) |
| Line 5b | Decision 5471-schedule-g-1-1; the share used is own reading (item 1) |
| Line 5c | Stated rule (`::schedule-g-1::b04`) |
| Lines 6a, 6b | Stated answers; 6a default and 6b scope own reading; statement cases unsupported |
| Line 7a | Stated rule (`::schedule-g-1::b06`) |
| Line 7b | Stated rule; per-period allocation own reading, as Regulations Example 3 (item 2) |
