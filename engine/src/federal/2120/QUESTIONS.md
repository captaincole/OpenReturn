# Form 2120 — open doubts

Form 2120 has no amounts. Each doubt below is a reading of who files or whom the form lists. None changes a tax amount on Form 1040: the dependent fact already claims the relative.

## Doubts

1. **Exactly 10% and exactly half.** The form says "over 10%" and "over half" (`irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01`). The engine reads both as strictly more. A person at exactly 10% is not listed and need not sign. Changes no dollars.

2. **More than four other eligible persons.** "If there are more than four other eligible persons, attach a statement to your return with the required information" (`irs-2120-form-2025::sec::omb-no-1545-0074::b02`). The engine writes no attached statement, so such a copy is unsupported on every field, with the reason. Changes no dollars. See the proposal below.

3. **A listed person who refused to sign.** Condition 5 fails, so the claim does not hold. The engine makes the copy a gap, not a blank form. The dependent stays on Form 1040: removing a claimed dependent is Cade's step. Changes the credit for other dependents ($500) only when Cade removes the dependent.

4. **The support test fails on the stated amounts** (taxpayer over half, another person over half, taxpayer not over 10%, the group not over half, or amounts above the total). The copy is a gap with the reason, and the dependent stays. Same as doubt 3.

5. **Joint return.** `supportYouPaid` is what both spouses paid. Pub 501 says the person "can be related to either you or your spouse" (`irs-pub-501-2025::sec::member-of-household-or::b02`). No block says outright that the spouses' support adds up for this test; the engine reads one return as one contributor. Changes no dollars on this form.

6. **Who is an eligible person.** "Someone who could have claimed a person as a dependent except that he or she didn't pay over half" (`irs-2120-form-2025::sec::omb-no-1545-0074::b02`). The engine does not test the other people; the taxpayer states who is eligible. A supporter who is not eligible is part of `totalSupport` only.

7. **Condition 4: the other dependency tests.** The engine tests three: not the taxpayer's qualifying child, a relative or a member of the household all year, gross income under $5,200 (`irs-1040-inst-2025::sec::is-your-qualifying-relative::b01`). It does not test "not a qualifying child of any other taxpayer", the joint return test or the citizen test; Cade asks them. Whether these fail changes the $500 credit, but only through the dependent fact.

8. **All year in the household, in whole months.** The dependent fact counts months, not days. A person not related to the taxpayer passes when `monthsLivedWithYou` is at least the months alive in 2025 (a birth or death month counts whole; `irs-1040-inst-2025::sec::definitions-and-special-rules::b07`). Temporary absences count as time lived there (`::b06`), so the months must already include them.

9. **The gross income exception.** A permanently and totally disabled person's income from a sheltered workshop does not count (`irs-1040-inst-2025::sec::is-your-qualifying-relative::b02`). The dependent fact has no answer for that income, so a disabled person at $5,200 or more is unsupported with the reason.

10. **A qualifying child by the engine's reading.** A child by relationship who passes the age test and lived with the taxpayer over half the year is a qualifying child, and the copy is a gap ("don't apply to claiming an exemption for a qualifying child", `irs-2120-form-2025::sec::omb-no-1545-0074::b02`). The engine does not test the child's own support or a joint return.

11. **Pub 501's "your parent's return".** Decided: the form goes with the claimer's return (`docs/rule-decisions.md` A157).

12. **Head of household.** A parent claimed under a multiple support agreement does not make the filer head of household (`irs-1040-inst-2025::sec::head-of-household::b02`). The engine takes filing status as an answer, so it does not test this. The haman scenario files single.

13. **Divorced parents of an adult child.** The special support test for divorced parents needs "The child is in the custody of one or both parents for more than half of the year" (`irs-pub-501-2025::sec::support-test-for-children-of::b02`). An adult son in his own apartment is in no parent's custody, so the multiple support agreement governs and the other parent is listed. The blind fill read it the same way (its case 13). Changes no dollars on this form.

## Second opinions

- **Blind fill (2026-11-28).** A preparer filled 14 cases from the blank form and instructions only. Every field matched the engine: no dollar difference, no blank-against-0 difference. Case 7 (five other persons) matched on the support test; the engine's copy is still a gap past four persons (doubt 2).
- **PolicyEngine-US 2.154.4 (commit 8769cc7).** It does not model Form 2120, the support test or multiple support agreements: dependency is an input. The one shared constant agrees: the qualifying relative gross income limit for 2025 is $5,200 (`parameters/gov/irs/income/exemption/amount.yaml`; the engine's `QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT`).
- **IRS Direct File.** The repository names no checkout of its tax logic, so it was not compared.

## Confidence

| Field group                                           | Confidence                                                                             |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Who files, the support test (conditions 1 to 3, 5)    | published examples with numbers (Pub 501 Examples 1–3, 26 CFR 1.152-3(b) Examples 1–2) |
| Rows 1–4: who is listed and in what order             | published examples with numbers (whom); own reading (order: as recorded)               |
| Header: name(s), SSN, calendar year, relative's name  | stated rule                                                                            |
| Condition 4 (the other dependency tests)              | stated rule, three of the tests                                                        |
| More than four rows, the sheltered workshop exception | unsupported                                                                            |

## Proposals for a discussion

- **An attached statement for a fifth eligible person.** The renderer fills one form's widgets. A statement page (the same three columns for each person past four) would need a new kind of output that no form has yet. Until then such a copy is a gap.
