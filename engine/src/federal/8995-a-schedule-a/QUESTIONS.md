# Schedule A (Form 8995-A): open questions

Schedule A reduces the QBI, W-2 wages and UBIA of a specified service trade or
business (SSTB) to the applicable percentage when taxable income is in the
phase-in range. Form 8995-A lines 2, 4 and 7 (or Schedule C (Form 8995-A)
column (a)) take lines 11, 12 and 13. The 2025 instructions have no example
with numbers; the unit tests use 26 CFR 1.199A-1(d)(4)(vi), Example 6.

## Two texts conflict

None. No item below has two official texts that point different ways.

## Should we do this now

1. **Decimal places of line 9.** The instructions give no rounding rule for
   "Divide line 7 by line 8" (irs-8995a-scha-face-2025::sec::face-part-i::b01).
   Done: five places, the scale Form 8995-A line 24 already uses. Line 10 is
   100% less line 9, so it is exact. Dollars: under $1 for each $100,000 of QBI.
2. **How lines 9 and 10 print.** The form prints "%" after line 10 only.
   Done: line 9 is a decimal ("0.78306"), line 10 a percentage ("21.694").
   Dollars: none.
3. **Rounding of lines 11 to 13.** The product is rounded with `roundDollars`,
   which snaps to cents first. In the fera scenario, column B is
   38,400 × 21.694% = 8,330.496: 8,330.50 at cents, so $8,331. Rounding the
   exact product gives $8,330. Not now: the cent snap is the engine's one
   money rule for every form (CLAUDE.md, "Whole-dollar rounding"); a change
   to it is its own pull request. Dollars: $1.
4. **Line 5 when no column applies.** Line 5 is 0 when Part I has no SSTB in
   the range, so the schedule leaves the return (`filesOnlyWithAmountOn`).
   The resolver cannot read taxable income, so it files the schedule by the
   same upper bound that Form 8995-A uses. Done; dollars: none.
5. **An unanswered specified-service question** does not file the schedule.
   The answer does. While it is open, Form 8995-A line 2 waits. Done; dollars:
   none.
6. **Part II (an SSTB that is a PTP).** A K-1's qualified PTP income is not
   modeled (`federal/passThrough/routing.ts`). Part II is blank with no
   qualified PTP income and a gap with some. Not now: PTP income is a K-1
   routing change outside this form. Dollars: yes, for a PTP owner.
7. **More than three SSTBs.** "Attach as many Schedules A as needed" (the
   form's header). Form 8995-A has three columns, and a fourth business goes
   on an attached statement (irs-8995a-inst-2025::sec::line-16::b01) that the
   engine does not fill. Done: Form 8995-A line 16 is a named gap with four or
   more Part I businesses (before, it was blank), so the deduction never
   prints without the fourth business. A second Schedule A copy is not made:
   it would feed a column that does not exist. Dollars: yes, rare.
8. **A loss of an SSTB carried from an earlier year** "isn't included on the
   Schedule A" (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b19).
   Line 2 is a gap, as on Form 8995-A. Not now: the carried loss needs its
   own Schedule C (Form 8995-A) row. Dollars: yes, rare.
9. **A loss on line 2.** The face asks for "QBI or (loss)" on line 2 and
   multiplies line 2 by line 10 on line 11 with no other rule
   (irs-8995a-scha-face-2025::sec::face-part-i::b01). Done: a loss is reduced
   like a gain (−$40,000 × 50% = −$20,000), so only the applicable percentage
   of the loss nets against other QBI. The blind fill and PolicyEngine read it
   the same way. Dollars: yes, for an SSTB with a loss in the range.

## Pattern change

None proposed.

## Second opinions

Compared with PolicyEngine-US 2.154.4 (commit 8769cc75, 2026-11-28),
`qbid_amount.py` and `parameters/gov/irs/deductions/qbi/`.

- **Thresholds and range, 2025.** $197,300 for single, head of household,
  married filing separately and qualifying surviving spouse; $394,600 for a
  joint return; a range of $50,000 ($100,000 joint). Same as the engine and
  the face (irs-8995a-scha-face-2025::sec::face-part-i::b01).
- **Lines 9 to 13.** PolicyEngine applies `1 − excess / length` to the SSTB's
  QBI, W-2 wages and UBIA, with no rounding of the ratio. The engine rounds
  line 9 to five places (doubt 1) and each line to the dollar; that is a
  form-line difference, not a formula difference.
- **A loss.** PolicyEngine multiplies an SSTB loss by the applicable
  percentage too (`eligible_sstb_qbi = sstb_qbi * applicable_rate`), as in
  doubt 9.
- **Part II (PTP).** PolicyEngine gives qualified PTP income 20% with no
  phase-in for an SSTB; the engine leaves Part II as a gap (doubt 6).
- No disagreement on a constant or a formula; no change.

## Confidence

| Field group | Confidence |
| --- | --- |
| Lines 1a, 1b (name, TIN) | stated rule |
| Line 2 (QBI) | stated rule (the Form 8995-A QBI) |
| Lines 3, 4 (W-2 wages, UBIA) | stated rule |
| Lines 5 to 8 | stated rule |
| Lines 9, 10 | published example with numbers (Example 6); places: own reading |
| Lines 11 to 13 | published example with numbers (Example 6) |
| Part II, lines 14 to 24 | unsupported (qualified PTP income is not modeled) |
| Header | stated rule |
