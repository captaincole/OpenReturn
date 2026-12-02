# Schedule CA (540NR): open questions

Columns A to C and Part III are Schedule CA (540)'s rules on the same lines (`fromScheduleCa.ts`). Column D is A less B plus C. Column E is the taxpayer's stated California amount of each line (`facts/kinds/caCaliforniaAmounts.ts`), except the lines the instructions figure (`figuredColumnE.ts`, 2026-12-02). Part I prints each person's stated answers (`facts/kinds/caResidency.ts`).

Every field has a rule: the form's `unsupported` list is empty. A case the engine cannot figure is `unsupported(reason)` inside its binding.

## Two texts conflict

The ratio of Part IV line 3 is Form 540NR's decision A78 (`../540nr/QUESTIONS.md`). Section C line 20 column E is capped by column D, not column A: decision schedule-ca-540nr-1 (`DECISIONS.md`).

## Should we do this now

1. **Column E, one answer per line.** The owner chose a stated answer (issue #336); the smaller design is one answer per line, not one per document: the column has one box per line and the Part-Year Resident Worksheet figures it per line (`ca-540nr-sched-ca-inst-2025::sec::section-b-additional-income-3::b07`). Done.
2. **Which column E answers the form asks for.** The resolver sees facts, not lines. Done: it asks for lines 1a (a W-2), 2b (a 1099-INT), 3b (a 1099-DIV), 4b and 5b (a taxable 1099-R), 7a (Schedule D or capital gain distributions), Section B lines 3, 4, 5 and 6 (Schedule C, Form 4797, Schedule E, Schedule F) and Section C line 18 (a 1099-INT box 2 penalty). It does not ask for lines 4b, 5b and 18 of a nonresident all year, or for line 15: the instructions figure them (point 14). Any other line with a column D amount and no stated amount is a gap, so its totals and Form 540NR lines 32 and 35 are gaps too: never 0. Asking for every line is proposal 2.
3. **Section C column E.** Done (2026-12-02): the lines whose ratio the form's own lines give are figured (point 14). Line 19a of a part-year resident needs the alimony paid while a resident, which no line gives: the taxpayer states it (proposal 3).
4. **Column D prints blank** when columns A, B and C hold no amount ("If you do not have an entry for a line, leave it blank", `ca-540nr-booklet-2025::sec::before-you-begin::b02`). Lines 9b1 to 9b3 take column B as a negative number (`::line-9b1-through-line-9b3::b01`). Done.
5. **Columns B and C that count a gap as 0.** Schedule CA (540)'s rules leave some column B and C lines unsupported (for example line 1a column B), and its totals count them as 0. Column D does the same, so it equals column A there. The gap stays on the line. Not now: the totals follow Schedule CA (540), and changing how its totals read a gap changes Form 540 too.
6. **Line 7a columns B and C.** "If there are differences, use Schedule D (540NR)" (`::line-7a-capital-gain-or-loss::b01`). Done (2026-11-26): column B takes Schedule D (540NR) line 12a and column C line 12b; a gap of that schedule is the column's gap. With a capital gain or loss and Schedule D (540NR) off by its decision, the columns are a named gap. Column E is asked whenever Schedule D (540NR) files.
7. **Part IV line 3 with no total AGI.** Line 27 column D is 0 or less: nothing to divide. Done: 1.0000 when column E is above 0, else 0.0000. The form's floor ("If less than zero, enter -0-") covers a California loss.
8. **Part I line 1a without the Part I fact.** Done: the return's decision `decisions.scope.ca_residency` checks the taxpayer's box; lines 2 to 8 wait for the fact, which the form asks for. The spouse column is for a joint return only.
9. **Part I line 2a for a part-year resident.** The form asks for one state of domicile for 2025. The taxpayer states it. Done.
10. **Part III line 30 for a married/RDP filing separately taxpayer whose spouse itemizes.** "If your filing status is married/RDP filing separately and your spouse itemizes, enter the amount from line 29 (even if the standard deduction is larger)" (`ca-540nr-sched-ca-inst-2025::sec::line-30-amount-from-line-29-or-standard-deduction::b01`). Part III is Schedule CA (540)'s rule, which always takes the larger of line 29 and the standard deduction; no fact says whether the spouse itemizes on the California return. Not now: the same gap is on Schedule CA (540) line 30, so the fix (a new fact) belongs to both forms in one change. Found by the blind fill.
11. **Part IV line 3 with a California loss.** The face says "If less than zero, enter -0-"; the instructions say only that it "may not be greater than 1.0000" (`::line-3-deduction-percentage::b01`). The instructions are silent on the floor, so the texts do not conflict. Done: the face's floor. Line 35 is 0 either way.
12. **Line 10 column B on Form 540NR (fixed 2026-11-26).** Schedule CA (540)'s line 10 list named a column B field for Section B line 2a, which neither schedule has. Schedule CA (540) read it as blank; Schedule CA (540NR) reads each name from its own catalog, failed, and Form 540NR line 14 printed 0 with a subtraction on the return. Done: the list (`../schedule-ca/line10.ts`) no longer names the field; no Form 540 value changes.
13. **Fixed rows.** Part II and Part III have one row per line, and each line adds its documents into one amount. The lines with one description box (8z, 24z, Part III line 27) are unsupported, as on Schedule CA (540), so no row limit is reached. Done.
14. **The column E lines the instructions figure (2026-12-02).** Done, in `figuredColumnE.ts`; a stated amount for these lines is not read in the case the rule covers:
    - Lines 4b, 5b, Section B line 2a and Section C line 18 of a nonresident all year (the taxpayer, and the spouse on a joint return, per Part I line 1): 0. "IRA distributions received by a nonresident are not taxable" (`::line-4a-and-line-4b-ira-distributions-2::b01`), "Qualified retirement distributions received by a nonresident are not taxable" (`::line-5a-and-line-5b-pensions-and-annuities-taxable-amount::b01`), "Alimony received by a nonresident is not taxable" (`::line-2a-alimony-received-2::b01`), line 18 takes "the interest penalties charged while a California resident" (`::line-18-penalty-on-early-withdrawal-of-savings::b01`).
    - Line 14: a move into California (Part I line 3) takes column D; a move out (line 4) enters 0 (`::line-14-moving-expenses::b01`).
    - Lines 15, 16 and 17: column D times the self-employment ratio, column E over column D of Section B lines 3 and 6, from 0 to 1 (`::line-15-...::b02`, `::line-16-and-line-20-...::b02`, `::line-17-...::b02`).
    - Line 19a of a nonresident all year: column D times California AGI over total AGI, both without the alimony deduction, from 0 to 1 (`::line-19a-alimony-paid::b02`, `::b03`).
    - Line 20: the lesser of column D and the California compensation (`::line-16-and-line-20-...::b01`, Susan's example).
15. **Self-employment income is lines 3 and 6.** The instructions say "self-employment income" and name no line. Schedule SE takes Schedule C and Schedule F only in the engine (no fact gives partnership earnings, `federal/schedule-se/bindings.ts`), so Section B lines 3 and 6 hold all of it. A partnership's self-employment earnings (in line 5) would need their own California part. Default: lines 3 and 6. Changes dollars only for a partner, whom the engine does not model.
16. **Line 15 reads column A, lines 16 and 17 read columns D and E.** Line 15's ratio is "Self-employment income reported in column A from all sources while a CA resident + ... from CA sources while a nonresident ÷ Total self-employment income reported in column A" (`::line-15-deductible-part-of-self-employment-tax::b02`). With no column B or C amount on lines 3 and 6, column A is column D, and the column E part is the column A part: the same ratio. With a California difference there, the column A part is not on the form, so line 15 stays a stated answer (a gap until stated, not asked). Changes no dollars in the cases figured.
17. **The ratios keep every decimal place.** The Section C ratios have no box and the instructions give no places; Part IV line 3 rounds to four places because its box does. Default: no rounding before the product is rounded to whole dollars. The scenario paedrig's stated line 15 (52,800 ÷ 150,000 × 10,597 = 3,730.14) agrees. Changes at most $1.
18. **The California compensation of line 20.** The instructions give one example: wages ("Her California wages were $500"). Default (own reading): column E wages (line 1z) and alimony received (Section B line 2a), plus column E self-employment income (lines 3 and 6) less column E lines 15 and 16, not less than 0, as the federal IRA Deduction Worksheet lines 8 and 9 count compensation. Changes dollars only when California compensation is below the deduction. The federal definition supports it: a sole proprietor's compensation is "the net earnings from your trade or business ... reduced by the total of: The deduction for contributions made on your behalf to retirement plans, and The deduction allowed for the deductible part of your self-employment taxes" (`irs-pub-590a-2025::sec::what-is-compensation::b03`). Pub. 1005 says only "The compensation reported on your Schedule CA (540NR), column E" (`ftb-pub-1005-2025::sec::form-540nr-filers::b01`). The blind fill of 2026-12-02 used gross self-employment income: $8,000 of California business income, line 15 $565 and line 16 $800 give $6,635 here and $7,000 there ($365 more deduction). The engine keeps the federal definition.
19. **Line 14 after a move out, with California pay from the new job.** "Your moving expense adjustment will be limited by the ratio of California source compensation from the new job to total compensation from the new job" (`::line-14-moving-expenses::b01`). The engine has no fact for the new job's pay. Default: 0, or the amount the taxpayer states (optional input `ca_540nr.california_amount.c14`). Changes dollars only in that case.
20. **Line 14 with no move into or out of California.** A nonresident who moved between two other states, or a full-year resident on a joint return: the instructions cover only the two moves. Default: the stated answer (a gap until stated). A person decides only if it becomes common.

## Pattern change

None for this schedule. Form 540NR's line 39 rounding is in `../540nr/QUESTIONS.md`.

## Second opinions

- **Blind fill (2026-11-26).** Part IV lines 3 and 4 match the engine in all 14 cases (see Form 540NR's QUESTIONS.md).
- **PolicyEngine-US 2.154.1** models no Schedule CA (540NR): it has no column E and no Part IV ratio. Nothing to compare beyond the standard deduction, which agrees ($5,706 and $11,412).
- **Blind fill of Section C column E (2026-12-02).** 14 cases, 29 lines: 28 match. One differs: case 12, line 20, where the blind preparer counted gross self-employment income as compensation (engine $6,635, blind $7,000). The federal definition decides for the engine (point 18). Its other doubts change no dollars in the cases: the alimony ratio adds line 19a back in both columns (point 14), and line 4b stays blank with no column D amount (point 4).
- **PolicyEngine-US 2.162.1 (commit 50af7fba69)** still models no nonresident or part-year California return: its California income tax code has no column E, no IRA limit by California compensation and no Section C ratio. Nothing to compare.

## Field groups

| Group | Rule | Confidence |
| --- | --- | --- |
| Part I | the stated answers | stated rule |
| Part II columns A to C, Part III | Schedule CA (540)'s rules; the lines that take FTB 3801, 3461, 3526, 3800, 3803, 3805V, 3885A, 3913, 5870A or Schedule D-1 are named gaps when the return needs the form | stated rule (unsupported where Schedule CA (540) is) |
| Part II line 7a columns B and C | Schedule D (540NR) lines 12a and 12b | stated rule |
| Part II column D | A less B plus C | stated rule |
| Part II column E | stated per line; totals add them | own reading (design of issue #336) |
| Column E lines 4b, 5b, B2a, C18 of a nonresident | 0 | stated rule |
| Column E line 14 | column D after a move in, 0 after a move out | stated rule |
| Column E lines 15, 16, 17 | column D times the self-employment ratio | stated rule (self-employment lines: own reading) |
| Column E line 19a of a nonresident | column D times the AGI ratio | stated rule |
| Column E line 20 | lesser of column D and California compensation | published example with numbers (Susan); compensation: own reading |
| Part IV | the deductions times CA AGI over total AGI | published example with numbers (Pub. 1100 Example 1) |

## Proposals for a discussion

1. **Schedule D (540NR).** Done: line 7a columns B and C read its lines 12a and 12b. Column E stays a stated answer; its nonresident worksheet is not figured (`../schedule-d-540nr/QUESTIONS.md`).
2. **Asking column E for every line.** A field cannot ask for a fact while it evaluates; the resolver asks before. The proposal: the resolver of each federal schedule exposes the Schedule 1 and Form 1040 lines it fills, so the column E questions follow the lines, not a list of detectors.
3. **A part-year resident's split by period.** The Part-Year Resident Worksheet adds a resident part and a nonresident part of each line (`::section-b-additional-income-3::b07`). The engine takes column E as one stated amount per line, so it cannot figure the lines that need the split: line 19a of a part-year resident ("Multiply the alimony paid while a nonresident by the California ratio ... Add ... the alimony paid while a resident", `::line-19a-alimony-paid::b03`), and lines 4b, 5b and 2a, whose nonresident part is 0. The proposal: a fact per line with the two parts, so column E adds them and figures the nonresident part where the instructions do. It changes the column E fact kind, so a person decides.
