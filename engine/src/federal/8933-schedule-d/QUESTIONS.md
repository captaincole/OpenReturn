# Schedule D (Form 8933) — open questions

See `../8933/QUESTIONS.md`. Decision A149 in `docs/rule-decisions.md`: line 9E is line 5 less line 9D(c).

1. **Column (c) by LIFO.** The form does not say how line 5 spreads over the three years. Line 5 points to "Regulations section 1.45Q-5(d)", and section 1.45Q-5(g)(2) spreads it "first to the prior taxable year, then to taxable year before that, and then up to a maximum of the third preceding year" (`cfr-26-2025::sec::s1.45q-5::g-2`). The engine follows it; Example 2 of (g)(6) is a unit test. Changes dollars.
2. **Columns (d) to (h) of line 9 and column (d) of line 8 are stated.** The split among owners and suppliers is pro rata "unless there is a sound engineering basis to do otherwise" (`irs-8933-inst-2025::sec::part-ii-2::b01`); the engine does not figure it. Changes dollars only through the stated amounts.
3. **One copy for each supplier.** "Complete a Part III for each supplier" (`irs-8933-schd-face-2025::sec::face-part-iii::b01`): each copy repeats Parts I and II. No dollars.
4. **Rows A to C are 2024, 2023 and 2022**, the 1st to 3rd previous tax years. No dollars.
5. **Line 8G on the taxpayer's own line 10.** "The supplier must add this amount to its Form 8933, Part III, line 10" (`face-part-iii::b03`). When the supplier's EIN is the taxpayer's own, the engine adds line 8G to the taxpayer's line 10 too. Changes dollars in that case.
6. **No schedule without a recapture event**: "Don't complete this schedule if a recapture event didn't occur" (`face-part-ii::b01`). No dollars.
7. **Column (f) when only part of a year is recaptured.** Column (f) is "Metric tons of carbon oxide for which the supplier elected to allow you to claim the carbon oxide sequestration credit" (`face-part-iii::b02`), with no rule for a year whose tons are only partly in column (d). The engine prints the stated tons (the fact says they are "the part of column (d)"). Example: the supplier elected 500 of a year's 4,000 tons, and 2,000 are recaptured. The full 500 gives column (h) 1,500; a pro rata 250 gives 1,750 and moves dollars from line 8E to line 8G. The engine does not check that column (f) is at most column (d); a larger stated amount makes column (h) negative. Changes dollars. (Blind fill doubt 5.)

| Field group | Confidence |
| --- | --- |
| Part I | stated rule |
| Part II lines 1 to 5, 7 | stated rule |
| Line 9 column (c), 9D | published example (Regulations 1.45Q-5(g)(6), Example 2) |
| Line 9E | own reading (decision A149) |
| Part III line 8 | stated rule; the example's totals |
