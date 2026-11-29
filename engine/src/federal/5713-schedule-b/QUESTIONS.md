# Schedule B (Form 5713) — open doubts

Each item names the text, the block id, the default the engine applies, and whether it changes dollars. The schedule lists each boycott operation with the foreign taxes and the income that belong to it, and totals them on line o. Schedule C (Form 5713) takes the totals. The schedule sends no amount to Form 1040 itself.

## Two texts conflict

1. **The activity code of columns (2) and (3).** Decided by the author: row 5713-schedule-b-1 in `DECISIONS.md` and the `DECISION` comment in `lines.ts`. The schedule asks for the code "of the boycott operation" (`irs-5713-schb-form-2025::sec::columns-1-through-7::b01`). Form 5713 prints the code "of the person that has the boycott operation" (`irs-5713-inst-2025::sec::line-8::b02`). An entry may state the operation's code; without one the row takes the report's. No dollars.

## Should we do this now

2. **Who files while the method is not stated.** Done. The schedule files when "You participated in or cooperated with an international boycott, and You figure the loss of tax benefits by specifically attributing taxes and income" (`irs-5713-schb-form-2025::sec::who-must-file::b01`). Participation is an agreement on the report (Form 5713 line 12). The method is a stated fact, `international_boycott.loss_method`. While it is not stated, the schedule files, every line is blank and the method is a missing input. So a return with an agreement is not ready until the filer picks Schedule A or B. With `boycott_factor`, the schedule does not file. No dollars on this form; the credit waits on Form 1116 anyway. The Form 5713 scenario laras has an agreement and states no method, so she now files this schedule with the method pending; her values do not change (Links to join).
3. **A boycott operation.** Done. "All of your operations in a boycotting country are considered to be boycott operations, unless you rebut the presumption ... your operations that are not in a boycotting country are boycott operations if they are connected to your participation" (`irs-5713-schb-form-2025::sec::boycott-operations::b01`). The engine does not judge either. Each report operation needs an entry that says `boycottOperation` true or false. A false entry holds no amount, and its row does not print. An operation with no entry is a missing input. Changes dollars only through the stated answers.
4. **One schedule for each boycott.** Done. "If you are involved in more than one international boycott, use a separate Schedule B" (`face-page-1::b01`). The operations of Form 5713 lines 8 and 9 are in the boycott of Israel. An operation of line 10 names its boycotted country on its entry; until it does, the entry is a missing input. The Israel schedule comes first, then the others in the order recorded. Country names match without case or outer spaces. No dollars.
5. **The agreement does not say which boycott it serves.** Done. Form 5713's request items have no boycott field. The engine files a schedule for each boycott that has a boycott operation, and the filer rebuts the presumption operation by operation (item 3). No dollars on this form.
6. **Column (6) below 0.** Done. The steps subtract the Schedule J, Part I, line 7 part from the IC-DISC's taxable income (`columns-1-through-7::b03`). They do not say what a negative remainder means. Default: 0, because nothing is deferred. The 16/17 of a C corporation never applies to an individual. Changes dollars only in that rare case.
7. **Column (6) inputs.** Done. The engine figures column (6) from three stated answers: the IC-DISC's taxable income attributable to the operation, the line 7 part, and the pro rata share as a decimal. The IC-DISC's return is not an input document the product reads; Form 1120-IC-DISC Schedule J is not in the corpus. The amounts stay stated answers. Dollars: as stated.
8. **Column (7) is blank for an individual.** Done. Column (7) is "the taxable income attributable to foreign trade income of an FSC" (`columns-1-through-7::b03`). Schedule C line 5b takes it only after "Yes" to Form 5713 line 7i (an FSC) and sends it "on line 2, Schedule F, Form 1120-FSC" (`irs-5713-schc-form-2025::sec::face-page-1::b04`), the FSC's own return. An individual is not an FSC (Form 5713 line 7i), so column (7) and its total stay blank. A shareholder's share of an FSC's nonexempt income goes in column (5) (`columns-1-through-7::b02`): "(This includes your share of the nonexempt income of an FSC. See section 923(a)(2), as in effect before its repeal.)" No dollars for an individual. The blind fill (case 11, an individual FSC shareholder with $3,000 of the FSC's foreign trade income that would have been exempt) put $3,000 in column (7). The engine keeps column (7) blank: that amount is the FSC's own, for its Form 1120-FSC, and the shareholder's part reaches this schedule only as nonexempt income in column (5).
9. **Column (3) for an IC-DISC.** Done. "For IC-DISCs, enter the major product code and description in parentheses" (`columns-1-through-7::b01`). That is the IC-DISC's own schedule. An individual prints the activity only. No dollars.
10. **Line o rounding.** Done. Each row prints rounded to the dollar. Line o adds the rows with their cents and rounds once, the engine's rule for a total of computed rows (`CLAUDE.md`, whole-dollar rounding). Two rows of $100.40 print 100 and 100, and line o prints 201. The schedule gives no rule. Changes at most a dollar per column.
11. **Amounts are in U.S. dollars.** Done. The entries hold dollars, as the foreign taxes are on Form 1116. No exchange rate is stated on a fact. A taxpayer who knows only a foreign amount records the dollar figure from the Form 1116 work. Dollars: as stated.
12. **No consistency check against Form 5713 line 7.** Not now: Schedule C applies the conditions, not this schedule. Schedule C completes line 2b only after "Yes" on line 7d, line 3b after 7b, and line 4b after 7c (`irs-5713-schc-form-2025::sec::face-page-1::b02`, `b03`). This schedule prints what is stated whatever those answers are. No dollars here.
13. **A joint return.** Done. As on Form 5713 (its `QUESTIONS.md`, item 15): one schedule set for the return, both names, the taxpayer's SSN. Form 5713's gap (a spouse on a return that is not joint, no report, a malformed report) is this schedule's gap too. No dollars.
14. **Every operation rebutted.** Done. The schedule still files (the agreement and the method stand) with the name and number only. No dollars.
15. **More than 14 boycott operations in one boycott.** Not now: it needs attached sheets (Pattern change, below). The schedule has 14 rows and no continuation rule. A second Schedule B for the same boycott would print a second line o that Schedule C does not name, so the copies mechanism does not fit. Rows a to n print; line o is a named gap, and so is the export for Schedule C.
16. **The boycott operations of other members of a controlled group** are left out. Done. "Report only your own taxes and income" (`irs-5713-schb-form-2025::sec::specific-instructions::b01`). Cade applies this when he records an entry. No dollars.
17. **Schedule C takes the totals of every Schedule B.** Done. Schedule C line 2b says "Enter the amount from line o, column (4), Schedule B (Form 5713)" (`irs-5713-schc-form-2025::sec::face-page-1::b02`), one schedule. Schedule C has no boycott header, so the return has one Schedule C, and with two boycotts it takes both line o amounts added (`totals.ts`). In mellar: $5,475 + $880 = $6,355 on line 2b.
18. **The extraterritorial income exclusion.** Not now: the exclusion was repealed for transactions after 2004, and Form 5713 line 6e is already a gap without a Form 8873 line 49. "Do not use Schedule B (Form 5713) to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion. Instead, use Schedule A" (`irs-5713-schb-form-2025::sec::who-must-file::b01`). A filer with Form 5713 line 7j Yes would need Schedule A for that part even with this method. The engine does not file Schedule A for it (Links to join).

## Pattern change: proposals for a discussion

- **Attached sheets for a schedule that overflows** (item 15), the same proposal as Form 5713's item 24. Before: a boycott with more than 14 boycott operations prints rows a to n, and line o and the Schedule C export are named gaps. After: the engine writes an attached sheet in the schedule's format and line o adds every row.

## Links to join

- **Schedule C (Form 5713)**, written at the same time by another agent, reads `specificallyAttributableTotals(info)` from `federal/5713-schedule-b/totals.ts`. It returns `{ foreignTaxes, subpartFIncome, icDiscIncome, fscIncome }`, the line o totals of every Schedule B added: lines 2b, 3b, 4b and 5b. It returns undefined while the schedule does not file or waits, and a gap (unsupported) when the schedule cannot be filled. The info type is `Form5713ScheduleBFilingInfo & Form5713FilingInfo`.
- **The method fact** is `INTERNATIONAL_BOYCOTT_METHOD_KEY` (`international_boycott.loss_method`, `"boycott_factor" | "specifically_attributable"`) in `facts/kinds/internationalBoycottAttribution.ts`, read with `readBoycottLossMethod`. Schedule A (Form 5713) and Schedule C line 1 should read the same key. If the Schedule A branch adds its own key, keep one.
- **Schedule A and the extraterritorial income exclusion** (item 18): with this method and Form 5713 line 7j Yes, Schedule A still figures the reduction of that income.
- **Form 1116 line 34** stays a named gap with an agreement (`federal/1116/resolveInfo.ts`, `boycottAgreementGap`). Schedule C line 2b fills it from column (4) when the method is specifically attributable.
- **The Form 5713 test** `files for a report fact with an operation or a request` now expects the method key pending for laras, who has agreements and states no method. Schedule A's branch may change the same line. When Schedules A and C have rules, laras can state a method and list the schedules she then files.

## Second opinions

- **Blind fill (14 cases, 2026-11-29).** A preparer filled the cases from the blank form and its instructions only. Every line o amount matched the engine except case 11, column (7) (item 8: the blind fill is wrong for an individual). The blind doubts (column (6) below 0, one operation on one line, no schedule with Schedule A or with no agreement) match items 2, 6 and 14 and the engine's choices.
- **PolicyEngine-US 2.155.1 (commit c44636b2b7).** It does not model the international boycott rules (section 999, Form 5713 or its schedules) or IC-DISC, FSC and subpart F income: nothing to compare.
- **IRS Direct File.** It does not cover Form 5713 or the foreign tax credit forms that use it: nothing to compare.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header: name, identifying number | Stated rule (as Form 5713) |
| Header: Israel or Other and its country | Stated rule (one schedule for each boycott); own reading (lines 8 and 9 are Israel) |
| Rows a to n, columns (1) to (3) | Stated rule; decision 5713-schedule-b-1 for (2) and (3) |
| Rows, columns (4) and (5) | Stated rule, stated amounts |
| Rows, column (6) | Stated rule (the steps); own reading below 0 |
| Rows and line o, column (7) | Own reading: blank for an individual |
| Line o, columns (4) to (6) | Stated rule (the total); own reading (rounding once); unsupported past 14 rows |

No published example with numbers exists for this schedule. The only example in its instructions is the column (1) case of an operation in Country Z related to boycotting Country X (`columns-1-through-7::b01`); the report's country of the operation is that boycotting country, so it holds no numbers to test.
