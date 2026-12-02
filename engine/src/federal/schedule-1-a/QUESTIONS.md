# Schedule 1-A: open questions

Each item is a place where the form and the instructions do not settle a rule. The two decisions with conflicting texts are in `DECISIONS.md`.

## 1. The qualified amounts are stated answers

- Source: "For tax year 2025, Form W-2, Form 1099-NEC, Form 1099-MISC, and Form 1099-K were not updated to separately identify tips" (`irs-1040-inst-2025::sec::part-ii::b01`); overtime "was not required to be separately accounted for" (`part-iii::b01`).
- Default: the taxpayer states the qualified tips of each job (worksheet columns (b) and (c)), each business's tips on its Forms 1099 and its other allocable deductions (column (c)), and each statement's overtime by one of the methods of `part-iii::b06` to `b08` (`facts/kinds/additionalDeductions.ts`). The engine does not decide whether an occupation is on the TTOC list or an employer is an SSTB.
- Changes dollars: no, given the answers.

## 2. Cash tips with no answer

- Source: tips on a W-2 (box 7 or 8) or a tip record "may" be qualified tips (`part-ii::b01`).
- Default: each such job with no `employer.<slug>.qualified_tips` answer is a missing input when Schedule 1-A files. When nothing else files Schedule 1-A, its must-file decision stays open, so Cade asks. Form 1040 line 14 does not wait for that decision: it waits only when Schedule 1-A files (`awaitsSchedule1A`).
- Changes dollars: no. It replaces the gap the tax review put on Form 1040 line 13b (Form 4137 QUESTIONS.md item 8).

## 3. A valid SSN

- Source: a valid SSN is "valid for employment and ... issued by the SSA before the due date" (`qualified-tips::b15`, `part-iii::b12`, `part-v::b02`).
- Default: a present SSN counts as valid, as Part V already did. No fact says "Not Valid for Employment".
- Changes dollars: yes, for a person whose SSN is not valid for employment (rare). The engine would allow a deduction the law denies.

## 4. Lines 10, 18 and 27 when MAGI is under the threshold

- Source: "Subtract line 9 from line 8. If zero or less, enter the amount from line 7 on line 13" (`face-part-ii::b03`, and lines 18 and 27).
- Default: the line prints the difference as figured, a negative number too, as line 33 already does. Lines 11 and 12 (19 and 20, 28 and 29) stay blank ("Skip lines 11 and 12", `line-10-2::b01`).
- Other reading: the blind fill (2026-12-01) printed 0 on line 10 or 18 when the difference was negative (single, line 11b $62,000: line 10 is -$88,000 in the engine, 0 in the blind fill). Neither text says "enter -0-" on these lines, and "If the amount on line 10 is zero or less" (`line-10-2::b01`) lets the line hold a negative amount, so the engine keeps the figured difference.
- Changes dollars: no. Only the printed line changes; line 13, 21 or 30 is the same either way.

## 5. The net income limitation of a business

- Source: column (c) of the Multiple Trades or Businesses Worksheet is "Other deductions allocable to the trade or business and not reported on Schedule C" (`line-10-2::b01`); with more than one business, "allocate the deductions in a reasonable manner" (`line-5::b03`).
- Default: the taxpayer states column (c) for each business; column (b) is the business's Schedule C line 31 from the engine. Only Schedule C businesses: a tip business on Schedule E or F has no answer to hold it.
- Changes dollars: only when the tips are close to the net profit.

## 6. Allocated tips on Form 4137

- Source: Form 4137 column (c) includes W-2 box 8 allocated tips without a tip record (`irs-4137-form-2025::sec::line-1::b02`).
- Default: the stated `form4137Tips` is the taxpayer's figure; the engine does not test it against Form 4137.
- Changes dollars: no, given the answer.

## 7. Part V: a death before age 65

- Source: "If a taxpayer was born before January 2, 1961, but died in 2025 before reaching age 65, then the taxpayer doesn't qualify" (`part-v::b01`, b02).
- Default: Part V reads only the date of birth (unchanged by this work). No scenario has a taxpayer who died in 2025.
- Changes dollars: yes, $6,000 or less, for that rare case.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header, Part I lines 1, 2b to 3 | stated rule (unchanged) |
| Line 2a | stated rule (a stated answer, `part-i::b01`) |
| Lines 4a to 4c | published example with numbers (`qualified-tips::b11`, `b12`); several employers: stated rule (`line-4c-2::b01`) |
| Line 5 | published example with numbers (`line-5::b04`, `b05`, `qualified-tips::b14`) |
| Lines 6 to 13 | stated rule (the form's arithmetic and its rounding examples) |
| Lines 14a to 14c | published example with numbers for the amounts (`part-iii::b09` to `b12`); the lines: stated rule |
| Lines 15 to 21 | stated rule |
| Lines 22a, 22b | stated rule (`line-22-2::b01`) |
| Lines 23 to 30 | stated rule; more than two loans: unsupported (below) |
| Part V, line 38 | stated rule (Part V unchanged); line 38 waiting for a part: own reading |

## Proposals for a discussion

- **More than two vehicle loans.** "If you need to report more than two VINs, attach a statement to your return showing the information required on line 22" (`line-22-2::b01`). The engine writes no statements, so line 23, lines 24 to 30 and line 38 are `unsupported` for a third loan. Proposal: a statement page the engine prints, shared with other forms that attach one.
- **One fact for excluded Puerto Rico income.** Form 8936 line 1b reads `clean_vehicle_credit.puerto_rico_excluded_income` and Schedule 1-A line 2a reads `additional_deductions.puerto_rico_excluded_income`: the same amount under two keys. Proposal: one shared key, with a bona fide residence answer, that Schedule 8812 can read too.

## Second opinions

Compared on 2026-12-01 with PolicyEngine-US 2.162.1 (commit 50af7fba69): `tip_income_deduction`, `overtime_income_deduction`, `auto_loan_interest_deduction`, `additional_senior_deduction`, `agi_plus_section_911_931_933_exclusions` and their parameters. The IRS text decides; nothing changed.

- Constants agree: tips $25,000 for every status, $150,000/$300,000; overtime $12,500/$25,000, $150,000/$300,000; $100 per $1,000 for both; car loan $10,000, $100,000/$200,000 (married filing separately too), $200 per $1,000; senior $6,000, $75,000/$150,000, 6%.
- Step rounding agrees: down for tips and overtime (lines 11, 19), up for the car loan (line 28).
- Married filing separately: no tips and no overtime deduction in both; the car loan deduction stays, with the $100,000 threshold (engine: Part IV has no joint-return rule, `face-part-iv::b01`).
- MAGI agrees: AGI plus the sections 911, 931 and 933 exclusions, the engine's lines 2a to 2d.
- Scope differences, not bugs: PolicyEngine takes the qualified tips and the FLSA premium as person inputs; it has no line 4a/4b/4c choice, no line 5 net income limit by business and no line 22 columns. These lines have no second opinion.
- IRS Direct File: not compared. The repo holds no checkout of its tax logic, and its published logic predates Schedule 1-A.
