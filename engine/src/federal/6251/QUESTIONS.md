# Form 6251: open questions

Each item is a place where the form and its instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default changes dollars. Decisions with two conflicting texts are in `DECISIONS.md`.

## Doubts

1. **The stated adjustments are not asked.** Lines 2b (the line 8z part), 2d, 2f, 2k to 2r, 2s, 2t and 3 take the taxpayer's own AMT figure (`AMT_ADJUSTMENT_KEYS`). "Absent" means no adjustment. Each instruction tells the taxpayer to refigure an item, for example "Refigure your depletion deduction for the AMT" (`irs-6251-inst-2025::sec::line-2d-depletion::b01`). The engine does not hold the AMT side of those items, so it cannot know when one applies. Default: blank. Changes dollars when a taxpayer has an adjustment and does not state it.
2. **Line 2b and Schedule 1 line 1.** "Include any refund from Schedule 1 (Form 1040), line 1, that is attributable to state or local income taxes" (`::line-2b-refund-of-taxes::b01`). The engine does not figure Schedule 1 line 1. Default: a Form 1099-G with a box 2 amount makes line 2b a gap, even when the refund is not taxable. No dollars: a gap prints nothing.
3. **Line 2b's description.** "If you include an amount from Schedule 1 (Form 1040), line 8z, you must enter a description and the amount next to the entry space" (`::line-2b-refund-of-taxes::b01`). The catalog has no field for that text. Default: the amount only. No dollars.
4. **Line 2e from the form face only.** The 2025 instructions have no line 2e section; the face says "Net operating loss deduction from Schedule 1 (Form 1040), line 8a. Enter as a positive amount" (`irs-6251-face-2025::sec::face-part-i::b01`). Default: the face. No dollars.
5. **Line 2f and the trust's ATNOL.** "A deduction for an Alternative Tax NOL (ATNOL) carryover ... reported as code F, is reported on Form 6251, line 2f" (`irs-1041k1-inst-2025::sec::box-11-codes-e-and-f-nol-carryover::b01`). Box 11 has no route in the pass-through layer, so such a K-1 is unsupported on Schedule E, as before. Default: the stated `amt.atnol_carryover` only. No dollars today.
6. **Line 2f's "tentative line 2d".** "First figure a tentative amount for line 2d by treating line 2f as if it were zero" (`::line-2f-alternative-tax-net-operating-loss::b01`). Line 2d is stated, so its tentative amount is the stated one. No dollars.
7. **Line 2h is blank by rule.** "Multiply the excluded gain (as shown on Form 8949 in column (g)) by 7%" (`::line-2h-qualified-small-business-stock::b01`). Form 8949 column (g) has no rule, so the engine never claims a section 1202 exclusion, and the regular tax includes the whole gain. No dollars while that holds.
8. **Line 2l for assets placed in service in 2025.** "If you elected not to have any special depreciation allowance apply ... It isn't subject to an AMT adjustment for depreciation if it was placed in service after 2015" (`::what-depreciation-isn-t-refigured-for-the-amt::b02`). Every 2025 asset the engine figures (Form 4562) is qualified property, so none needs an AMT adjustment. The stated line 2l covers older property. No dollars.
9. **Line 2t's net income below zero.** "Determine net income by reducing the gross income ... by the deductions allocable to those wells (reduced by the excess IDCs)" (`::line-2t-intangible-drilling-costs-idcs::b02`). The text does not say what a net loss does to the 65% test. Default: a net loss counts as zero income, so the whole excess is the preference. Changes dollars only for wells with a net loss.
10. **Line 2t's 40% base includes the whole preference.** "Complete Form 6251 through line 3, including the IDC preference and treating line 2f as if it were zero" (`::b02`). Default: lines 1b through 3 with the preference figured as if no exception applied (both groups). Decision 6251-1 is about which preference the limit compares.
11. **Line 3, the mortgage interest reading.** "If you deducted home mortgage interest on Schedule A for a dwelling that isn't a principal residence (within the meaning of section 121) or qualified dwelling for AMT, include that deducted interest on line 3" (`::mortgage-interest::b01`). Read: a dwelling that is neither. A houseboat that is the principal residence needs no adjustment. The amount is stated, so the reading changes no engine dollars.
12. **Part III when line 2k has an amount.** Statement 1: "The gain or loss from any transaction reported on Form 8949 or Schedule D is different for the AMT" (`::part-iii-tax-computation-using::b01`). The engine cannot tell an ordinary line 2k amount (Form 4797, a disqualifying disposition) from a capital one. Default: any line 2k amount with Part III makes lines 13 to 15 a gap. No dollars: a gap prints nothing.
13. **Part III line 14 and a Schedule D line 19 gap.** Schedule D line 19 can be a gap (a 1099-DIV box 2b alone). A gap reads as blank, so line 14 is blank then and line 13 comes from the QDCG worksheet, as on Form 1040 line 16. Changes dollars only in that case, the same way it does for the regular tax.
14. **Line 4's REMIC floor.** "The amount you enter on line 4 may not be less than the amount on Schedule E, line 38, column (c)" (`::special-rule-for-holders-of-a-residual-interest-in-a::b01`). Schedule E line 38 has no rule, so the return holds no REMIC. No dollars.
15. **Rounding inside the Exemption Worksheet and the line 4 MFS add-on.** Worksheet line 5 says "Multiply line 4 by 25% (0.25)" and line 6 "Subtract line 5 from line 1" (`::exemption-worksheet::b01–b02`). The Form 1040 instructions say "If you do round to whole dollars, you must round all amounts", and keep cents only "If you have to add two or more amounts" (`irs-1040-inst-2025::sec::rounding-off-to-whole::b01`). Default: worksheet line 5 rounds to the nearest dollar before line 6 subtracts it, as every calculated line in the engine does; the MFS add-on rounds the same way. The blind fill kept the cents to line 6. Changes $1 when 25% of the excess ends in 50 cents: head of household, line 4 $685,000: line 5 is $73,437 (engine), not $73,438; line 7 is $166,456, not $166,455.
16. **Line 2f when AMTI without the ATNOLD is below zero.** "Your ATNOLD is limited to 90% of the result" (`::line-2f-alternative-tax-net-operating-loss::b01`). The text does not say what a negative result does. Default: the limit is 0, so line 2f is blank. A literal reading gives a negative deduction, which would raise AMTI; no form line adds an ATNOLD.

## Field groups and confidence

| Field group | Confidence |
| --- | --- |
| Lines 1a to 2a, 2c, 2g, 2i, 4 to 11 (existing rules) | stated rule; line 4 MFS add-on: published example with numbers |
| Lines 2b, 2d, 2k to 2s, 3 (stated adjustments) | stated rule (the amount is the taxpayer's own figure) |
| Line 2k (ISO sales), line 3 (section 179 related adjustment) | published example with numbers (the stated amount passes through) |
| Line 2e | stated rule (form face) |
| Line 2f (90% limit, outside losses) | stated rule |
| Line 2h | stated rule: blank by rule |
| Line 2j (K-1 box 12 code A; B to F, G to I, J) | stated rule |
| Line 2t | stated rule; own reading for the 40% test (6251-1) and a net loss |
| Part III lines 12 to 40 | stated rule; the Schedule D Tax Worksheet path is new |
| Line 8 with Form 1116 | unsupported (the AMT Form 1116) |
| Line 7 with Form 2555 | unsupported (the Foreign Earned Income Tax Worksheet) |

## Proposals for a discussion

1. **Ask the adjustments when the return holds the activity.** The engine could list a stated adjustment as a missing input when the return has the activity it refigures: Form 4562 for line 2l, Form 8582 or a passive Schedule E for line 2m, Form 6198 for line 2n, Schedule A mortgage interest for line 3. Every existing Form 6251 scenario with such an activity would then state 0, or its line 4 would wait. The change is to every such scenario, so it waits for a person.
2. **Partnership and S corporation AMT items.** Schedule K-1 (Form 1065) box 17 and Schedule K-1 (Form 1120-S) box 15 codes A to F still have no route, so such a K-1 is unsupported on Schedule E, as before. Routing them needs a rule for passive and at-risk activities: "Don't use line 2l for depreciation related to ... Passive activities. Take this adjustment into account on line 2m" (`::line-2l-post-1986-depreciation::b01`). The pass-through layer would tell Form 6251 which limits applied to the K-1. Only the trust K-1's box 12 is routed now (`form_6251`).
3. **The AMT foreign tax credit with Form 1116.** Line 8 with Form 1116 needs "a second set of Forms 1116 with AMT amounts" (`::line-8-alternative-minimum-tax-foreign-tax::b01`). With the simplified limitation election, "the amount on line 17 of your AMT Form 1116 will be the same as the amount on line 17 of your regular tax Form 1116" (`::simplified-limitation-election::b01`), but lines 18 and 20 still take AMT amounts, and the AMTFTC carryovers differ. The Form 1116 code figures one set from regular amounts; a second set is a change to that form's structure. The case stays a gap (`foreignTaxCredit.ts`, `amtGap`).
4. **The AMT Schedule D and tax worksheets.** Statements 1 and 3 of `::part-iii-tax-computation-using::b01` need an AMT Form 8949, Schedule D and tax worksheet. A stated AMT capital gain amount (by line of Schedule D) would let Part III compute; it is a new family of stated inputs, so it waits for a discussion.

## Second opinions

Compared with PolicyEngine-US 2.155.7 (commit edf32cac4b), `variables/gov/irs/tax/federal_income/alternative_minimum_tax/` and `parameters/gov/irs/income/amt/`, on 2026-11-29.

- **Constants agree for 2025:** exemptions $88,100 / $137,000 / $68,500; phase-out starts $626,350 / $1,252,700 / $626,350 at 25%; MFS add-on above $900,350; the 26% band to $239,100 ($119,550 MFS).
- **Line 1a agrees:** both subtract the Schedule 1-A enhanced senior deduction (`::line-1a::b01`).
- **Line 4 MFS add-on agrees:** 25% of AMTI above $900,350, capped at the exemption (`::line-4-alternative-minimum-taxable-income::b01`).
- **Not modeled there:** lines 2c to 2t and 3 (no depletion, ATNOLD, IDC or other adjustments), and the AMT foreign tax credit (line 8) is a bare input. Nothing to compare for the new rules.
- **Scope differences, not bugs:** PolicyEngine keeps cents in the exemption phase-out (doubt 15), and it takes the state refund for line 2b from an input amount; the engine makes line 2b a gap because it does not figure Schedule 1 line 1 (doubt 2).
- **IRS Direct File:** it did not support returns with the AMT, so it has no Form 6251 logic to compare.
