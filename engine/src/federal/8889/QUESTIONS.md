# Form 8889 (2025): open questions

Each item is a place where the form and its instructions do not settle a rule. The engine applies the default shown. Block ids are in `irs-8889-inst-2025` unless named.

## Two texts conflict

- Line 3 for a married person 55 or older with self-only and family months: decided in `DECISIONS.md`, row 8889-1 (`lines.ts`, monthlyAmount).

## Should we do this now

### 1. Line 3: the coverage on December 1

- Source: "You are treated as having the same HDHP coverage for the entire year as you had on the first day of the last month" (`::line-3::b01`, rule 2); line 1: "check the box for the plan that was in effect for a longer period ... If, on the first day of the last month ... you had family coverage, check the 'family' box" (`::line-1::b01`).
- Doubt: no separate answer gave the December 1 coverage.
- Default: with a change of coverage (`hsa.family_coverage_months`) and line 1 family, the December 1 coverage is asked (`hsa.december_coverage_type`); line 1 self-only means self-only on December 1. Line 3 is the greater of the worksheet and the December amount (rule 4).
- Changes dollars: yes (line 3).
- Now? Done (law audit 8889-F2 and F3). The change itself is an optional answer: Cade records it when the taxpayer says the coverage changed, so a person with one kind of coverage all year gets no question.

### 2. Line 6: the steps when family coverage is not every month

- Source: Step 4, "Determine any other contribution limits that apply for the tax year and add that amount to the result in Step 3" (`::line-6::b02`).
- Doubt: the text does not name the other limits, nor say whether line 4 reduces them.
- Default: the self-only months' chart amounts (with the $1,000 at 55, decision 8889-1); line 4 is subtracted only in Step 1.
- Changes dollars: yes (line 6).
- Now? Done, as the default above.

### 3. Line 6: spouses whose family months differ

- Source: "if you and your spouse are both eligible individuals and either of you has an HDHP with family coverage, you both are treated as having only the family coverage plan" (`::how-to-complete-part-i::b01`).
- Doubt: the engine holds a count of months, not which months. When one spouse has family coverage for part of the year and the other has self-only months, the overlap is unknown.
- Default: family every month for one spouse makes every eligible month of the other family. The case above is unsupported, with its reason, on line 3, and the gap reaches line 13 and Schedule 1 line 13.
- Changes dollars: no for the cases the engine computes.
- Now? Not now: it needs an answer by month, for a rare couple.

### 4. Line 18: the 2024 limits

- Source: "You can use the Line 3 Limitation Chart and Worksheet ... for the year the contribution was made" (`::line-18::b01`).
- Doubt: the 2024 instructions are not in the corpus. The engine uses the 2024 Form 8889 line 3 amounts: $4,150 self-only, $8,300 family, and $1,000 at 55 (`lines.ts`, LIMITS_2024).
- Default: the stated fact gives the 2024 months by coverage, the total contributed for 2024, and the share of the 2024 family limit. The redetermined amount is the 2024 chart for those months; the family amount is multiplied by the share; the $1,000 is not shared (`::line-3::b02`, rule 6).
- Changes dollars: yes (line 18). A failure in December 2025 of the 2025 testing period would use the 2025 limits; the fact names only the 2024 contributions.
- Now? Done, as the default above.

### 5. Line 17b: blank or 0

- Source: "Enter on line 17b only 20% (0.20) of any amount included on line 16 that does not meet any of the exceptions" (`::exceptions-to-the-additional-20-tax::b01`).
- Doubt: when every taxable distribution meets an exception, line 17b could print 0 or stay blank.
- Default: blank, and Schedule 2 line 17c stays blank. Line 21 is blank too when line 20 is 0.
- Changes dollars: no.
- Now? Done.

### 6. Line 17a: the date the exception begins

- Source: "The additional 20% tax does not apply to distributions made after the account beneficiary: Dies, Becomes disabled or Turns age 65" (`::exceptions-to-the-additional-20-tax::b01`).
- Doubt: the 65th birthday is read from the date of birth (65 on or before December 31, 2024 means every 2025 distribution comes after it). For a birthday or a disability in 2025, the taxable part paid before it is a stated amount (`hsa.taxable_before_exception`), because line 15's medical expenses are not tied to one distribution.
- Default: the stated part, capped at line 16. Death is not modeled: a beneficiary's own return after the account holder's death is out of scope (`::death-of-account-beneficiary::b01`).
- Changes dollars: yes (line 17b), when the stated part is wrong.
- Now? Done.

### 7. Line 6 on a separate return

- Source: "Spouses who have separate HSAs and had family coverage under an HDHP at any time during 2025" (`::line-6::b01`); line 1, "regardless of whether you file jointly or separately".
- Doubt: a separate return does not show whether the spouse has an HSA.
- Default: with a family month on a separate return, the engine asks for the taxpayer's percent of the family limit (`hsa.family_limit_share`, 100 when the spouse has no HSA). On a joint return with no stated percent, the split is equal.
- Changes dollars: yes (line 6).
- Now? Done.

### 8. Line 4 with no Form 8853

- Source: "Before you begin: Complete Form 8853 ... if required" (the 8889 form).
- Default: blank when Form 8853 does not file (it was a gap before). The spouse's copy is a gap when Form 8853 files, because Form 8853 does not split lines 1 and 2 by spouse.
- Changes dollars: no.
- Now? Done.

### 9. Schedule CA: Part III income

- Source: "Distributions from an HSA not used for qualified medical expenses, and included in federal income, are not taxable for California purposes" (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03`).
- Doubt: the California instruction names only distributions. Form 8889 line 20 (the last-month rule and a failed funding distribution) is in Schedule 1 line 8f too.
- Default: Schedule CA line 8f column B takes line 16 of each Form 8889, not line 20.
- Changes dollars: yes, for a California filer with Part III income.
- Now? Not now: it is a change to Schedule CA, outside this form, and its instruction names only distributions.

### 10. Line 3: the last-month rule answer is never asked

- Source: "Last-month rule. You may consider yourself an "eligible individual" for the entire year if you are an eligible individual on the 1st day of the last month of the tax year (December 1, for most individuals)" (`::who-must-file::b02`).
- Doubt: `hsa.eligible_on_december_1` is an optional answer. A person with fewer than 12 months who was eligible on December 1 gets the month-by-month limit unless the answer is stated. Example: self-only from July 1, under 55, $4,300 contributed: line 3 and line 13 are $2,150; with the answer, $4,300.
- Default: with fewer than 12 months the answer is asked and line 3 waits for it; with 12 months the person was eligible on December 1. After a change of coverage with line 1 family, the December 1 coverage is asked too (`hsa.december_coverage_type`).
- Changes dollars: yes (line 3, line 13).
- Now? Done (law audit 8889-F2, decision 8889-2): the answer means "eligible on December 1 and uses the rule". tcb-us-006 and tcb-ca-009 state "no", which their keys' line 3 shows.

### 11. Line 3: Medicare and other health coverage

- Source: "You cannot deduct any contributions for any month in which you were enrolled in Medicare" (`::figuring-your-hsa-deduction::b01`); "have no other health coverage except certain disregarded coverage" (`::who-must-file::b02`).
- Doubt: the instructions say "enrolled in Medicare", the statute "entitled to benefits" (`usc-26-2025::sec::s223::b-7`). Other coverage (a general-purpose health FSA, a spouse's plan that is not an HDHP) has no answer of its own.
- Default: a person 65 or older at the end of 2025 is asked how many of the coverage months were Medicare months (`hsa.medicare_months`, the instructions' word); eligible months are the coverage months less those, and a Medicare month means not eligible on December 1. Other coverage is inside `hsa.coverage_months`, whose definition is months with an HDHP and no other coverage; asking it of everyone would add a question to every HSA return.
- Changes dollars: yes (line 3), for a person under 65 on Medicare (disability) or with other coverage the coverage months count.
- Now? Done for Medicare at 65 (law audit 8889-F4); other coverage stays in the coverage months.

## Pattern change

- A qualified HSA funding distribution (HFD) comes from an IRA. Before: Form 8889 line 10 takes the stated amount, and Form 1040 line 4b is a gap when the return also has an IRA 1099-R (`receivers.ts`), because line 4b cannot leave the HFD out and line 4c box 3 cannot say "HFD" (`irs-1040-inst-2025::sec::attach-form-s-1099-r-to::b04`, `::line-4c::b01`; the catalog types the box 3 entry as an amount, and Form 8606 would need the HFD left out too). After: the IRA fact names the HFD (as a rollover is named), line 4b leaves it out, box 3 is checked with the text "HFD", and the carlinya scenario gets a 1099-R for Lewin's transfer.
