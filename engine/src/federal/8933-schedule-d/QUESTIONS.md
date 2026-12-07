# Schedule D (Form 8933) — open questions

See `../8933/QUESTIONS.md`.

## Two texts conflict

1. **A163: line 9E is line 5 less line 9D(c).** Decided by the author (`docs/rule-decisions.md`, `DECISION` comment in `../8933/recapture.ts`).

## Should we do this now

1. **Column (c) by LIFO.** Done. The form does not say how line 5 spreads over the three years. Line 5 points to "Regulations section 1.45Q-5(d)", and section 1.45Q-5(g)(2) spreads it "first to the prior taxable year, then to taxable year before that, and then up to a maximum of the third preceding year" (`cfr-26-2025::sec::s1.45q-5::g-2`). Example 2 of (g)(6) is a unit test.
2. **Columns (d) to (h) of line 9 and column (d) of line 8 are stated.** Not now: the split among owners and suppliers is pro rata "unless there is a sound engineering basis to do otherwise" (`irs-8933-inst-2025::sec::part-ii-2::b01`), so the operator's split is an answer, not arithmetic.
3. **One copy for each supplier.** Done. "Complete a Part III for each supplier" (`irs-8933-schd-face-2025::sec::face-part-iii::b01`): each copy repeats Parts I and II.
4. **Rows A to C are 2024, 2023 and 2022**, the 1st to 3rd previous tax years. Done.
5. **Line 8G on the taxpayer's own line 10.** Done. "The supplier must add this amount to its Form 8933, Part III, line 10" (`face-part-iii::b03`). When the supplier's EIN is the taxpayer's own, the engine adds line 8G to the taxpayer's line 10 too.
6. **No schedule without a recapture event**: "Don't complete this schedule if a recapture event didn't occur" (`face-part-ii::b01`). Done.
7. **Column (f) when only part of a year is recaptured.** Done (guarded). Under 26 CFR § 1.45Q-5(g)(4)(i), recapture among taxpayers who claimed section 45Q credits under a section 45Q(f)(3)(B) election must be allocated on a pro rata basis (`cfr-26-2025::sec::s1.45q-5::g-4-i`). The taxpayer states the pro rata column (f) tons; column (h) is floored at zero and any year with `electedTons > yourTons` or `electedTons < 0` emits an unsupported gap on Part III line 8 totals and Form 8933 line 10.
8. **More owners than the form has.** Done. Line 1 has four owner rows and line 9 five owner columns; more go on an attached schedule (`irs-8933-inst-2025::sec::instructions-for-schedules-a::b01`) that the engine does not write, so the column (i) totals of line 9 are named gaps. Line 10 does not depend on them.

## Pattern change

None.

| Field group             | Confidence                                               |
| ----------------------- | -------------------------------------------------------- |
| Part I                  | stated rule                                              |
| Part II lines 1 to 5, 7 | stated rule                                              |
| Line 9 column (c), 9D   | published example (Regulations 1.45Q-5(g)(6), Example 2) |
| Line 9E                 | own reading (decision A163)                              |
| Part III line 8         | stated rule; the example's totals                        |
