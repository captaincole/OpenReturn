# Form 540NR: open questions

Form 540NR is the return of a part-year resident or a nonresident (issue #336). Residency is the taxpayer's statement. Column E of Schedule CA (540NR) is the taxpayer's statement too. Schedule CA (540NR) has its own file.

## Two texts conflict

1. **Rounding of the four-place ratios.** Decided: row A78 of `docs/rule-decisions.md` and the `DECISION` comment in `lines.ts` (rounded, the half up, for lines 36 and 38 and Schedule CA (540NR) Part IV line 3). The blind fill made the same choice.

## Should we do this now

1. **Who files without the decision.** The booklet's filing requirement compares gross income and AGI from all sources with charts (`ca-540nr-booklet-2025::sec::do-i-have-to-file::b01`). The resolver cannot see those amounts, so `decisions.scope.must_file_540nr` decides. Done: a part-year resident is asked; a nonresident is asked when a stated California amount is above 0 or a W-2 names California in box 15 with wages or withholding (the tax correctness review, 2026-11-26: before, a nonresident with only a California W-2 was never asked). Not now: a nonresident whose only California income is a rental or a K-1, with no stated amount, is not asked, because no fact names the source state of those items; Cade asks the residency questions and records the decision (issue #336).
2. **Form 540 on a Form 540NR return.** "Use Form 540NR if either you or your spouse/RDP were a nonresident or part-year resident" (`::which-form-to-use::b01`). Done: when Form 540NR files, Form 540 does not, even with `must_file_ca_540` true. The other California forms still follow `must_file_ca_540`; Cade should record it false for a part-year resident or a nonresident.
3. **Line 12 and line 81 read only California W-2s.** Line 81 says "Do not include ... tax withheld by other states" (`::line-81-california-income-tax-withheld::b01`). Done: a W-2 counts when its box 15 names California or no state, the rule Form 540 line 71 uses for the other forms. Form 540 itself still adds every W-2.
4. **Line 36 and line 38 with no total taxable income.** Line 19 is 0: there is nothing to divide. Done: line 36 is 0.0000; line 38 is 1.0000 when line 35 is above 0, else 0.0000. The tax is 0 either way.
5. **Line 72 and total taxable income.** The text says "If your taxable income or nonresident California source taxable income is more than $1,000,000"; its worksheet starts from line 35 (`::line-72-behavioral-health-services-tax::b01`). Both name the California taxable income of a Form 540NR filer, so the texts agree. Done: the worksheet, so only line 35 over $1,000,000 owes the tax.
6. **Lines 101, 103 and 125 print 0** when there is no overpayment, as Form 540 lines 97, 99 and 115 do (the same rules). Done.
7. **Line 37 uses the four-place rate, also when all income is California's.** The form says "Multiply line 35 by line 36" (`ca-540nr-face-2025::sec::face-page-2::b02`), and line 36 is rounded to four places (`ca-540nr-booklet-2025::sec::line-36-ca-tax-rate::b01`). A return with line 35 equal to line 19 can then show line 37 a few dollars away from line 31: in the blind fill's joint case, $208,588 × .0589 = $12,286 against a line 31 of $12,276. No text says to copy line 31. Done: the form's arithmetic. The blind fill made the same choice.
8. **More than three dependents (line 10).** The form has three rows. Line 10 is Form 540's rule: the count and the amount include every dependent, and the first three print. Not now: the statement for a fourth dependent is not printed on Form 540 either, so the fix belongs to both forms.

## The lines finished on 2026-12-02

Every field now has a rule; the `unsupported` list is empty. Block ids are in `ca-540nr-booklet-2025::sec::` unless named. Each item gives the text, what the engine does, and whether it changes dollars.

9. **Two texts conflict: the renter's chart at 12 months (row 540nr-1 of `DECISIONS.md`).** The joint row says "File Form 540" (`nonrefundable-renter-s-credit-qualification-record::b01`). Decided: $120, Form 540's full-year amount. Changes $120 on a joint, head of household or surviving spouse return with 12 months stated.
10. **The renter's credit needs the months.** Question 11 asks "the number of full months you were a resident of and rented property in California". Done: an optional field of the record fact, `californiaResidentRentalMonths` (`facts/kinds/caRentersCredit.ts`); a record without it is asked, and lines 61 to 63 wait. Fewer than 6 months is question 1's No. No record, no credit, as on Form 540 (`540/QUESTIONS.md`, item 4). Changes $30 to $120.
11. **Lines 51 and 52, worksheet line 1 below 0.** "Subtract line 11 from line 31" (`line-51-credit-for-joint-custody-head-of-household::b02`) gives a negative amount when the exemption credits are more than the tax. Default: 0, as Form 540 line 33 floors the same subtraction. Changes dollars only when line 41 holds a tax and line 31 is less than line 11.
12. **Line 53, which AGI.** "Did not have AGI over $98,652" (`line-53-credit-for-senior-head-of-household-code-163::b01`) does not name the line. Default: line 17, AGI from all sources, the twin of Form 540 line 17 that Form 540's rule reads, and the AGI the renter's record names. Changes $1,860 at most, only for AGI near the limit with a large California difference.
13. **Lines 51 to 55 with Schedule P (540NR).** "Do not enter an amount on line 51 through line 53. Instead, enter the total ... from Schedule P (540NR), Part III, Section B1, line 12 through line 14, on Form 540NR, line 55" (`schedule-p-540nr::b01`). Done: lines 51 to 54 blank and line 55 a named gap, because Schedule P (540NR) Section B1 is unsupported in its own folder. Line 61 is a gap there too (Section B1 line 15). See proposal 2.
14. **Code 400 limit.** "If you contribute, enter $153; if you and your spouse/RDP contribute, enter $306", times line 38 (`code-400::b01`). Default: $153 for each person on line 9, so the engine does not ask who contributes; the stated amount is capped at the limit, and with no one on line 9 the line is blank. Changes the contribution only when the stated amount is above the limit.
15. **Line 102 on an amended return.** "Enter zero on amended Form 540NR, line 102" (`amount-you-want-applied-to-your-2026-estimated-tax::b01`). Done: 0 when Schedule X files. Form 540 line 98 stays blank there (its own text is silent, `540/QUESTIONS.md` item 10). No dollars change.
16. **Line 102's decision.** Form 540 asks `decisions.refund.refund_full_overpayment_ca` on every return. Form 540NR asks it once an amount to apply is stated, so the six earlier scenarios get no new question. No decision: the whole overpayment is refunded.
17. **Line 84 with no FTB 3541.** Form 540 line 74 keeps a gap there (`540/QUESTIONS.md` item 20). Form 540NR: blank, because FTB 3541 is the line's only source; with FTB 3541 needed, its named gap. No dollars change.
18. **Shared answers.** Form 540NR reads the same stated answers as Form 540 (`540/answers.ts`), held in its own slot `form540NRAnswers`; `fromForm540.ts` hands them to each Form 540 method. So line 6 now changes lines 7 to 9 and 18 on Form 540NR as it does on Form 540. No locked value changed: no earlier scenario states line 6.
19. **Values that appear on earlier scenarios.** The filing status box "differs from federal" is `false` (unchecked) on all six. `paedrig` prints the PBA code 541370 from his Schedule C (its Form 540NR golden PDF is rewritten). No dollar line changed.
20. **Line 55, rounding each prorated credit.** Part II multiplies each credit by the line 54 percentage, "using whole dollars only" (`line-54-and-line-55::b01`), and its lines 4, 8 and 12 take "the lesser of" each product and the cap (`part-ii::b01`). Default: each product rounds to the nearest dollar (half up) before the cap and the sum, the 1040 rule the engine uses on every line. Changes $1 at most per credit: $298 × .7500 = $223.50 prints $224 (the blind fill made the same choice).
21. **Lines 51 and 52 when both credits qualify.** "Select the credit that will allow the maximum benefit" (`line-51-credit-for-joint-custody-head-of-household::b02`). Both come from the same worksheet, so the amounts are equal. Done: line 51, as Schedule P (540)'s test. No dollars change.

## Pattern change

1. **Line 39 rounding, and any amount times a four-place ratio.** Before: `roundDollars` (`money.ts`) snaps an amount to cents and then rounds, so 153 × .2843 = 43.4979 becomes $43.50 and prints $44 (rianna's line 39; one dollar on lines 40 to 124). After: the rule would round the exact product, which is under 50 cents and prints $43; a trial with a finer snap changed no other scenario of the golden suite, but the change is to the one money module of the engine, so a person decides.

## Field groups

| Group | Rule | Confidence |
| --- | --- | --- |
| Header, filing status, lines 7 to 11 | Form 540's rules | stated rule |
| Lines 12 to 19 | Form 540's rules; line 12 California W-2s only | stated rule |
| Lines 31 to 40 | tax on line 19, the California ratio, prorated exemptions | published example with numbers (Pub. 1100 Example 1) |
| Line 41, 50, 58 to 60, 71, 73, 85 to 87, 91 penalty, 123 | a named gap when the return needs a form figured for Form 540 only; else blank | stated rule |
| Lines 42, 62, 63, 72, 74, 81, 82, 88, 92, 93 | the form's arithmetic | stated rule |
| Lines 101 to 125 | Form 540's rules on the Form 540NR lines | stated rule |
| Lines 51 to 55 | the worksheets, Schedule P (540)'s status tests, Part I and II | stated rule; line 53's AGI and line 1's floor own reading (items 11, 12) |
| Line 61 | the Form 540NR record and its chart | published amounts (the chart, every cell a test); 12 months joint decided (540nr-1) |
| Lines 83, 102, 122, codes 401 to 449, 120, 126, 127 | Form 540's rules on the same stated answers | stated rule |
| Code 400 | the worksheet limit | stated rule; $153 per senior own reading (item 14) |
| Line 84 | blank, or FTB 3541's named gap | stated rule |
| Header answers, line 6, AMENDED box, Sides 5 and 6 | Form 540's rules on the same stated answers | stated answers |
| Fiscal year month, date signed | blank by rule | stated rule |

## Second opinions

- **Blind fill (2026-11-26).** A preparer filled 14 cases from the blank form and the booklet only: lines 19, 31, 35 to 40 and 72, and Schedule CA (540NR) Part IV lines 3 and 4. All 168 values match the engine; no blank-against-0 differences either.
- **PolicyEngine-US 2.154.1 (commit 0fbed6dd, 2026-11-26).** It models the California resident tax only: no Form 540NR, no California ratio, no Schedule CA (540NR) column E. So it checks only the constants this form shares with Form 540. They agree: exemption credits $153 and $475; the phase-out start $252,203 (single, separate), $504,411 (joint, surviving spouse), $378,310 (head of household); $6 for each $2,500 ($1,250 separate); the standard deduction $5,706 and $11,412; the 2025 single rate brackets; the 1% tax over $1,000,000. PolicyEngine applies that tax to resident taxable income; Form 540NR line 72 applies it to line 35 (item 5 above), a scope difference, not a lead.
- **Tax correctness review (2026-11-26).** Three findings stood and are fixed: line 10 column B failed on every Form 540NR return (so line 14 was always 0), a nonresident with a California W-2 was never asked whether Form 540NR files, and no scenario locked lines 14 and 16 or the ratio digits.
- **Blind fill (2026-12-02).** A preparer filled 15 cases of lines 51 to 55, 61 and code 400 from the booklet only (the AGI limit worksheet on line 51, the senior AGI limit, the renter's chart by months, the joint half amount, the code 400 cap). All 105 values match the engine; no blank-against-0 differences. Its doubts are items 11, 12, 14, 20 and 21.
- **PolicyEngine-US 2.162.1 (commit 50af7fba69, 2026-12-02).** Its renter's credit (`variables/gov/states/ca/tax/income/credits/ca_renter_credit.py`) is the full-year resident credit: $60 single and separate, $120 otherwise; AGI caps $53,994 and $107,988. These match the chart's 12-month cells and decision 540nr-1. It has no part-year chart, no Form 540NR, and no joint custody, dependent parent or senior head of household credit, and no voluntary contributions, so it cannot check lines 51 to 55, the months of line 61 or code 400. One source difference, not a lead: it excludes a filer only when another person actually claimed them; the record asks whether someone "can" claim them, and the form decides.
- No other reference implementation is named in the repository.

## Proposals for a discussion

1. **The forms that file with Form 540 only.** FTB 3506, 3510, 3514, 3800, 3801-CR, 3803, 3804-CR, 3805P, 3853, 5805, 5805F, 5870A, Schedule G-1, Schedule S and Schedule P (540) read Form 540's lines. Their resolvers file them with `must_file_ca_540`. The engine runs each resolver again as if the return were a full-year resident's (`californiaForms.ts`): a form that would file makes the Form 540NR line that takes it a named gap. The proposal: each form gets its Form 540NR rules (the 540NR line numbers and the prorated credits), one form at a time, and leaves this list.
2. **Schedule P (540NR) Section B1 (lines 12 to 15).** Done here: lines 51 to 55 and 61 on a return without Schedule P (540NR). Not done: with Schedule P (540NR) completed, line 55 and line 61 take its Section B1, which `schedule-p-540nr/partIII.ts` lists as unsupported, so both lines are named gaps. The proposal: Schedule P (540NR) Section B1 takes these lines' credits (line 51 to 53 amounts, the line 54 percentage, the record), in its own pull request. Two related points for that pull request: Schedule P (540)'s credit count (`schedule-p/creditCount.ts`) counts the household credits toward "more than two credits", which on Form 540NR are their own lines 51 to 53, not lines 58 and 59; and `schedule-p/sectionB1.ts` still names lines 51 to 53 as not figured in its Form 540NR reason, a text that no Form 540NR line shows.
3. **Withholding on Forms 592-B and 593 (line 83).** Done as a stated total (the Form 540 fact). The forms themselves are input documents the product does not read yet (no change proposed here).
4. **Proving nonresidency (noted for later).** The engine takes the stated residency. Cade may need more work to support a claim of nonresidency (the factors of FTB Pub. 1031); that is Cade's work, not the engine's.
5. **Where the other state's income comes from (noted for later).** Today the taxpayer states the California amount of each line. Later, the other state's return can be an input document, or, when the engine supports a second state, the two returns can split the income between them.
6. **The rounding of `roundDollars`** (Pattern change 1 above).
7. **Cade and the renter's months (noted for later).** The record fact has a new optional field, the months of question 11. Cade's tool for the record does not ask it yet; a Form 540NR record without it is asked again (item 10). That is Cade's work, not the engine's.
