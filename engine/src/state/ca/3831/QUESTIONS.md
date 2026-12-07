# FTB 3831 — open questions

The 2025 form and its instructions (`ca-3831-form-2025`) and R&TC 17053.80 decide most lines. These are the places they do not settle.

## The dates and the 2025 amounts

The credit is for "taxable years beginning on or after January 1, 2022, and before January 1, 2027" (`ca-3831-form-2025::sec::homeless-hiring-tax-credit::b01`; `ca-rtc-2025::sec::s17053.80::a-1`). 2025 is inside it. The chart (`::credit-amount::b01`) and the $30,000 limit (the form, line 1) are fixed by the statute, not indexed. The carryover lasts three years (`::h-carryover::b01`).

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in this folder's `DECISIONS.md`.

1. **The order in Schedule P (540) Section A2 (3831-1).** Code 244 (three years) comes after the film and LAMBRA credits and before code 234 (`creditUsed.ts`). FTB 3554, 3814, 3548, 3547 and 3540 count it before their own line.
2. **The $30,000 limit and the K-1 credits (3831-2).** Only line 1 is limited; line 2 adds in full (`ownCredit.ts`).

## Should we do this now

Each item is a doubt with no conflicting text. It says what the engine does, and why the rest waits.

1. **Worksheet 1 is filled. Done.** "Do not attach to form FTB 3831. Keep for your records" (Worksheet 1). The worksheet is on page 3 of the form PDF, so the engine fills it for the preparer's record: the name, the hours and the chart's credit of each claimed individual, and line 2. No dollars: line 1 is the same either way. A person who files only page 1 drops pages 2 and 3.
2. **More than 20 individuals. Done as a named gap.** Worksheet 1 has 20 rows. Line 1 and Worksheet 1 line 2 add every row; row 20 is a named gap when there are more. Not repeated with copies: the worksheet is not attached to the return, and line 1 already counts every individual. No dollars.
3. **Fractional hours. Done.** The chart prints whole hours ("500 - 999"). The engine uses "at least" each band's first hour, as 17053.80(a)(2) words it ("at least 500 hours, but fewer than 1,000 hours", `ca-rtc-2025::sec::s17053.80::a-2`). 999.5 hours is $2,500. The same as the chart for whole hours.
4. **An individual with no reservation. Done.** "If you do not have a tentative credit reservation for an eligible individual, you cannot claim the credit for that individual" (`::line-1::b01`). The engine leaves that individual off Worksheet 1 and answers Question A for the ones claimed: "Yes" with at least one reservation, "No" with none: then Worksheet 1 and line 1 are blank. Changes dollars only against a reading that stops the whole form for one missing reservation.
5. **Question A with no business. Done.** "Investors of pass-through entities, check the 'No' box for Question A and start on line 2" (`::specific-line-instructions::b01`). A taxpayer with only a carryover is not named; the engine checks "No" too. No dollars.
6. **The taxpayer generating the credit. Done.** With several K-1 credits, or only a carryover, no one entity generated it, and the engine names the taxpayer (the spouse when the spouse owns the business), as FTB 3554 does. With one K-1 credit and no business, it names the entity with its FEIN. No dollars.
7. **The 120% wage test and UIC withholding. Done.** A qualified taxpayer "pays wages equal to or greater than 120% of minimum wage subject to withholding under Division 6 of the unemployment insurance code" (`::page-2-ftb-3831-instructions::b01`; R&TC 17053.80(b)(3), (b)(8)), $19.80 an hour at the 2025 minimum wage of $16.50. Optional employer-level (`paysAtLeast120PercentMinimumWage`, `wagesSubjectToUicWithholding`) and individual-level (`hourlyWage`, `wagesSubjectToUicWithholding`) fields disallow non-qualifying employers or individuals when stated (`ownCredit.ts`); when absent, stated individuals are assumed qualified.
8. **The certificate's year. Done.** The HHTC certificate "shall expire one year after date of issuance" (`::d-hhtc-certificate::b01`; R&TC 17053.80(b)(4)(B), (c)(4)). Optional individual fields (`hasHhtcCertificate`, `certificateIssuedDate`, `hoursWorkedWhileCertified`) exclude uncertified hires and certificates expired before 2025 (or issued after 2025), cap mid-2025 expired certificates to pre-expiration hours when stated, and report an unsupported gap when a 2024 certificate expired mid-2025 without `hoursWorkedWhileCertified` (`ownCredit.ts`).
9. **The wage deduction. Done.** "The qualified taxpayer must reduce any wage deduction claimed on their income tax returns by the amount of the HHTC allowed for the taxable year, including any credit carried forward to future years" (`::f-limitations::b01`); 17053.80(f), "by the amount of the credit allowed by this section" (`ca-rtc-2025::sec::s17053.80::f`). The two texts agree: the reduction is line 1, used or carried, never line 5a. The engine puts it in Schedule CA (540) column C: line 3 for Schedule C wages, line 6 for Schedule F labor (`deductionReduction.ts`). The carryover (line 3) reduced the wages of the year it was allowed, so it reduces nothing now.
10. **A K-1 credit and the wage deduction. Done.** The pass-through entity is the qualified taxpayer/employer that reduces its own wage deduction on its California entity return (R&TC 17053.80(b)(8), (f); `::f-limitations::b01`), which reaches the owner through California Schedule K-1 column (c) (`caK1ScheduleEAdjustment`). FTB 3831 therefore returns 0 on Schedule CA (540) line 5 column C (`deductionReduction.ts`), matching FTB 3814.
11. **Wages for this credit and another California hiring credit. Done: no 2025 overlap.** Neither FTB 3831 nor 17053.80 bars wages that count for another credit, and FTB 3554 (17053.73) has no bar either: an employee can count for both, with this credit's wage reduction alone. The bar sits in the Main Street hiring credit, 17053.71(b)(2)(B): a qualified employee "shall not include an employee whose qualified wages are included in calculating any other credit allowed under this part" (`ca-rtc-2025::sec::s17053.71::b-2`). That credit has no 2025 hires (only FTB 3540 carryovers), so no 2025 wages meet both. No dollars today.
12. **Line 3 and the three-year carryover. Not now:** aging needs each earlier year's credit, which no fact holds. The carryover is stated: "Enter the credit amount from the 2024 form FTB 3831, line 6" (`::line-3::b01`). Line 6 follows the form's arithmetic, so a 2022 credit not used in 2025 stays in it.
13. **S corporations' one third. Out of scope:** it limits the entity's own return. "S corporations may claim only 1/3 of the credit against the 1.5% entity level tax" (`::f-limitations::b01`). A shareholder's K-1 credit is stated in full ("S corporations can pass through 100% of the credit").
14. **One business. Not now:** a second business is a new fact and a second copy, and no scenario has one. A joint return where each spouse employs eligible individuals in a separate business would need two FTB 3831s.
15. **Form 540NR. Not now:** a named gap, as for FTB 3554, because the Form 540NR credit chain has no Section A2 model yet.
16. **Lines 5b and 5c. Done.** 5b is 0 for an individual ("If you are not a corporation, enter -0-"). 5c is 0 with Form 540 line 35 at $5,000,000 or less; above it the line is a named gap.
17. **"If no, stop" and a carryover. Done.** The form: "A. Did the business receive a tentative credit reservation for each claimed eligible individual? ... If no, stop" (`::face-header::b01`). A business with no reservation this year but a 2024 line 6 checks "No". The engine stops only line 1 and still takes the carryover on line 3 ("the credit amount from the 2024 form FTB 3831, line 6", `::line-3::b01`), as investors "start on line 2" (`::specific-line-instructions::b01`). The blind fill answered "Yes" for that case (no individual is claimed, so none lacks a reservation) and reached the same lines. Changes dollars only against a reading that stops the whole form: the carryover would then wait a year. A doubt, not a conflict: no text says a carryover is lost.
18. **The statement of K-1 entities for line 2. Not now:** the engine prints no attached statements for any form. "In addition, attach a statement to form FTB 3831 showing the names and identification numbers of the entities from which the credits were passed through or allocated to you" (`::line-2::b01`, ending in `::line-2::b02`). Each K-1 credit fact holds the entity's name and ID, so a later statement page can print them. No dollars.
19. **Schedule S line 2 in a locked scenario. Done by a unit test.** Line 2 takes FTB 3831 line 5a off Form 540 line 35 (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`). Neither `vanin` nor `willim` files Schedule S, so the unit test `tests/unit/state/ca/3831/form.test.ts` adds `elyas`'s other-state tax to `vanin` and checks line 2 at $6,927 ($13,584 less $6,657). No scenario is added: a third made-up taxpayer for one subtraction adds a golden set for little gain.

## Blind fill

A preparer filled 14 cases by hand from the form and its instructions only (2026-11-28). The dollars agree in 13. In the 14th (three individuals with 2,000, 1,500 and 1,000 hours) the blind fill wrote $30,000 on line 1; the chart gives $10,000 + $7,500 + $5,000 = $22,500 (`::credit-amount::b01`), the engine's amount. The other differences are blank against 0 (lines 3 and 5c) and Question A with only a carryover or only K-1 credits (doubts 5 and 17).

## Second opinions

- **PolicyEngine-US** (2.154.4, commit 8769cc75bc), `variables/gov/states/ca` and `parameters/gov/states/ca`: no Homeless Hiring Tax Credit (no file names it; its California credits are the renter, dependent care, earned income, young child and foster youth credits). Nothing to compare.
- **IRS Direct File** covers federal returns only, with no California credit. Nothing to compare.

## Proposals for a discussion

None. The form uses the existing Schedule P (540) Section A2 chain, the Schedule CA (540) column C entries of FTB 3814 and FTB 3547, and stated-answer facts.

## Pattern change

None. Before and after this form, a California credit is a stated record plus one function, placed in the Schedule P (540) section its code names; FTB 3831 follows that pattern and changes none.

## Confidence

| Field group                                           | Confidence                                                       |
| ----------------------------------------------------- | ---------------------------------------------------------------- |
| Worksheet 1 columns (a) to (c), line 2; Part I line 1 | Published example with numbers (Jane Smith, 580 hours, $2,500)   |
| Chart bands and the $30,000 limit                     | Stated rule                                                      |
| Question A                                            | Stated rule; the per-individual reading is own reading (doubt 4) |
| Lines 2 to 4, 5b, 6                                   | Stated rule; the limit on line 2 is decision 3831-2              |
| Line 5a (Schedule P Section A2, order)                | Stated rule; the order is decision 3831-1                        |
| Line 5c                                               | Stated rule; above $5,000,000 of tax: unsupported                |
| Header, taxpayer generating the credit                | Own reading (doubt 6)                                            |
| Schedule CA (540) lines 3 and 6 column C              | Stated rule (entity-level line 2 is reflected on K-1, doubt 10)  |
| Worksheet 1 row 20 with more than 20 individuals      | Unsupported (doubt 2)                                            |
| Schedule S line 2                                     | Stated rule; unit test with vanin and an other-state tax         |
