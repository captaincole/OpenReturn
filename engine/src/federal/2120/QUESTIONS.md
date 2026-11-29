# Form 2120 — open doubts

Form 2120 has no amounts. Each item below is a reading of who files or whom the form lists. None changes a tax amount on Form 1040: the dependent fact already claims the relative.

## Two texts conflict

1. **Pub 501's "your parent's return".** Pub 501's Example 3 says the claimer attaches Form 2120 "to your parent's return" (`irs-pub-501-2025::sec::multiple-support-agreement::b03`); the form says "Attach to Form 1040 or 1040-SR" of the filer it names. Decided: the form goes with the claimer's return (`docs/rule-decisions.md` A181, `resolveInfo.ts`).

2. **More than four other eligible persons.** The form says "If there are more than four other eligible persons, attach a statement to your return with the required information" (`irs-2120-form-2025::sec::omb-no-1545-0074::b02`). Pub 501 says Form 2120 "can be used" as the declaration, "or a similar declaration" (`irs-pub-501-2025::sec::multiple-support-agreement::b01`, `::b02`). Decided: a second Form 2120 for the same relative lists persons five to eight (`docs/rule-decisions.md` A182, `lines.ts` `pagesOf`). Nine persons over 10% each (the taxpayer and eight others) is the most the shares allow, so two copies always suffice.

## Should we do this now

1. **Exactly 10% and exactly half.** Done. The form says "over 10%" and "over half" (`irs-2120-form-2025::sec::claiming-a-qualifying-relative::b01`). The engine reads both as strictly more. A person at exactly 10% is not listed and need not sign.

2. **A listed person who refused to sign.** Done: condition 5 fails, so the copy is a gap with the reason, not a blank form. The dependent stays on Form 1040, because removing a claimed dependent is Cade's step and a change to every form that reads the dependent fact. The $500 credit for other dependents changes only when Cade removes the dependent.

3. **The support test fails on the stated amounts** (taxpayer over half, another person over half, taxpayer not over 10%, the group not over half, or amounts above the total). Done: the copy is a gap with the reason, and the dependent stays, as in item 2.

4. **Joint return.** Done as a reading: `supportYouPaid` is what both spouses paid. Pub 501 says the person "can be related to either you or your spouse" (`irs-pub-501-2025::sec::member-of-household-or::b02`). No block says outright that the spouses' support adds up for this test; the engine reads one return as one contributor. Changes no dollars on this form.

5. **Who is an eligible person.** Not now: testing each other supporter needs that person's relationship and household, which is a new answer for every supporter. "Someone who could have claimed a person as a dependent except that he or she didn't pay over half" (`irs-2120-form-2025::sec::omb-no-1545-0074::b02`): the taxpayer states who is eligible. A supporter who is not eligible is part of `totalSupport` only.

6. **Condition 4: the other dependency tests.** Partly done. The engine tests three: not the taxpayer's qualifying child, a relative or a member of the household all year, gross income under $5,200 (`irs-1040-inst-2025::sec::is-your-qualifying-relative::b01`). Not now for the rest: "not a qualifying child of any other taxpayer" and the joint return test have no answer on the dependent fact, and the citizen test is applied to the claim by the Form 1040 Dependents table and Schedule 8812 line 6, while the fact has no answer for a resident of Canada or Mexico. Cade asks them.

7. **All year in the household, in whole months.** Done. The dependent fact counts months, not days. A person not related to the taxpayer passes when `monthsLivedWithYou` is at least the months alive in 2025 (a birth or death month counts whole; `irs-1040-inst-2025::sec::definitions-and-special-rules::b07`). Temporary absences count as time lived there (`::b06`), so the months must already include them.

8. **The gross income exception.** Not now: it needs a new answer on the dependent fact, which many forms read (see the proposal below). A permanently and totally disabled person's income from a sheltered workshop does not count (`irs-1040-inst-2025::sec::is-your-qualifying-relative::b02`). Until then a disabled person at $5,200 or more is unsupported with the reason.

9. **A qualifying child by the engine's reading.** Done. A child by relationship who passes the age test and lived with the taxpayer over half the year is a qualifying child, and the copy is a gap ("don't apply to claiming an exemption for a qualifying child", `irs-2120-form-2025::sec::omb-no-1545-0074::b02`). The engine does not test the child's own support or a joint return.

10. **Head of household.** Not now: filing status is an answer on Form 1040, and testing it would change how Form 1040 decides filing status. A parent claimed under a multiple support agreement does not make the filer head of household (`irs-1040-inst-2025::sec::head-of-household::b02`). The haman scenario files single.

11. **Divorced parents of an adult child.** Done as a reading. The special support test for divorced parents needs "The child is in the custody of one or both parents for more than half of the year" (`irs-pub-501-2025::sec::support-test-for-children-of::b02`). An adult son in his own apartment is in no parent's custody, so the multiple support agreement governs and the other parent is listed. The blind fill read it the same way (its case 13). Changes no dollars on this form.

## Pattern change

1. **A support answer for a qualifying relative.** Before: the dependent fact had no support answer, and the engine took every claimed qualifying relative as passing the support test. After: a dependent can carry `multipleSupportAgreement: true` with a `form2120.<slug>` fact (category `dependents`) that holds the support amounts and the other eligible persons; only Form 2120 reads them, and no other form's value changes.

## Second opinions

- **Blind fill (2026-11-28).** A preparer filled 14 cases from the blank form and instructions only. Every field matched the engine: no dollar difference, no blank-against-0 difference. Case 7 (five other persons) matched on the support test; the engine now lists the fifth person on a second copy (A182).
- **PolicyEngine-US 2.154.4 (commit 8769cc7).** It does not model Form 2120, the support test or multiple support agreements: dependency is an input. The one shared constant agrees: the qualifying relative gross income limit for 2025 is $5,200 (`parameters/gov/irs/income/exemption/amount.yaml`; the engine's `QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT`).
- **IRS Direct File.** The repository names no checkout of its tax logic, so it was not compared.

## Confidence

| Field group                                          | Confidence                                                                             |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Who files, the support test (conditions 1 to 3, 5)   | published examples with numbers (Pub 501 Examples 1–3, 26 CFR 1.152-3(b) Examples 1–2) |
| Rows 1–4: who is listed and in what order            | published examples with numbers (whom); own reading (order: as recorded)               |
| A fifth to eighth person: a second copy              | author's decision (A182)                                                               |
| Header: name(s), SSN, calendar year, relative's name | stated rule                                                                            |
| Condition 4 (the other dependency tests)             | stated rule, three of the tests                                                        |
| The sheltered workshop exception                     | unsupported                                                                            |

## Proposals for a discussion

- **A sheltered workshop answer on the dependent fact.** The gross income exception for a permanently and totally disabled person needs the part of the person's income that came from a sheltered workshop. That is a new field on the dependent fact, which many forms read, so it waits for a discussion; until then the case is unsupported with its reason.
