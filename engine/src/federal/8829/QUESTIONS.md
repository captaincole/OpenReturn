# Form 8829: questions and doubts

Each item has its source text, what the engine does, and whether it changes dollars.

## Two texts conflict

1. **Line 7 for a daycare used part of the time.** The form face multiplies line 6 as printed by line 3; Pub. 587's Example 1 uses the unrounded hours share. Decided: DECISIONS.md 8829-1 (Pub. 587's example), about $1 on the example.

## Should we do this now

1. **Line 6: how many digits.** The form says "Enter the result as a decimal amount" (form face, line 6) and gives no rounding rule. Done: the engine prints four digits after the printed decimal point (0.3425 prints "3425"), the precision of Pub. 587's examples ("34.25%", `irs-pub-587-2025::sec::daycare-facility::b04`). No dollars: line 7 uses the unrounded share (8829-1).
2. **Line 35: what part of line 33 is casualty loss.** Line 35 is the "Casualty loss portion, if any, from lines 14 and 33" (form face). Line 33 adds this year's casualty loss (line 29), depreciation (line 30) and last year's carryover (line 31), and the instructions do not say which is allowed first. Pub. 587 takes "depreciation of your home ... last" (`irs-pub-587-2025::sec::deduction-limit::b01`). Done: line 35 is the smaller of line 33 and line 29, and the carryover counts as not casualty. Changes dollars only when line 31 holds a casualty loss carried from 2024 and line 28 limits line 33; stating that split is not worth a new answer now.
3. **Line 8 for a loss.** Done: line 8 is Schedule C line 29 even when it is a loss; line 15 is then 0 and everything carries over. No conflicting text.
4. **Lines 16 and 17 with a stated 0.** Done: an owner with no mortgage states 0, and the engine leaves line 16 blank, not 0. No dollars.
5. **Line 29 rounding.** Done: the direct loss plus the indirect loss times line 7 is one calculated line, rounded once (`irs-8829-inst-2025::sec::line-29::b01`).
6. **Line 40 and line 7 for a daycare.** Done: line 40 multiplies line 39 by line 7, so a daycare's depreciation uses the time-adjusted line 7, as the form says.
7. **The deduction choice comes from the return.** Done: with `decisions.itemize_vs_standard` open, an owner's Form 8829 and Schedule C line 30 wait. Forms that figure Schedule C again from the facts (Schedule SE, Schedule 1, Form 8995) do not see the hold, the same way as Form 7205's decision (`federal/7205/declined.ts`); they use the standard-deduction lines, and Form 8829 and Schedule C carry the gap or the wait.
8. **The deductions comparison.** The itemized pass of the deductions module sets the return to itemize. For an owner with mortgage interest or real estate taxes, that pass has a gap on Schedule C line 30, so the comparison cannot finish for such an owner. Not now: it waits for the itemizer's case (pattern change 1). Before this change the owner's whole Form 8829 was a gap.
9. **The standard deduction with Schedule A filed for California.** When federal takes the standard deduction and `decisions.scope.must_file_schedule_a` is true (California itemizes), lines 16 and 17 take the business part, and Schedule A must leave it out: "If you itemize your deductions on Schedule A (Form 1040), only include the personal part of your deductible mortgage interest on Schedule A (Form 1040), line 8a or 8b" (`irs-pub-587-2025::sec::expenses-deductible-without-regard-to-a::b02`; `::b04` for the taxes on line 5b). The engine's Schedule A takes both in full, so the case is a gap (`deductionChoice.ts`), like the itemizer's. Not now: it needs the same tie between the home and Schedule A as pattern change 1.
10. **Cade does not take the new answers yet.** The record-business tool's schema names the keys of `HomeOfficeActual`. The new answers (daycare, mortgage interest, real estate taxes, Part III, casualty) are in `HomeOfficeActualMore` (`facts/kinds/homeOffice.ts`), so the tool still compiles. Its text still says owned homes are not supported. Not now: teaching Cade the new answers is a separate change to the agent, not the engine.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Lines 1–3 | Published example with numbers (Pub. 587) |
| Lines 4–7, daycare | Published example with numbers (Pub. 587, three examples); line 7 rounding by decision 8829-1 |
| Line 8 | Stated rule |
| Lines 9–14, standard deduction (blank) | Stated rule (`lines-9-10-and-11::b01`) |
| Lines 9–14, itemizer | Unsupported (pattern change 1) |
| Lines 16–17, standard deduction | Stated rule (`line-16::b01`, `line-17::b01`); with Schedule A filed for California, unsupported (item 9) |
| Lines 18–28, 43 | Published example with numbers (Pub. 587, Rene and Deduction Limit) |
| Line 29, casualty (no disaster) | Stated rule (`line-29::b01`) |
| Lines 30–34, 44 | Published example with numbers (Pub. 587, Deduction Limit) |
| Line 35 | Own reading (item 2); a nonzero amount is a gap (pattern change 2) |
| Line 36 | Stated rule |
| Lines 37–42 | Published example with numbers (Pub. 587, Frankie); special dates are gaps |

## Pattern change

Each is a proposal for a discussion: before, then after.

1. **An owned home and Schedule A (lines 9–11; Schedule A lines 5b, 8a, 15).** Before: Schedule A takes mortgage interest from Form 1098 facts and real estate taxes from `state_local_tax.real_estate`, no fact ties either to the home, so an itemizer's owned home (and a Schedule A filed only for California) is `unsupported` on Form 8829 and Schedule C line 30. After: the home office fact names the Form 1098 of the home, Schedule A subtracts line 13's share of line 10 (or lines 16 and 17 with the standard deduction) and the Line 11 Worksheet's line 6, and the worksheet's iteration (Steps 1–6, `irs-8829-inst-2025::sec::line-11-worksheet::b03`–`b05`) runs as the SALT limit's own loop.
2. **Line 35 to Form 4684.** Before: "Enter this amount on Form 4684, line 27" (`irs-8829-inst-2025::sec::line-35::b01`) lands in Section B, which the engine's Form 4684 does not fill, so line 35 is `unsupported` when it holds an amount (line 36 and Schedule C line 30 are figured without the casualty loss). After: Form 4684 Section B takes a row "See Form 8829" with line 35, and its line 28 onward goes to Form 4797 line 14.
3. **A home first used for business in 2025 on Form 4562.** Before: "enter the amounts from Form 8829, lines 40 and 42, in columns (c) and (g) of line 19j on Form 4562 ... Do not include the amount from Form 8829, line 42, on Schedule C, line 13" (`irs-8829-inst-2025::sec::line-42::b02`); the engine's Form 4562 is one per activity and its line 22 is Schedule C line 13, so line 42 is `unsupported` for that case (line 30 is figured). After: a Form 4562 row that prints on line 19j and is left out of line 22.
4. **Additions and improvements after the first business use, a stop during the year, a first use before 1994, and the daycare special computation.** Before: each needs a statement the engine does not write, or a table from Pub. 946 or Pub. 534 (`line-41::b01`, `line-42::b01`, `::b02`, `special-computation-for-certain-daycare-facilities::b01`), so each is `unsupported` with its reason. After: the engine writes attached statements and holds those tables.
5. **A disaster casualty loss of the home.** Before: line 9 takes the loss a worksheet version of Form 4684 allows as a personal expense (`lines-9-10-and-11::b01`, `::b02`), which the engine does not figure, so it is `unsupported`. After: Form 4684 runs a second, worksheet pass for the home's personal part.
