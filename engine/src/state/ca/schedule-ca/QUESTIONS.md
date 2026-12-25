# Schedule CA (540) (2025): open questions

The form has no answer key. Each item is a place where the form and its
instructions do not settle a rule. Each gives the source text, the default
the engine applies, and whether the default can change a dollar amount. The
items are sorted under three headings: two texts conflict (each decided,
with its row in DECISIONS.md), should we do this now, and pattern change.

## Two texts conflict

### 6. HSA bills and federal Schedule A line 1

- Source: "If you received a tax-free HSA distribution for qualified medical
  expenses, enter the qualified expenses paid that exceed 7.5% of federal
  AGI on line 4, column C" (`ca-540-sched-ca-inst-2025::sec::line-1-through-line-4::b01`).
- Default: the stated medical expenses (`medical.expenses_total`) leave out
  the bills the HSA paid, so line 4 column C adds Form 8889 line 15 to them
  (decision schedule-ca-1).
- Changes dollars: yes, if a taxpayer states the HSA bills in both places.

### 8. Schedule P line 3 and foreign property taxes

- Source: Schedule P (540) line 3 takes "line 6 (column A minus column B)"
  (`ca-540-sched-p-inst-2025::sec::line-3-personal-property-taxes-and-real-property-taxes::b01`).
- The same block lists "State, local, or foreign real property taxes", and
  foreign property taxes reach Schedule CA only in line 6 column C. The two
  texts conflict.
- Decided (schedule-ca-2): Schedule P line 3 adds line 6 column C. The
  statute agrees: 26 U.S.C. § 56(b)(1)(A)(ii), which R&TC § 17062(b)(1)
  adopts, allows no minimum tax deduction for foreign real property taxes.
  This is a change in Schedule P's folder (`schedule-p/bindings.ts`), and
  Schedule P (540NR) runs the same rule.
- Changes dollars: yes. Jisao's $1,100 raises line 3 to $9,500, AMTI to
  $159,470 and the tentative minimum tax by $77. Her tax does not change.

### 10. HSA earnings: interest on line 2, dividends on line 3

- Source: Schedule CA line 2 puts "Interest or other earnings earned from
  an HSA" in line 2 column C
  (`ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03`); FTB
  Pub. 1001 puts the interest on line 2 and the taxable dividends on line 3
  (`ftb-pub-1001-2025::sec::health-savings-account-hsa::b01`).
- Decided (schedule-ca-5): Pub. 1001's split. Each person with an HSA states
  the year's interest and dividends (`facts/kinds/caHsaEarnings.ts`); 0 is
  an answer. Lines 2b and 3b column C wait until it is stated.
- Changes dollars: no between the two texts (California AGI is the same).
- Who has an HSA: Form 8889's holders (HSA answers, W-2 box 12 code W, a
  Form 1099-SA). An HSA with no 2025 activity (no contribution, no
  distribution, no coverage answer) leaves no fact, so the engine does not
  ask; its earnings are missed unless someone states them. Cade would have
  to ask "do you have an HSA?" to close this.
- Schedule CA (540NR) runs the same rule and asks column E of lines 2 and 3
  when the earnings are above 0. Form 540 2EZ asks the same answer and is
  ruled out by earnings above 0 (its QUESTIONS.md, item 27).

### 12. A taxable HSA distribution and earnings taxed before (open)

- Source A, Schedule CA line 8f: "Enter the distribution not used for
  qualified medical expenses on line 8f, column B"
  (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03`). The engine
  does this (`bindings.ts`, Form 8889 line 16).
- Source B, FTB Pub. 1001: "The amount taxable under federal law, less
  interest and dividend income previously taxed by California, is not
  taxable by California" (`ftb-pub-1001-2025::sec::health-savings-account-hsa::b03`).
- The two differ by the earnings California taxed in earlier years, which no
  fact holds. Not changed here; a person reads it. Changes dollars only for a
  distribution not used for medical expenses.

## Should we do this now

### 11. Gains on investments sold inside an HSA (not done)

- Source: line 7a, "use Schedule D (540) ... to calculate the amount to
  enter on line 7a" for "Gain or loss from the sale of investments inside an
  HSA" (`ca-540-sched-ca-inst-2025::sec::line-7a-capital-gain-or-loss::b01`).
- Not done now: the gains go through Schedule D (540) with their California
  basis, not through lines 2 and 3, and no fact holds an HSA's sales.
  Schedule D (540NR) records the same gap (its QUESTIONS.md, item 10).
- Default: none. Changes dollars: yes, for an HSA that sold investments at a
  gain or a loss in 2025.

### 1. Stated columns B and C (done)

- Source: "Use these columns to enter subtractions and additions to the
  federal amounts in column A that are necessary because of differences
  between California and federal law"
  (`ca-540-sched-ca-inst-2025::sec::column-b-and-column-c-subtractions-and-additions::b01`).
- Most column B and C items need facts no document holds: the state of a
  municipal bond, a California lottery prize, an IRA basis difference.
- Default: the taxpayer states one total per line and column
  (`facts/kinds/caScheduleCaAdjustments.ts`). Absent means no difference.
  One is a missing input: line 2b column C, on a return with tax-exempt
  interest on Form 1040 line 2a. California taxes the part from other states'
  bonds and from a fund under the 50% rule
  (`::line-2-taxable-interest::b02`, `::b03`), and no form says which part that
  is; 0 is an answer.
- Changes dollars: yes, when an item applies and nobody states it.

### 2. Line 2 column B starts from Form 1099-INT box 3 (done)

- Source: "Enter in column B the interest you received from: U.S. savings
  bonds ... U.S. Treasury bills, notes, and bonds"
  (`ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b01`).
- Default: box 3 of every 1099-INT, less the Form 8815 exclusion on Schedule
  B line 3, plus the stated other U.S. obligations. Box 12 (bond premium on
  Treasury obligations) is not taken off: federal Schedule B does not take it
  off either.
- Changes dollars: no, for the returns the engine models.

### 3. Line 1 column B and local income tax refunds (done)

- Source: "California does not tax the state income tax refund. Enter in
  column B the amount of state tax refund entered in column A"
  (`ca-540-sched-ca-inst-2025::sec::line-1-taxable-refunds-credits-or-offsets-of-state-and-local-income-taxes::b01`).
  Schedule 1 line 1 holds state and local refunds.
- Default: column B is all of column A.
- Changes dollars: no today. Schedule 1 line 1 has no rule yet, so column A
  is blank.

### 4. Part II column B never more than column A (done)

- Source: line 6, "Enter that amount on line 6, column B"; line 16, "Enter
  the amount of California lottery losses included in line 16, column A"
  (`ca-540-sched-ca-inst-2025::sec::line-6-other-taxes::b01`,
  `::line-16-other-itemized-deductions::b02`).
- Default: a stated column B amount on lines 6, 13, 15 and 16 stops at the
  line's column A. With no column A it prints nothing.
- Changes dollars: only for a stated amount larger than the federal line.

### 5. Lines 19 and 20 are optional answers (done; not required now)

- Source: line 20, "Enter the fees you paid for preparation of your tax
  return" (`ca-540-sched-ca-inst-2025::sec::line-20-tax-preparation-fees::b01`).
- Line 21 (investment fees) is a required answer for a California itemizer.
  Lines 19 and 20 are not: making them required would ask every existing
  itemizer again.
- Default: absent means none paid.
- Changes dollars: yes, when fees were paid and not stated.

### 7. Alimony agreements changed after 2025 (done)

- Source: "executed on or before December 31, 2018, and modified after that
  date and on or before December 31, 2025 (if the modification expressly
  provides that the amendments apply), enter the alimony received in column
  C" (`ca-540-sched-ca-inst-2025::sec::line-2a-alimony-received::b01`).
- The fact `other_income.alimony_received_agreement_excludes` says that a
  pre-2019 agreement was changed, not when.
- Default: a change counts as made on or before December 31, 2025 (a 2025
  payment cannot follow a 2026 change).
- Changes dollars: no in 2025.

### 9. Blind fill (2026-12-01, done)

A preparer filled 13 cases by hand from the blank form and the
instructions only: line 2 column B, lines 2a and 19a column C, and Part II
line 4 column C. Every value matches the engine. The preparer's doubts are
items 2 and 6 here and decision schedule-ca-1: the HSA bills and the
self-employed insurance join line 1 before the one 7.5% floor (the literal
HSA sentence alone gives $0 in three cases), and the Form 8815 exclusion is
not subtracted again. The line 19a sentence "Enter on line 19a the same
amount entered on your federal Schedule 1 line 19a"
(`ca-540-sched-ca-inst-2025::sec::line-19a-line-19b-and-line-19c::b01`)
is about column A; column C takes the alimony the federal return does not
deduct. No doubt changes a dollar amount.

## Pattern change: proposals for a discussion

1. **Gaps that read as "nothing applies".** Before: several lines answer
   with a gap when no item applies (line 1a column B, lines 1h, 9a and 26
   column C, line 8z columns B and C, Part II line 8a column C and lines 11,
   12 and 14 column B, Section B line 4), and other forms' unit tests (FTB
   3504, FTB 3803, FTB 3461, FTB 3913, Form 982, Form 8396) check those
   gaps. After: one pull request makes each such line blank with no item,
   adds a stated amount to lines 1a, 8z and 11 to 12, and updates those
   tests. Line 3 (ordinary dividends) columns B and C are the same case:
   the answer key of the scenario alejandro prints 0 in both columns, and
   the scenario check accepts a gap but not a blank for an expected 0, so
   that check would treat blank and 0 alike.
2. **A California Form 4684.** Before: line 15 takes "the difference between
   the federal and California amount" of a second Form 4684 with California
   amounts (`ca-540-sched-ca-inst-2025::sec::line-15-casualty-or-theft-loss-es::b01`)
   as a stated difference. After: the engine runs Form 4684 a second time
   with California's rules, a new pattern (a form evaluated twice).
3. **A California Form 2106.** Before: line 19 (and line 16 for
   impairment-related expenses) takes Form 2106 line 10 "using California
   amounts" (`::line-19-unreimbursed-employee-expenses::b01`) as a stated
   result. After: the engine runs Form 2106 a second time with California
   amounts, the same new pattern as proposal 2.

## Second opinions

Compared with PolicyEngine-US 2.162.1 (commit 50af7fba), its California
income tax variables and parameters. The FTB text decides each lead.

- **Same:** the line 29 thresholds ($252,203, $378,310, $504,411), the
  worksheet rates (80%, 6%), the 2% floor of line 24 on federal AGI, the
  standard deduction ($5,706, $11,412), the HSA additions (line 1a column C,
  line 13 column B), and the line 2 column B subtraction of U.S. interest.
- **Fixed: gambling losses in worksheet line 2.** The worksheet: "Add the
  amounts on federal Schedule A (Form 1040), line 4, line 9, and line 15
  plus any gambling losses included on line 16, if applicable"
  (`ca-540-sched-ca-inst-2025::sec::itemized-deductions-worksheet::b01`).
  PolicyEngine leaves gambling losses out of the limited deductions. The
  engine left line 29 blank whenever Schedule A line 16 held an amount, and
  line 30 then took the standard deduction. Now line 2 adds the gambling
  part of line 16 (the losses up to Schedule 1 line 8b). Example: single,
  federal AGI $352,203, line 28 $50,000, all of it $47,000 of gambling
  losses on line 16 plus $3,000 of other deductions: line 29 was blank
  (line 30 $5,706), and is now $47,600. No scenario changes.
- **Different, the text decides: California amounts in worksheet line 2.**
  PolicyEngine takes California's casualty loss and FTB 3526 investment
  interest out of the limited deductions. The worksheet names federal
  Schedule A lines 9 and 15, so the engine keeps the federal amounts. The
  dollars differ only when line 9 or line 15 has a column B or C entry.
- **Different, a gap here: the 50% limit on line 11.** "California limits
  the amount of your deduction to 50% of your federal AGI"
  (`ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01`).
  PolicyEngine figures the 50%, 30% and 20% limits. The engine keeps line
  11 column B a gap (proposal 1), and federal Schedule A applies no AGI
  limit either, so neither side can be compared here.
- **Different, stated here:** PolicyEngine figures a California casualty
  loss for a loss outside a federal disaster (line 15, proposal 2); the
  engine takes the stated difference. PolicyEngine does not separate
  California lottery losses (line 16 column B); the engine takes them as a
  stated amount.
- No other open-source project with California Schedule CA rules was
  reachable from the repo (the IRS Direct File tax logic is federal only).

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Part I column A copies (1b, 1d, 1e, 1h, 2a, B1, 8g–8v, 24b–24z) | stated rule |
| Line 2 column B (1099-INT box 3) | stated rule |
| Lines 2a and 19a column C, 2b, 19b, 19c (alimony) | stated rule |
| Line 1 column B, line 24c column B, Part II 8e column B, 11 and 12 column C | stated rule (blank or copy by rule) |
| Stated columns B and C, Part I and Part II | own reading (stated answers) |
| Part II line 4 column C | own reading (decision schedule-ca-1) |
| Schedule P line 3 with line 6 column C | own reading (decision schedule-ca-2) |
| Lines 19, 20, 27 | stated rule (stated answers) |
| Totals (1z, 9a, 25, 26, 8e, 14 columns) | stated rule |
