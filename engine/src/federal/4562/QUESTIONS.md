# Form 4562: open questions

Each item is a place where the form and its instructions do not settle a rule. Each gives the text, the default the engine applies, and whether it changes dollars. The decisions with two conflicting texts are in `DECISIONS.md`.

## Defaults and readings

1. **Line 2 counts every 2025 personal-property asset.** Text: "Enter the total cost of all section 179 property you placed in service" (`irs-4562-inst-2025::sec::line-2::b01`); section 179 property leaves out property held for investment, used mainly outside the United States, or used by a governmental unit (`::section-179-property::b02`). No fact says why an asset is excluded. Default: every 2025 asset of 20 years or less, and listed property used more than 50%, but not an asset with required ADS and no section 179 election. Property used mainly outside the United States, by a tax-exempt organization or by a governmental unit must use ADS and is not section 179 property (`irs-pub-946-2025::sec::excepted-property-2::b01`); tax-exempt bond financing also requires ADS and does not exclude the asset, so an election on such an asset keeps it on line 2. Property a noncorporate lessor leases to others is excluded too, and no fact says so. Dollars: only when line 2 is above $4,000,000 (line 4), or below $2,500,000 and below line 8. (The review on 2026-12-01 found that the amathera scenario counted a loader used in Canada and a sign leased to a county on line 2; it now leaves them out: line 2 $237,400 → $172,600, no change to the deduction.)
2. **Line 11 is a stated answer.** Text: "the total taxable income from any trade or business you actively conducted, computed without regard to any section 179 expense deduction ... Also, include all wages" (`::line-11::b01`). The engine does not add the return's businesses and wages itself; the activity states `section179BusinessIncome`, and the form waits until it does. Dollars: no; the stated amount decides.
3. **The automobile limit is taken in this order: section 179, then the special allowance, then MACRS.** Text: "the total of columns (h) and (i) on line 26 or 27 and column (h) on line 25 for that automobile cannot exceed the applicable limit" (`::lines-26-and-27::b09`). The order is not stated. Default: the order of the Caution in `::section-a-2::b01` ("The section 179 expense deduction should be computed before calculating any special depreciation allowance and/or regular depreciation deduction"). Dollars: no for the total; it moves amounts between line 25 and column (h).
4. **Column (e) subtracts the whole special allowance, before the limit.** Text: "subtract any section 179 expense deduction, any special depreciation allowance" (`::lines-26-and-27::b06`). Default: the allowance as figured, not the part the limit lets through. Dollars: in later years, when the limit cut the first-year allowance.
5. **An older listed asset's column (e) uses the 2025 use percentage.** Text: "Multiply column (d) by the percentage in column (c)" (`::lines-26-and-27::b06`). Default: as written, with the stated 2025 percentage, the first-year section 179 cost and the first-year allowance (`priorSpecialAllowance`). Dollars: when the use changed since the first year.
6. **A section 179 cost above the automobile limit, or above $31,300 for a heavy SUV, is a gap.** Text: column (i) is "subject to the limits for passenger automobiles"; "You cannot elect to expense more than $31,300" (`::then-the-3::b01`). The election above the limit is not a valid answer; the row is unsupported with that reason. Dollars: no.
7. **Section B lists the vehicles in the order of Section A.** Text: "you must complete lines 30 through 36 for each vehicle identified in Section A" (`::section-b-2::b01`). Default: the vehicles of line 26, then of line 27, each in the order stated, leaving out a vehicle provided to employees when a line 37–41 answer is Yes. Dollars: no.
8. **Line 24c is blank with no aircraft answer.** Text: "Indicate whether you owned, leased, or chartered an aircraft during the tax year. Check all boxes that apply" (`::line-24c::b01`). Default: no box when `aircraft` is not stated; the form does not wait for it. Dollars: no.
9. **Column (c) of Part V prints the stated percentage as a whole number or with its decimals ("90", "62.5").** The box holds a percentage with a printed "%". Dollars: no.
10. **Line 18 is checked only with 2025 assets in Part III.** Text: "you can elect to group assets into one or more general asset accounts" placed in service during the year (`::line-18::b01`). Dollars: no.
11. **Line 27 of a listed asset that is not a vehicle needs its ADS period.** Text: "depreciate the property using the straight line method over its ADS recovery period. The ADS recovery period is 5 years for automobiles and computers" (`::lines-26-and-27::b07`). Default: 5 years for a passenger automobile, truck or van; `adsRecoveryPeriod` for other listed property (no fact says an asset is a computer). Dollars: no.
12. **Married filing separately, Schedule C and Schedule E read line 12 before the spouse's cost is stated.** Lines 2 and 5 need the spouse's section 179 cost and the share (50% unless both elect another, `::line-5::b01`). The form waits for `spouseSection179Cost`, but the schedules do not know the filing status. While the answer is missing, their depreciation line uses the full limit. Dollars: only while the answer is missing; the return is not ready then.

## Proposals for a discussion

- **A "Summary" Form 4562 for two or more activities with section 179.** Line 12: "enter 'Summary' at the top of Part I of the separate Form 4562 you are completing for the total amounts from all businesses or activities" (`::line-12::b01`). The engine prints one copy per activity and has no summary copy, so two or more activities with a section 179 election or carryover make Part I and line 22 unsupported. Proposal: a summary copy in the form's `copies`, with a stated allocation of line 12 among the activities.
- **The filing status in the depreciation scope.** Married filing separately (item 12) needs the filing status where the schedules read Form 4562. Proposal: the scope that adds `personalPropertyInOtherActivities` (`facts/kinds/activitiesOnReturn.ts`) also adds whether the return is married filing separately.
- **Listed property that drops to 50% or less.** Recapture goes on Form 4797 Part IV (`::lines-26-and-27::b03`); the row is unsupported. Proposal: carry the excess depreciation to Form 4797 line 33 from the asset's stated earlier deductions.
- **A vehicle on the standard mileage rate or a leased vehicle.** Part V takes "only 24a, 24b, columns (a) through (c) of Section A, all of Section B" for it (`irs-4562-face-2025::sec::face-part-v`). The engine has such vehicles only on Schedule C Part IV (`business.vehicles`), which Schedule C leaves blank when Form 4562 files. Proposal: print them in Part V from the business's vehicle answers.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Lines 1–5, 8–13 | Stated rule; Pub. 946 married-filing-separately example as a test |
| Line 6, line 7, line 29 | Stated rule |
| Line 14, lines 19a–19j | Stated rule (existing) |
| Lines 15, 16, 17, 23a, 23b | Stated answers |
| Line 18 | Stated rule (item 10) |
| Lines 20a–20e | Stated rule; line 20e convention by decision 4562-1 |
| Lines 21, 22, 28 | Stated rule (the form's sums) |
| Line 25, lines 26–27, 2025 assets | Published example (Pub. 946: $14,500 car, $2,900); limit example ($12,200 × 60% = $7,320); own reading for items 3–4 |
| Lines 26–27, older assets | Publication 946 tables; decision 4562-2; own reading for item 5 |
| Lines 24a–24c, 30–41 | Stated answers; own reading for items 7–8 |
| Lines 42–44 | Stated rule (existing) |
