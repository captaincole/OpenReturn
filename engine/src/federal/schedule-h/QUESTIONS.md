# Schedule H (Form 1040): open questions

Block ids are in `irs-1040sh-inst-2025` unless named.

## Two texts conflict

None. No item below has two official texts that point different ways, so the form has no `DECISIONS.md`.

## Should we do this now

1. **Line 10 with no state account (done, after the tax review).** "Did you pay unemployment contributions to only one state?" (form face, `irs-1040sh-face-2025::sec::face-part-ii::b01`). Before, no account recorded meant line 10 No and Section B with no rows: no credit, 6.0% FUTA tax, and nothing asked. A Texas nanny paid $30,000 on time got $420 of FUTA tax instead of $42. Now, with no account, the engine asks `household_employment.paid_state_unemployment`; Yes asks for an account (`household_employment.state_unemployment`); only No gives Section B with no rows.
2. **Line C with no household W-2 (done, after the tax review).** A line C filer paid no one $2,800 and withheld nothing, so no W-2 is filed (`who-needs-to-file-form-w-2-and::b02`). Before, lines A to C waited for a W-2 that does not exist: Parts II and III stayed blank and Schedule 2 line 9 left out the FUTA tax, with nothing asked. Now, with the household answers stated and no W-2, lines A and B are No and line C is the stated answer. With no FUTA wages fact either, the engine asks the kind `household_employment.futa_employee`.
3. **An employee paid $2,800 or more whose W-2 is not recorded yet (not now).** The engine reads line A as No until the W-2 arrives. A guard that waits for a W-2 would also block a babysitter under 18, who gets no W-2 (line A: "anyone under age 18", `specific-instructions::b02`). Cade asks for each household W-2 as a document, so the gap closes when the document does.
4. **Line 11 stated Yes, but a contribution is recorded as paid late (done).** Line 11 asks about April 15, 2026 (`lines-10-through-12::b01`); Worksheet 1 line 4 takes "contributions paid to the state(s) after the Form 1040 or 1040-SR due date" (`worksheet-1-credit-for-late-contributions::b01`). A late amount makes line 11 No, whatever was stated. No dollars: line 23 follows the late amount either way.
5. **Line 14, "0% rate" (not now).** "If you didn't have to make contributions because your state gave you a 0% experience rate, enter '0% rate' on line 14" (`line-14::b01`). The catalog field is numeric, so the engine enters 0; a text field would be a catalog change for no dollars.
6. **Line 18 field names (done).** The catalog calls the first line 18 field `taxable_wages_total` ("Totals (column b)"), but its widget sits in column (g) (x = 432, the column (g) position of line 17). The instructions say "Add the amounts in columns (g) and (h) separately" (`line-18::b01`). The engine puts the column (g) total there. No dollars.
7. **Columns (e) and (f) rounding (done).** The instructions do not say whether to round each column. The engine rounds each to the dollar (CLAUDE.md rounding rule), and column (g) is the rounded (e) less the rounded (f). A one-dollar difference is possible in line 19.
8. **Column (d) format (done).** The instructions print rates as "5.4%"; the engine prints the rate as a percent ("2.95%"). No dollars.
9. **Worksheet 2 wages for a state with two rate periods (done).** Worksheet 2 asks one FUTA wage amount per state (`::b03`). The engine adds `futaWagesInState` over the state's accounts. No dollars when the person states the amounts per account.
10. **Lines 5 to 7 with nothing to enter (done).** Line 5 asks for wages "that exceeded $200,000" (`line-5::b01`) and line 7 for "any federal income tax you withheld" (`line-7::b01`); neither says to enter -0-. The engine prints 0 when Part I is filled (tara, an IRS test case, locks it); a blind fill left them blank. No dollars: line 8 adds the same amounts.

## Pattern change

1. **Two Schedules H on a joint return.** "Only two Schedules H can be attached ... one Schedule H for each of the primary taxpayer and the secondary taxpayer" (`specific-instructions::b01`). Before: the household facts name no owner, and the engine fills one Schedule H for the return. After: each household fact names its spouse, and the spec prints one copy for each spouse who is an employer.
2. **Line 17 statement.** A third state account or rate period goes on "a statement using the same format as line 17" (`line-17::b01`). Before: the engine counts every row in lines 18 to 24 and makes the two printed rows a gap (`unsupported`) when a third row exists. After: a shared way to print an attached statement (Form 4137 line 1 and Form 2441 have the same gap) prints the rows past the second.

## Second opinions

- **Blind fill (14 cases, 2026-11-29).** No dollar difference. The only differences are lines 5 to 7: 0 in the engine, blank in the blind fill (item 10). Run again on 2026-12-01 after the fixes above: the same result.
- **PolicyEngine-US 2.155.7** (commit edf32cac). It models FUTA and FICA rates, not the form. Same values: 12.4% and 2.9% (both shares), 0.9% over the $200,000 withholding threshold, the $176,100 wage base for 2025, the $7,000 FUTA base, the 0.6% net rate, and the 2025 credit reduction rates (CA 0.012, VI 0.045; NY 0 for 2025). It has no $2,800 or $1,000-quarter test, no line 17 columns and no late-contribution worksheet, so it cannot check those.
- **One gap found:** the engine took W-2 box 3 as line 1 with no cap. Line 1 now counts at most $176,100 for each employee (`line-1::b01`). No locked value changes: W-2 box 3 never holds more.
- **IRS Direct File:** not compared; no checkout is available here.

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Lines A to C, Part I (1 to 9) | stated rule (unchanged; tara locks them) |
| Lines 10 to 12 | stated rule; with no account the engine asks |
| Section A (13 to 16) | stated rule |
| Line 17 columns, line 18 | stated rule; rounding of (e) and (f): own reading |
| Lines 19 to 24, Worksheets 1 and 2 | stated rule; the 2025 reduction rates printed in Worksheet 2 |
| Part III (25 to 27) | stated rule |
| Part IV, paid preparer | blank by rule (line-27::b01, paid-preparers::b01) |
| Line 17 with a third row | unsupported for that case (attached statement not printed) |

No field has a published example with numbers.
