# Schedule D (Form 8995-A): open questions

Schedule D figures the patron reduction of a patron of a specified
agricultural or horticultural cooperative: the smaller of 9% of the QBI
allocable to the qualified payments and 50% of the W-2 wages allocable to
them. Form 8995-A line 14 takes line 6. The unit tests use the examples of
26 CFR 1.199A-7(g).

## Doubts

1. **A loss allocable to the qualified payments.** Line 3 is then below 0, and
   line 6 ("the smaller of line 3 or line 5") would be a negative "reduction"
   that raises Form 8995-A line 15. Neither the instructions
   (irs-8995a-inst-2025::sec::line-14::b01) nor 26 U.S.C. 199A(b)(7)
   (usc-26-2025::sec::s199a::b-7) say whether it can be negative. Default:
   lines 3 and 5 print, and line 6 is a gap. Dollars: yes, rare.
2. **Line 4 is "the portion of W-2 wages from Form 8995-A, line 4"**
   (::line-4-2::b01). The farmer states it; the engine does not cap it at
   Form 8995-A line 4, which is blank at low income when the farm's own W-2
   wage answer is not asked. Dollars: none when the answer is a true portion.
3. **Who files.** Only a specified cooperative reports qualified payments
   (Form 1099-PATR box 7), so a farm with an amount there files Schedule D.
   A box 7 answer that is still open files nothing yet; the farm's QBI waits.
   Dollars: none.
4. **Which businesses can be patrons.** Only a farm (Schedule F) carries Form
   1099-PATR amounts in the engine. A K-1 that passes patron items through,
   or a Schedule C business that sells to a cooperative, has no fact; their
   Form 8995-A line 1 patron box stays a gap. Dollars: yes, for such owners.
5. **Columns.** The columns are Form 8995-A's Part I businesses with
   qualified payments, in Part I order; an aggregation (Schedule B) is not a
   column yet. Dollars: none.
6. **Rounding line 3 before line 6.** Line 3 is "Multiply line 2 by 9%
   (0.09)" and line 6 is "the smaller of line 3 or line 5"
   (irs-8995a-schd-face-2025::sec::face-page-1::b01). Default: line 3 is
   rounded to the dollar (11,111 × 9% = 999.99 → $1,000) and line 6 compares
   the rounded lines, by the engine's one money rule. The blind fill did the
   same. Dollars: under $1.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75, 2026-11-28) has no patron
  reduction: no variable or parameter names a cooperative, a patron or
  section 199A(g). Nothing to compare.

## Proposals for a discussion

- **Form 8995-A line 38.** A specified cooperative can pass its section
  199A(g) deduction through to the patron (Form 1099-PATR box 6; 26 CFR
  1.199A-7(g)(1)(v)). Line 38 stays unsupported, so a patron with a box 6
  amount gets a deduction that is too small. Proposal: one more farm answer,
  the box 6 amount, and a rule for line 38 ("Don't enter more than line 33
  minus line 37").

## Confidence

| Field group | Confidence |
| --- | --- |
| Lines 1a, 1b | stated rule |
| Lines 2, 4 (stated allocations) | stated rule |
| Lines 3, 5, 6 | published example with numbers (1.199A-7(g) Examples 1, 2, 3, 5) |
| Line 6 with a loss on line 2 | unsupported (the texts do not settle it) |
| Header | stated rule |
