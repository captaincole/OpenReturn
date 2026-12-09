# FTB 3596 — doubts and defaults

FTB 3596 is the paid preparer's due diligence checklist for the California EITC. It holds no amounts, so no doubt here changes a dollar amount on the return. There is no answer key, and the instructions have no worked example.

## Two texts conflict

- Line 1c's state: the face asks it only "If CPA, Attorney, or Other, enter license, registration, or enrollment state" (ca-3596-face-2025::sec::face-part-i::b01); the instructions say "Enter the state where the tax preparer was licensed, registered, or enrolled" with no condition (ca-3596-inst-2025::sec::line-1c-and-line-1d::b01). Decided: the face, so no state for an EA or a CTEC registrant (a `DECISION` comment in `lines.ts`, row A155 of `docs/rule-decisions.md`). Changes dollars: no.

## Should we do this now

- Who files. Source: "Only paid preparers have to complete this form. If you were paid to complete a tax return for any taxpayer claiming the EITC, attach the completed form FTB 3596" (ca-3596-inst-2025::sec::purpose::b01). Done (law audit 3596-F1, F2, F3): the form files via `filesWhenItsLines` (`whoFilesByLines.ts`) when a paid preparer is recorded (`ca_eitc_due_diligence.preparer`, `ca_eitc_due_diligence.answers`, or `return_preparer.paid_preparer`), a California return files (Form 540, Form 540 2EZ, or Form 540NR), and FTB 3514 line 20 or line 22 holds an EITC above 0, hits a gap (including Form 540NR line 85), or waits while FTB 3596 has own due-diligence answers to ask. Explicit `decisions.scope.must_file_3596` always wins. A return with no paid-preparer fact is self-prepared, and the engine never asks whether a paid preparer prepared it. Changes dollars: no.
- The young child and foster youth credits. The same block says the form "does not apply to the Young Child Tax Credit and the Foster Youth Tax Credit". Done: a return that claims only the YCTC or the FYTC (`caEitcOutcome` is `NONE`) files no FTB 3596. Changes dollars: no.
- A part-year resident (law audit 3596-F3). Done: `whoFilesByLines.ts` checks both FTB 3514 line 22 and Form 540NR line 85, so paid-prepared Form 540NR returns with a CalEITC gap stay filed instead of being silently dropped, while Form 540NR returns with no CalEITC (like `malind`) still omit FTB 3596. Changes dollars: no.
- Line 1 is its own fact. Source: "Enter the name and preparer tax identification number (PTIN) of the preparer who determined the taxpayer's eligibility for and the amount of the EITC, even if that preparer is not the signing preparer" (ca-3596-inst-2025::sec::line-1a-and-line-1b::b01). Done (law audit 3596-F2): `return_preparer.paid_preparer` (the signing preparer fact now used by Form 540, Form 540 2EZ, Form 540NR, and Form 1040) triggers FTB 3596, while line 1 stays sourced from `ca_eitc_due_diligence.preparer` so `missingInputs` requests both due-diligence facts. Changes dollars: no.
- Line 1b's widget holds 9 characters. Done: the PTIN prints as stated, trimmed ("P" and 8 digits fit). Changes dollars: no.
- Line 6's list. Source: "list the documents in the space provided" (ca-3596-inst-2025::sec::line-6::b01); the form has four lines. Done: one document on each line; a fifth and later document shares the fourth line, separated by "; ". A render with six documents puts three on line 4: the widget shrinks the font, and the text stays readable and is not cut off. Not now: an attached statement for a very long list, because the form names "the space provided" and no case in the scenarios needs it. Changes dollars: no.
- Line 8. Source: "If the taxpayer is not reporting self employment income or net farm profit (loss) on the above federal forms, check 'N/A'" (ca-3596-inst-2025::sec::line-8::b01). Done (law audit 3596-F4): the return settles N/A. Self-employment income is a Schedule C business fact, a Schedule F farm fact, Schedule SE church employee income ($108.28 or more for the taxpayer, or spouse on a joint return, when not exempt under Form 4029 or a social security agreement), or a Schedule K-1 (Form 1065) box 14 code A amount that is not 0. A loss counts as reported income. With such income, the preparer's Yes or No prints; with none, N/A prints whatever the preparer stated. Changes dollars: no.
- Lines 9b and 9c. Source: "If your client is eligible to claim the EITC without a qualifying child, skip line 9b and line 9c" (ca-3596-inst-2025::sec::line-9a::b01). Done: the count of qualifying children is FTB 3514's (children with an SSN or ITIN who pass the qualifying child tests). With none, lines 9b and 9c are blank and not asked. While a child's test waits on an answer, the two lines wait too; FTB 3514 asks that answer. Changes dollars: no.
- Line 9c's N/A ("If the taxpayer is not claiming the EITC for a child that is the qualifying child of more than one person", line-9c::b01). Done: the preparer's answer, because no fact records whether a child is another person's qualifying child. Changes dollars: no.
- Other forms in the faolain scenario. Not now, because each is another form's rule and changes the goldens of other scenarios: Form 540's principal business activity code is unsupported although the instructions ask for the Schedule C line B code (ca-540-inst-2025::sec::principal-business-activity-pba-code::b01), and FTB 3514 lines 18c and 18d (business license number, SEIN) have no fact. Changes dollars: no.

## Pattern change

- Implemented (`return_preparer.paid_preparer`): one stated fact for the signing paid preparer fills the paid preparer blocks of Form 540, Form 540 2EZ, Form 540NR, and Form 1040, and triggers FTB 3596 (law audit 3596-F2), while FTB 3596 line 1 keeps its own `ca_eitc_due_diligence.preparer` fact because the instructions allow a different preparer who determined EITC eligibility.

## Blind fill

- A blind preparer filled 13 cases from the blank form and the instructions only (2026-11-28). Every line matched the engine: who files, line 1c's state and "Other" text, lines 5a and 5b, line 6's four lines, line 8 and lines 9b and 9c.
- The blind preparer's doubts were already here: the line 1c state (decided, A155), line 8's N/A over the preparer's answer, a loss counting as self-employment, the K-1 box 14 code A, and line 6's overflow onto line 4. Two more change nothing on the return: the state prints as its two-letter code, and a document prints in the preparer's own words.

## Second opinions

- PolicyEngine-US 2.154.2 (commit c1fea42a, 2026-11-27): it does not model FTB 3596. No variable or parameter under `gov/states/ca` names FTB 3596, due diligence or a paid preparer. Nothing to compare on lines 1 to 10.
- The one input the form shares with it is the count of qualifying children, which decides the skip of lines 9b and 9c. Its `ca_is_qualifying_child_for_caleitc` counts a federal EITC qualifying child with an SSN or ITIN; the engine reads FTB 3514's count with the same tests. They agree.
- IRS Direct File has no paid preparer and no state checklist, so it has nothing to compare.

## Confidence

| Field group                    | Confidence                                                                |
| ------------------------------ | ------------------------------------------------------------------------- |
| Who files                      | stated rule                                                               |
| Header (name, SSN)             | stated rule (the return's own identity)                                   |
| Lines 1a to 1d                 | stated rule; the state box: own reading of the face over the instructions |
| Lines 2, 3, 4, 5, 6, 7, 9a, 10 | stated rule (the preparer's answer)                                       |
| Lines 5a, 5b                   | stated rule (skip when line 5 is No)                                      |
| Line 6's list                  | stated rule; the overflow onto line 4: own reading                        |
| Line 8                         | stated rule (N/A from the return); K-1 box 14 code A: stated rule         |
| Lines 9b, 9c                   | stated rule (skip with no child); 9c's N/A: the preparer's answer         |

No field is unsupported.
