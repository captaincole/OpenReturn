# Schedule C — open questions

Each item is a place where the form and its instructions do not settle a rule.
It gives the source text, the default the engine applies, and whether the
default changes a dollar amount. No item has two official texts in conflict,
so the form has no `DECISIONS.md`.

## Doubts

### 1. Line 35 differs from last year's closing inventory

- Source: "Inventory at beginning of year. If different from last year's
  closing inventory, attach explanation" (`irs-1040sc-face-2025::sec::face-part-iii::b01`);
  "Opening inventory will usually be identical to the closing inventory of
  the year before. You must explain any difference in a schedule attached to
  your return" (`irs-pub-334-2025::sec::line-35-inventory-at-beginning-of::b01`).
- Default: line 35 is the stated beginning inventory. The engine holds no
  2024 return, so it cannot see a difference, and it writes no attached
  explanation.
- Changes dollars: no.

### 2. A small business that keeps no inventory

- Source: "If you are a small business taxpayer, you can choose not to keep
  an inventory ... your method of accounting for inventory treats inventory
  as nonincidental material or supplies or conforms to your financial
  accounting treatment of inventories" (`irs-1040sc-inst-2025::sec::part-iii::b01`).
- Default: the taxpayer states where the costs go. Part III needs a line 33
  method, a line 34 answer and both inventories (0 when none); costs the
  taxpayer deducts as supplies go on line 22. The engine does not choose.
- Changes dollars: no. Line 4 plus line 22 is the same total either way.

### 3. Line 42 below zero

- Source: "Cost of goods sold. Subtract line 41 from line 40" (the form face).
- Default: the subtraction, even when line 41 is more than line 40. Line 36
  can be negative too, when withdrawals are more than purchases. The
  instructions give no floor.
- Changes dollars: only in that unusual case, where it raises line 5.

### 4. Line J after line I "No"

- Source: "J If 'Yes,' did you or will you file required Form(s) 1099?"
  (`irs-1040sc-face-2025::sec::face-header::b01`).
- Default: both boxes unchecked, as on line 47b after a 47a "No". Line J is
  asked, and listed as missing, only after line I "Yes", as on Schedule F.
- Changes dollars: no.

### 5. Line 33: more than one method

- Source: "Method(s) used to value closing inventory" (the form face); "Your
  inventories can be valued at cost, the lower of cost or market, or any other
  method approved by the IRS" (`irs-1040sc-inst-2025::sec::line-33::b01`).
- Default: the fact holds a list, and each listed method checks its box.
- Changes dollars: no.

### 6. Which Part III line a cost goes on (lines 36, 38, 39)

- Source: line 36 "includes the cost of all raw materials or parts purchased
  for manufacture into a finished product"
  (`irs-pub-334-2025::sec::line-36-purchases-less-cost-of::b01`); line 38
  "Materials and supplies, such as hardware and chemicals, used in
  manufacturing goods" (`irs-pub-334-2025::sec::line-39-other-costs::b01`);
  line 39 "Containers and packages that are an integral part of the product
  ... Freight-in" (`irs-pub-334-2025::sec::line-39-other-costs-2::b01`).
- Default: the taxpayer states each amount on its line; the engine does not
  move a cost between lines. The fact kind's comments name the Pub. 334 rule
  for each line. The blind fill put a maker's lumber on line 38 and packaging
  that is part of the product on line 38; Pub. 334 puts them on lines 36 and
  39.
- Changes dollars: on lines 36, 38 and 39 only (a furniture maker: $48,000
  of lumber and hardware on line 36 or line 38). Lines 40, 42, 4 and 5 do not
  change.

### 7. Line 40 adds rounded lines

- Source: "Add lines 35 through 39" (the form face); the 1040 rule "include
  cents when adding the amounts and round off only the total" is written for
  amounts from documents.
- Default: each Part III line is rounded, and line 40 adds the rounded lines
  (AGENTS.md: a line that the form defines as arithmetic on other lines uses
  their rounded values). The blind fill did the same.
- Changes dollars: by $1 at most per half-dollar line. Lines of $2,000.50,
  $9,999.50 and $15,000.50 give line 40 $27,002; adding the cents first gives
  $27,001.

### 8. IRC 280E: what Part III may hold

- Source: IRC 280E allows no deduction (`usc-26-2025::sec::s280e::text`),
  and gross income is "the total sales, less the cost of goods sold"
  (`cfr-26-2025::sec::s1.61-3::a`). Which costs a business subject to 280E
  may put in cost of goods sold depends on whether it resells or produces
  (26 CFR 1.471-3 and 1.471-11); the Schedule C instructions say nothing.
- Default: Part III takes the stated amounts as they are (decision
  schedule-c-2 leaves only Part III). The engine does not check that a
  reseller's lines 37 to 39 hold only inventoriable costs.
- Changes dollars: yes, when a stated Part III cost is one 280E disallows.
- Now: no; the answer is the taxpayer's books.

### 9. IRC 280E: the forms around Schedule C

- Credits: 280E allows no credit either. A general business credit fact that
  names such a business (Forms 5884, 8846, 8882, 8826, 6765 and the others
  listed in `federal/3800/section280E.ts`) makes Form 3800 a gap: the credit
  form still figures the credit, and the expense reduction it made is not
  undone. Form 4136's fuel tax credit (`fuel_tax_activity.<slug>`, Schedule 3
  line 12) is not on Form 3800 and is not guarded.
- Depreciation: line 13 is blank, but Form 4562 still files from the
  business's depreciation answers and prints its line 22. Whether the
  depreciation 280E disallows still lowers the basis ("allowed or allowable")
  is not settled here.
- Form 8990: its adjusted taxable income adds back line 13 depreciation
  (`federal/8990/ati.ts`), which such a business did not deduct. Its interest
  is disallowed anyway, so the limit does not matter to it; a return with
  another business under the limit would add the depreciation twice.
- Above the line: the deduction for half of the self-employment tax, the
  self-employed health insurance deduction (Form 7206) and a SEP contribution
  are not amounts the business pays in carrying on its trade, so the engine
  allows them, on the larger profit. No IRS text says so for 280E.
- The answers only California needs: a business subject to 280E is still
  asked its home office, vehicle and depreciation answers, because Schedule
  CA (540) line 3 column B and FTB 4197 figure the expenses.
- A California loss: with the expenses, a profit can turn into a loss for
  California. Schedule CA line 3 is then a gap unless the owner materially
  participated and all of the investment is at risk (line 32 is asked only
  for a federal loss).

## Proposals for a discussion

### A. Statutory employees (line 1's box)

- Source: "Enter your statutory employee income from box 1 of Form W-2 on
  line 1 of Schedule C and check the box on that line ... you do not owe
  self-employment tax on these earnings ... If you had both self-employment
  income and statutory employee income, you must file two Schedules C"
  (`irs-1040sc-inst-2025::sec::line-1::b01`).
- Done (2026-12-02, law audit schedule-c-F1, decided by the owner): each
  statutory W-2 is a Schedule C copy of its own (facts/kinds/statutoryEmployee.ts),
  with box 1 on line 1 and the box checked. A business fact names the W-2
  (`statutoryEmployeeW2`) and holds the expenses; until one does, the copy
  asks for `business.statutory-employee-<employer>`. Form 1040 line 1a
  leaves the wages out, Schedule SE leaves the profit out, and Form 8995 and
  Form 2441 read the copy. The earned income credit (Worksheet B Part 3),
  Schedule 8812's Earned Income Worksheet and FTB 3514 stay named gaps.

### B. Attached explanations (line 33c "Other", line 34 "Yes")

- Source: "c Other (attach explanation)"; "If 'Yes,' attach explanation" (the form face).
- Engine today: a checked 33c and a line 34 "Yes" are gaps; the amounts of
  Part III still compute.
- Proposal: a shared way to print an attached statement. It would serve
  these two boxes, line 35 (item 1) and the Part V rows past the ninth.

## Second opinions

- PolicyEngine-US 2.155.7 (commit edf32cac4b): it does not model Schedule C.
  Its `self_employment_income` is a bare input (the net profit), which
  `taxable_self_employment_income` reads for Schedule SE and
  `qualified_business_income` reads for Form 8995. It has no gross receipts,
  no Part III, no vehicle questions and no statutory employee box, so it
  cannot check these lines. Its net-profit path (one amount to Schedule SE and
  QBI) matches the engine's one path from line 31.
- No other reference implementation is named in the repository.
- Blind fill (14 cases, lines 3, 4, 5, 35 to 42): every line 3, 4, 5, 40, 41
  and 42 agrees. The differences are where a stated cost goes (item 6) and
  line 36 blank against 0 for a bakery with no purchases.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 4, lines 35 to 42 | Published example with numbers (Pub. 334 income statement) |
| Line 5 for a goods seller | Published example with numbers (Pub. 334) |
| Lines 33a to 33c, 34 | Stated rule (the form face); 33c checked and 34 Yes unsupported |
| Line F (3) specify | Stated rule (the form face) |
| Line J | Stated rule (the form face); own reading after line I "No" |
| Line 1's statutory box | Stated rule (irs-1040sc-inst-2025::sec::line-1::b01): checked on a statutory W-2's own copy, unchecked for a business |
| Part II, Part IV, Part V for a goods seller | Stated rule (lines 13 and 22 "not included in Part III") |
