# FTB 3554 — open questions

The 2025 booklet (`ca-3554-booklet-2025`) and R&TC 17053.73 decide most lines. These are the places they do not settle.

## The dates

The credit is for "each taxable year beginning on or after January 1, 2014, and before January 1, 2026" (`ca-3554-booklet-2025::sec::new-employment-credit::b01`; `ca-rtc-2025::sec::s17053.73::a-1`). So 2025 is the last year with a current credit, and the engine figures the whole form. A 2026 return will hold only carryovers and recapture (17053.73(n)(2) keeps the section for employees hired before 2026).

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `docs/rule-decisions.md`.

1. **A salaried employee's hourly wage (A170).** The booklet: "A reasonable way to do this would be to divide the annualized salary by 2,000 hours" (`ca-3554-booklet-2025::sec::e-qualified-wages::b01`). The statute names no method, "or an equivalent amount for salaried employees" (`ca-rtc-2025::sec::s17053.73::b-15-A-ii-I`). The engine divides by 2,000 (`creditLines.ts`).
2. **The order in Schedule P (540) Section A2 (A171).** Section A2 sets no order (`ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01`); Section B2 puts limited carryovers first (`::section-b2-instructions::b01`). Code 234 (five years) comes after the film and LAMBRA credits and before codes 205 and 204 (`creditUsed.ts`). After the join with FTB 3814 it also comes before code 238 (seven years): the shorter carryover first (row A172).
3. **Line 17 below zero.** The form: "If the amount on line 17 is zero or less, stop" (`ca-3554-face-2025::sec::face-part-ii::b01`). Example 3: the increase "cannot be less than 0" (`ca-3554-booklet-2025::sec::example-3::b01`). The engine prints 0 and stops. The blind fill printed the difference (-0.5000). No dollars: the form stops either way, so no decision row.

## Should we do this now

1. **The wage deduction is not reduced.** Not now: no text asks for it. The booklet and R&TC 17053.73 have no such rule. Other California hiring credits do: 17053.71(e), "A deduction otherwise allowed under this part for qualified wages shall be reduced by the amount of the credit" (`ca-rtc-2025::sec::s17053.71::e`), and 17053.80(f) (`ca-rtc-2025::sec::s17053.80::f`). Schedule CA (540) instructions and FTB Pub 1001 list no adjustment for this credit. Schedule CA (540) does not change. Changes dollars only if a person finds a rule.
2. **Wages for two California credits.** Not now: the bar sits in the other credit's statute, 17053.71(b)(2)(B), "shall not include an employee whose qualified wages are included in calculating any other credit" (`ca-rtc-2025::sec::s17053.71::b-2`), and FTB 3831 (homeless hiring) has no rules in the engine. No dollars today.
3. **Item A "If no, stop."** Done: the engine stops the own credit there (items B and C, Part I and lines 17 to 21 blank). Lines 22 to 27 still fill: "Investors of pass-through entities, start on line 22" (`::questions-a-through-c::b01`).
4. **An excluded business.** Done: "To be a qualified taxpayer, your primary PBA code or NAICS code must not be an excluded one" (`::g-excluded-businesses::b01`). The form has no stop for it; the engine stops after item C, like item A.
5. **The starting-wage test.** Done for a 2025 hire only: "Starting wages must be at least 150% of California minimum wage" (`::all-other-qualified-taxpayers::b01`), against the first stated rate. An earlier hire was tested against an earlier year's minimum wage, which the engine has no table for; the TCR and the annual certification covered it. Changes dollars when an earlier hire's starting wage was too low.
6. **A 2025 hire whose first rate is below the floor.** Done: the engine drops the employee entirely, the later and higher rates too (item 5). The blind fill did the same. Counting the hours at the later rate would add their credit (a $24.00 start, then 1,400 hours at $26.00: $613 more on line 20).
7. **The 60-month window.** Not now: "Qualified wages are wages paid during the 60 month period beginning with the first day" of work (`::e-qualified-wages::b01`). For an employee hired in 2020, the window ends during 2025. The fact says to state only hours within the window; the engine does not cut them.
8. **Cents on a salaried rate.** Done: the salary over 2,000 hours can have more than two decimals ($71,111 → $35.5555). The engine keeps them and rounds only line 20 ("Round your answer to the nearest whole dollar amount", `::all-other-qualified-taxpayers::b01`). At most $1.
9. **Line 18 counts people.** Done: the examples divide by "2 qualified full-time employees" (`::example-1::b04`), not by their full-time equivalents. Published example.
10. **No qualified employee.** Done: with line 18 at 0, line 19 has no denominator, and the engine stops after line 18.
11. **Lines 1 to 7 of a new business.** Done: "Enter zero on line 8" (`::base-year::b03`); lines 1 to 7 stay blank.
12. **The taxpayer generating the credit.** Done: with several K-1 credits, or only a carryover or a recapture, no one entity generated it, and the engine names the taxpayer (the spouse when the spouse owns the business). With one K-1 credit and no business, it names the entity with its FEIN.
13. **A sexually oriented business** can never qualify (`::g-excluded-businesses::b03`; R&TC 17053.73(b)(14)(C)(v)(I), (b)(18)(C)(i)). Done: optional `sexuallyOrientedBusiness` on the business fact stops the own credit regardless of small-business gross receipts and skips requiring `priorYearGrossReceipts`; absent, the business is not one.
14. **Relocating businesses** need written offers to the employees at the old place (`::relocating-businesses::b01`; R&TC 17053.73(a)(4)). Done: optional `relocatedToDgaWithoutComparableOffers` on the business fact requires `priorYearGrossReceipts` for non-SEAL businesses and disallows the own credit when `>= $2,000,000` (small businesses under § 17053.73(a)(4)(C) and SEAL businesses stay exempt); a TCR is not an FTB determination of eligibility (R&TC 17053.73(e)(5)).
15. **Line 23 and the five-year carryover.** Not now: the carryover is stated, a carryover still within its five years (`::j-carryover::b01`). The engine does not age it; that needs each year's credit, which no fact holds.
16. **Line 27.** Done as a stated answer: "the amount for that taxable year and all prior taxable years attributed to qualified wages paid to that employee" (`::k-recapture::b01`). Blank when 0. Form 540 line 63 adds it. Not now: the 540 booklet also says to write the form number next to the amount (`ca-540-inst-2025::sec::line-63-other-taxes-and-credit-recapture::b02`); Form 540 line 63 has no widget for it.
17. **One business.** Not now: the fact holds one business. A joint return where each spouse runs a business with qualified employees would need two FTB 3554s. 17053.73(h)(2) treats unincorporated businesses under common control as one employer, so the numbers may still combine; a second business is a new fact and a second copy.
18. **The fourth Section A2 credit.** Done: Schedule P (540) Section A2 lines 6 to 9 are filled, so code 234 takes line 9 when three earlier credits precede it; a fifth Section A2 credit (four preceding credits) needs a continuation statement and is a named gap.
19. **Form 540NR.** Not now: a named gap, as for FTB 3547. Lines 58 to 63 of Form 540NR name FTB 3554, and the Form 540NR credit chain has no Section A2 model yet.
20. **The 2025 head count includes the qualified employees.** Done: lines 9 to 15 count every full-time employee of the year (`ca-3554-face-2025::sec::face-part-i::b01`, `::b02`), the new hires among them. The engine reads the stated head count as the whole of Section B and never adds the qualified employees to it; the fact says so. Changes dollars when a taxpayer states the count without the new hires (lines 16, 17 and 19). The bodewhin scenario's 2025 hourly list holds Tamsin's 1,800 hours (a tax review found her missing, 2026-11-28).
21. **Line 21 from the amounts as entered.** Done: "Multiply line 20 by line 19" (`::face-part-ii::b01`), with line 19 at four places and line 20 in whole dollars (`::all-other-qualified-taxpayers::b01`). The engine multiplies the entered lines and rounds to the nearest dollar. The blind fill did the same. At most $1 against the unrounded figures (5,618 × 0.1667 = $937; $5,617.50 × 1/6 = $936).

## Pattern change

None. The form uses the existing Schedule P (540) Section A2 chain, the stated-answer facts and the California later-forms registry.

## Second opinions

- **PolicyEngine-US 2.154.3** (commit fa8c98f4, 2026-11-28), sparse checkout of `variables/gov/states/ca` and `parameters/gov/states/ca`. It does not model the New Employment Credit: its California nonrefundable credits are the child and dependent care credit and the renter's credit, and it has no California minimum-wage parameter. Nothing to compare.
- **IRS Direct File** is federal only. No other reference implementation of FTB 3554 is named in the repository.
- **Blind fill** (15 cases, from the blank form and the booklet only): every dollar line matches the engine. One count differs (case 3, line 17: engine 0, blind -0.5; conflict 3). Line 23 prints 0 in the engine and blank in the blind fill when there is no carryover.

## Confidence

| Field group                                                                              | Confidence                                                  |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Lines 17 to 21 (net increase, applicable percentage, tentative credit, credit generated) | Published examples with numbers (Examples 1 to 4)           |
| Worksheet 1 (qualified wage per hour, $57.75 cap, 35%)                                   | Published examples with numbers                             |
| Part I lines 1 to 16 (full-time equivalents, four places, 2,000-hour cap)                | Stated rule                                                 |
| Salaried hourly rate                                                                     | Stated rule, "a reasonable way" (decision A170)             |
| Items A to C, base year                                                                  | Stated rule; the stops are an own reading (items 3, 4)      |
| Lines 22 to 24, 25b, 26                                                                  | Stated rule                                                 |
| Line 25a (Schedule P Section A2, order)                                                  | Stated rule; the order is decision A171                     |
| Line 25c                                                                                 | Stated rule; above $5,000,000 of tax: unsupported           |
| Line 27                                                                                  | Stated answer                                               |
| Header, taxpayer generating the credit                                                   | Own reading (item 12)                                       |
| Schedule CA (540) wage deduction                                                         | Own reading of silence (item 1)                             |
| Schedule S line 2                                                                        | Stated rule; unit test with bodewhin and an other-state tax |
