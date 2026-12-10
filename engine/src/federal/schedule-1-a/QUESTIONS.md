# Schedule 1-A: open questions

Each item is a place where the form and the instructions do not settle a rule. The items are sorted under three headings: two texts that conflict (decided, with a row in `DECISIONS.md`), work that could be done now, and changes to a pattern of the repository.

## Two texts conflict

### A. Line 4b: Form 4137 column (c) (decision schedule-1-a-1)

- The form adds nothing: line 4c is "the larger of line 4a or line 4b" (`irs-1040s1a-face-2025::sec::face-part-ii::b02`). Example 2 adds the Form 4137 tips to the box 7 tips (`irs-1040-inst-2025::sec::qualified-tips::b12`).
- Decided: the form's arithmetic. Column (c) holds every tip received, so the larger line holds both parts.

### B. Line 5: the net profit limit (decision schedule-1-a-2)

- The form: "Do not enter more than the net profit" (`face-part-ii::b02`). The instructions: net profit less all allocable deductions, the deductible part of SE tax too (`irs-1040-inst-2025::sec::line-5::b01`).
- Decided: the instructions and their worksheet.

### C. The tips a business's QBI leaves out (decision schedule-1-a-3)

- Form 8995-A: "Do not include in QBI amounts that were deducted under IRC 224 for qualified tips" (`irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b02`). Form 8995: "Tip income under section 224 that is excluded from the net profit of the trade or business" (`irs-8995-inst-2025::sec::determining-your-qualified-business::b02`). Neither says which tips line 13 keeps when the limit or the phase-out cuts line 6.
- Decided: the amount line 13 deducts, shared among the businesses and the employee tips in proportion to line 6 (`results.ts`). luan: QBI leaves out $2,350.32 of $2,640.
- The statute: QBI does not include "any amount with respect to which a deduction is allowable to the taxpayer under section 224(a)" (`usc-26-2025::sec::s199a::c-4`). Section 224(b)(2)(A) reduces "The amount allowable as a deduction under subsection (a)" by the phase-out (`usc-26-2025::sec::s224::b`), so the engine reads the statute and Form 8995-A as the same amount. A reader who takes "allowable under section 224(a)" as the amount before the limits would leave out all $2,640: a candidate for `docs/law-findings.md`.

## Should we do this now

### 1. The qualified amounts are stated answers: done

- "For tax year 2025, Form W-2, Form 1099-NEC, Form 1099-MISC, and Form 1099-K were not updated to separately identify tips" (`irs-1040-inst-2025::sec::part-ii::b01`); overtime "was not required to be separately accounted for" (`part-iii::b01`).
- The taxpayer states the qualified tips of each job (worksheet columns (b) and (c)), each business's tips on its Forms 1099 and its other allocable deductions (column (c)), and each statement's overtime by one of the methods of `part-iii::b06` to `b08` (`facts/kinds/additionalDeductions.ts`). The engine does not decide whether an occupation is on the TTOC list or an employer is an SSTB.

### 2. Cash tips with no answer: done

- Tips on a W-2 (box 7 or 8) or a tip record "may" be qualified tips (`part-ii::b01`).
- Each such job with no `employer.<slug>.qualified_tips` answer is a missing input when Schedule 1-A files. When nothing else files Schedule 1-A, its must-file decision stays open, so Cade asks. Form 1040 line 14 waits only when Schedule 1-A files (`awaitsSchedule1A`). This replaces the gap the tax review put on Form 1040 line 13b (Form 4137 QUESTIONS.md item 8).

### 3. A valid SSN: done

- A valid SSN is "valid for employment and ... issued by the SSA before the due date" (`qualified-tips::b15`, `part-iii::b12`, `part-v::b02`).
- Done (2026-12-10, facts-2): the identity answer `identity.ssn_not_valid_for_employment` (and the spouse's) leaves out the person's tips, overtime and senior deduction; a stated ITIN leaves out tips and overtime too. With no answer a present SSN counts as valid.
- Open: a tipped job of a person whose SSN is not valid still asks its qualified-tips answer (`unansweredTipJobKeys`), though the answer then changes nothing.

### 4. Lines 10, 18 and 27 when MAGI is under the threshold: done

- "Subtract line 9 from line 8. If zero or less, enter the amount from line 7 on line 13" (`face-part-ii::b03`, and lines 18 and 27). The line prints the difference as figured, a negative number too, as line 33 already does. Lines 11 and 12 (19 and 20, 28 and 29) stay blank ("Skip lines 11 and 12", `line-10-2::b01`).
- The blind fill (2026-12-01) printed 0 there (single, line 11b $62,000: line 10 is -$88,000 in the engine). Neither text says "enter -0-" on these lines, and "If the amount on line 10 is zero or less" (`line-10-2::b01`) lets the line hold a negative amount. Line 13, 21 or 30 is the same either way.

### 5. The net income limitation of a business: done for Schedule C

- Column (c) of the Multiple Trades or Businesses Worksheet is "Other deductions allocable to the trade or business and not reported on Schedule C" (`line-10-2::b01`); with more than one business, "allocate the deductions in a reasonable manner" (`line-5::b03`). The taxpayer states column (c); column (b) is the business's Schedule C line 31.
- Not now for a tip business on Schedule E or F: no scenario has one, and the answer holds only a Schedule C business.

### 6. Allocated tips on Form 4137: done

- Form 4137 column (c) includes W-2 box 8 allocated tips without a tip record (`irs-4137-form-2025::sec::line-1::b02`). The stated `form4137Tips` is the taxpayer's figure; the engine does not test it against Form 4137.

### 7. Part V: a death before age 65: not now

- "If a taxpayer was born before January 2, 1961, but died in 2025 before reaching age 65, then the taxpayer doesn't qualify" (`part-v::b01`, b02). Part V reads only the date of birth.
- Not now: no scenario has a taxpayer who died in 2025; the case changes $6,000 or less.

### 8. W-2 wages of a business that pays tipped employees: no change

- Form 8995-A: "Do not include in W-2 wages for limitation purposes any amounts that were deducted under IRC 224" (`irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b21`). The W-2 wages a business paid are a stated answer, so the answer already leaves them out. The engine cannot see the employees' returns.

## Pattern change

- **More than two vehicle loans.** Before: "If you need to report more than two VINs, attach a statement to your return showing the information required on line 22" (`line-22-2::b01`); the engine writes no statements, so line 23, lines 24 to 30 and line 38 are `unsupported` for a third loan. After: a statement page the engine prints, shared with other forms that attach one.
- **One fact for excluded Puerto Rico income.** Before: Form 8936 line 1b reads `clean_vehicle_credit.puerto_rico_excluded_income` and Schedule 1-A line 2a reads `additional_deductions.puerto_rico_excluded_income`, the same amount under two keys. After: one shared key, with a bona fide residence answer, that Schedule 8812 can read too. Done (2026-12-03): both lines read the `puerto_rico.residence` fact's excluded income, as Schedule 8812 line 2a does; the two old keys are gone (no scenario stated them). Line 2a, and line 3 with it, wait while the fact has no amount, and Schedule 1-A asks for the fact. Form 8936 line 1b still reads a fact with no amount as none.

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
| Lines 23 to 30 | stated rule; more than two loans: unsupported (above) |
| Part V, line 38 | stated rule (Part V unchanged); line 38 waiting for a part: own reading |
| QBI less deducted tips | stated rule for the direction; the share: own reading (decision schedule-1-a-3) |

## Proposals for a discussion

The two items under "Pattern change" above: a statement page for a third vehicle loan, and one fact for excluded Puerto Rico income.

## Blind fill (14 cases, 2026-12-01)

Every deduction amount (lines 13, 21, 30 and 38) matches. The other differences:

- Lines 10 and 18 below the threshold (cases 1, 4, 8): the engine prints the negative difference, the fill 0. Item 4 above; no dollars change.
- Case 13, line 1: the fill wrote $152,000, its line 3. Line 1 is "the amount from Form 1040, line 11b" ($140,000), and line 3 adds the $12,000 of line 2e. The fill's slip; its lines 3 to 13 match the engine.
- Case 14, line 38 (married filing separately, tips only): the fill wrote 0, the engine leaves Schedule 1-A off the return because no part applies. No dollars change.

## Second opinions

Compared on 2026-12-01 with PolicyEngine-US 2.162.1 (commit 50af7fba69): `tip_income_deduction`, `overtime_income_deduction`, `auto_loan_interest_deduction`, `additional_senior_deduction`, `agi_plus_section_911_931_933_exclusions` and their parameters. The IRS text decides; nothing changed.

- Constants agree: tips $25,000 for every status, $150,000/$300,000; overtime $12,500/$25,000, $150,000/$300,000; $100 per $1,000 for both; car loan $10,000, $100,000/$200,000 (married filing separately too), $200 per $1,000; senior $6,000, $75,000/$150,000, 6%.
- Step rounding agrees: down for tips and overtime (lines 11, 19), up for the car loan (line 28).
- Married filing separately: no tips and no overtime deduction in both; the car loan deduction stays, with the $100,000 threshold (engine: Part IV has no joint-return rule, `face-part-iv::b01`).
- MAGI agrees: AGI plus the sections 911, 931 and 933 exclusions, the engine's lines 2a to 2d.
- Scope differences, not bugs: PolicyEngine takes the qualified tips and the FLSA premium as person inputs; it has no line 4a/4b/4c choice, no line 5 net income limit by business and no line 22 columns. These lines have no second opinion.
- IRS Direct File: not compared. The repo holds no checkout of its tax logic, and its published logic predates Schedule 1-A.
