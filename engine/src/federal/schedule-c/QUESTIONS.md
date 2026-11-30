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

## Proposals for a discussion

### A. Statutory employees (line 1's box)

- Source: "Enter your statutory employee income from box 1 of Form W-2 on
  line 1 of Schedule C and check the box on that line ... you do not owe
  self-employment tax on these earnings ... If you had both self-employment
  income and statutory employee income, you must file two Schedules C"
  (`irs-1040sc-inst-2025::sec::line-1::b01`).
- Engine today: a business fact is self-employment income, so its box is
  unchecked. A W-2 with box 13 "Statutory employee" checked makes the box a
  gap on each copy. Form 1040 line 1a still takes that W-2's box 1.
- Proposal: one more Schedule C copy for each statutory W-2, with box 1 on
  line 1 and the box checked, its expenses as stated answers, and no
  Schedule SE amount. Form 1040 line 1a would leave the wages out, and the
  QBI and earned income forms would read the copy. This changes Form 1040
  and the copies of Schedule C, so a person decides.

### B. Attached explanations (line 33c "Other", line 34 "Yes")

- Source: "c Other (attach explanation)"; "If 'Yes,' attach explanation" (the form face).
- Engine today: a checked 33c and a line 34 "Yes" are gaps; the amounts of
  Part III still compute.
- Proposal: a shared way to print an attached statement. It would serve
  these two boxes, line 35 (item 1) and the Part V rows past the ninth.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 4, lines 35 to 42 | Published example with numbers (Pub. 334 income statement) |
| Line 5 for a goods seller | Published example with numbers (Pub. 334) |
| Lines 33a to 33c, 34 | Stated rule (the form face); 33c checked and 34 Yes unsupported |
| Line F (3) specify | Stated rule (the form face) |
| Line J | Stated rule (the form face); own reading after line I "No" |
| Line 1's statutory box | Own reading (unchecked for a business); unsupported with a statutory W-2 |
| Part II, Part IV, Part V for a goods seller | Stated rule (lines 13 and 22 "not included in Part III") |
