# Form 7217 — open questions

Each item names the text, the default the engine applies, and whether it changes dollars. Two conflicts are decided in the code and logged in `docs/rule-decisions.md`: line 4's timing (row A184, `passThrough/partnerBasis.ts`) and line 5b's value (row A185, `lines.ts`).

## Doubts

1. **Line 8, "Is U.S. tax required to be paid on the gain?"** The instruction: "Check the box to indicate whether you were required to pay any U.S. tax on the gain entered on line 7" (`irs-7217-inst-2025::sec::line-8::b01`). The partner on Form 1040 is a U.S. citizen or resident, and the gain is a capital gain on this return (`irs-1065k1-inst-2025::sec::box-19-distributions::b02`). Default: Yes when line 7 is more than 0; both boxes blank when line 7 is 0 (the form: "If zero, enter -0- and go to line 9"). No dollars.
2. **Column (c)(ii), 732(f).** Section 732(f) stock needs "You are a corporation" (`irs-7217-inst-2025::sec::part-ii-allocation-of-basis-of::b02`). Default: never checked on Form 1040. No dollars.
3. **Cash on the K-1 that no Form 7217 names.** Box 19 code A gives one total for the year. Default: cash that no distribution fact holds on line 5a is a draw at year end, after every Form 7217 (26 CFR 1.731-1(a)(1)(ii), `cfr-26-2025::sec::s1.731-1::a-1-ii`). With a liquidating distribution, any basis left on the worksheet is a named gap. Dollars only when such cash came before a property distribution.
4. **Line 5a and the K-1.** Line 5a includes deemed distributions under section 752(b) (`irs-7217-inst-2025::sec::instructions-for-form-7217-12-2024-catalog-number-94871v::b02`); the worksheet takes them from item K1 (line 9a). Default: line 5a is the statement's amount, and the worksheet keeps its own lines 8a and 9a. The engine does not check that the two agree, except after a liquidation. No dollars on Form 7217.
5. **Line 3 and box 19 code C.** Line 3 should equal Part II line B column (b) (`irs-7217-inst-2025::sec::line-3::b01`). Default: line 3 is the total of column (b) from the statement, one source. The K-1's code C amount is not compared with it (code C leaves out marketable securities and section 737 property, `irs-1065k1-inst-2025::sec::computation-of-section-737-gain::b02`). No dollars.
6. **Rounding.** Each property's column (b) and (d) rounds to whole dollars, and a share in proportion uses `prorateDollars`, so column (e) adds exactly to line 10. The Alex example prints whole dollars. At most $1 on a row.
7. **Order of the copies.** One form for each date (`::who-must-file::b01`); the engine prints them in date order, across partnerships. No dollars.

## Gaps (unsupported, with a reason)

- **Section 751(b).** With line 2 Yes, lines 6 to 10 and column (e) are a gap: the calculation comes from the attached statement (`irs-7217-inst-2025::sec::line-2::b01`, Regulations section 1.751-1(b)(5)). The K-1 is a gap too.
- **Basis left after hot assets.** In a liquidation with only unrealized receivables and inventory, basis above their partnership basis is a capital loss (`irs-pub-541-2025::sec::partner-s-basis-for-distributed::b07`). Column (e) is a gap; line 10 keeps the form's arithmetic (line 9).
- **No proportion.** An increase shared by value with every value $0, or a decrease shared by basis with every basis $0: column (e) is a gap.
- **More than 30 properties.** Line A needs attached copies of Part II, which the engine does not print. Line B still totals every property.
- **The gain on line 7.** The gain goes on Form 8949 and Schedule D (`irs-1065k1-inst-2025::sec::box-19-distributions::b02`). Form 7217 shows it; the K-1's basis stage reports it as a gap (the worksheet's line 11b), so Schedule E and the income stay unsupported. It is never dropped and never counted twice.
- **Marketable securities with the property.** Form 7217 fills every line. The worksheet takes the securities' basis on line 8a, while box 19 code A gives their value, so the K-1 is a gap.
- **Section 737.** Line 9 adds a stated section 737 gain. A K-1 with box 19 code B stays a gap on the worksheet, so line 4 and the lines after it are a gap too; the gain's report on Form 4797 or Form 8949 is not modeled.

## Proposals for a discussion

- **A distribution gain as a Form 8949 row.** Line 7 (and the worksheet's line 11b) could become a Form 8949 row of its own, with the distribution date as the date sold and the holding period of the interest. That is a new source for Form 8949 and a change to how the K-1 path reports a gain, so it waits for a person. The same row would carry the capital loss of a liquidation with only hot assets, and the section 737 gain.
- **Income by date.** A K-1 with income for a short period would let line 4 count only the income up to the distribution (row A184). It needs a new answer on the holding.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (names, TINs, EIN, date) | stated rule |
| Lines 1, 2 | stated rule (the partnership's statement) |
| Line 3, Part II columns (a) to (d), line B (b) and (d) | stated rule |
| Line 4 | stated rule, with decision A184 on the timing |
| Lines 5a to 7, 9, 10 | published example with numbers (Example 1, Jordan, Steve, Emily, Jo, Chin Ho) |
| Line 5b | own reading (decision A185) |
| Line 8 | own reading (item 1) |
| Column (c) boxes | stated rule; (c)(ii) own reading (item 2) |
| Column (e), line B (e) | published example with numbers (Example 2 Alex, Eun, Armando, Chin Ho); the decrease by depreciation then by basis has no published example with both steps |
| Line A | unsupported for more than 30 properties; blank otherwise |
