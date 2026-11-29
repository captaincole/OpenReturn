# FTB 3531 — open questions

No published example with numbers exists for FTB 3531. The rules follow the
form face (`ca-3531-face-2025`) and the 2025 instructions (`ca-3531-inst-2025`).
The decisions with two texts are in `DECISIONS.md` (3531-1 to 3531-3).

## Doubts (no conflicting text)

1. **Lines 1a to 3 with a K-1 credit alone.** "If you are only claiming a
   credit that was allocated to you from a Schedule K-1 ... skip to Part II,
   line 4 and do not enter any information in Part I and in Part II, line 3"
   (`::specific-line-instructions::b01`). The engine leaves lines 1a to 3
   blank whenever the taxpayer has no agreement of their own, also with a
   carryover. Line 5a then prints 0 or line 4a. No dollars change.
2. **Line 5b.** "S Corporations enter 1/3 of the amount of line 5a" (the
   form). An individual leaves it blank, and line 7 adds line 5a and line 6.
   No dollars change.
3. **Credit owner line.** The instructions ask for "the name of the credit
   owner or the name of the entity that generated the tax credit", and
   "same" when it is the name on the return (`::specific-line-instructions::b01`).
   The engine prints the entity when one K-1 credit is the whole credit (no
   agreement of the taxpayer's own, every carryover row of that K-1's
   agreement), else "same". With credits from several owners the line can
   name only one; the K-1 schedule of line 4a names the others. No dollars.
4. **Line 4b with several K-1 agreements.** The box holds one agreement
   number. With K-1 credits of more than one agreement, line 4b is a gap:
   the instructions only ask for an attached schedule
   (`::line-4a-pass-through-california-competes-tax-credit::b01`). No dollars.
5. **Year earned of an agreement of the taxpayer's own.** Part IV column (b)
   is "the year the credit was earned" (`::line-11-column-b-year-credit-earned::b01`).
   Line 1a is "the amount of credit earned this year" (`::line-1a::b01`), so
   the engine prints 2025, also when the milestones answer is Yes (milestones
   of more than one year certified in 2025). It changes the six-year end of
   that row's carryover, not this year's dollars.
6. **Carryover rows before 2019.** A credit earned in 2018 carried to 2019
   through 2024 and is gone in 2025 (`::f-carryover::b01`; R&TC 17059.2(e)).
   Only credit that the $5,000,000 limitation disallowed has a longer period
   (`::general-information::b02`), and the engine does not track it, so a row
   earned before 2019 makes the credit lines a gap.
7. **Line 9 keeps a row in its last year.** Line 9 is "Add lines 8a, 8b, and
   8c, subtract the result from line 7" (the form). A 2019 row not used in
   2025 is still in line 9 and column (e), though it cannot carry to 2026.
   The form's arithmetic wins; next year's carryover fact must leave it out.
   With the oldest-first order (3531-3) such a row is used first.
8. **Recapture and the carryover.** "Recaptured credit may impact Schedule P
   carryovers" (`::line-10b-amount-of-previously-used-recaptured-credit::b01`)
   names no line. The engine takes the carryover rows as stated "after any
   credit the Committee recaptured" (the fact kind) and does not subtract the
   unused part of line 10a (line 10a less line 10b) itself. Dollars change
   only when the stated rows still hold recaptured credit.
9. **Line 10b with a recapture of 0.** A recapture fact with line 10a of 0
   leaves lines 10a and 10b blank. No dollars.
10. **Form 540NR.** Line 8a is a gap on a Form 540NR return, as for FTB 3592
    and FTB 3835. Line 10b goes to Form 540NR line 73 (the instructions name
    it). FTB 3531 is in Form 540NR's list of credit forms figured for Form
    540 only, as FTB 3554 is, so lines 62 and 63 carry a named gap when the
    return would file FTB 3531, also for a recapture alone.
11. **A third agreement of the taxpayer's own.** Part I has lines 1a and 1b
    only, and line 2 adds those two (`ca-3531-face-2025::sec::face-part-i::b01`).
    No text says where a third agreement goes, so the engine makes the credit
    lines a gap (lines 1a to 9 and Part IV). The whole credit waits, because
    line 2 cannot add an amount that has no line. Dollars change: the credit
    is not taken on Form 540 until a person decides.
12. **More than six Part IV rows.** Part IV has six rows, and line 8a is "the
    amount of the credit claimed from Part IV, line 11, column (d)"
    (`ca-3531-face-2025::sec::face-part-iv::b01`, `::face-part-ii::b01`). No
    text says where a seventh row goes. The engine makes each row a gap but
    still fills line 8a and the column (d) total from all rows, because no
    line total depends on how many rows print. A preparer who leaves line 8a
    blank takes no credit on Form 540.
13. **An agreement with no credit earned this year.** An agreement whose 2025
    milestones were not met earns $0. The engine leaves it off line 1a and
    Part IV; a preparer can print 0 on line 1a. No dollars.

## Schedule CA (540)

No adjustment. R&TC 17059.2 has no subdivision that denies or reduces a
deduction (the disabled access and fresh fruit credits have one, R&TC
17053.42 and 17053.88.5(c)), FTB Pub 1001 names no adjustment for this
credit, and the credit is not figured on an expense. Nothing is bound.

## Statute and instructions

- The instructions say the credit is available "before January 1, 2030"
  (`ca-3531-inst-2025::sec::b-description::b01`); R&TC 17059.2(a)(1), as
  amended in 2026, says "before January 1, 2035" (`ca-rtc-2025::sec::s17059.2::a-1`).
  The library holds the code as of its archive date, after the 2025 form was
  printed. No 2025 dollars change. For `docs/law-findings.md`.

## Blind fill (2026-11-28)

A preparer filled 15 cases by hand from the blank form and the instructions.
Lines that differ only as blank against 0 are left out. Four cases differ in
dollars; the engine keeps its rule in each.

- **Case 4, two K-1 credits of $600.40.** Engine line 4a $1,200, blind
  $1,201. The engine rounds each K-1 (decision 3531-1). The blind fill printed
  Part IV rows of $600 and $600 with a column (d) total of $1,201, but line
  8a is that column's total, so the form's arithmetic gives $1,200.
- **Case 10, a carryover earned in 2018.** The engine makes the credit lines
  a gap (doubt 6); the blind fill drops the row as expired and claims the
  2025 credit. The case says the 2018 credit was never limited by the
  $5,000,000 limitation, so it has expired (`::f-carryover::b01`,
  `::general-information::b02`). The carryover fact lists only rows still
  inside their six years (`facts/kinds/caCompetesCredit.ts`), so a stated
  2018 row means an extended row, which the engine does not figure.
- **Case 13, three agreements.** The engine makes all credit lines a gap
  (doubt 11). The blind fill printed lines 1a, 1b and the three Part IV rows
  and left lines 2 to 9 blank. Neither text settles it.
- **Case 14, seven Part IV rows.** The engine fills line 8a and the total
  ($1,600) and makes the rows a gap (doubt 12). The blind fill printed rows
  A to F and left line 8a blank.

## Second opinions

- **PolicyEngine-US** 2.154.4 (commit 8769cc75, 2026-11-28),
  `policyengine_us/variables/gov/states/ca` and `parameters/gov/states/ca`:
  it does not model the California Competes Tax Credit (no variable or
  parameter names it; its California credits are the dependent care, renter,
  earned income, young child and foster youth credits). Nothing to compare.
- No other reference implementation that the repository names models a
  California credit (IRS Direct File is federal only).

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (name, SSN, credit owner) | stated rule; owner choice is own reading (3) |
| Part I lines 1a to 2 | stated rule |
| Part II lines 3 to 7 | stated rule; line 4a rounding is decision 3531-1 |
| Line 8a | stated rule; the place in Schedule P is decision 3531-2 |
| Lines 8b, 8c, 9 | stated rule |
| Part III lines 10a, 10b | stated rule |
| Part IV columns (a) to (c) | stated rule; year of own credit is own reading (5) |
| Part IV columns (d), (e) and the total | own reading (decision 3531-3) |
| Line 5b | stated rule (blank for an individual) |
| No published example with numbers | — |
