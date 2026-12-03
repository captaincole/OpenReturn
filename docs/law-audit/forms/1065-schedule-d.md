# Form 1065-SCHEDULE-D — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `1065-schedule-d`
- **Audit date:** 2026-12-02
- **Kept findings:** 0 Class 1 / 6 Class 2 / 3 Class 3 / 0 Class 4 (9 total)
- **Worked examples in the instructions:** 7

## Class 2: two texts disagree and the engine follows one

**1065-schedule-d-F2** (high confidence). Applicable partnership interests held 3 years or less: 2025 instructions treat both gains and losses as short-term, contradicting IRC § 1061(a) and 26 CFR § 1.1061-4(b)(1).

- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b01`: "The long-term holding period for gains and losses with respect to applicable partnership interests is more than 3 years. If the holding period is 3 years or less, gains and losses with respect to applicable partnership interests are treated as short term."
- Text, `usc-26-2025::sec::s1061::a`: "net long-term capital gain with respect to such interests for such taxable year computed by applying paragraphs (3) and (4) of sections 1222 by substituting "3 years" for "1 year", shall be treated as short-term capital gain"
- Text, `cfr-26-2025::sec::s1.1061-4::b-1`: "If an Owner Taxpayer's One Year Gain Amount is zero or results in a loss, the Recharacterization Amount for the taxable year is zero and section 1061(a) does not apply."
- Engine: Does not track holding periods or applicable partnership interests; prints pre-aggregated shortTerm totals in Part I and longTerm totals in Part II as supplied.
- Effect: For a partnership whose only API disposition is a $10,000 loss on an applicable partnership interest held 2 years, following the 2025 instructions puts -$10,000 on line 7 (Part I short-term) and $0 on line 15, whereas IRC § 1061(a) and 26 CFR § 1.1061-4(b)(1) yield a $0 recharacterization amount so line 7 is $0 and line 15 (Part II long-term) is -$10,000.
- Who meets this: only with an input the engine lacks (engine accepts pre-classified short-term and long-term totals without holding-period or API inputs)
- Code: `engine/src/federal/1065-schedule-d/lines.ts:82`
- Note from the check: Verified in irs-1065-schd-inst-2025::sec::items-for-special-treatment::b01 vs usc-26-2025::sec::s1061::a and cfr-26-2025::sec::s1.1061-4::b-1: 2025 instructions treat both gains and losses on applicable partnership interests held 3 years or less as short-term, whereas IRC § 1061(a) and 26 CFR § 1.1061-4(b)(1) recharacterize only positive net long-term capital gain (a net loss yields $0 recharacterization and stays long-term). Engine takes pre-classified totals (lines.ts:82, 107).

**1065-schedule-d-F3** (high confidence). Wash sale exception for non-corporate traders: IRC § 1091(a) and instructions limit the exception to dealers while outdated 26 CFR § 1.1091-1(a) exempts any non-corporate trade or business.

- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b05`: "Any loss from a wash sale of stock or securities (including contracts or options to acquire or sell stock or securities) cannot be deducted unless the partnership is a dealer in stock or securities and the loss was sustained in a transaction made in the ordinary course of the"
- Text, `usc-26-2025::sec::s1091::a`: "no deduction shall be allowed under section 165 unless the taxpayer is a dealer in stock or securities and the loss is sustained in a transaction made in the ordinary course of such business."
- Text, `cfr-26-2025::sec::s1.1091-1::a`: "However, this prohibition does not apply (1) in the case of a taxpayer, not a corporation, if the sale or other disposition of stock or securities is made in connection with the taxpayer's trade or business, or (2) in the case of a corporation, a dealer in stock or securities"
- Engine: Does not evaluate wash sales or dealer versus trader status; reads pre-aggregated Form 8949 proceeds, basis, and column (g) adjustments from partnership_capital_gains facts.
- Effect: For a non-dealer securities-trading partnership (without a section 475(f) election) with a $5,000 wash sale loss, IRC § 1091(a) and the instructions disallow the $5,000 loss (+$5,000 column (g) adjustment, net $0 on Schedule D), whereas unamended 26 CFR § 1.1091-1(a)(1) would allow the -$5,000 capital loss on Schedule D.
- Who meets this: only with an input the engine lacks (engine accepts pre-aggregated Form 8949 totals without wash-sale or dealer/trader inputs)
- Code: `engine/src/federal/1065-schedule-d/lines.ts:40`
- Note from the check: Verified in irs-1065-schd-inst-2025::sec::items-for-special-treatment::b05-b06, usc-26-2025::sec::s1091::a, and cfr-26-2025::sec::s1.1091-1::a: IRC § 1091(a) and instructions limit the wash-sale exception to dealers in stock or securities, whereas outdated 26 CFR § 1.1091-1(a)(1) exempts any non-corporate trade or business (including non-dealer traders). Engine reads pre-aggregated totals (lines.ts:40).

**1065-schedule-d-F4** (high confidence). Section 751(a) hot-asset inventory rule: IRC § 751(a)(2) and instructions cover all inventory items while outdated 26 CFR § 1.751-1(a)(1) covers only substantially appreciated inventory.

- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b08`: "A sale or other disposition of an interest in a partnership owning unrealized receivables or inventory items may result in ordinary gain or loss."
- Text, `usc-26-2025::sec::s751::a`: "attributable to— (1) unrealized receivables of the partnership, or (2) inventory items of the partnership, shall be considered as an amount realized from the sale or exchange of property other than a capital asset."
- Text, `cfr-26-2025::sec::s1.751-1::a-1`: "To the extent that money or property received by a partner in exchange for all or part of his partnership interest is attributable to his share of the value of partnership unrealized receivables or substantially appreciated inventory items"
- Engine: Does not compute section 751 hot-asset recharacterization; reads pre-aggregated partnership_capital_gains totals and prints them as stated.
- Effect: If a partnership sells an interest in a lower-tier partnership holding inventory with $100,000 basis and $110,000 FMV (not >120% substantially appreciated), IRC § 751(a) and the instructions treat the $10,000 gain as ordinary income ($0 capital gain on Schedule D), whereas unamended 26 CFR § 1.751-1(a)(1) leaves the $10,000 as capital gain on Schedule D.
- Who meets this: only with an input the engine lacks (engine accepts pre-aggregated totals without lower-tier partnership inventory inputs)
- Code: `engine/src/federal/1065-schedule-d/resolveInfo.ts:33`
- Note from the check: Verified in irs-1065-schd-inst-2025::sec::items-for-special-treatment::b08, usc-26-2025::sec::s751::a, and cfr-26-2025::sec::s1.751-1::a-1 (and ::a-2): IRC § 751(a)(2) and instructions apply ordinary-income recharacterization to all inventory items, whereas outdated 26 CFR § 1.751-1(a)(1) restricts 'section 751 property' to unrealized receivables and substantially appreciated inventory items. Engine reads pre-aggregated totals (resolveInfo.ts:33).

**1065-schedule-d-F7** (high confidence). Column (h) and lines 7/15 round inputs before arithmetic.

- Text, `irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b01`: "If two or more amounts must be added to figure the amount to enter on a line, include cents when adding the amounts and round only the total."
- Text, `usc-26-2025::sec::s6102::c`: "The provisions of subsections (a) and (b) shall not be applicable to items which must be taken into account in making the computations necessary to determine the amount required to be shown on a form, but shall be applicable only to such final amount."
- Text, `cfr-26-2025::sec::s301.6102-1::c`: "They do not apply to items which must be taken into account in making the computations necessary to determine such amounts. For example, each item of receipt must be taken into account at its exact amount, including cents"
- Text, `irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b05`: "Figure gain or loss on each line. First, subtract cost or other basis (column (e)) from proceeds/sales price (column (d)). Then, combine the result with any adjustments in column (g). Enter the gain or loss in column (h)."
- Text, `irs-1065-schd-face-2025::sec::face-part-i::b02`: "7 Net short-term capital gain or (loss). Combine lines 1a through 6 in column (h)."
- Engine: totalsRow (lines.ts:42-46) rounds proceeds, cost, and adjustments to whole dollars before computing gainOrLoss = proceeds - cost + (adjustments ?? 0), and partILines/partIILines (lines.ts:90-98, 116-125) sum the already-rounded line amounts for lines 7 and 15, following the form face's printed-column arithmetic per DECISION 1065-schedule-d-2 rather than IRC 6102(c) and instructions b01.
- Effect: For a totals row with proceeds $100.50 and cost $50.40, exact gain is $50.10 (rounds to $50), whereas the engine computes $101 - $50 = $51 (+$1 on column (h) and line 7 or 15). Across multiple lines, three short-term lines of $10.40 each sum to $31.20 (rounds to $31), whereas the engine sums rounded lines $10 + $10 + $10 = $30 (-$1 on line 7; up to $3 across Part I or $4 across Part II).
- Who meets this: common
- Code: `engine/src/federal/1065-schedule-d/lines.ts:46`
- Note from the check: Verified in lines.ts:42-48, 82-127, DECISIONS.md (1065-schedule-d-2), and QUESTIONS.md item 2: totalsRow rounds columns (d), (e), and (g) before computing column (h) and lines 7/15 sum already-rounded line values, following the printed form-face column/line arithmetic (face-part-i::b01-b02) rather than combining exact cent amounts and rounding only the total per instructions rounding-off-to-whole-dollars::b01, IRC § 6102(c), and 26 CFR § 301.6102-1(c) (difference up to $1/row or $3-$4/part).

**1065-schedule-d-F8** (high confidence). Column (h) formula drops column-(h)-only Form 2439 and NAV gains.

- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b23`: "Report the partnership's share of long-term gains from Form 2439, Notice to Shareholder of Undistributed Long-Term Capital Gains, on Form 8949, Part II (with box F checked). Enter "From Form 2439" in column (a). Enter the gain in column (h). Leave all other columns blank."
- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b24`: "(NAV) method with respect to shares in a NAV money market fund on Form 8949, Part I, with box C or box 1 checked. Enter the name of each fund followed by "(NAV)" in column (a). Enter the net gain or loss in column (h). Leave all other columns blank."
- Text, `irs-8949-face-2025::sec::face-part-ii::b02`: "2 Totals. Add the amounts in columns (d), (e), (g), and (h) (subtract negative amounts). Enter each total here and include on your Schedule D, line 8b (if Box D or Box J above is checked), line 9 (if Box E or Box K above is checked), or line 10 (if Box F or Box L above is checked)"
- Text, `irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b05`: "Figure gain or loss on each line. First, subtract cost or other basis (column (e)) from proceeds/sales price (column (d)). Then, combine the result with any adjustments in column (g). Enter the gain or loss in column (h)."
- Engine: totalsRow (lines.ts:40-48) always derives column (h) as proceeds - cost + (adjustments ?? 0) from PartnershipSalesTotals (engine/src/facts/kinds/partnershipCapitalGains.ts:24-31), which has no gainOrLoss input field; following Schedule D's d - e + g rule drops any column-(h)-only Form 8949 line 2 total from Form 2439 (line 10) or NAV money market fund shares (line 3).
- Effect: A partnership with $5,000 of undistributed long-term capital gain from Form 2439 on Form 8949 Part II Box F (columns (d), (e), and (g) blank; column (h) = $5,000) gets $0 on Schedule D line 10 column (h) and line 15 ($5,000 too low) when Form 8949's columns (d), (e), and (g) are entered as 0. Similarly, a $1,000 NAV method short-term gain on Form 8949 Part I Box C gets $0 on line 3 column (h) and line 7 ($1,000 too low).
- Who meets this: rare
- Code: `engine/src/federal/1065-schedule-d/lines.ts:46`
- Note from the check: Verified in lines.ts:40-48 and facts/kinds/partnershipCapitalGains.ts:24-31: Schedule D instructions (items-for-special-treatment::b23-b24) and Form 8949 line 2 (irs-8949-face-2025::sec::face-part-ii::b02) direct column-(h)-only entries (blank columns d/e/g) for Form 2439 gains (Box F -> line 10) and NAV money market fund gains/losses (Box C/I -> line 3), conflicting with Schedule D face and rounding-off-to-whole-dollars::b05's unconditional d - e + g formula; the engine follows d - e + g with no gainOrLoss field on PartnershipSalesTotals, dropping column-(h)-only Form 2439 and NAV totals to $0.

**1065-schedule-d-F9** (high confidence). Instructions omit partner allocation from section 1045 statement.

- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b14`: "Attach a statement to Form 1065 that (a) identifies the replacement QSB stock, (b) shows the computation of the adjustment to the partnership's basis in the replacement stock for the amount of any postponed gain under section 1045, and (c) shows the dates on which the replacement stock"
- Text, `cfr-26-2025::sec::s1.1045-1::b-3-ii-C`: "setting forth the computation of the adjustment, the replacement QSB stock to which the adjustment has been made, the date(s) on which such QSB stock was acquired by the partnership, and the amount of the adjustment that is allocated to each partner."
- Engine: The engine follows neither text because it takes only pre-aggregated partnership capital gains totals (resolveInfo.ts:33) and does not prepare Form 1065 attached statements or section 1045 rollover elections.
- Effect: no dollars (omits a required partner-level basis adjustment disclosure on the Form 1065 attached statement; e.g., for a 50/50 two-partner partnership deferring $20,000 of QSB gain, 26 CFR 1.1045-1(b)(3)(ii)(C) requires stating $10,000 allocated to each partner)
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/1065-schedule-d/resolveInfo.ts:33`
- Note from the check: Verified in irs-1065-schd-inst-2025::sec::items-for-special-treatment::b14 vs cfr-26-2025::sec::s1.1045-1::b-3-ii-C: instructions enumerate three required items for the Form 1065 § 1045 rollover statement and omit the fourth required item ('the amount of the adjustment that is allocated to each partner'). Engine takes pre-aggregated totals and does not prepare Form 1065 attached statements.

## Class 3: a text is unclear, in error, or not in the library

**1065-schedule-d-F5** (high confidence). Partnership incorporation rules under Rev. Rul. 84-111 are not held in the law library.

- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b04`: "Transfer of partnership assets and liabilities to a newly formed corporation in exchange for all of its stock. See Rev. Rul. 84-111, 1984-2 C.B. 88."
- Engine: Does not model partnership incorporations or asset transfers to corporations; reads only pre-aggregated partnership_capital_gains totals.
- Effect: no dollars (Rev. Rul. 84-111 is an IRS revenue ruling absent from the USC/CFR library, so its transaction-form rules cannot be verified against the library)
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/1065-schedule-d/resolveInfo.ts:33`
- Note from the check: Verified library limit: irs-1065-schd-inst-2025::sec::items-for-special-treatment::b04 cites Rev. Rul. 84-111, 1984-2 C.B. 88 for partnership-to-corporation transfers, which is absent from the USC/CFR library.

**1065-schedule-d-F6** (high confidence). Trader in securities three-part qualification test is judicial precedent not codified in the IRC or 26 CFR.

- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b09`: "To be engaged in business as a trader in securities: • The partnership must seek to profit from daily market movements in the prices of securities and not from dividends, interest, or capital appreciation; • The partnership's trading activity must be substantial; and • The partnership must carry on"
- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b10`: "The frequency and dollar amount of the partnership's trades during the year. • The extent to which the partners pursue the activity to produce income for a livelihood. • The amount of time devoted to the activity."
- Engine: Does not evaluate trading activity or classify a partnership as a trader versus investor; reads only pre-aggregated partnership_capital_gains totals.
- Effect: no dollars on Schedule D itself unless combined with a section 475(f) mark-to-market election (moving gains and losses to Form 4797 Part II) or trading-expense classification on Form 1065; the judicial test is absent from the USC/CFR library
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/1065-schedule-d/resolveInfo.ts:33`
- Note from the check: Verified via corpus search: the three-part qualification test and facts-and-circumstances criteria for a trader in securities in irs-1065-schd-inst-2025::sec::items-for-special-treatment::b09-b10 derive from judicial precedent and are not codified in the IRC or 26 CFR.

**1065-schedule-d-F10** (high confidence). Instructions misprint 'box 1' instead of 'box I' for NAV funds.

- Text, `irs-1065-schd-inst-2025::sec::items-for-special-treatment::b24`: "(NAV) method with respect to shares in a NAV money market fund on Form 8949, Part I, with box C or box 1 checked."
- Text, `irs-1065-schd-face-2025::sec::face-part-i::b01`: "3 Totals for all transactions reported on Form(s) 8949 with Box C or Box I checked"
- Text, `irs-8949-inst-2025::sec::part-ii::b13`: "enter the name of the fund followed by "(NAV)" in column (a) on Part I with box C or box I checked."
- Engine: partILines (lines.ts:86) and bindings.ts:92 map shortTerm.boxCOrI to Schedule D line 3 (Box C or Box I); the engine does not prepare Form 8949 and has no 'box 1'.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/1065-schedule-d/lines.ts:86`
- Note from the check: Verified official-text error in irs-1065-schd-inst-2025::sec::items-for-special-treatment::b24: instructions misprint 'box C or box 1' instead of 'box C or box I' (Form 8949 Part I has no box 1); engine maps shortTerm.boxCOrI to line 3 (lines.ts:86, bindings.ts:92) with no dollar impact.

## Candidates the check rejected

- **1065-schedule-d-F1**: Self-created patents, inventions, and designs: IRC § 1221(a)(3) and instructions exclude them from capital assets while outdated 26 CFR § 1.1221-1(c)(1) does not. Rejected: Exact duplicate of already-kept schedule-d-F10 (Class 2): identical conflict between IRC § 1221(a)(3) (and 2025 Schedule D instructions) and outdated 26 CFR § 1.1221-1(c)(1) on self-created patents, inventions, and designs; neither form models asset-level capital-asset classification.
- **1065-schedule-d-F11**: Repealed sections 1400F and 1400B missing from law library. Rejected: Exact duplicate of already-kept schedule-d-F25 (Class 3): identical library limit for repealed-with-savings-clause former IRC §§ 1400B (DC Zone assets) and 1400F (qualified community assets) absent from the 2025 U.S. Code library; neither form models either exclusion.
