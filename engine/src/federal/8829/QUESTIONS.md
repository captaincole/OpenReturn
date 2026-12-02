# Form 8829: questions and doubts

Each doubt has its source text, the default the engine applies, and whether it changes dollars.

## Doubts

1. **Line 6: how many digits.** The form says "Enter the result as a decimal amount" (form face, line 6) and gives no rounding rule. The engine prints four digits after the printed decimal point (0.3425 prints "3425"), the precision of Pub. 587's examples ("34.25%", `irs-pub-587-2025::sec::daycare-facility::b04`). No dollars: line 7 uses the unrounded share (DECISIONS.md 8829-1).
2. **Line 35: what part of line 33 is casualty loss.** Line 35 is the "Casualty loss portion, if any, from lines 14 and 33" (form face). Line 33 adds this year's casualty loss (line 29), depreciation (line 30) and last year's carryover (line 31), and the instructions do not say which is allowed first. Pub. 587 takes "depreciation of your home ... last" (`irs-pub-587-2025::sec::deduction-limit::b01`). The engine takes this year's casualty loss first: line 35 is the smaller of line 33 and line 29. The carryover's casualty part is not stated, so it counts as not casualty. Changes dollars only when line 31 holds a casualty loss carried from 2024 and line 28 limits line 33.
3. **Line 8 for a loss.** Line 8 is Schedule C line 29 even when it is a loss; line 15 is then 0 and everything carries over. No conflicting text.
4. **Lines 16 and 17 with a stated 0.** An owner with no mortgage states 0; the engine leaves line 16 blank, not 0. No dollars.
5. **Line 29 rounding.** The direct loss plus the indirect loss times line 7 is one calculated line, rounded once (`irs-8829-inst-2025::sec::line-29::b01`). No conflicting text.
6. **Line 40 and line 7 for a daycare.** Line 40 multiplies line 39 by line 7, so a daycare's depreciation uses the time-adjusted line 7, as the form says. No conflicting text.
7. **The deduction choice comes from the return.** With `decisions.itemize_vs_standard` open, an owner's Form 8829 and Schedule C line 30 wait. Forms that figure Schedule C again from the facts (Schedule SE, Schedule 1, Form 8995) do not see the hold, the same way as Form 7205's decision (`federal/7205/declined.ts`). They use the standard-deduction lines; Form 8829 and Schedule C carry the gap or the wait.
8. **The deductions comparison.** The itemized pass of the deductions module sets the return to itemize. For an owner with mortgage interest or real estate taxes, that pass now has a gap on Schedule C line 30, so the comparison cannot finish for such an owner. Before this change the owner's whole Form 8829 was a gap.
9. **Cade does not take the new answers yet.** The record-business tool's schema names the keys of `HomeOfficeActual`. The new answers (daycare, mortgage interest, real estate taxes, Part III, casualty) are in `HomeOfficeActualMore` (`facts/kinds/homeOffice.ts`), so the tool still compiles. Its text still says owned homes are not supported. Teaching Cade the new answers is a separate change.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Lines 1–3 | Published example with numbers (Pub. 587) |
| Lines 4–7, daycare | Published example with numbers (Pub. 587, three examples); line 7 rounding by decision 8829-1 |
| Line 8 | Stated rule |
| Lines 9–14, standard deduction (blank) | Stated rule (`lines-9-10-and-11::b01`) |
| Lines 9–14, itemizer | Unsupported (proposal 1) |
| Lines 16–17, standard deduction | Stated rule (`line-16::b01`, `line-17::b01`) |
| Lines 18–28, 43 | Published example with numbers (Pub. 587, Rene and Deduction Limit) |
| Line 29, casualty (no disaster) | Stated rule (`line-29::b01`) |
| Lines 30–34, 44 | Published example with numbers (Pub. 587, Deduction Limit) |
| Line 35 | Own reading (doubt 2); a nonzero amount is a gap (proposal 2) |
| Line 36 | Stated rule |
| Lines 37–42 | Published example with numbers (Pub. 587, Frankie); special dates are gaps |

## Proposals for a discussion

1. **An itemizer's owned home (lines 9–11, and Schedule A).** The itemizer puts the deductible part of mortgage interest, real estate taxes and a disaster casualty loss on lines 9–11, and Schedule A lines 5b, 8a and 15 leave out their business part (`irs-8829-inst-2025::sec::lines-9-10-and-11::b03`, `::b04`, `::b05`; `line-11-worksheet::b03`). The engine's Schedule A takes mortgage interest from Form 1098 facts and real estate taxes from `state_local_tax.real_estate`, and no fact ties either to the home. A proposal: the home office fact names the Form 1098 of the home, Schedule A subtracts line 13's share of line 10 and the Line 11 Worksheet's line 6, and the Line 11 Worksheet's iteration (its Steps 1–6, `line-11-worksheet::b03`–`b05`) runs as the SALT limit's own loop. Today the case is `unsupported` on Form 8829 and on Schedule C line 30.
2. **Line 35 to Form 4684.** "Enter this amount on Form 4684, line 27" (`irs-8829-inst-2025::sec::line-35::b01`), in Section B, which the engine's Form 4684 does not fill. A proposal: Form 4684 Section B takes a row "See Form 8829" with line 35, and its line 28 onward goes to Form 4797 line 14. Today line 35 is `unsupported` when it holds an amount; line 36 and Schedule C line 30 are figured without the casualty loss.
3. **A home first used for business in 2025 on Form 4562.** "enter the amounts from Form 8829, lines 40 and 42, in columns (c) and (g) of line 19j on Form 4562 ... Do not include the amount from Form 8829, line 42, on Schedule C, line 13" (`irs-8829-inst-2025::sec::line-42::b02`). The engine's Form 4562 is one per activity, and its line 22 is Schedule C line 13. A proposal: a Form 4562 row that prints on line 19j and is left out of line 22. Today line 42 is `unsupported` for that case; line 30 is figured.
4. **Additions and improvements after the first business use, a stop during the year, a first use before 1994, and the daycare special computation.** Each needs a statement the engine does not write, or a table from Pub. 946 or Pub. 534 (`line-41::b01`, `line-42::b01`, `::b02`, `special-computation-for-certain-daycare-facilities::b01`). Each is `unsupported` with its reason.
5. **A disaster casualty loss of the home.** Line 9 takes the loss a worksheet version of Form 4684 allows as a personal expense (`lines-9-10-and-11::b01`, `::b02`). The engine does not figure that worksheet. Today it is `unsupported`.
