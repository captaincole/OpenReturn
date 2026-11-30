# Schedule H (Form 1040): open questions

Block ids are in `irs-1040sh-inst-2025` unless named.

## Doubts

1. **Line 10 with no state account.** "Did you pay unemployment contributions to only one state?" (form face, `irs-1040sh-face-2025::sec::face-part-ii::b01`). With no account recorded, the engine checks No and fills Section B with no rows: no credit, 6.0% FUTA tax. Default: No. Changes dollars only for a filer who paid no state at all.
2. **Line 11 stated Yes, but a contribution is recorded as paid late.** Line 11 asks about April 15, 2026 (`lines-10-through-12::b01`); Worksheet 1 line 4 takes "contributions paid to the state(s) after the Form 1040 or 1040-SR due date" (`worksheet-1-credit-for-late-contributions::b01`). A late amount makes line 11 No, whatever was stated. Default: No. Changes no dollars (line 23 follows the late amount either way).
3. **Line 14, "0% rate".** "If you didn't have to make contributions because your state gave you a 0% experience rate, enter '0% rate' on line 14" (`line-14::b01`). The catalog field is numeric, so the engine enters 0. Changes no dollars (line 16 does not read line 14).
4. **Line 18 field names.** The catalog calls the first line 18 field `taxable_wages_total` ("Totals (column b)"), but its widget sits in column (g) (x = 432, the column (g) position of line 17). The instructions say "Add the amounts in columns (g) and (h) separately" (`line-18::b01`). The engine puts the column (g) total there. No dollars.
5. **Columns (e) and (f) rounding.** The instructions do not say whether to round each column. The engine rounds each to the dollar (CLAUDE.md rounding rule), and column (g) is the rounded (e) less the rounded (f). A one-dollar difference is possible in line 19.
6. **Column (d) format.** The instructions print rates as "5.4%"; the engine prints the rate as a percent ("2.95%"). No dollars.
7. **Worksheet 2 wages for a state with two rate periods.** Worksheet 2 asks one FUTA wage amount per state (`::b03`). The engine adds `futaWagesInState` over the state's accounts. No dollars when the person states the amounts per account.
8. **Two Schedules H on a joint return.** "Only two Schedules H can be attached ... one Schedule H for each of the primary taxpayer and the secondary taxpayer" (`specific-instructions::b01`). The engine fills one Schedule H for the return, as before this change.

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Lines A to C, Part I (1 to 9) | stated rule (unchanged; tara locks them) |
| Lines 10 to 12 | stated rule; line 10 with no account: own reading |
| Section A (13 to 16) | stated rule |
| Line 17 columns, line 18 | stated rule; rounding of (e) and (f): own reading |
| Lines 19 to 24, Worksheets 1 and 2 | stated rule; the 2025 reduction rates printed in Worksheet 2 |
| Part III (25 to 27) | stated rule |
| Part IV, paid preparer | blank by rule (line-27::b01, paid-preparers::b01) |
| Line 17 with a third row | unsupported for that case (attached statement not printed) |

No field has a published example with numbers.

## Proposals for a discussion

- **Line 17 statement.** A third state account or rate period goes on "a statement using the same format as line 17" (`line-17::b01`). The engine counts every row in lines 18 to 24 and makes the printed rows a gap. A shared way to print an attached statement (Form 4137 line 1 and Form 2441 have the same gap) would close it.
