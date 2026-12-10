# FTB 4197 — open questions

Each item is a place where the form and its instructions do not settle a rule.
It gives the source text, the default the engine applies, and whether the
default changes a dollar amount. FTB 4197 changes no tax, so a dollar here is
a dollar on this form only. The items sit under three headings: two texts
that conflict (decided, with a `DECISION` comment and a row in
`docs/rule-decisions.md`), work that could be done now, and pattern changes.

## Two texts conflict

### 10. A farm's column (b): Schedule F line 33 or line 49 (decided, A157)

- Source: "Total deductions do not include cost of goods sold (COGS). The
  total amount of deductions claimed should come from ... Federal Schedule F
  (Form 1040), Profit or Loss From Farming, line 33 or line 49, using
  California amounts" (`ca-4197-inst-2025::sec::column-a::b02`). Schedule F
  line 49 is "Cost of livestock, produce, grains, and other products sold"
  (`irs-1040sf-face-2025::sec::face-part-iii::b01`), an accrual farm's COGS.
- Default: line 33 for every farm. Decision A157 in `docs/rule-decisions.md`.
- Changes dollars: yes, on this form only. An accrual farm with $7,000 of
  expenses and $20,000 on line 49 reports $7,000. The blind fill chose the same.

### 11. TWWE and ZWE: the federal or the California exclusion (decided, A158)

- Source: the chart says "Enter the amount excluded for federal purposes in
  column (e)" (`ca-4197-inst-2025::sec::tax-expenditure-item-code-enter::b01`);
  column (e) says "enter in column (e) the amount of gross income exclusion
  this year" (`ca-4197-inst-2025::sec::column-a::b05`).
- California's statute excludes "any qualified amount received by a qualified
  taxpayer" (`ca-rtc-2025::sec::s17138.6::a` for Thomas and Woolsey,
  `ca-rtc-2025::sec::s17139.3::a` for Zogg): the whole settlement. The
  statute does not say what the form reports.
- Default: the amount excluded for federal purposes, a stated answer. The
  chart's row names the code. Decision A158 in `docs/rule-decisions.md`.
- Changes dollars: yes, on this form only, when the two exclusions differ. The
  blind fill read column (e) as the California exclusion; its cases gave the
  same amount either way.

## Should we do this now

### 1. One CBIS row for all of the taxpayer's cannabis businesses

- Source: "Enter in column (b) the total deductions claimed this year for the
  trade or business activity listed in column (a), including any deductions
  for your SMLLCs" (`ca-4197-inst-2025::sec::column-a::b02`).
- The text names the activity by its code. It does not say whether two
  businesses take two rows.
- Default: one CBIS row adds every business and farm the cannabis facts name.
- Changes dollars: no. The total is the same; only the number of rows differs.
- Done: the default is the rule; nothing more to do.

### 2. One row per exclusion code

- Source: "If the taxpayer benefited from any of the items listed above and
  listed the applicable code in column (a), enter in column (e) the amount of
  gross income exclusion this year" (`ca-4197-inst-2025::sec::column-a::b05`).
- Default: items with the same code (two settlements of the Thomas Fire and the
  Woolsey Fire) add into one row. Rows follow the chart's order: CBIS first,
  then TWWE, TRWCP, EFAG, ARPSLF, KWE, ZWE, WMP.
- Changes dollars: no.
- Done: the default is the rule; nothing more to do.

### 3. More than five items

- Source: the form has five rows in each part. The instructions say nothing
  about a sixth item.
- Done (2026-11-28): another FTB 4197 prints the next five items of each part
  (`lines.ts`, `form4197CopyCount`; the `copies` entry in `state/ca/index.ts`).
  Each part counts on its own, and each copy prints the header. An individual
  has at most eight Part I items (CBIS and seven exclusion codes), but Part II
  has one row for each entity, with no limit.
- Changes dollars: no.

### 4. Part II column (c) with a suspended loss

- Source: "Enter in column (c) the deductions claimed this year for the
  deductions that you received from the PTE" (`ca-4197-inst-2025::sec::column-a-2::b01`).
  Only a passive loss has a worksheet.
- Default: with no suspended loss, column (c) is column (b). A passive loss
  is unsupported: Worksheet I line 7 is FTB 3801 Part VIII column (c), and FTB
  3801 does not read a K-1 activity's California amounts. A loss limited by
  basis or at risk is unsupported: the instructions give no rule for it.
- Changes dollars: no for the default.
- Not now: the passive case needs FTB 3801 to take a K-1 activity, a change
  to another form's structure; Worksheet I lines 1 to 6 are written and tested
  (`worksheetI` in `lines.ts`) for when it does.

### 5. Credits claimed or used

- Source: "Enter in column (d) the total credits claimed/used this year from
  the trade or business activity" (`ca-4197-inst-2025::sec::column-a::b03`).
- The credits a business generates (FTB 3523, 3548, 3554 and others) have no
  rules in the engine, so Schedule P (540) takes none of them.
- Default: columns (c) (Part I) and (d) (Part II) print the stated amount,
  absent meaning 0. The credits used are 0 when nothing was generated,
  received or used; otherwise unsupported.
- Changes dollars: no.
- Not now: the amount used comes from the credit forms, which have no rules
  yet; each credit form's own work fills it.

### 6. Column (b) "using California amounts"

- Source: `ca-4197-inst-2025::sec::column-a::b02`.
- Default: Schedule C line 28 plus line 30 as the engine figures them, plus
  the business's FTB 3885A difference (a California subtraction adds, an
  addition takes off). For a business subject to IRC 280E the lines are read
  as figured without the rule (item 8, decision 4197-1), and California
  allows the expenses
  (`ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04`), so
  the engine's lines are the California amounts. A return-wide Schedule CA
  line 3 amount (a federal credit's wage reduction, a research credit
  reduction, a worker who is an employee for California) cannot be split by
  business: column (b) is unsupported then. A farm with depreciation or a
  federal wage credit is unsupported (the farm fact holds only federal
  amounts).
- Changes dollars: no for the default.
- Not now: splitting Schedule CA line 3 by business would change how Schedule
  CA keeps its line 3 amounts, another form's structure.

### 7. Column (g) and the Secretary of State number

- Source: the deployed military exemption is for "C corporations, S
  corporations, LLCs" (`ca-4197-inst-2025::sec::who-should-file::b02`).
- Default: blank on an individual's return. The SOS file number is an
  entity's, so it is blank too.
- Changes dollars: no.
- Done: the default is the rule; an entity's own return stays out.

## Pattern change

### Proposals for a discussion

#### 8. IRC 280E on federal Schedule C (done 2026-12-10)

- Done: the owner decided to build it (decision schedule-c-1). The business
  fact answer `subjectToSection280E` (or an FTB 3820 business, decision
  facts-4) leaves only the cost of goods sold on Schedule C; Schedule CA line
  3 column B takes the expenses back for a licensee (decisions schedule-ca-3
  and schedule-ca-4); column (b) reads the lines before the disallowance
  (decision 4197-1). The text below is the proposal as it was written.

- Federal law disallows the deductions of a business that traffics in a
  schedule I or II controlled substance. Schedule CA line 3: "Under federal
  law, deductions for business expenses ... in conducting commercial cannabis
  activity are disallowed. California law does not conform ... Enter the
  amount of these expenses on line 3, column B"
  (`ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04`).
- The FTB 4197 fact says the business is licensed under CA MAUCRSA; that is
  not the same answer as "the business traffics" (a testing laboratory may
  not). The weiramon scenario is a testing laboratory for that reason.
- Before: Schedule C takes every expense of a cannabis business, and Schedule
  CA line 3 takes no 280E amount. After: a business fact answer "subject to
  IRC 280E" leaves only cost of goods sold on Schedule C, Schedule CA line 3
  column B takes the disallowed expenses back, and FTB 4197 column (b) reads
  the engine's lines before the disallowance.

#### 9. Schedule CA line 8z for an exclusion that was in federal income

- Schedule CA line 8z column B takes each of these exclusions when the amount
  "was included as income for federal purposes on line 8z, column A"
  (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b07`, `::b10`, `::b12`).
- Before: the exclusion fact holds only the amount for FTB 4197, and no line
  8z item names it, so a federally taxed turf rebate or wildfire mitigation
  payment is not subtracted for California. After: a line 8z item carries a
  flag that names its exclusion code; Schedule CA line 8z column B takes it,
  and FTB 4197 column (e) reads it, one source for both.

## Second opinions

- Blind fill (2026-11-28): 14 cases filled by hand from the blank form and
  the instructions. No dollar difference from the engine. The only
  differences are Part II columns (d) and (e) with no credits (case 9): the
  engine prints 0, the blind fill left them blank. The blind fill's doubts are
  items 1, 2, 10 and 11 here, and its other readings (Worksheet I line 6 is
  $0 when cost of goods sold exceeds receipts; one rounding on each row's
  total) match the engine.
- PolicyEngine-US 2.154.2 (commit c1fea42a38): it does not model FTB 4197.
  Its California code has no cannabis, wildfire settlement, turf rebate,
  emergency grant or student loan item; Schedule CA line 8z subtractions are a
  bare input (`ca_other_subtractions`). Nothing to compare.
- IRS Direct File: federal only, so it has no California form.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (name, SSN, type) | stated rule |
| Part I column (a) codes and order | stated rule (chart); order is own reading |
| Part I column (b), CBIS | stated rule; California amounts own reading (item 6) |
| Part I columns (c), (d) | stated answer; used is unsupported with a credit |
| Part I column (e) | stated rule, stated answer |
| Part I column (g) | stated rule (entities only) |
| Part II columns (a), (b), (d) | stated rule, stated answer |
| Part II column (c) | Worksheet I: published example with numbers (lines 1 to 6); the passive case is unsupported |
| Part II column (e) | unsupported with a credit; 0 without |
| More than five items | another FTB 4197 (own reading; the instructions are silent) |
