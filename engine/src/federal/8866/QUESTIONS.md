# Form 8866 — doubts and defaults

The form is Rev. December 2025 (`irs-8866-face-2025`); its instructions are `irs-8866-inst-2025`. They have no example with numbers. Their rate table, Table 1 (`line-10::b01`), is a unit test (`tests/unit/federal/8866/lines.test.ts`). The statute was read for the interest rule: 167(g)(2)(C) uses "the adjusted overpayment rate (as defined in section 460(b)(7)), compounded daily" (`usc-26-2025::sec::s167::g-2-C`), as the instructions say.

Form 8866 follows Form 8697 Part I exactly. It uses the same interest function (`federal/8697/interest.ts`), the same rate table, the same totals and net lines (`federal/8697/lines.ts`), the same gaps, the same copies, and the same receiver: net interest owed goes to Schedule 2 line 17n, and interest to be refunded is claimed on the form itself, filed separately.

## Two texts conflict

- **Line 2, column (c) (row 8866-1).** The heading adds columns (a) and (b). The line 2 instruction says the sum of all line 2 amounts, zero, shows in 2(c) (`line-2::b01`). The engine adds (a) and (b), as Form 8697 does (row A70).

## Should we do this now

Each item is a default with no conflicting text. Each one ends with "Done" or with the reason it waits.

1. **Table 1 agrees with the quarterly rulings.** Unlike Form 8697's Table 1 (row A69), every row of Form 8866's Table 1 agrees with the engine's section 6621 table, including 6% from January 1, 2019 and 4% from April 1, 2022. Changes dollars: no. Done.
2. **Leap years.** Table 1 names "1/1/24 12/31/24 8% 69 623", a 366-day table. The engine uses 366 days for 2024, as for Form 8697. Changes dollars: no. Done.
3. **The due date of each return.** "from the due date (not including extensions) of the return for the prior year" (`lines-7-and-8::b01`). The engine uses April 15 after each calendar year. It does not move the date for a weekend or a disaster postponement (Form 8697 QUESTIONS.md, item 1). Changes dollars: yes, a few days of interest. Not now: the date comes from the interest function that Forms 8621, 8697 and 8866 share, so a change belongs in its own pull request for all three.
4. **The end date.** "until the earlier of: The due date ... of the return for the recomputation year, or The date the return for the recomputation year is filed and any income tax due for that year has been fully paid" (`lines-7-and-8::b01`). The fact may state the filed-and-paid date; without it, April 15, 2026. Changes dollars: yes, less interest for an early return. Done.
5. **Calendar years only.** Each "Year ended" is month 12; the top line prints 01/01/2025 and 12/31/2025. Changes dollars: no. Done.
6. **The recomputation-year column.** Line 1 is Form 1040 line 15 ("Enter the month and year for the recomputation year listed at the top", `identifying-number::b01`); the taxpayer states lines 2 and 4. No line reads this column. Changes dollars: no. Done.
7. **Later forms.** "On the additional Forms 8866, enter your name, identifying number, and tax year. Complete lines 1 through 8 (as applicable), but do not enter totals in column (c)" (`identifying-number::b01`). A later copy prints the next columns, the name, the SSN and the top line. It leaves the recomputation-year column, items B and C, the address, column (c) and lines 9 and 10 blank. The same block goes on: "Enter totals only in column (c) of the first Form 8866." So column (c) and lines 9a and 10 of the first form add the prior years of every copy, not only its columns (a) and (b). The blind fill of a three-year case added only the first form's two columns (with isam's first data: line 10 $995, where the engine had $1,204); the text settles it for the engine. Changes dollars: no. Done.
8. **Equal totals, no change.** Lines 9a and 10 each take "the excess"; equal totals leave both blank. A column with line 6 of 0 has neither line 7 nor line 8. Changes dollars: no. Done.
9. **Schedule 2 line 17n with neither form.** Line 17n was unsupported before with no Form 8697, because Form 8866 had no rules. It stays unsupported when neither form files, as lines 17e and 17f do after Form 8853 got rules, so no scenario's result changes. Its reason now names both forms (`NO_LOOK_BACK_FORM`). Changes dollars: no. Done.
10. **The address.** "Enter your address only if you are filing this form separately" (`specific-instructions::b01`). The form files separately only with interest to be refunded (`interest-to-be-refunded-to-you::b01`), so the address prints only with an amount on line 9a. Changes dollars: no. Done.
11. **Item A.** "If you are an individual, enter your social security number. Other filers must use their EIN" (`identifying-number::b01`). The engine prepares an individual return: the primary taxpayer's SSN, also on a joint return. Changes dollars: no. Done.
12. **Item B.** Individual is checked on the first copy; the entity boxes stay unchecked. Changes dollars: no. Done.
13. **Item C's EIN.** The fact states the entity's EIN; it prints as 9 digits with the dash. A stated EIN that is not 9 digits is a gap on that box only. Changes dollars: no. Done.
14. **The signature section.** "Complete this section only if this form is being filed separately" (the form face); "You do not have to sign Form 8866 and the paid preparer section does not have to be completed" with the return (`change-of-taxpayer::b02`). The paid-preparer fields are blank: the engine prepares the taxpayer's own return, as on Form 8697. Changes dollars: no. Done.
15. **Rounding.** Each stated amount rounds to the nearest dollar. Each column's interest keeps its cents until it prints; the totals keep the cents and round once (`CLAUDE.md`, a total of computed rows). The blind fill rounded each column first and added the rounded amounts; the instructions do not say which. The two methods agreed in all 13 blind cases. Changes dollars: $1 at most. Done.
16. **Carrybacks and carryovers.** Source: `line-3::b01` (a negative line 3 is a look-back NOL) and the exceptions of `lines-7-and-8::b01` and `b02`. When line 1 or line 3 of a prior year is below 0, or the fact marks a carryover, lines 7, 8, column (c), 9a, 10 and Schedule 2 line 17n are unsupported. Lines 1 to 6 still print. Changes dollars: the engine stops. Not now: the interest then runs over other periods for each carryback year, a second computation the instructions describe in words only, with no example to test it against.
17. **The rate before 1999.** The engine's table has the underpayment rate only before 1999, when an individual's overpayment rate was lower. Property placed in service after September 13, 1995 can have such a year. The interest is then unsupported. Changes dollars: the engine stops. Not now: a year before 1999 is a look-back of more than 26 years, which no common return has, and it needs a second rate table.
18. **The exceptions to the look-back.** The $100,000 basis exception (`who-must-file::b01`), the 10% exception (`recomputation-year::b01`), and discounting of later costs (`additional-costs::b01`) are settled before the fact is recorded: the taxpayer states line 2 after them. Changes dollars: no. Done.
19. **The pass-through entity rule of line 6.** "Pass-through entities. Multiply the amount on line 2 by the applicable regular tax rate" (`line-6::b01`, `b02`), and "Pass-through entities: Skip lines 1, 3, 4, and 5" (the form face). These are for an entity's own Form 8866. The engine prepares an individual's return: an owner fills lines 1 to 6 with the line 2 amounts from the entity's statement (`line-2::b02`). Changes dollars: no. Done.
20. **Interest on the refund later.** "Report the amount on line 9a ... as interest income on your income tax return for the tax year in which it is received" (`line-9a::b01`). That is a later return. Changes dollars: no. Done.
21. **Line 10 is not deductible for an individual** (`line-10::b01`). Nothing goes to Schedule A or C. Changes dollars: no. Done.
22. **Schedule 2 files for look-back interest alone (tax review, 2026-11-29).** "include any interest due in the appropriate line on your return (for example, 2025 Schedule 2 (Form 1040), Part II, line 17n ...)" (`change-of-taxpayer::b02`). Before, Schedule 2 filed only when another tax made it file, so on a W-2 return Form 8866 line 10 never reached Form 1040 line 23. Now `resolveSchedule2Info` has a feeder for Form 8866 and one for Form 8697 (`form8866ReachesSchedule2`, `form8697ReachesSchedule2`): interest owed above 0, or a gap, files Schedule 2. Interest to be refunded alone does not. Changes dollars: yes, for a return with no other Schedule 2 tax (a W-2 return with isam's look-back: line 24 rises by $1,233). No existing scenario changes. Done.
23. **isam's 2022 tax as reported (tax review, 2026-11-29).** The README says each tax is the year's single rate schedule, but the 2022 tax as reported was $16,636; the 2022 schedule on $95,000 gives $16,517. The fact now says $16,517, so line 10 is $1,233 (was $1,204). Done.

## Second opinions

- **PolicyEngine-US 2.154.4 (commit 8769cc75bc).** It does not model the look-back method: no variable or parameter names section 167(g), section 460(b), Form 8866 or Form 8697, and it has no overpayment-rate table. Nothing to compare.
- **Other projects.** The repository names no other reference implementation that models this form. IRS Direct File does not cover it.
- **Blind fill (13 cases).** Every line agreed except one three-year case: the totals of the first form (item 7). The engine follows the text there.

## Pattern change

These are proposals for a discussion. The engine makes none of them now.

- **The K-1 look-back statement as an input document.** Before: the taxpayer states the line 2 amounts a pass-through entity sends with Schedule K-1 (`pass-through-entities::b01`, `line-2::b02`). After: Cade reads the entity's statement as a document; it has no official form, so its shape is a person's decision (the same proposal as Form 8697's).
- **Statements the engine writes.** Before: item C with more than one entity is unsupported, and the line 2 schedule of each property (`line-2::b01`) is not written. After: the engine writes an attached statement for each, a new kind of output that other forms would share.

## Confidence by field group

| Field group                                   | Confidence                                                                                                                                           |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header: recomputation year, name, SSN, item B | Stated rule                                                                                                                                          |
| Header: address, item C                       | Stated rule                                                                                                                                          |
| Lines 1–6, columns (a) and (b)                | Stated rule (stated amounts)                                                                                                                         |
| Recomputation-year column, lines 1–4          | Stated rule; line 1 from Form 1040 line 15 is own reading (item 6)                                                                                   |
| Lines 7 and 8 (interest)                      | Stated rule (daily compounding, accrual periods, Table 1 rates); the accrual-period example is Form 8697's (`irs-8697-inst-2025::sec::line-11::b03`) |
| Column (c): lines 2, 7, 8                     | Stated rule; 2(c) decided (8866-1)                                                                                                                   |
| Lines 9a and 10                               | Stated rule                                                                                                                                          |
| Lines 9b–9d                                   | Stated rule                                                                                                                                          |
| Paid preparer                                 | Own reading (blank, item 14)                                                                                                                         |
| Interest with a carryback or carryover        | Unsupported                                                                                                                                          |
| Item C with more than one entity              | Unsupported                                                                                                                                          |
