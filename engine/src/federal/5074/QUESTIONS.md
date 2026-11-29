# Form 5074 — open questions

Each item is a place where the form and its instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default can change a dollar amount. Form 5074 allocates the tax between the United States and Guam or the CNMI. It changes no amount on Form 1040, so "dollars" below means the amounts on Form 5074 itself.

The instructions publish no example with numbers, and Pub. 570 (not in the corpus) has none for Form 5074.

## 1. Where Form 1040 takes the payments of Part III

- Text: the form and its instructions name no Form 1040 line for Part III. Pub. 570 (not in the corpus): your total payments include "all income tax withheld and paid to either the United States or Guam", and estimated tax payments "to either jurisdiction". It names no line either. The Form 1040 instructions for lines 25c and 26 (irs-1040-inst-2025::sec::line-25c-other-forms::b01, ::line-26::b01) do not name Guam or the CNMI.
- Default: Form 5074 sends nothing to Form 1040. Guam or CNMI withholding reaches Form 1040 only through the W-2 fact that holds it (a Form W-2GU's box 2 goes to line 25a), and an estimated payment only through an estimated tax fact. Part III is a stated answer, so the same amount is stated twice.
- Changes dollars: no on Form 5074. On Form 1040, yes, when a territory payment has no W-2 or estimated tax fact.

## 2. The fraction of lines 21 to 23 and of line 25

- Text: "(1) dividing your Guam or CNMI source self-employment income by your total (worldwide) self-employment income, and (2) multiplying the total amount of each deduction that applies to you by the result in (1)" (irs-5074-form-2025::sec::lines-21-through-23::b01). Line 25 is the same with compensation or earned income (::line-25::b01).
- The gap: the instructions do not round the fraction, and do not say what to do when the territory's part is more than the whole.
- Default: the fraction keeps every digit, and only the share rounds to the nearest dollar. The fraction is kept from 0 to 1, and 0 when the whole is 0 or less. When both columns together are more than the whole, the line is a gap: the stated amounts disagree with the return.
- Changes dollars: no for a return whose amounts agree. Rounding the fraction would change a share by $1 at most.

## 3. The totals of lines 21 to 23 and 25

- The gap: the instructions say "total (worldwide) self-employment income" and "total (worldwide) compensation or earned income" and name no line.
- Default: the self-employment total is Schedule SE line 3. The compensation total is the IRA Deduction Worksheet's line 10: wages, alimony, and the net earnings from self-employment above 0 (Schedule SE line 6 less Schedule 1 lines 15 and 16). The territory's compensation is Part I lines 1 and 5 plus the territory's part of those net earnings, by the self-employment fraction.
- The territory's self-employment income is stated (`selfEmploymentIncome`): line 11 can hold partnership income that is self-employment income, so lines 6 and 12 alone do not give it. It is required when line 6 or 12 has an amount.
- Changes dollars: yes, on lines 21 to 23 and 25, when a reader takes another total.

## 4. Line 25 on a joint return

- Text: "Enter the total of your and your spouse's IRA deductions ... Figure the amount of your spouse's IRA deduction the same way" (irs-5074-form-2025::sec::line-25::b01).
- Default: the engine figures Schedule 1 line 20 for one person only (a joint return's worksheet is a gap there), so line 25 is a gap on a joint return with IRA contributions. Lines 21 to 23 use the return's totals: Schedule SE has one copy in the engine.
- Changes dollars: no; the line is a gap.

## 5. A stated part more than the return's line

- The gap: the instructions do not say that a territory's part of an amount cannot be more than the amount. It follows from what the form is.
- Default: lines 1, 2, 3, 5, 9, 10, 13 and 14 of both columns cannot be more than Form 1040 lines 1z, 2b, 3b, 4b and 5b, 6b, and Schedule 1 lines 2a and 7. Lines 17 to 20, 24 and 26 cannot be more than Schedule 1 lines 11 to 14, 18 and 21, and line 29's other deductions not more than Schedule 1 line 25. A part that is more is a gap. Lines 4, 6 to 8, 11, 12 and 15 have no check: a gain or loss of a territory can be more than the net line, and the engine has no Schedule 1 line 1.
- A blank or a gap on the return's line counts as 0, because another form's gap reads as blank.
- Changes dollars: no; it turns a wrong answer into a gap.

## 6. The name and amount next to line 29

- Text: "On the dotted line next to line 29, enter the name and amount of each deduction attributable to your Guam or CNMI income" (irs-5074-form-2025::sec::line-29::b01).
- The gap: the PDF has no field on that dotted line.
- Default: line 29 holds the total; the names are kept in the fact (`otherAdjustments`) and do not print.
- Changes dollars: no.

## 7. The AGI test

- Text: "You report adjusted gross income (AGI) of $50,000 or more" (irs-5074-form-2025::sec::future-developments::b01).
- Default: Form 1040 line 11a. The resolver cannot read a computed line, so every amount line of the form is 0 below $50,000 and the form leaves the return (`filesOnlyWithAmountOn`). An explicit decision files the form whatever the AGI.
- Changes dollars: no.

## 8. A bona fide resident on a joint return

- Text: "the resident status for both spouses ... is determined by the spouse with the higher AGI (disregarding community property laws)" (future-developments::b01).
- Default: the person states `bonaFideResidentAllYear` for that spouse. The engine has no AGI per spouse.
- Changes dollars: no.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header (name, SSN) | stated rule |
| Part I lines 1 to 15 (stated by income kind) | stated rule |
| Line 16 total | stated rule (the form's arithmetic) |
| Lines 17 to 20, 24, 26 (stated) | stated rule |
| Lines 21 to 23 (self-employment share) | stated rule; the totals are own reading (item 3) |
| Line 25 (IRA share) | stated rule; the compensation total is own reading (item 3); a gap on a joint return |
| Line 29 (with the Archer MSA part and other deductions) | stated rule |
| Line 30 | stated rule (the form's arithmetic) |
| Part III lines 31 to 35 | stated rule; no Form 1040 route (item 1) |
| Who files | stated rule; the $5,000 test per territory is DECISION 5074-1 |

No field has a published example with numbers.

## Proposals for a discussion

- **A territory mark on the W-2 and estimated tax facts.** Today Part III line 34 is stated, and the same withholding is box 2 of a W-2 fact. A field on the W-2 fact ("this is a Form W-2GU" or "Form W-2CM") would let line 34 read the W-2 boxes, and line 1 its box 1, so each amount has one source. The same for an estimated payment made to Guam or the CNMI (line 31). It changes a shared fact kind, so it waits for a person.
