# Schedule R (California): open questions

The engine fills Schedule R for an individual only. "Individuals complete only Schedules R-1, R-2, and lines 17, 18a, and 18b on Schedule R" (`ca-100-sched-r-inst-2025::sec::b-individuals::b01`). The taxpayer states each apportioning business (`facts/kinds/caApportioningBusiness.ts`): line 17, the formula test, the sales by kind everywhere and in California, Part B's property and payroll, and the Schedule R-2 answers. The rules are in `lines.ts`, `scheduleR1.ts` and `scheduleR2.ts`.

## Two texts conflict

Two decisions, in `DECISIONS.md`:

1. **schedule-r-ca-1.** A nonresident's farm or mine uses Part B, the three-factor formula, as General Information G says, not the single-sales factor of General Information B.
2. **schedule-r-ca-3.** How Schedule R line 18b feeds and guards Schedule CA (540NR) lines 3 and 5 column E.

Decision schedule-r-ca-2 is not used; General Information H (`ca-100-sched-r-inst-2025::sec::h-computation-of-apportionment-percentage::b01`), form face line 5 ("See General Information H"), and R&TC § 25137(b) agree that factors with zero balances in both columns are excluded from Part B line 5's denominator (`lines.ts`). The id is not reused.

## Should we do this now

Doubts with no conflicting text. Each says whether it is done, or why not.

1. **Rounding of column (c).** The boxes hold three digits before the point and four after. No text gives a rounding rule. Done: the engine rounds to four places, the half up (`roundToPlaces`). It changes cents of line 18b only.
2. **Line 18b uses line 18a as printed.** "Multiply line 17 by line 18a" (the form). Done: the engine multiplies by the four-place percentage, then rounds to the dollar. A few dollars at most.
3. **Line 4 adds the printed percentages.** "Add the percentages in column (c)" (the form). Done: it adds the rounded ones. No dollars.
4. **The whole part prints with zeros in front** ("035"). Done: the three boxes are a comb field that prints from the left, so "35" would read as "35_". No dollars.
5. **The heading boxes of Part A lines 1a and 1b.** The printed form has one box in column (b) beside heading "a" and item (i), and one beside "b" and item (i). The PDF has two fields in each box (the tooltip of field 3005 carries the label of line 1b(ii)). Done: the item's field takes the amount and the heading's field stays blank, so the box shows one number. No dollars.
6. **No sales at all.** Part A with no sales everywhere has no sales factor, and the instructions give no rule. Not now: lines 18a and 18b are a gap, because no text gives the percentage. Part B with every factor at zero is a gap too.
7. **California more than everywhere.** A California amount above the amount everywhere (or a California amount with nothing everywhere) cannot be a share. Done: the factor is a gap that names both numbers.
8. **Part B and a partnership's sales.** Part B has no line 1d. A partner unitary with a partnership adds its share of the partnership's property, payroll and sales to its own (`::c-partnerships-and-limited-liability-companies::b02`), so the taxpayer states the share inside each kind. Done: a partnership share stated for Part B is a gap.
9. **Owned property is averaged from the beginning and the end of the year.** "The FTB may require or allow monthly averaging" (`::e-property-factor::b02`). Not now: monthly averaging needs the FTB's request or consent, which no fact records; the engine averages the two values.
10. **Line 5b after a "No" on line 5a.** "If the taxpayer changed reasonable approximation method ... check the 'Yes' box. If there is no change in the method used, check the 'No' box" (`::line-5b::b01`). Done: neither the form face nor the instructions condition line 5b on line 5a = "Yes", so line 5b is always answered and printed (including a "Yes" permission request and description when discontinuing a prior-year approximation method). No dollars.
11. **The short boxes of Schedule R-2 lines 2 and 8.** Each question line ends in a box with room for a word, and a full line follows. Done: the answer prints on the full line. Line 7's first box has room for about 40 characters; the rest prints on the line below, at a space. No dollars.
12. **The fiscal year dates.** Done: an individual's return is for calendar year 2025, so they are blank.
13. **Who files.** Done: the schedule files when the taxpayer states a business conducted inside and outside California and either Form 540NR files, or Form 540 files and the resident is eligible for the other state tax credit (Schedule S, `::b-individuals::b01` and R&TC § 18001(c)). A resident's line 18b goes to no other line in the engine (Schedule S takes its amounts as stated).
14. **A supplemental Schedule R.** Done: one Schedule R prints for each apportioning business (the copies entry in `spec.ts`). The values the engine checks are the first copy's.
15. **A long Schedule R-2 answer.** Lines 1, 3 to 6, 5a, 5b and 9 have one line each, and the form says "Attach additional sheets if necessary." Not now: the engine prints the stated text in the field, so text wider than the line is cut at its edge, and it prints no attachment. The scenario keeps each answer short enough to fit. No dollars.
16. **A Part B factor with nothing in either column.** A farm with no payroll has no column (c) for line 2: 0 ÷ 0 is no percentage. Done: column (c) stays blank, the factor adds nothing to line 4, and line 5 divides by the number of factors with amounts in column (a) (General Information H, 1/2 instead of 1/3 with no payroll).

## Pattern change

None. The form follows the patterns of the repository: stated answers for the business, one copy per business, and Schedule R line 18b feeding/guarding Schedule CA (540NR) lines 3 and 5 column E (decision schedule-r-ca-3).

## Field groups and confidence

| Field group                                                                              | Confidence                                                                             |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Side 1 lines 17, 18a, 18b                                                                | Published example with numbers (the FTB technical manual's nonresident web designer)   |
| Schedule R-1 Part A                                                                      | Published example with numbers (the same); stated rule for each line                   |
| Schedule R-1 Part B lines 1 to 3                                                         | Stated rule (averages, eight times the rent, (b) ÷ (a) × 100)                          |
| Schedule R-1 Part B lines 4 and 5                                                        | Stated rule (General Information H and R&TC § 25137(b): divide by active factor count) |
| Schedule R-2                                                                             | Stated rule (the taxpayer's answers); own reading for the explanation boxes            |
| Headers (name, SSN)                                                                      | Stated rule                                                                            |
| Side 1 lines 1a to 16 and 19a to 27, Side 2, Schedules R-3 to R-7, the fiscal year dates | Stated rule: blank for an individual                                                   |
| Schedule CA (540NR) lines 3 and 5 column E transfer and guard                            | Own reading (decision schedule-r-ca-3)                                                 |

## Blind fill

A preparer filled 13 cases by hand from the blank form and the instructions (2026-11-29): nine single-sales factor cases (services, goods, a loss, a unitary partnership's share, rents, licenses, sales shipped from California) and four three-factor cases (a ranch, a farm with no payroll, a mine, a nursery with no sales). Every line of every case equals the engine's value. The preparer's doubts that change dollars are the decisions above: Part B for a farm or a mine (schedule-r-ca-1), and the rounding of column (c) and line 18a (doubts 1 to 3). Both the preparer and the engine divide line 5 of the farm with no payroll by 2 (excluding zero-balance factors per General Information H).

## Second opinions

- **PolicyEngine-US 2.154.4** (commit 8769cc7): its California income tax has no apportionment, no Schedule R and no nonresident return. Nothing to compare.
- **IRS Direct File**: federal only. No California schedule.
- No other reference implementation that the repository names models Schedule R.

## Proposals for a discussion

None.
