# Schedule P (540NR): open questions

Schedule P (540NR) figures a nonresident's or part-year resident's California minimum tax. Part I and lines 22 to 24 figure the tentative minimum tax on all income, as a resident would. Lines 25 to 45 take California's part of it at the same average rate. Part III limits the credits.

The engine runs Schedule P (540)'s rules for Part I, lines 22 to 24 and most of Part III (`fromScheduleP.ts`). Lines 25 to 45 are this form's own (`partII.ts`, `lines.ts`), with the stated California parts of lines 27, 29b to 29r and 31 (`californiaParts.ts`). Section B1, lines 12 to 15, takes the Form 540NR worksheets (`sectionB1.ts`, `sectionB1Lines.ts`). Every field has a rule; the unsupported list is empty. The published examples with numbers are FTB Pub. 1100 Example 43 (lines 32 to 45), the Pub. 1100 credit percentage example, and the renter's credit chart: all unit tests. The made-up taxpayers `pevin` and `mayam` lock the lines.

## Two texts conflict

1. **Rounding of lines 38 and 42.** Decided: row A95 in `docs/rule-decisions.md`, the DECISION comment in `lines.ts`. The form prints four boxes after the point and gives no rule. The engine rounds the half up, the rule Form 540NR lines 36 and 38 follow (decision A78). FTB Pub. 1100 Example 43 rounds too: 8,314 ÷ 235,000 = .035379 prints .0354 (`ftb-pub-1100-2025::sec::california-alternative-minimum-tax::b01`). Changes dollars: yes, a few, against cutting off.
2. **Line 15, the renter's credit of a part-year resident.** Decided: row `schedule-p-540nr-1` in `DECISIONS.md`, the DECISION comment in `sectionB1Lines.ts`. The Form 540NR record gives the credit by full months of residence (`ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b01`); FTB Pub. 1100 says California "allows these credits in full" (`ftb-pub-1100-2025::sec::credits::b01`). The engine follows the record. R&TC 17053.5(e) supports it (`ca-rtc-2025::sec::s17053.5::e`). Changes dollars: $25 in `mayam`.
3. **Section B1 before Section B2.** The same texts as Schedule P (540): the household and renter's credits "are required to be applied after any business credits are applied" (`ca-540nr-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01`), but the form's lines put Section B1 first. The engine runs Schedule P (540)'s rows in the form's order (decision `schedule-p-1`). On this form every Section B2 credit is still a gap (Pattern change below), so the order changes no dollars today.

## Should we do this now

Each item is a doubt with no conflicting text. Each says what the engine does now.

4. **Line 38 floor.** "Divide line 32 by line 37. Do not enter more than 1.0000" (the form) names no floor. A California AMT AGI below 0 gives a ratio of 0, as Form 540NR line 38 does. Changes dollars: only with a California loss.
5. **Line 43 floor.** A California AMTI below 0 gives line 43 of 0, not a negative tentative minimum tax (`::line-23::b01` sets -0- only for line 23 of 0). Part III line 2 reads line 43, and a negative amount there would raise line 3. Changes dollars: only with a California loss. The first blind fill read the arithmetic literally (−$3,156); the engine keeps the floor.
6. **Line 29a.** Line 29a takes the California part of Part I line 7, which the engine figures only for an itemizer from FTB 3526. That amount is an itemized deduction, so it reaches California AMTI through line 34e and the proration of lines 35 to 39; line 29a is blank. With FTB 3526 needed on a return that itemizes, lines 7, 14, 29a and 34e carry its gap: FTB 3526 is figured for Form 540 only. Changes dollars: no, for what the engine figures.
7. **The California parts are stated answers.** Lines 27, 29b to 29r, 29d and 31 each take the taxpayer's own split (`ca_540nr.amt_california_amount.*`). "Enter on line 29a through line 29r the amounts that relate to income and deductions shown on Schedule CA (540NR), Part II, column E" (`::line-29-adjustments-and-preferences::b01`): the engine holds no records to split an adjustment by date or source, as for column E. A part is asked only when its Part I line holds an amount. A stated 0 is no entry. A part larger than its Part I amount is taken as stated: no text caps it. Changes dollars: only when the answer is wrong.
8. **Line 27 only for a qualified taxpayer.** "If you are a qualified taxpayer ... enter your trade or business income" (`::line-27-amti-exclusion::b01`). The engine fills line 27 when Part I line 17 holds an exclusion (receipts under $1,000,000, Schedule P (540)'s rule), and asks the California business income then. A California loss enters 0. Changes dollars: no.
9. **Line 31 only with a regular NOL deduction.** "Follow the instructions for Part I, line 20" (`::line-31-california-amt-net-operating-loss-nol-deduction::b01`). Part I line 20 applies only when Part I line 16 holds a regular NOL deduction (Schedule P (540), item 5), so line 31 does too; the California carryover is asked when the return carries a California NOL. On Form 540NR today the NOL forms (FTB 3805V and the others) are figured for Form 540 only, so no scenario reaches line 31; unit tests cover it. A stated California carryover of 0 prints 0, not blank, as Schedule P (540) line 20 does. Changes dollars: only for an AMT NOL that the regular NOL does not show.
10. **Line 26 sign.** "Enter as a positive number" (the form). Column E of lines 9b1 to 9b3 holds the deduction as a negative amount. The engine takes the absolute value of the total. Changes dollars: no.
11. **Lines 12 and 13, the worksheet's line 1.** "Subtract line 11 from line 31 on Form 540NR"; above $252,203 of federal AGI, line n of the AGI Limitation Worksheet takes line 11's place (`ca-540nr-booklet-2025::sec::line-51-credit-for-joint-custody-head-of-household::b01`). The engine uses the exemption credits after the limit (Form 540NR line 39's worksheet) and takes line 1 at no less than 0. Changes dollars: no, under the limit.
12. **Line 14, which AGI.** "Did not have AGI over $98,652" (`::line-53-credit-for-senior-head-of-household-code-163::b01`). The engine reads Form 540NR line 17 (AGI from all sources), as Schedule P (540) reads Form 540 line 17. Changes dollars: only near the limit.
13. **Line 13 versus line 12.** "You are only allowed to claim one or the other, not both" (`::line-52-credit-for-dependent-parent-code-173::b01`). One worksheet gives both the same amount; the engine takes line 12. Changes dollars: no.
14. **Line 15, who can take it.** A nonresident all year was never a resident for six months (question 1): no credit, and the months are not asked. A part-year resident states the full months as a resident who rented (`ca_renters_credit.months_resident_and_renting`). "Your spouse/RDP may claim up to a maximum of $60 if he or she was a resident during 2025" (`ca-540nr-booklet-2025::sec::franchise-tax-board::b05`) is not modeled: a joint return takes the joint chart. With no record and AGI within the limit, the line keeps Schedule P (540)'s reason. Changes dollars: only for a couple with different residency.
15. **Line 10's blank after the name** (`2.part3.10_prior_year_amt_entry`). The form prints "Code: 188 Credit for prior year alternative minimum tax ____" (`ca-540nr-sched-p-face-2025::sec::face-part-iii::b01`). The instructions do not say what it holds; the code and name are printed and the amount is column (a). The engine leaves it blank. Changes dollars: no.
16. **Form 540NR line 71 at zero, and its source.** Line 45 and Part III line 25 both say "on Form 540NR, line 71". The engine takes line 25 (line 45 less the Section C credits) and prints 0 whenever the schedule files. Changes dollars: no.
17. **Part III without credits.** "Complete Part III only if you have tax credits" (`::how-to-compute-the-limitation::b02`). The engine fills Part III lines 1 to 3, 11, 22 and 25 on every return, as Schedule P (540) does. Changes dollars: no.
18. **Line 23 of 0: lines 25 to 42 are blank.** "If line 23 is zero or less, enter -0- on line 23, line 24, and line 43. Go to line 44" (`::line-23::b01`). The resolver still asks the California parts on such a return: it runs before line 23 is known. Changes dollars: no.
19. **Who files.** The schedule files when Form 540NR files and Schedule P (540) would file on the same answers. "The total of Part I, line 7 through line 13 is negative and you would be liable for AMT without taking those lines into account" (`::b-who-must-file::b01`) is not tested. Changes dollars: no.

## Pattern change

- **Credit forms on Form 540NR.** Before: each credit form (FTB 3506, 3507, 3510, 3541, 3801-CR, 3804-CR, 3540, Schedule S) files with Form 540 only, so the Part III rows of Sections A1, A2, B2, B3, B4 and C are a named gap when the return needs the form, and blank when it does not. After: each credit form also files with Form 540NR with its nonresident lines, and Part III takes its rows through the same Schedule P (540) functions (Proposals for a discussion).

## Second opinions

- **Blind fill (2026-11-26).** 14 cases of Part II; every amount matched but two, both now resolved (line 23 of 0, item 18) or kept (the floor of line 43, item 5).
- **Blind fill (2026-12-02).** 15 cases: lines 27 to 45 (qualified and not qualified business, a California business loss, NOL caps, line 23 of 0) and Section B1 lines 12 to 15 (each household credit, the head of household bar, the six-month renter rule, a nonresident). Every amount matched. One blank against 0: line 31 with a regular NOL and a California AMT NOL of $0. The engine prints 0, as Schedule P (540) line 20 does (item 9). The blind doubts that can change dollars are items 11, 12, 14 and 18. The $610 and $1,860 caps of the Form 540NR line 55 worksheet change no dollars: its line 1 is Form 540NR line 51, 52 or 53, already capped (`ca-540nr-booklet-2025::sec::part-ii::b01`).
- **PolicyEngine-US 2.162.1 (commit 50af7fba69).** It models California's AMT as Schedule P (540) and the renter's credit in full: no nonresident proration of lines 25 to 45, no joint custody, dependent parent or senior head of household credit, and no proration by months (decision `schedule-p-540nr-1`; R&TC 17053.5(e) supports the engine). Its constants match: the 7% rate, the renter's credit of $60 single and $120 joint, and the AGI limits of $53,994 and $107,988.
- **IRS Direct File.** Federal only; it has no California forms.

## Proposals for a discussion

- **Credit forms on Form 540NR.** Every Part III row of Sections A, B2 to B4 and C takes a credit form the engine figures for Form 540 only (Section C takes the solar carryovers that FTB 3540 and Section B2 leave). Several have their own Form 540NR lines (FTB 3506 has its own California rules; Schedule S has a part-year rule). Letting each credit form file with Form 540NR, with its nonresident lines, would fill those rows and Form 540NR lines 50 and 58 to 60. That is a change to each credit form's structure, one form at a time. Until then each such row is the form's gap inside its binding, never a blank.
- **Form 540NR lines 51 to 55 and 61 without Schedule P (540NR).** With the schedule, they take Section B1. Without it, the Form 540NR worksheets (the same arithmetic, `sectionB1Lines.ts`) are not run on Form 540NR yet, so the lines keep a reason. That is Form 540NR's change to make.

## Confidence

| Field group | Confidence |
| --- | --- |
| Lines 32 to 45 (the proration, the rate, California TMT, AMT) | Published example with numbers (FTB Pub. 1100 Example 43) |
| Part I, lines 22 to 24 | Stated rule (Schedule P (540)'s rules, the same instructions) |
| Lines 25, 26, 28 to 30, 33, 34a to 34e | Stated rule |
| Lines 27, 29b to 29r, 29d, 31 | Stated rule, with stated California amounts (items 7 to 9) |
| Line 29a blank | Own reading (item 6) |
| Floors of lines 38 and 43 | Own reading (items 4 and 5) |
| Part III lines 1 to 3, 11, 22, 25 | Stated rule |
| Section B1 lines 12 to 14 | Stated rule (Form 540NR worksheets); the percentage has a published example (Pub. 1100) |
| Section B1 line 15 | Published chart with numbers (the record), decision `schedule-p-540nr-1` |
| Line 10's blank | Own reading (item 15) |
| Part III rows of Sections A, B2 to B4 and C | Schedule P (540)'s rules; a named gap when the return needs a credit form figured for Form 540 only |
