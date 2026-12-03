# Schedule D-CA (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-d-ca`
- **Audit date:** 2026-12-01
- **Kept findings:** 6 Class 1 / 0 Class 2 / 1 Class 3 / 0 Class 4 (7 total)
- **Worked examples in the instructions:** 4

## Class 1: the texts agree and the engine does something else or less

**schedule-d-ca-F1** (high confidence). Line 2 omits Schedule K-1 capital gains and losses without a guard and keeps a stale comment.

- Text, `ca-540-sched-d-face-2025::sec::face-page-4::b01`: "2 Net gain or (loss) shown on California Schedule(s) K-1 (100S, 541, 565, and 568)"
- Text, `ca-540-sched-d-inst-2025::sec::line-2-net-gain-or-loss-shown-on-california-schedule-s-k-1-100s-541-565-and-568::b01`: "Combine gain(s) and loss(es) from all California Schedule(s) K-1 (100S, 541, 565, and 568), Share of Income, Deductions, Credits, etc."
- Text, `ca-540-sched-d-inst-2025::sec::line-2-net-gain-or-loss-shown-on-california-schedule-s-k-1-100s-541-565-and-568::b01`: "Enter the net loss on line 2, column (d), or the net gain on line 2, column (e)."
- Engine: Hardcodes 3.line.2.loss and 3.line.2.gain to () => undefined and omits line 2 from lines 4 and 5, with a stale comment claiming the engine has no K-1 fact and federal Schedule D lines 5 and 12 are unsupported. In fact, engine/src/facts/kinds/scheduleK1.ts models Schedule K-1 facts and engine/src/federal/schedule-d/bindings.ts:432-435 carries K-1 short-term and long-term capital gains/losses to federal Schedule D lines 5 and 12 and Form 1040 line 7a (copied to Schedule D (540) line 10). Unlike schedule-d-540nr/sources.ts:22-23, 69-70, Schedule D (540) does not guard K-1 capital items with unsupported(...).
- Effect: A taxpayer with a $10,000 Schedule K-1 long-term capital gain and a stock sale with a $1,000 basis difference ($5,000 federal gain, $4,000 California gain): line 10 (Form 1040 line 7a) is $15,000 while line 2 is blank and line 11 is $4,000 instead of $14,000, so line 12a enters $11,000 instead of $1,000, understating California AGI by $10,000.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-d-ca/bindings.ts:169`
- Note from the check: Verified at bindings.ts:165-170 and lines.ts:184 vs facts/kinds/scheduleK1.ts and federal/schedule-d/bindings.ts:432-435: line 2 is hardcoded blank with a stale comment despite K-1 capital gains/losses flowing to federal Schedule D lines 5/12 and line 10 with no guard (unlike schedule-d-540nr/sources.ts:22-23,69-70).

**schedule-d-ca-F2** (high confidence). Line 10 enters $0 instead of Form 1040 line 7a for standalone Form 8814 child capital gains and swallows upstream unsupported gaps.

- Text, `ca-540-sched-d-face-2025::sec::face-page-4::b01`: "10 Enter the gain or (loss) from federal Form 1040 or 1040-SR, line 7a."
- Engine: federalCapitalGain reads form["form-1040.line.7a"] only when mustFile["schedule-d"]?.value === true or capitalGainDistributionsNoScheduleD !== undefined, returning 0 otherwise. When federal Schedule D does not file and the parent has no personal 1099-DIV box 2a but reports a child's capital gain distributions via Form 8814 line 10 (engine/src/federal/1040/form8814Lines.ts:78-82), Form 1040 line 7a holds the Form 8814 line 10 amount (or unsupported(...) when Form 8814 has a gap), yet federalCapitalGain returns 0. Even when capitalGainDistributionsNoScheduleD is defined, numberOrBlank converts an unsupported Form 1040 line 7a into blank rather than propagating unsupported.
- Effect: A parent with no federal Schedule D, no personal 1099-DIV box 2a, a $2,000 California capital loss carryover from 2024 (triggering Schedule D (540)), and $1,500 on Form 8814 line 10 (so Form 1040 line 7a is $1,500): line 10 enters $0 instead of $1,500, and line 12a enters $2,000 instead of $3,500, understating the Schedule CA line 7a column B subtraction by $1,500.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-ca/bindings.ts:108`
- Note from the check: Verified at bindings.ts:108-116 vs federal/1040/income.ts:249-257 and federal/1040/form8814Lines.ts:78-82: federalCapitalGain returns 0 for standalone Form 8814 line 10 child capital gain distributions when federal Schedule D does not file and personal 1099-DIV box 2a is absent, and numberOrBlank converts an unsupported Form 1040 line 7a into blank rather than propagating unsupported.

**schedule-d-ca-F3** (high confidence). Schedule D (540) fails to trigger filing for Form 8997 Qualified Opportunity Fund deferrals and inclusions.

- Text, `ca-540-sched-d-face-2025::sec::face-page-1::b01`: "Do not complete this schedule if all of your California gains (losses) are the same as your federal gains (losses)."
- Text, `ca-540-sched-d-inst-2025::sec::purpose::b01`: "Use California Schedule D (540), California Capital Gain or Loss Adjustment, only if there is a difference between your California and federal capital gains and losses."
- Text, `ca-540-sched-d-inst-2025::sec::line-1::b05`: "• Qualified Opportunity Zone Funds – California does not conform to the deferral and exclusion of capital gains reinvested or invested in qualified opportunity zone funds under IRC Sections 1400Z-1 and 1400Z-2. Enter the entire gain amount in column (e)."
- Text, `ca-540-sched-d-inst-2025::sec::line-1::b05`: "If, for California purposes, gains from investment in qualified opportunity zone property had been included in income during previous taxable years, do not include the gain in the current year income."
- Text, `ca-rtc-2025::sec::s18036::e`: "(e) The provisions of Section 1016(a)(38) of the Internal Revenue Code, relating to basis adjustments for capital gains invested in opportunity zones, shall not apply."
- Engine: scheduleDCaMustFile checks only four California differences (carryover, trade California basis, installment sale California amounts, and Schedule D-1 section 1231 gain) and never inspects qof_investment.* facts (Form 8997), even though reportableSalesFallbacks (engine/src/resolverInputs.ts:192) and resolve8997Info (engine/src/federal/8997/resolveInfo.ts:38-43) carry QOF code Z deferrals and code Y inclusions into federal Schedule D lines 3 and 10 and Form 1040 line 7a. When a QOF deferral or inclusion is the only California-vs-federal capital gain difference, Schedule D (540) resolves to mustFile = false (and Schedule CA line 7a becomes unsupported and drops to $0 in Schedule CA line 10 totals).
- Effect: A California resident who realizes a $50,000 stock gain and defers all $50,000 into a QOF in 2025 (Form 1040 line 7a = $0) with no other basis or carryover differences: Schedule D (540) does not file instead of reporting $50,000 on line 11 and a $50,000 addition on line 12b (and Schedule CA line 10 omits the $50,000 addition), understating California AGI by $50,000. Conversely, a $50,000 federal code Y inclusion of gain previously taxed by California misses the $50,000 line 12a subtraction.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-ca/mustFile.ts:99`
- Note from the check: Verified at mustFile.ts:99-134 vs resolverInputs.ts:192,197-206, federal/8997/resolveInfo.ts:38-43, and federal/schedule-d/bindings.ts:59-65,86-87,111-116: scheduleDCaMustFile never inspects qof_investment.* facts, so QOF code Z deferrals and code Y inclusions fail to trigger Schedule D (540) despite CA nonconformity (R&TC § 18036(e)), leaving Schedule CA line 7a unsupported and dropped as $0 in Schedule CA line 10.

**schedule-d-ca-F4** (high confidence). Line 1, line 3, and totals silently omit Form 6781, Form 8824, Form 8621, and Form 8814 capital amounts present on line 10 with no guard.

- Text, `ca-540-sched-d-inst-2025::sec::line-1::b01`: "Box (a) – Description of property. Describe the asset you sold or exchanged."
- Text, `ca-540-sched-d-face-2025::sec::face-page-4::b01`: "4 Total 2025 gains from all sources. Add column (e) amounts of line 1, line 2, and line 3"
- Text, `ca-540-sched-d-face-2025::sec::face-page-4::b02`: "12 a If line 10 is more than line 11, enter the difference here and on Schedule CA (540), Part I, Section A, line 7a, column B."
- Engine: capitalFiguresWith and scheduleDCaFigures include only 1099-B/1099-DA trades, FTB 3805E rows, Schedule D-1 net section 1231 gain, and 1099-DIV box 2a. Unlike schedule-d-540nr/sources.ts:26-49, Schedule D (540) neither carries nor guards with unsupported(...) four other modeled federal sources that flow into federal Schedule D and Form 1040 line 7a (line 10): Form 6781 section 1256 gains/losses (lines 4 and 11), Form 8824 like-kind exchange gains/losses (lines 4 and 11), Form 8621 QEF net capital gain (line 11), and Form 8814 line 10 child capital gain distributions (line 13).
- Effect: A taxpayer with a $10,000 Form 6781 section 1256 gain (or $10,000 Form 8824 gain, Form 8621 QEF gain, or Form 8814 line 10 child capital gain distribution on federal Schedule D) who also files Schedule D (540) due to a $1,000 stock basis difference ($5,000 federal gain, $4,000 California gain): line 10 is $15,000 while line 11 is $4,000, so line 12a enters $11,000 instead of $1,000, silently subtracting $10,000 from California AGI on Schedule CA line 7a column B.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-ca/resolveInfo.ts:70`
- Note from the check: Verified at resolveInfo.ts:70-90 and lines.ts:185-205 vs federal/schedule-d/bindings.ts:270-287,327-355,469-474 and schedule-d-540nr/sources.ts:26-45: Schedule D (540) neither includes nor guards modeled Form 6781, Form 8824, Form 8621, or Form 8814 line 10 capital amounts carried into line 10 (and schedule-ca/childIncome.ts:53 guards only Schedule CA line 8z, not Schedule D (540) or Schedule CA line 7a).

**schedule-d-ca-F5** (high confidence). Line 1 and line 3 drop foreign-currency rateGap and waitsForRate, silently treating unconverted trades and dividends as $0.

- Text, `ca-540-sched-d-face-2025::sec::face-page-1::b01`: "(b) Sales price (c) Cost or other basis"
- Text, `ca-540-sched-d-face-2025::sec::face-page-1::b01`: "If (c) is more than (b), subtract (b) from (c)"
- Text, `ca-540-sched-d-face-2025::sec::face-page-1::b01`: "If (b) is more than (c), subtract (c) from (b)"
- Text, `ca-540-sched-d-face-2025::sec::face-page-4::b01`: "3 Capital gain distributions (federal Form 1099-DIV, box 2a)"
- Engine: When a trade or 1099-DIV fact in a foreign currency cannot be converted, incomeInDollars (engine/src/incomeInDollars.ts:230-234) strips numeric amounts (leaving trade.proceeds, trade.costBasis, and dividend.box2a undefined) while partitionTrades sets boxed.rateGap or boxed.waitsForRate. salesWithBases (mustFile.ts:47-63) drops boxed.rateGap and boxed.waitsForRate, and line1Row (lines.ts:115-127) sets waits only on basis === undefined. When the trade has a stated california_basis (which also triggers scheduleDCaMustFile because californiaBasis !== undefined while federalBasis is undefined), salesPrice is undefined, loss and gain both evaluate to undefined, waits is false, and gap is undefined, so lines 4-12b compute treating the sale as $0 gain/loss with no guard. Similarly, capitalFiguresWith (resolveInfo.ts:76) calls sumInvestmentBox without checking waitsForExchangeRate or exchangeRateGap on 1099-DIV facts, silently treating an unconverted foreign-currency box 2a as $0.
- Effect: A taxpayer with a foreign-currency stock sale in an unsupported currency (or missing settlement date) whose proceeds were €20,000 and whose stated california_basis is $10,000 triggers Schedule D (540): line 1 prints blank sales price, $10,000 basis, blank gain/loss, and line 11 computes $0 with no unsupported gap instead of guarding or waiting. Likewise, an unconverted foreign-currency 1099-DIV with box 2a capital gain distributions prints blank on line 3 and contributes $0 to line 4 instead of guarding or waiting.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-ca/mustFile.ts:47`
- Note from the check: Verified at mustFile.ts:47-63, lines.ts:115-127, and resolveInfo.ts:76 vs incomeInDollars.ts:230-234 and federal/8949/partitionTrades.ts:66-73: salesWithBases drops boxed.rateGap and boxed.waitsForRate while line1Row waits only when basis is undefined (silently yielding $0 when california_basis or reported_basis is stated), and sumInvestmentBox ignores exchangeRateGap/waitsForExchangeRate on 1099-DIV box 2a.

**schedule-d-ca-F7** (high confidence). Stale comment in filingInfo.ts claims lines 12a and 12b are always a gap when Form 4797 feeds federal Schedule D line 11.

- Text, `ca-540-sched-d-face-2025::sec::face-page-4::b02`: "12 a If line 10 is more than line 11, enter the difference here and on Schedule CA (540), Part I, Section A, line 7a, column B."
- Text, `ca-540-sched-d-face-2025::sec::face-page-4::b02`: "b If line 10 is less than line 11, enter the difference here and on Schedule CA (540), Part I, Section A, line 7a, column C."
- Engine: Comment at filingInfo.ts:11 states 'MANUAL EDIT: lines 12a and 12b are a gap while federal Schedule D line 11 holds a Form 4797 gain.' That gap no longer exists on a Form 540 return: resolveScheduleD1Info computes californiaSection1231Gain (carried onto Schedule D (540) line 1), and bindings.ts:128-153 computes lines 12a and 12b normally whenever Schedule D-1 figures California's section 1231 gain without a gap.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/state/ca/schedule-d-ca/filingInfo.ts:11`
- Note from the check: Verified stale comment at filingInfo.ts:11 vs schedule-d-1/resolveInfo.ts:226-244 and bindings.ts:128-153: on Form 540 returns, resolveScheduleD1Info computes californiaSection1231Gain and lines 12a/12b compute normally whenever Schedule D-1 has no gap.

## Class 3: a text is unclear, in error, or not in the library

**schedule-d-ca-F8** (medium confidence). Installment sale election-out instructions omit extensions allowed by IRC § 453(d)(2) and 26 CFR Part 15a is absent from the corpus.

- Text, `ca-540-sched-d-inst-2025::sec::installment-sales::b01`: "You may elect not to use the installment sale method for California by reporting the entire gain on Schedule D (540) (or Schedule D-1, Sales of Business Property, for business assets) in the year of the sale and filing your return on or before the due date."
- Text, `ca-rtc-2025::sec::s17551::a`: "(a) Subchapter E of Chapter 1 of Subtitle A of the Internal Revenue Code, relating to accounting periods and methods of accounting, shall apply, except as otherwise provided."
- Text, `usc-26-2025::sec::s453::d`: "an election under paragraph (1) with respect to a disposition may be made only on or before the due date prescribed by law (including extensions) for filing the taxpayer's return of the tax imposed by this chapter for the taxable year in which the disposition occurs."
- Engine: The engine does not track return filing dates, filing extensions, or a separate California election-out flag for installment sales; an elected-out sale is omitted from installment_sale.* facts (engine/src/facts/kinds/installmentSale.ts:11) and reported as a regular sale without checking due-date timeliness. Temporary regulations on electing out (26 CFR § 15a.453-1(d)) are outside the library's 26 CFR Parts 1 and 301 coverage.
- Effect: For a taxpayer who sells a capital asset at a $100,000 gain with $20,000 received in 2025 and elects out on an extended return filed in October 2026: reading 'due date' to include extensions per IRC § 453(d)(2) recognizes $100,000 in 2025, whereas reading it as the unextended due date disallows the election out and defers $80,000 under the installment method.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/facts/kinds/installmentSale.ts:11`
- Note from the check: Verified in ca-540-sched-d-inst-2025::sec::installment-sales::b01 ('on or before the due date') vs R&TC § 17551(a) / IRC § 453(d)(2) ('including extensions'), and confirmed library limit in docs/law-findings.md:218 (Temp. Reg. 26 CFR § 15a.453-1(d) in Part 15a is absent from the corpus). Engine does not track return filing dates or extensions (facts/kinds/installmentSale.ts:11).

## Candidates the check rejected

- **schedule-d-ca-F6**: California Capital Loss Carryover Worksheet to 2026 is not computed or output. Rejected: The 8-line California Capital Loss Carryover Worksheet computes a next-year (2026) carryover solely for taxpayer recordkeeping, corresponds to no field on 2025 Schedule D (540) or Form 540, and has zero dollar impact on the 2025 return (consistent with federal Schedule D, where 2025-to-2026 capital loss carryover worksheets are out of scope for 2025 return bindings).
