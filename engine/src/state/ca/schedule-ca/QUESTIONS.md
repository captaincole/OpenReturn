# Schedule CA (540) (2025): open questions

The form has no answer key. Each item is a place where the form and its
instructions do not settle a rule. Each gives the source text, the default
the engine applies, and whether the default can change a dollar amount.

## 1. Stated columns B and C

- Source: "Use these columns to enter subtractions and additions to the
  federal amounts in column A that are necessary because of differences
  between California and federal law"
  (`ca-540-sched-ca-inst-2025::sec::column-b-and-column-c-subtractions-and-additions::b01`).
- Most column B and C items need facts no document holds: the state of a
  municipal bond, a California lottery prize, an IRA basis difference.
- Default: the taxpayer states one total per line and column
  (`facts/kinds/caScheduleCaAdjustments.ts`). Absent means no difference.
  None is a missing input.
- Changes dollars: yes, when an item applies and nobody states it.

## 2. Line 2 column B starts from Form 1099-INT box 3

- Source: "Enter in column B the interest you received from: U.S. savings
  bonds ... U.S. Treasury bills, notes, and bonds"
  (`ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b01`).
- Default: box 3 of every 1099-INT, less the Form 8815 exclusion on Schedule
  B line 3, plus the stated other U.S. obligations. Box 12 (bond premium on
  Treasury obligations) is not taken off: federal Schedule B does not take it
  off either.
- Changes dollars: no, for the returns the engine models.

## 3. Line 1 column B and local income tax refunds

- Source: "California does not tax the state income tax refund. Enter in
  column B the amount of state tax refund entered in column A"
  (`ca-540-sched-ca-inst-2025::sec::line-1-taxable-refunds-credits-or-offsets-of-state-and-local-income-taxes::b01`).
  Schedule 1 line 1 holds state and local refunds.
- Default: column B is all of column A.
- Changes dollars: no today. Schedule 1 line 1 has no rule yet, so column A
  is blank.

## 4. Part II column B never more than column A

- Source: line 6, "Enter that amount on line 6, column B"; line 16, "Enter
  the amount of California lottery losses included in line 16, column A"
  (`ca-540-sched-ca-inst-2025::sec::line-6-other-taxes::b01`,
  `::line-16-other-itemized-deductions::b02`).
- Default: a stated column B amount on lines 6, 13, 15 and 16 stops at the
  line's column A. With no column A it prints nothing.
- Changes dollars: only for a stated amount larger than the federal line.

## 5. Lines 19 and 20 are optional answers

- Source: line 20, "Enter the fees you paid for preparation of your tax
  return" (`ca-540-sched-ca-inst-2025::sec::line-20-tax-preparation-fees::b01`).
- Line 21 (investment fees) is a required answer for a California itemizer.
  Lines 19 and 20 are not: making them required would ask every existing
  itemizer again.
- Default: absent means none paid.
- Changes dollars: yes, when fees were paid and not stated.

## 6. HSA bills and federal Schedule A line 1

- Source: "If you received a tax-free HSA distribution for qualified medical
  expenses, enter the qualified expenses paid that exceed 7.5% of federal
  AGI on line 4, column C" (`ca-540-sched-ca-inst-2025::sec::line-1-through-line-4::b01`).
- Default: the stated medical expenses (`medical.expenses_total`) leave out
  the bills the HSA paid, so line 4 column C adds Form 8889 line 15 to them
  (decision schedule-ca-1).
- Changes dollars: yes, if a taxpayer states the HSA bills in both places.

## 7. Alimony agreements changed after 2025

- Source: "executed on or before December 31, 2018, and modified after that
  date and on or before December 31, 2025 (if the modification expressly
  provides that the amendments apply), enter the alimony received in column
  C" (`ca-540-sched-ca-inst-2025::sec::line-2a-alimony-received::b01`).
- The fact `other_income.alimony_received_agreement_excludes` says that a
  pre-2019 agreement was changed, not when.
- Default: a change counts as made on or before December 31, 2025 (a 2025
  payment cannot follow a 2026 change).
- Changes dollars: no in 2025.

## 8. Schedule P line 3 and foreign property taxes

- Source: Schedule P (540) line 3 takes "line 6 (column A minus column B)"
  (`ca-540-sched-p-inst-2025::sec::line-3-personal-property-taxes-and-real-property-taxes::b01`).
- Schedule CA line 6 column C (foreign property taxes California allows) is
  not in that text, so Schedule P does not add it back for the minimum tax.
- Default: Schedule P follows its own text. Nothing changes there.
- Changes dollars: yes, for the minimum tax of a taxpayer with foreign
  property taxes.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Part I column A copies (1b, 1d, 1e, 1h, 2a, B1, 8g–8v, 24b–24z) | stated rule |
| Line 2 column B (1099-INT box 3) | stated rule |
| Lines 2a and 19a column C, 2b, 19b, 19c (alimony) | stated rule |
| Line 1 column B, line 24c column B, Part II 8e column B, 11 and 12 column C | stated rule (blank or copy by rule) |
| Stated columns B and C, Part I and Part II | own reading (stated answers) |
| Part II line 4 column C | own reading (decision schedule-ca-1) |
| Lines 19, 20, 27 | stated rule (stated answers) |
| Totals (1z, 9a, 25, 26, 8e, 14 columns) | stated rule |

## Proposals for a discussion

1. **Gaps that read as "nothing applies".** Several lines were already bound
   and still answer with a gap when no item applies: line 1a column B, lines
   1h, 9a and 26 column C, line 8z columns B and C, Part II line 8a column C
   and lines 11, 12 and 14 column B. Other forms' unit tests (FTB 3504, FTB
   3803, FTB 3461, FTB 3913, Form 982, Form 8396) check those gaps. This
   branch keeps them and adds the rows only when a stated or figured row
   holds an amount. Proposal: one pull request that makes each such line
   blank with no item, adds a stated amount to lines 1a, 8z and 11 to 12,
   and updates those tests.
   Line 3 (ordinary dividends) columns B and C are the same case on this
   branch: with no stated amount they keep a gap. The answer key of the
   scenario alejandro prints 0 in both columns, and the scenario check
   accepts a gap but not a blank for an expected 0. A blank would need that
   answer key's check to treat blank and 0 alike.
2. **A California Form 4684.** Line 15 takes "the difference between the
   federal and California amount" of a second Form 4684 with California
   amounts (`ca-540-sched-ca-inst-2025::sec::line-15-casualty-or-theft-loss-es::b01`).
   The engine states the difference. Figuring it needs a second run of Form
   4684 with California's rules, which is a new pattern (a form evaluated
   twice).
3. **A California Form 2106.** Line 19 (and line 16 for impairment-related
   expenses) takes Form 2106 line 10 "using California amounts"
   (`::line-19-unreimbursed-employee-expenses::b01`). The engine takes the
   stated result, for the same reason.
