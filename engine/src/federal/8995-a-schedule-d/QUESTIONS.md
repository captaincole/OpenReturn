# Schedule D (Form 8995-A): open questions

Schedule D figures the patron reduction of a patron of a specified
agricultural or horticultural cooperative: the smaller of 9% of the QBI
allocable to the qualified payments and 50% of the W-2 wages allocable to
them. Form 8995-A line 14 takes line 6. The unit tests use the examples of
26 CFR 1.199A-7(g).

## Two texts conflict

None. No item below has two official texts that point different ways.

## Should we do this now

1. **A loss allocable to the qualified payments.** Line 3 is then below 0, and
   line 6 ("the smaller of line 3 or line 5") would be a negative "reduction"
   that raises Form 8995-A line 15. Neither the instructions
   (irs-8995a-inst-2025::sec::line-14::b01) nor 26 U.S.C. 199A(b)(7)
   (usc-26-2025::sec::s199a::b-7) say whether it can be negative. Not now: the
   texts are silent, so lines 3 and 5 print and line 6 is a gap. Dollars: yes,
   rare.
2. **Line 4 is "the portion of W-2 wages from Form 8995-A, line 4"**
   (::line-4-2::b01). The farmer states it; the engine does not cap it at
   Form 8995-A line 4, which is blank at low income when the farm's own W-2
   wage answer is not asked. Not now: a true portion changes no dollars.
3. **Who files.** Only a specified cooperative reports qualified payments
   (Form 1099-PATR box 7), so a farm with an amount there files Schedule D.
   A box 7 answer that is still open files nothing yet; the farm's QBI waits.
   Done.
4. **Which businesses can be patrons.** Only a farm (Schedule F) carries Form
   1099-PATR amounts in the engine. A K-1 that passes patron items through,
   or a Schedule C business that sells to a cooperative, has no fact; their
   Form 8995-A line 1 patron box stays a gap. Not now: it needs a patron answer
   on the business and K-1 facts, a change to two other fact kinds.
5. **Columns.** The columns are Form 8995-A's Part I businesses with
   qualified payments, in Part I order; an aggregation (Schedule B) is not a
   column yet. A fourth Part I business makes Form 8995-A line 16 a gap, so no
   patron is dropped. Done.
6. **Rounding line 3 before line 6.** Line 3 is "Multiply line 2 by 9%
   (0.09)" and line 6 is "the smaller of line 3 or line 5"
   (irs-8995a-schd-face-2025::sec::face-page-1::b01). Line 3 is rounded to the
   dollar (11,111 × 9% = 999.99 → $1,000) and line 6 compares the rounded
   lines, by the engine's one money rule. Done; dollars under $1.
7. **Form 8995-A line 38 (done 2026-11-28).** A specified cooperative can pass
   its section 199A(g) deduction through to the patron on Form 1099-PATR box 6
   (irs-1040sf-inst-2025::sec::form-7205-energy-efficient-commercial-buildings-deduc::b02).
   The farm fact now holds the box 6 amount (`cooperativeSection199AgDeduction`),
   asked when box 7 is above 0; line 38 is that amount, at most line 33 minus
   line 37 (irs-8995a-face-2025::sec::face-part-iv::b01), and line 39 waits
   while it is open. Box 6 is not asked of a farm with no box 7 amount: the
   deduction is allowed to "any eligible taxpayer who receives a qualified
   payment" (usc-26-2025::sec::s199a::g-2-A; cfr-26-2025::sec::s1.199a-8::d-2-i).
   Dollars: the box 6 amount.

## Pattern change

None proposed.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75, 2026-11-28) has no patron
  reduction: no variable or parameter names a cooperative, a patron or
  section 199A(g). Nothing to compare.

## Confidence

| Field group | Confidence |
| --- | --- |
| Lines 1a, 1b | stated rule |
| Lines 2, 4 (stated allocations) | stated rule |
| Lines 3, 5, 6 | published example with numbers (1.199A-7(g) Examples 1, 2, 3, 5) |
| Line 6 with a loss on line 2 | unsupported (the texts do not settle it) |
| Header | stated rule |
| Form 8995-A line 38 | stated rule (the form face) |
