# Schedule A (Form 8995-A): open questions

Schedule A reduces the QBI, W-2 wages and UBIA of a specified service trade or
business (SSTB) to the applicable percentage when taxable income is in the
phase-in range. Form 8995-A lines 2, 4 and 7 (or Schedule C (Form 8995-A)
column (a)) take lines 11, 12 and 13. The 2025 instructions have no example
with numbers; the unit tests use 26 CFR 1.199A-1(d)(4)(vi), Example 6.

## Doubts

1. **Decimal places of line 9.** The instructions give no rounding rule for
   "Divide line 7 by line 8" (irs-8995a-scha-face-2025::sec::face-part-i::b01).
   Default: five places, the scale Form 8995-A line 24 already uses. Line 10 is
   100% less line 9, so it is exact. Dollars: under $1 for each $100,000 of QBI.
2. **How lines 9 and 10 print.** The form prints "%" after line 10 only.
   Default: line 9 is a decimal ("0.78306"), line 10 a percentage ("21.694").
   Dollars: none.
3. **Rounding of lines 11 to 13.** The product is rounded with `roundDollars`,
   which snaps to cents first. In the fera scenario, column B is
   38,400 × 21.694% = 8,330.496: 8,330.50 at cents, so $8,331. Rounding the
   exact product gives $8,330. Default: the engine's one money rule. Dollars: $1.
4. **Line 5 when no column applies.** Line 5 is 0 when Part I has no SSTB in
   the range, so the schedule leaves the return (`filesOnlyWithAmountOn`).
   The resolver cannot read taxable income, so it files the schedule by the
   same upper bound that Form 8995-A uses. Dollars: none.
5. **An unanswered specified-service question** does not file the schedule.
   The answer does. While it is open, Form 8995-A line 2 waits. Dollars: none.
6. **Part II (an SSTB that is a PTP).** A K-1's qualified PTP income is not
   modeled (`federal/passThrough/routing.ts`). Default: Part II is blank with no
   qualified PTP income and a gap with some. Dollars: yes, for a PTP owner.
7. **More than three SSTBs.** "Attach as many Schedules A as needed" (the
   form's header). Form 8995-A has three columns and no statement for a fourth
   business, so the fourth is in no column. Dollars: yes, rare.
8. **A loss of an SSTB carried from an earlier year** "isn't included on the
   Schedule A" (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b19).
   Default: line 2 is a gap, as on Form 8995-A. Dollars: yes, rare.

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
