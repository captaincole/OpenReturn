# Form 9000 — open questions

Form 9000 has no amounts. No doubt below changes a dollar amount. Block ids are in `irs-9000-form-2025`.

## Two texts conflict

None. No two official texts disagree on any line of this form, so there is no `DECISION` comment.

## Should we do this now

1. **The name on a joint return.** "Enter the name exactly as it appears on your tax return. If you're married and file a joint return, file a separate form for each spouse making an election" (`::department-of-the-treasury::b01`). The face asks for the "Name of taxpayer electing". Done: each copy shows the electing person's own first and last name, spelled as on the return, not "A & B". Dollars: none.
2. **A middle initial.** "Exactly as it appears on your tax return" would include a middle initial that Form 1040 prints. Not now: every per-person form in the engine (4137, 8833, 9000) prints first and last name only, and one shared name helper would change those forms together. Dollars: none.
3. **E-file.** "If you e-file your tax return, you don't need to file the paper version of this form" (`::how-to-file::b01`). Not now: the engine does not know how the return is sent, so the form prints with the return whenever a person asks. Dollars: none.
4. **The address.** "Complete this section only if you are filing Form 9000 by itself and not with your tax return" (`::social-security-number-ssn::b01`). Done: the engine attaches the form to the return, so the six address fields are blank. A form filed alone (return already filed, or no return required, `::how-to-file::b01`) is out of scope; see "Pattern change". Dollars: none.
5. **The print disability.** "Form 9000 can be filed by taxpayers with print disabilities" (`::who-can-file::b01`). The form asks no question about it. Done: Cade records a format only for a person who states a print disability; the engine does not check it. A print disability is not the same as blindness on Form 1040 line 12d (20/200 or a field of 20 degrees, `irs-1040-inst-2025::sec::line-12d::b02`), so the two facts stay separate. Dollars: none on this form.
6. **A spouse's request on a return that is not joint.** Only a joint return names the spouse. Done: the spouse's fact files no form; a spouse who files a separate return attaches Form 9000 to that return. Dollars: none.
7. **A stated format with no box.** Line 1 has six boxes and "Check only one" (`::face-page-1::b01`, `::line-1::b01`). Done: a stated value that is not one of the six makes each box unsupported, so the form does not print with no box checked. Dollars: none.
8. **The SSN.** Done: the copy shows the SSN the return records for that person (`::social-security-number-ssn::b01`); an ITIN recorded there prints the same way. Dollars: none.
9. **More than two forms.** One form is for one person, and a return names at most two people, so the copies mechanism (one copy per electing spouse) has no limit to pass. Dollars: none.

## Pattern change

- **A form filed by itself.** Before: the engine always files Forms 9000, 8379, 8606 and 5329 with the return, so their address and signature parts stay blank or unsupported. After: a "filed alone" mode would fill those parts for a form mailed by itself; that is a new way to evaluate a form, so it waits for a discussion (below).

## Confidence

| Field group                | Fields                                  | Confidence                                        |
| -------------------------- | --------------------------------------- | ------------------------------------------------- |
| Who files and the copies   | must-file, one copy per electing spouse | stated rule                                       |
| Name, SSN                  | 2                                       | stated rule (name on a joint return: own reading) |
| Address (filed alone only) | 6                                       | stated rule: blank with the return                |
| Line 1 boxes 00 to 05      | 6                                       | stated rule                                       |

## Blind fill

A blind preparer filled 13 cases from the blank form and its instructions (2026-11-28). The engine's answers match on every item: the number of forms, whose form each is, and all six line 1 boxes. The preparer's doubts (e-file, the print disability, married filing separately, standard print as a cancellation, the order of the two forms) change no dollar amount and are items 3, 5 and 6 above; the order is the taxpayer's form first.

## Second opinions

- **PolicyEngine-US 2.154.4** (commit 8769cc75bc), `variables/gov/irs` and `parameters/gov/irs`: no variable or parameter for Form 9000, alternative media, large print or a print disability. Its `is_blind` input is for the additional standard deduction, not for this form. Nothing to compare.
- **IRS Direct File:** no checkout here. Form 9000 has no amounts, so a tax-logic comparison has nothing to check.

## Proposals for a discussion

- **A form filed by itself.** Forms 9000, 8379, 8606 and 5329 can be filed alone, with an address and a signature. The engine always files them with the return, so those parts stay blank or unsupported. A "filed alone" mode would be a new way to evaluate a form; not now.
