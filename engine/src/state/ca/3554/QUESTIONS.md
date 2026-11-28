# FTB 3554 — open questions

The 2025 booklet (`ca-3554-booklet-2025`) and R&TC 17053.73 decide most lines. These are the places they do not settle.

## The dates

The credit is for "each taxable year beginning on or after January 1, 2014, and before January 1, 2026" (`ca-3554-booklet-2025::sec::new-employment-credit::b01`; `ca-rtc-2025::sec::s17053.73::a-1`). So 2025 is the last year with a current credit, and the engine figures the whole form. A 2026 return will hold only carryovers and recapture (17053.73(n)(2) keeps the section for employees hired before 2026).

## Doubts

1. **The wage deduction is not reduced.** The task assumed the credit lowers the California wage deduction. No text says so. The booklet has no such rule. R&TC 17053.73 has none. Other California hiring credits do: 17053.71(e), "A deduction otherwise allowed under this part for qualified wages shall be reduced by the amount of the credit" (`ca-rtc-2025::sec::s17053.71::e`), and 17053.80(f) (`ca-rtc-2025::sec::s17053.80::f`). FTB Pub 1001 lists no adjustment for this credit. Default: Schedule CA (540) does not change. Changes dollars only if a person finds a rule.
2. **Wages for two California credits.** No NEC text bars wages that another credit used. The bar sits in the other credit's statute: 17053.71(b)(2)(B), "shall not include an employee whose qualified wages are included in calculating any other credit" (`ca-rtc-2025::sec::s17053.71::b-2`). FTB 3831 (homeless hiring) has no rules in the engine. Default: nothing to coordinate. No dollars today.
3. **Item A "If no, stop."** The engine stops the own credit there (items B and C, Part I and lines 17 to 21 blank). Lines 22 to 27 still fill: "Investors of pass-through entities, start on line 22" (`::questions-a-through-c::b01`). No dollars: with no TCR there is no own credit.
4. **An excluded business.** "To be a qualified taxpayer, your primary PBA code or NAICS code must not be an excluded one" (`::g-excluded-businesses::b01`). The form has no stop for it. The engine stops after item C, like item A. No dollars.
5. **The starting-wage test.** "Starting wages must be at least 150% of California minimum wage" (`::all-other-qualified-taxpayers::b01`). The engine checks it only for an employee hired in 2025, with the first stated rate of pay. An earlier hire was tested against an earlier year's minimum wage, which the engine has no table for; the TCR and the annual certification covered it. Changes dollars when an earlier hire's starting wage was too low.
6. **The 60-month window.** "Qualified wages are wages paid during the 60 month period beginning with the first day" of work (`::e-qualified-wages::b01`). For an employee hired in 2020, the window ends during 2025. The engine counts the stated hours; the fact says to state only hours within the window. Changes dollars when stated wrong.
7. **Cents on a salaried rate.** The salary over 2,000 hours can have more than two decimals ($71,111 → $35.5555). The engine keeps them and rounds only line 20 ("Round your answer to the nearest whole dollar amount", `::all-other-qualified-taxpayers::b01`). At most $1.
8. **Line 17 below zero.** The form says "Subtract line 8 from line 16. If the amount on line 17 is zero or less, stop" (`ca-3554-face-2025::sec::face-part-ii::b01`). Example 3 says the increase "cannot be less than 0" (`::example-3::b01`). The engine prints 0 and stops. The blind fill printed the difference (-0.5000). No dollars: the form stops either way.
9. **Line 18 counts people.** The examples divide by "2 qualified full-time employees" (`::example-1::b04`), not by their full-time equivalents. The engine counts each employee whose wages count in 2025. Published example.
10. **No qualified employee.** With line 18 at 0, line 19 has no denominator. The engine stops after line 18. No dollars.
11. **Lines 1 to 7 of a new business.** "Enter zero on line 8" (`::base-year::b03`). The engine leaves lines 1 to 7 blank. No dollars.
12. **The taxpayer generating the credit.** With several K-1 credits, or only a carryover or a recapture, no one entity generated it. The engine names the taxpayer (the spouse when the spouse owns the business). With one K-1 credit and no business, it names the entity with its FEIN. No dollars.
13. **A sexually oriented business** can never qualify (`::g-excluded-businesses::b03`). No fact asks. The engine assumes the business is not one. Changes dollars if it is.
14. **Relocating businesses** need written offers to the employees at the old place (`::relocating-businesses::b01`). The employees are stated as qualified, so the engine does not test it.
15. **Line 23 and the five-year carryover.** The carryover is stated, a carryover still within its five years (`::j-carryover::b01`). The engine does not age it.
16. **Line 27.** The recapture is stated: "the amount for that taxable year and all prior taxable years attributed to qualified wages paid to that employee" (`::k-recapture::b01`). Blank when 0. Form 540 line 63 adds it; the booklet also says to write the form number next to the amount (`ca-540-inst-2025::sec::line-63-other-taxes-and-credit-recapture::b02`), which the engine does not print.
17. **One business.** The fact holds one business. A joint return where each spouse runs a business with qualified employees would need two FTB 3554s. 17053.73(h)(2) treats unincorporated businesses under common control as one employer, so the numbers may still combine; not modeled.
18. **The fourth Section A2 credit.** Schedule P (540) Section A2 lines 6 to 8 are filled; a credit that would take line 9 is a named gap.
19. **Form 540NR** is a named gap, as for FTB 3547: lines 58 to 63 of Form 540NR name FTB 3554.
20. **The 2025 head count includes the qualified employees.** Lines 9 to 15 count every full-time employee of the year (`ca-3554-face-2025::sec::face-part-i::b01`, `::b02`), the new hires among them. The engine reads the stated head count as the whole of Section B and never adds the qualified employees to it. Changes dollars when a taxpayer states the count without the new hires (lines 16, 17 and 19).
21. **Line 21 from the amounts as entered.** "Multiply line 20 by line 19" (`::face-part-ii::b01`), with line 19 at four places and line 20 in whole dollars (`::all-other-qualified-taxpayers::b01`). The engine multiplies the entered lines and rounds to the nearest dollar. The blind fill did the same. At most $1 against the unrounded figures (5,618 × 0.1667 = $937; $5,617.50 × 1/6 = $936).
22. **A 2025 hire whose first rate is below the floor.** The engine drops the employee entirely, the later and higher rates too (doubt 5). The blind fill did the same. Counting the hours at the later rate would add their credit (a $24.00 start, then 1,400 hours at $26.00: $613 more on line 20).

## Second opinions

- **PolicyEngine-US 2.154.3** (commit fa8c98f4, 2026-11-28), sparse checkout of `variables/gov/states/ca` and `parameters/gov/states/ca`. It does not model the New Employment Credit: its California nonrefundable credits are the child and dependent care credit and the renter's credit, and it has no California minimum-wage parameter. Nothing to compare.
- **IRS Direct File** is federal only. No other reference implementation of FTB 3554 is named in the repository.
- **Blind fill** (15 cases, from the blank form and the booklet only): every dollar line matches the engine. One count differs (case 3, line 17: engine 0, blind -0.5; doubt 8). Line 23 prints 0 in the engine and blank in the blind fill when there is no carryover.

## Confidence

| Field group                                                                              | Confidence                                              |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Lines 17 to 21 (net increase, applicable percentage, tentative credit, credit generated) | Published examples with numbers (Examples 1 to 4)       |
| Worksheet 1 (qualified wage per hour, $57.75 cap, 35%)                                   | Published examples with numbers                         |
| Part I lines 1 to 16 (full-time equivalents, four places, 2,000-hour cap)                | Stated rule                                             |
| Salaried hourly rate                                                                     | Stated rule, "a reasonable way" (decision A153)         |
| Items A to C, base year                                                                  | Stated rule; the stops are an own reading (doubts 3, 4) |
| Lines 22 to 24, 25b, 26                                                                  | Stated rule                                             |
| Line 25a (Schedule P Section A2, order)                                                  | Stated rule; the order is decision A154                 |
| Line 25c                                                                                 | Stated rule; above $5,000,000 of tax: unsupported       |
| Line 27                                                                                  | Stated answer                                           |
| Header, taxpayer generating the credit                                                   | Own reading (doubt 12)                                  |
| Schedule CA (540) wage deduction                                                         | Own reading of silence (doubt 1)                        |
