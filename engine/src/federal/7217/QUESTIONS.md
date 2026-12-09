# Form 7217 — open questions

Each item names the text, what the engine does, and whether it changes dollars. The two conflicts are decided in the code and logged in `docs/rule-decisions.md` (rows passThrough-1 and 7217-1).

## Two texts conflict

1. **Line 4's timing (row passThrough-1, `passThrough/partnerBasis.ts`).** The line asks for the basis "immediately before the distribution" (`irs-7217-inst-2025::sec::line-4::b01`); the Partner's Basis Worksheet it points to adds the whole year's income before it subtracts distributions (`irs-1065k1-inst-2025::sec::line-7::b01`, `::line-8a::b01`). Decided: line 4 is the worksheet's line 7, one basis for Form 7217 and the loss limit. Dollars: yes when the property's basis is limited (`furyk`: $36,000, not about $31,200). The statute (732(a)(2)) is silent on the timing.
2. **Line 5b's value (row 7217-1, `lines.ts`; revised 2026-11-28 after a review).** The line says "Enter the fair market value of the marketable securities" and sends the amount to K-1 box 19 code A (`irs-7217-inst-2025::sec::line-5b::b01`); code A is the value "reduced (but not below zero) by the reduction amount in section 731(c)(3)(B)" (`irs-1065k1-inst-2025::sec::box-19-distributions::b01`), as in Pub. 541 (`irs-pub-541-2025::sec::partner-s-gain-or-loss::b02`). Decided: the value less the reduction (the stated `section731cReduction` of each security); column (d) keeps the full value. Line 7 is the "Gain recognized", which the full value would overstate. Dollars: securities worth $10,000 with a $2,000 reduction, no cash and $5,000 of basis give line 5b $8,000 and line 7 $3,000, not $10,000 and $5,000. The statute, 731(c)(3)(B) (`usc-26-2025::sec::s731::c-3-B`), agrees, so there is no law finding.

## Should we do this now

1. **Line 8, "Is U.S. tax required to be paid on the gain?" (done).** The instruction: "Check the box to indicate whether you were required to pay any U.S. tax on the gain entered on line 7" (`irs-7217-inst-2025::sec::line-8::b01`). The partner on Form 1040 is a U.S. citizen or resident, and the gain is a capital gain on this return (`irs-1065k1-inst-2025::sec::box-19-distributions::b02`). Yes when line 7 is more than 0; both boxes blank when line 7 is 0 (the form: "If zero, enter -0- and go to line 9"). No dollars.
2. **Column (c)(ii), 732(f) (done).** Section 732(f) stock needs "You are a corporation" (`irs-7217-inst-2025::sec::part-ii-allocation-of-basis-of::b02`). Never checked on Form 1040. No dollars.
3. **Cash on the K-1 that no Form 7217 names (done).** Box 19 code A gives one total for the year. Cash that no distribution fact holds on line 5a is a draw at year end, after every Form 7217 (26 CFR 1.731-1(a)(1)(ii), `cfr-26-2025::sec::s1.731-1::a-1-ii`), unless a distribution fact states it as paid before its date and not as a draw (`moneyBefore`, law audit 7217-F2): that money comes off line 4. With a liquidating distribution, any basis left on the worksheet is a named gap. Dollars only when such cash came before a property distribution.
4. **Line 5a and the K-1 (done).** Line 5a includes deemed distributions under section 752(b) (`irs-7217-inst-2025::sec::instructions-for-form-7217-12-2024-catalog-number-94871v::b02`); the worksheet takes them from item K1 (line 9a). Line 5a is the statement's amount, and the worksheet keeps its own lines 8a and 9a. The engine does not check that the two agree, except after a liquidation. No dollars on Form 7217.
5. **Line 3 and box 19 code C (done).** Line 3 should equal Part II line B column (b) (`irs-7217-inst-2025::sec::line-3::b01`). Line 3 is the total of column (b) from the statement, one source. The K-1's code C amount is not compared with it (code C leaves out marketable securities and section 737 property, `irs-1065k1-inst-2025::sec::computation-of-section-737-gain::b02`). No dollars.
6. **Rounding (done).** Each property's column (b) and (d) rounds to whole dollars, and a share in proportion uses `prorateDollars`, so column (e) adds exactly to line 10. At most $1 on a row.
7. **Order of the copies (done).** One form for each date (`::who-must-file::b01`); the engine prints them in date order, across partnerships. No dollars.
8. **Section 751(b) (not now).** With line 2 Yes, lines 6 to 10 and column (e) are a gap: the calculation comes from the attached statement (`irs-7217-inst-2025::sec::line-2::b01`, Regulations section 1.751-1(b)(5)), which the engine does not make. The K-1 is a gap too, and so is every later date of the same partnership from line 4 on: its basis is the one the exchange left (law audit 7217-F1).
9. **Basis left after hot assets (not now).** In a liquidation with only unrealized receivables and inventory, basis above their partnership basis is a capital loss (`irs-pub-541-2025::sec::partner-s-basis-for-distributed::b07`). Column (e) is a gap; line 10 keeps the form's arithmetic (line 9). The loss needs a Form 8949 row (see Pattern change).
10. **No proportion (not now).** An increase shared by value with every value $0, or a decrease shared by basis with every basis $0: column (e) is a gap. No text says how to share it.
11. **More than 30 properties (not now).** Line A needs attached copies of Part II only, and the copies mechanism repeats the whole form with Part I, so it does not fit. Line A is a named gap; line B still totals every property.
12. **The gain on line 7 (not now).** The gain goes on Form 8949 and Schedule D (`irs-1065k1-inst-2025::sec::box-19-distributions::b02`). Form 7217 shows it; the K-1's basis stage reports it as a gap (the worksheet's line 11b), so Schedule E and the income stay unsupported. It is never dropped and never counted twice: a gain on line 7 (or on money stated before a date) makes the K-1 a gap even when the year-end worksheet's line 11b is 0 (law audit 7217-F3). A Form 8949 row is a pattern change.
13. **Marketable securities with the property (not now).** Form 7217 fills every line. The worksheet takes the securities' basis on line 8a, while box 19 code A gives their reduced value, so the K-1 is a gap.
14. **Section 737 (not now).** Line 9 adds a stated section 737 gain. A K-1 with box 19 code B stays a gap on the worksheet, so line 4 and the lines after it are a gap too; the gain's report on Form 4797 or Form 8949 is not modeled.

## Pattern change

### Proposals for a discussion

- **A distribution gain as a Form 8949 row.** Before: line 7 (and the worksheet's line 11b) shows the gain, and the K-1 is a named gap. After: the gain becomes a Form 8949 row of its own, with the distribution date as the date sold and the holding period of the interest; the same row would carry the capital loss of a liquidation with only hot assets, and the section 737 gain.
- **Income by date.** Before: line 4 counts the whole year's income for every distribution (row passThrough-1). After: a new answer on the holding gives the income up to each distribution date, and line 4 counts only that income.

## Second opinions

- Blind fill (2026-11-28): a preparer filled 13 cases from the blank form, the instructions and Pub. 541. Every Part I line and line B matches the engine, with no blank-against-0 differences. One dollar difference, case 8 column (e): the engine $2,222 inventory and $1,778 receivables, the blind fill $2,400 and $1,600. The inventory (basis $3,000, value $2,500) has $500 of depreciation, and the decrease rules apply to "any basis decrease required in rule (1) or rule (2)" (`irs-pub-541-2025::sec::partner-s-basis-for-distributed::b04`): "first to items with unrealized depreciation to the extent of the unrealized depreciation", then "among all the items in proportion to their respective assigned basis amounts (as decreased in (1))" (`::b05`). The blind fill skipped the first step, so the engine stands; a unit test now holds the case.
- PolicyEngine-US 2.154.4 (commit 8769cc75bc): does not model Form 7217. It has no partnership distribution, no partner's outside basis and no section 732 allocation; its partnership income is an input. Nothing to compare.
- IRS Direct File (commit e365f9f): its fact dictionary (backend/src/main/resources/tax) has no partnership, Schedule K-1 or Form 7217 module. Nothing to compare.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (names, TINs, EIN, date) | stated rule |
| Lines 1, 2 | stated rule (the partnership's statement) |
| Line 3, Part II columns (a) to (d), line B (b) and (d) | stated rule |
| Line 4 | stated rule, with decision passThrough-1 on the timing |
| Lines 5a to 7, 9, 10 | published example with numbers (Example 1, Jordan, Steve, Emily, Jo, Chin Ho) |
| Line 5b | decision 7217-1 (the reduced value), the statute agrees |
| Line 8 | own reading (item 1) |
| Column (c) boxes | stated rule; (c)(ii) own reading (item 2) |
| Column (e), line B (e) | published example with numbers (Example 2 Alex, Eun, Armando, Chin Ho); the decrease by depreciation then by basis has no published example with both steps |
| Line A | unsupported for more than 30 properties; blank otherwise |
