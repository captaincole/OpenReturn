# Form 5074 — open questions

Each item is a place where the form and its instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default can change a dollar amount. Form 5074 allocates the tax between the United States and Guam or the CNMI. It changes no amount on Form 1040, so "dollars" below means the amounts on Form 5074 itself.

The instructions publish no example with numbers, and Pub. 570 (not in the corpus) has none for Form 5074.

The items are in three groups: two official texts that conflict (decided, with a row in DECISIONS.md), doubts with no conflicting text (done now, or why not), and pattern changes for a person.

## Two texts conflict

- **The $5,000 test, together or each territory on its own.** Decided: DECISION 5074-1 in `DECISIONS.md` and in `resolveInfo.ts`. The form's instructions say "from either Guam or CNMI sources" (irs-5074-form-2025::sec::future-developments::b01); Pub. 570 states the test for each territory. The engine makes the test for each territory on its own.

## Should we do this now

### 1. Where Form 1040 takes the payments of Part III

- Text: the form and its instructions name no Form 1040 line for Part III. Pub. 570 (not in the corpus): your total payments include "all income tax withheld and paid to either the United States or Guam", and estimated tax payments "to either jurisdiction". It names no line either. The Form 1040 instructions for lines 25c and 26 (irs-1040-inst-2025::sec::line-25c-other-forms::b01, ::line-26::b01) do not name Guam or the CNMI.
- Default: Form 5074 sends nothing to Form 1040. Guam or CNMI withholding reaches Form 1040 only through the W-2 fact that holds it (a Form W-2GU's box 2 goes to line 25a), and an estimated payment only through an estimated tax fact. Part III is a stated answer, so the same amount is stated twice.
- Changes dollars: no on Form 5074. On Form 1040, yes, when a territory payment has no W-2 or estimated tax fact.
- Now: not done. No text names a Form 1040 line, and one source for each payment needs a change to the W-2 fact (see "Pattern change").

### 2. The fraction of lines 21 to 23 and of line 25

- Text: "(1) dividing your Guam or CNMI source self-employment income by your total (worldwide) self-employment income, and (2) multiplying the total amount of each deduction that applies to you by the result in (1)" (irs-5074-form-2025::sec::lines-21-through-23::b01). Line 25 is the same with compensation or earned income (::line-25::b01).
- The gap: the instructions do not round the fraction, and do not say what to do when the territory's part is more than the whole.
- Default: the fraction keeps every digit, and only the share rounds to the nearest dollar. The fraction is kept from 0 to 1, and 0 when the whole is 0 or less. When both columns together are more than the whole, the line is a gap: the stated amounts disagree with the return.
- Changes dollars: no for a return whose amounts agree. Rounding the fraction would change a share by $1 at most.
- Now: done as the default.

### 3. The totals of lines 21 to 23 and 25

- The gap: the instructions say "total (worldwide) self-employment income" and "total (worldwide) compensation or earned income" and name no line.
- Default: the self-employment total is Schedule SE line 3. The compensation total is the IRA Deduction Worksheet's line 10: wages, alimony, and the net earnings from self-employment above 0 (Schedule SE line 6 less Schedule 1 lines 15 and 16). The territory's compensation is Part I lines 1 and 5 plus the territory's part of those net earnings, by the self-employment fraction.
- The territory's self-employment income is stated (`selfEmploymentIncome`): line 11 can hold partnership income that is self-employment income, so lines 6 and 12 alone do not give it. It is required when line 6 or 12 has an amount.
- Changes dollars: yes, on lines 21 to 23 and 25, when a reader takes another total.
- The blind fill took wages plus the unreduced net profit as the compensation, and left out alimony. On its case 1 that gives line 25 of $1,016 (Guam) and $660 (CNMI); the engine gives $1,365 and $503. The engine's total is the one Schedule 1 line 20 uses: "Alimony and separate maintenance payments reported on Schedule 1, line 2a" is on the worksheet's line 8 (irs-1040-inst-2025::sec::ira-deduction-worksheet-continued::b01), and its line 9 is "net earnings from self-employment ... minus any deductions on Schedule 1, lines 15 and 16" (::b02). So the engine keeps its total.
- The blind fill also took Schedule SE line 3 for the self-employment total of lines 21 to 23, the same as the engine.
- Now: done as the default. Two texts do not conflict: the form names no total, and the engine takes the one the Form 1040 instructions use for the same deduction.

### 4. Line 25 on a joint return

- Text: "Enter the total of your and your spouse's IRA deductions ... Figure the amount of your spouse's IRA deduction the same way" (irs-5074-form-2025::sec::line-25::b01).
- Default: the engine figures Schedule 1 line 20 for the taxpayer only (a joint return's worksheet is a gap there), so line 25 is a gap on a joint return with taxpayer or spouse IRA contributions. Lines 21 to 23 sum both spouses' Schedule SE copies via `withLaterCopies`.
- Changes dollars: no; the line is a gap.
- Now: not done. It waits for Schedule 1 line 20 on a joint return, which belongs to that form.

### 5. A stated part more than the return's line

- The gap: the instructions do not say that a territory's part of an amount cannot be more than the amount. It follows from what the form is.
- Default: lines 1, 2, 3, 4, 5, 9, 10, 13 and 14 of both columns cannot be more than Form 1040 lines 1z, 2b, 3b, 4b, 5b and 6b, and Schedule 1 lines 1, 2a and 7. Lines 17 to 20, 24 and 26 cannot be more than Schedule 1 lines 11 to 14, 18 and 21, and line 29's other deductions not more than Schedule 1 line 25. A part that is more is a gap. Lines 6 to 8, 11, 12 and 15 have no check: a gain or loss of a territory can be more than the net line.
- With both columns, the check allows $1. Each column rounds its own part, and the return's line keeps the cents while adding and rounds only the total (irs-1040-inst-2025::sec::rounding-off-to-whole::b01). So interest of $640.50 from Guam and $210.50 from the CNMI prints 641 and 211 against a line 2b of 851, and that return is right. One column alone is never more than its rounded line, so it has no allowance.
- A blank or a gap on the return's line counts as 0, because another form's gap reads as blank.
- Changes dollars: no; it turns a wrong answer into a gap.
- Now: done.

### 6. The name and amount next to line 29

- Text: "On the dotted line next to line 29, enter the name and amount of each deduction attributable to your Guam or CNMI income" (irs-5074-form-2025::sec::line-29::b01).
- The gap: the PDF has no field on that dotted line.
- Default: line 29 holds the total; the names are kept in the fact (`otherAdjustments`) and do not print.
- Changes dollars: no.
- Now: not done. The PDF has no widget there, and an overlay text field is a change to how every form prints.

### 7. The AGI test

- Text: "You report adjusted gross income (AGI) of $50,000 or more" (irs-5074-form-2025::sec::future-developments::b01).
- Default: Form 1040 line 11a. The resolver cannot read a computed line, so every amount line of the form is 0 below $50,000 and the form leaves the return (`filesOnlyWithAmountOn`). An explicit decision files the form whatever the AGI.
- Changes dollars: no.
- Now: done.

### 8. A bona fide resident on a joint return

- Text: "the resident status for both spouses ... is determined by the spouse with the higher AGI (disregarding community property laws)" (future-developments::b01).
- Default: the person states `bonaFideResidentAllYear` for that spouse. The engine has no AGI per spouse.
- Changes dollars: no.
- Now: done as a stated answer. The engine has no AGI per spouse to choose the spouse with.

### 9. The gross income of a business or a sale for the $5,000 test

- Text: "At least $5,000 of the gross income on your return is from either Guam or CNMI sources" (future-developments::b01). The text does not say what the gross income of a business, a farm or a sale is.
- Default: a business, farm, sale or rental amount counts its stated `grossIncome`, else its net amount above 0 (`grossOf`). When residency criteria hold, neither territory already meets $5,000, and any net-income entry (`business`, `capitalGain`, `otherGains`, `rentalAndPassThrough`, `farm`) omits `grossIncome`, the resolver treats `guam_cnmi_allocation` as waiting (`mustFile` stays true with `guam_cnmi_allocation` in `missingInputs` and `form5074` left undefined unless `decisions.scope.must_file_5074` overrides). The blind fill took gross receipts the same way (its cases 6 and 13).
- Changes dollars: yes, whether the form files, when the stated gross income is missing and the net amount is under $5,000.
- Now: done; omitted `grossIncome` waits instead of resolving `mustFile = false`.

### 10. More text than line 15 holds

- Line 15 prints "List type and amount" for each item of other income in one text field. A long list of items can be more than the field shows on the page.
- Default: the engine writes every item; the PDF field may cut the end of a long list. The amount on line 15 is always the full total.
- Now: not done. Bera's one item fits; an attached statement for a long list is a change to how forms print.

## Second opinions

- **PolicyEngine-US 2.154.4** (commit 8769cc75bc). It does not model Form 5074. It has only section 931 income of a bona fide resident (`specified_possession_income`), which this form does not use. Its IRA compensation (`ira_compensation`) is a second reading of line 25's total: wages, taxable alimony, and self-employment earnings less the deductible part of self-employment tax and the self-employed plan deduction. That agrees with the engine on alimony and on the two reductions.
- **A lead for Schedule 1 line 20, not this form.** PolicyEngine starts the self-employment earnings from the net profit; the engine starts from Schedule SE line 6 (92.35% of the net profit). The IRA Deduction Worksheet says "net earnings from self-employment ... minus any deductions on Schedule 1, lines 15 and 16" (irs-1040-inst-2025::sec::ira-deduction-worksheet-continued::b02), and 26 U.S.C. 401(c)(2)(A) defines earned income as net earnings from self-employment under section 1402(a), "with regard to the deduction allowed ... by section 164(f)" (usc-26-2025::sec::s401::c-2-A-vi). Neither text names a line. Form 5074 takes its total from the same worksheet as Schedule 1 line 20, so the two stay consistent; a change belongs to Schedule 1 and its scenarios. Not changed here.
- **The $5,000 test.** 26 CFR 301.7654-1(a)(2)(ii) (cfr-26-2025::sec::s301.7654-1::a-2), "Gross income of $5,000 or more from sources within the jurisdiction", supports DECISION 5074-1 (each territory on its own). The blind fill read the two together (its case 4).
- **No other project compared.** The repository names no other reference implementation that models Form 5074; IRS Direct File did not take income from the territories.

## Confidence

| Field group                                             | Confidence                                                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Header (name, SSN)                                      | stated rule                                                                          |
| Part I lines 1 to 15 (stated by income kind)            | stated rule                                                                          |
| Line 16 total                                           | stated rule (the form's arithmetic)                                                  |
| Lines 17 to 20, 24, 26 (stated)                         | stated rule                                                                          |
| Lines 21 to 23 (self-employment share)                  | stated rule; the totals are own reading (item 3)                                     |
| Line 25 (IRA share)                                     | stated rule; the compensation total is own reading (item 3); a gap on a joint return |
| Line 29 (with the Archer MSA part and other deductions) | stated rule                                                                          |
| Line 30                                                 | stated rule (the form's arithmetic)                                                  |
| Part III lines 31 to 35                                 | stated rule; no Form 1040 route (item 1)                                             |
| Who files                                               | stated rule; the $5,000 test per territory is DECISION 5074-1                        |

No field has a published example with numbers.

## Pattern change

### Proposals for a discussion

- **A territory mark on the W-2 and estimated tax facts.** Before: Part III line 34 is a stated answer, and the same withholding is also box 2 of a W-2 fact, so one amount has two sources. After: a field on the W-2 fact ("this is a Form W-2GU" or "Form W-2CM") lets line 34 read the W-2's box 2 and line 1 its box 1, and the same mark on an estimated payment made to Guam or the CNMI feeds line 31. It changes a shared fact kind, so it waits for a person.
