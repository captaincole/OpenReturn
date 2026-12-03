# Form 6251: open questions

Each item is a place where the form and its instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default changes dollars. The rows for decisions with two conflicting texts are in `DECISIONS.md`.

## Two texts conflict

1. **Line 2t's 40% base includes the whole preference.** "Complete Form 6251 through line 3, including the IDC preference and treating line 2f as if it were zero" (`irs-6251-inst-2025::sec::line-2t-intangible-drilling-costs-idcs::b02`). Default: lines 1b through 3 with the preference figured as if no exception applied (both groups). Which preference the limit compares is decision 6251-1 (`DECISIONS.md`, the `DECISION` comment in `lines.ts`).

## Should we do this now

1. **The stated adjustments are not asked.** Lines 2b (the line 8z part), 2d, 2f, 2k to 2r, 2s, 2t and 3 take the taxpayer's own AMT figure (`AMT_ADJUSTMENT_KEYS`). "Absent" means no adjustment. Each instruction tells the taxpayer to refigure an item, for example "Refigure your depletion deduction for the AMT" (`irs-6251-inst-2025::sec::line-2d-depletion::b01`). The engine does not hold the AMT side of those items, so it cannot know when one applies. Default: blank. Changes dollars when a taxpayer has an adjustment and does not state it. Not now: asking them changes every Form 6251 scenario (Pattern change 1).
2. **Line 2b and Schedule 1 line 1.** "Include any refund from Schedule 1 (Form 1040), line 1, that is attributable to state or local income taxes" (`::line-2b-refund-of-taxes::b01`). Done: line 2b takes Schedule 1 line 1 plus the stated line 8z refunds. Schedule 1 line 1 has no rule yet and reads as blank, so line 1b holds no refund and line 2b takes none out: AMTI is right either way. When Schedule 1 line 1 gets a rule, line 2b follows it with no change here. (An earlier draft made any Form 1099-G box 2 refund a gap for the whole AMT; the tax review found that it removed an AMT that computes.)
3. **Line 2b's description.** "If you include an amount from Schedule 1 (Form 1040), line 8z, you must enter a description and the amount next to the entry space" (`::line-2b-refund-of-taxes::b01`). Not now: the catalog has no field for that text, and it changes no dollars. Default: the amount only.
4. **Line 2e from the form face only.** The 2025 instructions have no line 2e section; the face says "Net operating loss deduction from Schedule 1 (Form 1040), line 8a. Enter as a positive amount" (`irs-6251-face-2025::sec::face-part-i::b01`). Done: the face. No dollars.
5. **Line 2f and the trust's ATNOL.** "A deduction for an Alternative Tax NOL (ATNOL) carryover ... reported as code F, is reported on Form 6251, line 2f" (`irs-1041k1-inst-2025::sec::box-11-codes-e-and-f-nol-carryover::b01`). Not now: box 11 has no route in the pass-through layer (another folder's code), so such a K-1 is unsupported on Schedule E, as before. Default: the stated `amt.atnol_carryover` only. No dollars today.
6. **Line 2f's "tentative line 2d".** "First figure a tentative amount for line 2d by treating line 2f as if it were zero" (`::line-2f-alternative-tax-net-operating-loss::b01`). Done: line 2d is stated, so its tentative amount is the stated one. No dollars.
7. **Line 2h is blank by rule.** "Multiply the excluded gain (as shown on Form 8949 in column (g)) by 7%" (`::line-2h-qualified-small-business-stock::b01`). Done: Form 8949 column (g) has no rule, so the engine never claims a section 1202 exclusion, and the regular tax includes the whole gain. No dollars while that holds.
8. **Line 2l for assets placed in service in 2025.** "If you elected not to have any special depreciation allowance apply ... It isn't subject to an AMT adjustment for depreciation if it was placed in service after 2015" (`::what-depreciation-isn-t-refigured-for-the-amt::b02`). Done: every 2025 asset the engine figures (Form 4562) is qualified property, so none needs an AMT adjustment. The stated line 2l covers older property. No dollars.
9. **Line 2t's net income below zero.** "Determine net income by reducing the gross income ... by the deductions allocable to those wells (reduced by the excess IDCs)" (`::line-2t-intangible-drilling-costs-idcs::b02`). The text does not say what a net loss does to the 65% test. Done: a net loss counts as zero income, so the whole excess is the preference. Changes dollars only for wells with a net loss.
10. **Line 3, the mortgage interest reading.** "If you deducted home mortgage interest on Schedule A for a dwelling that isn't a principal residence (within the meaning of section 121) or qualified dwelling for AMT, include that deducted interest on line 3" (`::mortgage-interest::b01`). Done: read as a dwelling that is neither. A houseboat that is the principal residence needs no adjustment. The amount is stated, so the reading changes no engine dollars.
11. **Part III when line 2k has an amount.** Statement 1: "The gain or loss from any transaction reported on Form 8949 or Schedule D is different for the AMT" (`::part-iii-tax-computation-using::b01`). The engine cannot tell an ordinary line 2k amount (Form 4797, a disqualifying disposition) from a capital one. Done: any line 2k amount with Part III makes lines 13 to 15 a gap. No dollars: a gap prints nothing. The full fix is Pattern change 4.
12. **Part III line 14 and a Schedule D line 19 gap.** Schedule D line 19 can be a gap (a 1099-DIV box 2b alone). A gap reads as blank, so line 14 is blank then and line 13 comes from the QDCG worksheet, as on Form 1040 line 16. Done; changes dollars only in that case, the same way it does for the regular tax.
13. **Line 4's REMIC floor.** "The amount you enter on line 4 may not be less than the amount on Schedule E, line 38, column (c)" (`::special-rule-for-holders-of-a-residual-interest-in-a::b01`). Done: Schedule E line 38 has no rule, so the return holds no REMIC. No dollars.
14. **Rounding inside the Exemption Worksheet and the line 4 MFS add-on.** Worksheet line 5 says "Multiply line 4 by 25% (0.25)" and line 6 "Subtract line 5 from line 1" (`::exemption-worksheet::b01–b02`). The Form 1040 instructions say "If you do round to whole dollars, you must round all amounts", and keep cents only "If you have to add two or more amounts" (`irs-1040-inst-2025::sec::rounding-off-to-whole::b01`). Done: worksheet line 5 rounds to the nearest dollar before line 6 subtracts it, as every calculated line in the engine does; the MFS add-on rounds the same way. The blind fill kept the cents to line 6. Changes $1 when 25% of the excess ends in 50 cents: head of household, line 4 $685,000: line 5 is $73,437 (engine), not $73,438; line 7 is $166,456, not $166,455.
15. **Line 2f when AMTI without the ATNOLD is below zero.** "Your ATNOLD is limited to 90% of the result" (`::line-2f-alternative-tax-net-operating-loss::b01`). The text does not say what a negative result does. Done: the limit is 0, so line 2f is blank. A literal reading gives a negative deduction, which would raise AMTI; no form line adds an ATNOLD.
16. **The AMT foreign tax credit with Form 1116 (line 8).** Not now: it needs a second Form 1116 (Pattern change 3). The case stays a gap (`foreignTaxCredit.ts`, `amtGap`).

## Pattern change

### Proposals for a discussion

1. **Ask the adjustments when the return holds the activity.** Before: every stated adjustment is optional, and an unstated one is no adjustment. After: the engine lists an adjustment as a missing input when the return has the activity it refigures (Form 4562 for line 2l, Form 8582 or a passive Schedule E for line 2m, Form 6198 for line 2n, Schedule A mortgage interest for line 3), so every existing Form 6251 scenario with such an activity states 0 or its line 4 waits.
2. **Partnership and S corporation AMT items.** Before: Schedule K-1 (Form 1065) box 17 and Schedule K-1 (Form 1120-S) box 15 codes A to F have no route, so such a K-1 is unsupported on Schedule E; only the trust K-1's box 12 is routed (`form_6251`). After: the pass-through layer routes them and tells Form 6251 which limits applied, because "Don't use line 2l for depreciation related to ... Passive activities. Take this adjustment into account on line 2m" (`::line-2l-post-1986-depreciation::b01`).
3. **The AMT foreign tax credit with Form 1116.** Before: line 8 with Form 1116 is a gap, because it needs "a second set of Forms 1116 with AMT amounts" (`::line-8-alternative-minimum-tax-foreign-tax::b01`); the simplified limitation election keeps line 17 the same (`::simplified-limitation-election::b01`), but lines 18 and 20 still take AMT amounts and the AMTFTC carryovers differ. After: Form 1116's code figures a second set from AMT amounts, which is a change to that form's structure.
4. **The AMT Schedule D and tax worksheets.** Before: a line 2k amount or a trust code B to F makes Part III lines 13 to 15 a gap (statements 1 and 3 of `::part-iii-tax-computation-using::b01`). After: a stated AMT capital gain amount (by line of Schedule D) lets Part III compute; it is a new family of stated inputs.
5. **Incentive stock option shares sold in the year of exercise.** "If you acquired stock by exercising an ISO and you disposed of that stock in the same year, the tax treatment under the regular tax and the AMT is the same, and no adjustment is required" (`irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b02`). Before: the one answer `amt.iso_shares_held_at_year_end` is true when every share was held at year end; false covers both a full and a part sale, so line 2i is a gap (`ISO_SOLD_IN_YEAR_UNSUPPORTED` in `isoSpread.ts`, shared with California's Schedule P), and so are line 4 and the AMT after it. After: a second answer (or a three-way one) tells a full same-year sale, where line 2i is 0 and the AMT computes, from a part sale, which needs the shares held per Form 3921; the change is to the shared ISO answer and to both Schedule P forms. Example: scenario pevin with every share sold in 2025 would print line 4 $261,575 and an AMT of $0, where today line 4 and Schedule 2 line 2 are gaps.

6. **Incentive stock option shares not vested at exercise, or an option bought (law audit 6251-F7, done 2026-12-03).** Line 2i takes the value "when your rights in the acquired stock first become transferable or when these rights are no longer subject to a substantial risk of forfeiture" over "The amount you paid for the stock, including any amount you paid for the ISO" (`line-2i-exercise-of-incentive-stock-options::b01`). With Forms 3921 and the shares held, one answer, `amt.iso_vested_at_exercise_nothing_paid`, covers the common case (the instructions' example): true takes the Form 3921 spread. False asks `amt.iso_exercise_terms.<Form 3921 fact key>` for each exercise: when the shares vested (at exercise or by the 30-day election, later in 2025 with the value per share that day, or not by the end of 2025) and what was paid for the options (`isoSpread.ts`, shared with California's Schedule P). Not covered: an earlier year's exercise whose shares vest in 2025 has no 2025 Form 3921, and only the stated spread can carry it when no form is on file.

## Field groups and confidence

| Field group | Confidence |
| --- | --- |
| Lines 1a to 2a, 2c, 2g, 2i, 4 to 11 (existing rules) | stated rule; line 4 MFS add-on: published example with numbers |
| Lines 2b, 2d, 2k to 2s, 3 (stated adjustments) | stated rule (the amount is the taxpayer's own figure) |
| Line 2b, Schedule 1 line 1 part | stated rule (follows Schedule 1 line 1, which has no rule yet) |
| Line 2k (ISO sales), line 3 (section 179 related adjustment) | published example with numbers (the stated amount passes through) |
| Line 2e | stated rule (form face) |
| Line 2f (90% limit, outside losses) | stated rule |
| Line 2h | stated rule: blank by rule |
| Line 2j (K-1 box 12 code A; B to F, G to I, J) | stated rule |
| Line 2t | stated rule; own reading for the 40% test (6251-1) and a net loss |
| Part III lines 12 to 40 | stated rule; the Schedule D Tax Worksheet path is new |
| Line 8 with Form 1116 | unsupported (the AMT Form 1116) |
| Line 7 with Form 2555 | unsupported (the Foreign Earned Income Tax Worksheet) |

## Second opinions

Compared with PolicyEngine-US 2.155.7 (commit edf32cac4b), `variables/gov/irs/tax/federal_income/alternative_minimum_tax/` and `parameters/gov/irs/income/amt/`, on 2026-11-29.

- **Constants agree for 2025:** exemptions $88,100 / $137,000 / $68,500; phase-out starts $626,350 / $1,252,700 / $626,350 at 25%; MFS add-on above $900,350; the 26% band to $239,100 ($119,550 MFS).
- **Line 1a agrees:** both subtract the Schedule 1-A enhanced senior deduction (`::line-1a::b01`).
- **Line 4 MFS add-on agrees:** 25% of AMTI above $900,350, capped at the exemption (`::line-4-alternative-minimum-taxable-income::b01`).
- **Not modeled there:** lines 2c to 2t and 3 (no depletion, ATNOLD, IDC or other adjustments), and the AMT foreign tax credit (line 8) is a bare input. Nothing to compare for the new rules.
- **Scope differences, not bugs:** PolicyEngine keeps cents in the exemption phase-out (Should we do this now 14), and it takes the state refund for line 2b from an input amount; the engine takes it from Schedule 1 line 1 (Should we do this now 2).
- **IRS Direct File:** it did not support returns with the AMT, so it has no Form 6251 logic to compare.

## Line 8: readings of the AMT Form 1116 (2026-12-02)

- Line 3e of the AMT Form 1116 is the regular line 3e plus Form 6251 lines 2g, 2h and 2i: the income that AMTI holds and taxable income does not. The other Part I adjustments are deductions, so they do not change gross income. No text lists the AMT gross income line by line (`amtForeignTaxCredit.ts`).
- The AMT foreign tax credit carryover of a category is taken as 0 when its regular carryover is 0, as the AMT Form 4952 carryover of line 2c is; it is asked only when the regular one is above 0.
- The high-taxed test of the AMT Form 1116 uses 28%, the top rate of section 55(b)(1), as the regular test uses the top regular rate.
- Not figured (gaps): a filer who deducts state and local income taxes on Schedule A (the regular Form 1116's amounts are a gap there, and the AMT copy reads them), and a Schedule D filer with foreign capital gain distributions whose qualified dividends and gains are adjusted (Worksheet A or B or Pub. 514).
