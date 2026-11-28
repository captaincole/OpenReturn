# Form 8994: open questions

The form is the January 2021 revision. The instructions are the December 2024 revision, "for tax years beginning in 2024 or later" (`irs-8994-inst-2025::sec::which-revision-to-use::b01`). Their What's New says the credit covers "tax years beginning in 2021 through 2025" (`what-s-new::b01`). So a 2025 return follows these two texts.

## Two texts conflict

1. **The applicable percentage above a 100% rate.** The worksheet's line 6 has no limit, and the text says "up to a maximum applicable percentage of 25%" (`column-a-qualifying-employees::b01`). The engine stops at 25%. A `DECISION` in `lines.ts`, row A122 of `docs/rule-decisions.md`. Dollars: only for a policy that pays more than 100% of normal wages.

### The statute in the law library differs from the 2025 instructions

The library holds section 45S as amended for later years (`usc-26-2025::sec::s45s::*`). Its effective dates are statutory notes, which the library does not hold. The instructions decide a 2025 return, so none of these is in the engine: the fact holds the 2025 answers. These differences are for `docs/law-findings.md`:

- **The hourly limit.** Instructions: "The credit with respect to any qualifying employee for any tax year can't exceed an amount equal to the product of the employee's normal hourly wage rate ... and the number of hours" (`irs-8994-inst-2025::sec::how-to-figure-the-credit::b01`). Statute: "The wages taken into account under subsection (a) with respect to any employee for any taxable year shall not exceed an amount equal to the product of the normal hourly wage rate" (`usc-26-2025::sec::s45s::b`). The engine limits the credit.
- **Qualifying employee.** Instructions: employed "for 1 year or more"; "An employee isn't required to work a minimum number of hours per year to be a qualifying employee" (`qualifying-employee::b01`, `compensation-limit-per-year::b01`). Statute: "for 1 year or more (or, at the election of the employer, for not less than 6 months)", compensation "determined on an annualized basis", and "customarily employed for not less than 20 hours per week" (`usc-26-2025::sec::s45s::d`).
- **Insurance premiums.** Statute: a second measure, "the applicable percentage of the total amount of premiums paid or incurred" for an insurance policy (`usc-26-2025::sec::s45s::a-1`, (B)). The instructions and the form have only wages.
- **State leave.** Instructions: state leave "isn't taken into account for any purpose" in the amount the employer provides (`minimum-paid-leave-requirements::b01`). Statute: it "shall be taken into account in determining the amount of paid family and medical leave provided by the employer" but not in the credit (`usc-26-2025::sec::s45s::c-4`).
- **Aggregation.** Instructions: employers are aggregated under section 52(a) and (b) only for the election, "not aggregated for any other purpose, including figuring the credit" (`aggregation-rules::b01`). Statute: persons treated as one employer under section 414(b) and (c) "shall be treated as a single employer" (`usc-26-2025::sec::s45s::c-3`).

## Should we do this now

Each item is a doubt with no conflicting text. The engine has a default for each.

2. **Which 12 weeks count.** Done, by default. "The amount of family and medical leave that may be taken into account ... may not exceed 12 weeks" (`how-to-figure-the-credit::b01`). The text does not say which weeks count when the rate changes. The engine counts the periods in the order recorded (the order taken). A period that gives no credit (before the first anniversary, unpaid, or a rate under 50%) uses none of the 12 weeks: it is not "taken into account". A period that crosses the limit counts in part, its hours and wages by the same share of its weeks. Changes dollars only with more than 12 weeks at two rates.
3. **Other credits' wages inside a period cut by the 12 weeks.** Done, by default. The wages used for another credit come out of the period's wages before the 12-week share (`how-to-figure-the-credit::b04`). So they are taken as spread evenly over the period. Changes dollars only with more than 12 weeks and another credit on the same employee.
4. **The hourly limit counts the hours within the 12 weeks.** Done, by default. "The credit ... can't exceed ... the employee's normal hourly wage rate ... and the number of hours ... for which family and medical leave is taken" (`how-to-figure-the-credit::b01`). The engine uses the counted hours. The limit binds only when the stated wages are more than four times the normal wage for the hours.
5. **The policy is one answer for the return.** Not now: a policy fact for each employer is needed only for a joint return with two employers whose policies differ. Questions A, B and D ask about "your written policy". The engine has one policy fact for the return, used for every business and farm. No dollars when the answers agree.
6. **Prior-year compensation is the 2024 amount as paid.** Done, by default. The instructions give the limit ($93,000) and no annualizing rule for an employee hired during 2024 (`qualifying-employee::b01`). The engine compares the stated amount. The statute in the library annualizes (see above).
7. **Rounding.** Done. Column (d) keeps the cents; line 1 rounds the total once (the whole-dollar rule). How To Figure Example 2 gives $1,281.25, so line 1 is $1,281.
8. **The split of line 1 among employers.** Done, by default. Line 1 lowers "your deduction for salaries and wages" (`line-1::b01`). With a business and a farm, the engine splits line 1 by each one's column (d) total, in whole dollars that add to line 1.
9. **A farm's stated employment credits.** Not now: the fix changes the farm fact (see "Proposals for a discussion"). A farm fact's `employmentCredits` holds the stated wage credits of Schedule F line 22. When it already holds a Form 8994 credit and an employee fact figures one, the farm's labor goes down twice. The amount does not name its form, so the engine cannot tell. Schedule CA line 6 is already a gap for a farm with stated employment credits (`state/ca/schedule-ca/answerLines.ts`). Changes dollars only when both are stated.
10. **Not claiming the credit.** Done, by the repository's pattern. "You can claim or elect not to claim" the credit (`general-instructions::b01`). The employee facts are the claim, as for Forms 5884 and 8882. The decision `decisions.scope.must_file_8994` = false with employee facts is a gap on Form 3800 line 4j: the facts layer, which lowers the wages, reads no decision.
11. **California gives the wage reduction back.** Done. Section 280C(a) "shall not apply" for California (`ca-rtc-2025::sec::s17270::b`), and FTB Pub. 1001 puts a federal wage credit "that reduced the federal deduction for wages" on Schedule CA line 3, 5 or 6, column B (`ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b07`). The figured credit is an entry with `californiaAddsBack` (`facts/kinds/activitiesOnReturn.ts`) and in `FARM_LABOR_CREDITS` (`facts/kinds/farm.ts`). Both scenarios are federal only, so a unit test runs them as California residents (`tests/unit/federal/8994/form.test.ts`): `dav` has $4,221 on Schedule CA line 3 column B, `eldrin` $1,710 on line 6 column B, and Form 540 line 14 takes each. No California scenario: a third taxpayer adds no rule.
12. **Form 3800 column (c) with a K-1 and the taxpayer's own credit.** Not now: it is Form 3800's rule for every credit line. Line 4j column (a) shows 2 items and column (c) the K-1's EIN, with both rows in Part V. The instructions say "enter the EIN of the pass-through entity allocating the greatest amount of the credit to you in Part III, column (c)" (`irs-3800-inst-2025::sec::transferees-of-eligible-credits-under-section::b04`). No dollars change.

## Pattern change

- **A stated Form 8994 credit next to a figured one.** Before: a stated line 4j credit with a business (`facts/kinds/generalBusinessCredit.ts`) always lowered that business's wages. After: next to employee facts it is a gap on Form 3800 line 4j and no longer lowers the wages (`statedWageCreditsBesideForm8994` in `facts/kinds/paidFamilyLeave.ts`), so the wages go down once; alone it works as before.
- **A stated credit from a pass-through entity.** Before: a stated line 4j credit that names its pass-through entity went straight to Form 3800 line 4j. After: when Form 8994 files, it is on Form 8994 line 2 next to a K-1, and line 3 carries it to line 4j; when the form does not file, it goes straight to line 4j as before. Line 4j is not in `ENGINE_FORM_LINES` (3800/rows.ts), because that list makes every stated credit of a line a gap, also one alone or one from a pass-through entity.

## Proposals for a discussion

- **Split a farm's stated employment credits by form.** The farm fact's `employmentCredits` is one amount for Forms 5884, 8844, 8932 and 8994. A field for each form would let the engine drop a stated Form 8994 amount once the employee facts figure one (item 9), and would let Schedule CA line 6 give back the right amount.

## Second opinions

- **Blind fill** (15 cases, `.scratch/blind`): no difference on lines 1 to 3, not even blank against 0. The blind preparer's doubts with dollars are items 1 (rate above 100%), 2 (which 12 weeks), 4 (the hourly limit; the statute limits the wages, see above) and 7 (rounding: three rows of $563.625 give $1,691 with one rounding, $1,692 with a rounding per row). Each follows the engine's default.
- **An individual whose only source is a K-1.** The blind fill did not file the form: other filers "must not complete or file this form if their only source for this credit is a partnership or S corporation" (`general-instructions::b01`), and the credit goes on Form 3800 Part III line 4j (`line-2::b01`). The engine does the same. No dollars change.
- **PolicyEngine-US** 2.154.2 (commit c1fea42a38, 2026-11-27): it does not model the credit. `general_business_credit` is a bare input with no formula, and no variable or parameter under `gov/irs` names section 45S, family and medical leave or the section 414(q) amount. Nothing was compared.
- **Other projects.** The repository names no other reference implementation that models Form 8994. IRS Direct File (issue #140) does not support business credits.
- **Page check** (2026-11-27): every printed value of `dav` and `eldrin` on Form 8994, Schedule C or F, Form 3800, Schedule 3 and Form 1040 matches the hand check in each README.

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Header: name, identifying number | stated rule |
| Questions A, B, D | stated rule (the taxpayer's answers) |
| Question C | stated rule (`line-c::b01`) |
| Line 1: applicable percentage | published example with numbers (Applicable Percentage Examples 1, 2) |
| Line 1: credit per employee | published example with numbers (How To Figure Examples 1, 2; the qualifying-employee example) |
| Line 1: 12-week and hourly limits, other credits' wages | stated rule, own reading for the order (items 2 to 4) |
| Line 2 | stated rule (`line-2::b01`) |
| Line 3 | stated rule (the form's arithmetic) |
