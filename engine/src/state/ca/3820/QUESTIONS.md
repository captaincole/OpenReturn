# FTB 3820 — open questions

Each item is a place where the form and its instructions do not settle a
rule. It gives the source text, the default the engine applies, and whether
the default changes a dollar amount.

## Two texts conflict

Both are decided and logged in `DECISIONS.md`, each with a `DECISION` comment.

- **3820-1** — Worksheet I column (k): hours times the allowed hourly amount at
  full precision, as the published examples print it, not times the cents of
  column (j) (`lines.ts`).
- **3820-2** — Schedule P (540) Section A2 order: code 246 after the film,
  LAMBRA, 234 and 238 credits and before codes 205 and 204; a shorter
  carryover first (`creditUsed.ts`).

## Should we do this now

### 1. Total compensation of exactly $24.75 an hour

- Source: "If the amount on column (i) is less than $24.75, enter 0 in column
  (j). If the amount in column (i) is more than $24.75, enter in column (j) the
  smaller of the amount in column (i) or $57.75"
  (`ca-3820-inst-2025::sec::example-1-and-example-2::b06`). Exactly $24.75 is
  in neither sentence. Compensation "must be at least 150% of the California
  minimum wage" (`::instructions-for-worksheet-i-qualified-employment-compensation-expenditures::b02`).
- Default: exactly $24.75 qualifies ("at least"). A wage of exactly $57.75
  also qualifies: only "greater than $57.75" disqualifies.
- Changes dollars: only at the exact edge.
- Now: done; the default is in `lines.ts` and its unit test.

### 2. The deduction the credit reduces

- Source: "Any deduction or credit otherwise allowed for any qualified
  expenditure must be reduced by the amount of HRCTC credit allowed"
  (`ca-3820-inst-2025::sec::e-limitations::b01`; R&TC 17053.64(h),
  `ca-rtc-2025::sec::s17053.64::h`).
- Default: line 6, the credit figured on this year's expenditures, comes off
  Schedule CA (540) line 3 column C (a Schedule C business) or line 6 column C
  (a Schedule F farm), as decision A173 reads "the credit figured for the
  current taxable year" for FTB 3814. Line 7, a K-1's credit, reduces the
  pass-through entity's deduction at the entity level (R&TC 17053.64(h)) and
  reaches the owner on California Schedule K-1 column (c), so Schedule CA line
  5 column C adds 0 for line 7 (matching FTB 3814 and FTB 3831). Line 8 is last
  year's credit, whose deduction fell last year. FTB 4197 Part I column (b),
  the deductions "using California amounts", takes line 6 off the same
  business's deductions (`state/ca/4197/highRoadCredit.ts`).
- Safety equipment that is capitalized and depreciated (2026-12-11): the
  business fact states the capitalized part of line 2
  (`capitalizedSafetyExpenditures`). The credit on it (decision 3820-3) stays
  off the column C addition and FTB 4197 column (b), and lowers the
  equipment's California basis, which its depreciation answer states
  (`californiaBasis`).
- Changes dollars: yes, when equipment is capitalized, or when "allowed" means
  line 10a (the credit used) instead of line 6.
- Now: the engine does not check that the equipment's stated California
  basis is lowered by its credit; a link from the credit to one asset on
  FTB 3885A would.

### 3. Line 10a with more than one FTB 3820

- Source: "enter the sum of credit claimed on line 10a from all forms FTB 3820
  on your current year tax return" (`::line-10a-credit-claimed::b01`). The
  text does not say how a limited credit splits among the forms.
- Default: the business's own form takes the credit first, then each K-1's
  form in the order recorded, each up to its line 9.
- Changes dollars: no total changes; each form's line 11 can differ.
- Now: done.

### 4. Line 8 on a K-1's form

- Source: "Enter the credit amount from the 2024 form FTB 3820, line 11"
  (`::line-8-credit-carryover-from-prior-year-s::b01`), with one form for each
  K-1.
- Default: the own form's carryover is one fact
  (`prior_year.ca_high_road_cannabis_credit_carryover`); each K-1's carryover
  is a field of its pass-through fact.
- Changes dollars: no.
- Now: done.

### 5. Who is a full-time employee

- Source: "Enter the name of each full-time employee" (Worksheet I column (a));
  full-time is "not less than an average of 35 hours per week", or a salaried
  full-time employee under Labor Code § 515, paid wages subject to California
  withholding under UIC Div. 6 (`ca-rtc-2025::sec::s17053.64::b-1`;
  `::wages-and-benefits-for-the-full-time-employees-of-the-business::b01`).
- Default: `resolveInfo.ts` derives period weeks from `periodStart` and
  `periodEnd` using the 52-week full-year convention (`Math.min(52, days / 7)`),
  and `worksheetIRow` zeroes any row with `subjectToCaliforniaWithholding ===
false` or (unless `salariedFullTime === true`) averaging `< 35` hours/week.
- Changes dollars: yes, excludes part-time and non-withheld rows.
- Now: done (`lines.ts`, `resolveInfo.ts`).

### 6. A period outside calendar year 2025

- Source: the worksheet gives 2025 and 2026 amounts, for fiscal years
  (`::instructions-for-worksheet-i-...::b03`).
- Default: the engine figures a calendar-year 2025 return. A row outside 2025,
  or one that spans two years, is a named gap on line 1. The pure arithmetic
  (`lines.ts`) has both years' amounts, and the unit tests use them.
- Changes dollars: no for a calendar-year return.
- Now: no; the engine files calendar-year returns only.

### 7. One expenditure for two credits

- Rule: "Any deduction or credit otherwise allowed for any qualified
  expenditure must be reduced by the amount of HRCTC credit allowed"
  (`::e-limitations::b01`).
- FTB 3821, the Cannabis Equity Tax Credit, is a flat $10,000 for an equity
  licensee (`ca-3821-inst-2025::sec::general-information::b01`;
  `ca-rtc-2025::sec::s17053.82::a`). It counts no expenditure, so the rule
  does not reduce it, and the two credits can both be claimed.
- Gap: current-year own wage/research credits (FTB 3554, FTB 3831, FTB 3523,
  FTB 3507) alongside Worksheet I rows, or FTB 3548 own expenditures alongside
  own `safetyExpenditures > 0`, produce a named gap: no fact says which
  expenditures both credits count. Carryover-only coexistence is preserved.
- Changes dollars: yes, when both credits count the same wages.
- Now: no; a fact that ties one employee's wages to both credits is a question
  for the rare store that claims both.

### 8. Line 10c

- Source: line 10c is the credit "disallowed due to the $5,000,000 credit
  limitation" (`::line-10c-credit-amount-to-be-elected-as-refundable-in-future-years::b01`).
- Default: 0 while Form 540 line 35 is $5,000,000 or less; above it the credit
  is a named gap, as for FTB 3814.
- Changes dollars: no below the limit.
- Now: no; a California tax above $5,000,000 is outside the target returns.

### 9. A business that does not qualify

- Source: item D, "If no, you do not qualify for the credit" (the form); a
  qualified taxpayer provides full-time employees qualifying employment
  compensation, group health insurance, and retirement benefits
  (`ca-rtc-2025::sec::s17053.64::b-4`; `::b-qualified-taxpayer::b01`).
- Default: with no TCR, without those benefits, or when line 1 qualifying
  employment compensation is $0, lines 1 to 6 are 0. The form still files with
  a carryover from 2024.
- Changes dollars: no.
- Now: done.

### 10. FTB 4197

- FTB 4197 Part I column (b) takes line 6 off the deductions, column (c) adds
  the own form's line 6 and column (d) its line 10a to the activity's stated
  other credits (`state/ca/4197/highRoadCredit.ts`).
- Part II stays as stated from the entity's schedule: no fact links a K-1's
  FTB 3820 to its FTB 4197 Part II row, so column (e) keeps its gap.
- Changes dollars: no; FTB 4197 changes no tax.
- Now: Part I done; Part II no, it needs a link field on one of two fact kinds
  for an information-only form.

### 11. Form 540NR

- Default: a named gap on line 10a, as for FTB 3814. Form 540NR lines 58 to 60
  name FTB 3820 in their gap.
- Changes dollars: no; the line is not filled.
- Now: no; Schedule P (540NR) credit limits are not in the engine for any
  Section A2 credit.

## Pattern change

### Proposals for a discussion

#### IRC 280E on Schedule C for a cannabis retailer (done 2026-12-10)

- Done: the business an own FTB 3820 names is subject to IRC 280E (decision
  facts-4), Schedule C takes only the cost of goods sold (schedule-c-1,
  schedule-c-2), Schedule CA line 3 column B takes the whole expenses back and
  line 6 stays in column C (schedule-ca-4). The `liah` scenario's federal
  values change with it. The text below is the proposal as it was written.

- The texts: "No deduction or credit shall be allowed for any amount paid or
  incurred during the taxable year in carrying on any trade or business if such
  trade or business ... consists of trafficking in controlled substances"
  (`usc-26-2025::sec::s280e::text`), and "Under federal law, deductions for
  business expenses ... in conducting commercial cannabis activity are
  disallowed. California law does not conform ... Enter the amount of these
  expenses on line 3, column B"
  (`ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04`).
- Every own FTB 3820 is a Type-10 (retail) or Type-12 (micro-business)
  licensee (`::b-qualified-taxpayer::b01`), which sells cannabis, so every
  such return falls in this gap. The `liah` scenario is one; its README says
  which values it changes.
- Before: Schedule C deducts every expense of a cannabis store, Schedule CA
  line 3 takes the FTB 3820 line 6 reduction in column C, and the federal tax
  is too low. After: a business fact answer "subject to IRC 280E" (FTB 4197
  QUESTIONS.md item 8) leaves only the cost of goods sold on Schedule C, and
  Schedule CA line 3 column B takes back the expenses less FTB 3820 line 6.
- Not made here: it changes the federal Schedule C, a shared fact kind and
  Schedule CA line 3, and main already lists it for a discussion.

## Confidence

| Field group                 | Confidence                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------ |
| Worksheet I, line 1         | Published example with numbers (both worksheet examples, Examples 1 to 4)                  |
| Lines 2 to 6                | Stated rule                                                                                |
| Line 7, line 8              | Stated rule                                                                                |
| Line 9, lines 10b, 10c, 11  | Stated rule                                                                                |
| Line 10a                    | Stated rule (Schedule P (540) column (b)); the split among forms is own reading (item 3)   |
| Part I items A to E, header | Stated rule                                                                                |
| Schedule CA (540) reduction | Stated rule; the amount is own reading (item 2); column C next to 280E's column B (decision schedule-ca-4) |
| Section A2 order            | Decision 3820-2                                                                            |

## Second opinions

- **Blind fill** (13 cases, from the blank form, its instructions and
  Worksheet I, 2026-11-28): no difference on any line, not even blank against 0. Its dollar doubts are already here: exactly $24.75 and exactly $57.75
  (item 1), a business with no TCR (item 9), and column (k) at full precision
  (decision 3820-1). Its rounding of lines 2, 3 and 5 to the nearest dollar is
  the engine's rounding rule, not an open question.
- **PolicyEngine-US 2.154.4** (commit `8769cc7`, sparse checkout of
  `variables/gov/states/ca` and `parameters/gov/states/ca`, 2026-11-28): no
  variable or parameter for the High-Road Cannabis Tax Credit or R&TC
  17053.64. Its California nonrefundable credits are the exemptions, the
  dependent care credit and the renter's credit. Nothing to compare.
- **IRS Direct File**: federal only; it has no California form. Nothing to
  compare.
