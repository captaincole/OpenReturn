# Form 8995-A-SCHEDULE-C — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8995-a-schedule-c`
- **Audit date:** 2026-12-02
- **Kept findings:** 5 Class 1 / 0 Class 2 / 1 Class 3 / 0 Class 4 (6 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8995-a-schedule-c-F1** (high confidence). Form 461 excess business loss hold bypassed on lines 3–6 and line 1, column (b).

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b16`: "Losses or deductions from a qualified trade or business that are suspended by other provisions of the Internal Revenue Code are not qualified losses or deductions and therefore, are not included in your QBI for the year."
- Text, `cfr-26-2025::sec::s1.199a-3::b-1-v`: "However, an excess business loss under section 461(l) is treated as a net operating loss carryover to the following taxable year and is taken into account for purposes of computing QBI in the subsequent taxable year in which it is deducted."
- Text, `irs-8995a-schc-face-2025::sec::face-page-1::b01`: "3 Total of the trades, businesses, or aggregations losses. Combine the negative amounts on lines 1, column (a), and 2 for all trades, businesses, or aggregations"
- Engine: qbiIn (bindings.ts:79-86) checks excessBusinessLossHold so column (a) returns unsupported or blank under a Form 461 multi-loser excess business loss, Part I gap, or waiting state. However, columnA() (bindings.ts:36-42) — called by lossNetting (column (b)) and lines 3 and 4 (feeding lines 5 and 6) — omits excessBusinessLossHold and calls qbiOf directly, which returns unreduced pre-Form-461 QBI whenever excessBusinessLossEffect is 'waiting' or unsupported (excessBusinessLoss.ts:112-123).
- Effect: A single taxpayer (2025 Form 461 limit $313,000) with Business A (-$200,000), Business B (-$200,000), and Business C (+$50,000) has a -$37,000 disallowed § 461(l) excess business loss on Form 461 line 16. Column (a) returns unsupported, but line 3 prints $400,000 (instead of unsupported or $363,000 allowed), line 6 QBI net loss carryforward prints $350,000 ($37,000 too high), and Business C column (b) prints $50,000.
- Who meets this: rare
- Code: `engine/src/federal/8995-a-schedule-c/bindings.ts:36`

**8995-a-schedule-c-F2** (high confidence). Schedule B aggregations ignored and unguarded on Schedule C (Form 8995-A).

- Text, `cfr-26-2025::sec::s1.199a-1::d-2-ii`: "the individual must combine the QBI, W-2 wages, and UBIA of qualified property of each trade or business within an aggregated trade or business prior to applying the netting and carryover rules described in paragraph (d)(2)(iii) of this section"
- Text, `irs-8995a-inst-2025::sec::line-4::b01`: "If none of your aggregations have a qualified business loss in the current year and you don't have a qualified business loss carryforward from prior years, enter the total amounts on the appropriate lines of Form 8995-A, Part II."
- Text, `irs-8995a-inst-2025::sec::schedule-c-form-8995-a-loss-netting-and::b01`: "Line 1, column (a). If you aggregated multiple trades or businesses into a single business on Schedule B (Form 8995-A), enter the aggregation group name, Aggregation 1, 2, 3, etc., instead of entering the business name along with the aggregated trade's or business's QBI."
- Engine: The engine accepts Schedule B aggregation facts (qbi_aggregation.<slug>) and Form 8995-A guards aggregated businesses with unsupported(AGGREGATION_GAP) (8995-a/bindings.ts:158), but neither resolve8995AScheduleCInfo nor 8995-a-schedule-c/bindings.ts checks qbiAggregations or isAggregated. Schedule C lists each member business separately, triggers on a member's loss even when the aggregation nets positive, and apportions losses across unaggregated businesses.
- Effect: Taxpayer aggregates Business 1 (+$100,000) and Business 2 (-$40,000) into Aggregation 1 (+$60,000 combined QBI) and owns unaggregated Business 3 (+$100,000). Schedule C should not file and Business 3 should keep $100,000 QBI; instead Schedule C files, apportions $20,000 of Business 2's loss to Business 3 (col (c) = $80,000, $20,000 too low), and passes $80,000 to Form 8995-A line 2 for Business 3 ($4,000 lower QBI component on line 3).
- Who meets this: common
- Code: `engine/src/federal/8995-a-schedule-c/bindings.ts:36`

**8995-a-schedule-c-F4** (high confidence). Pass-through and rental qbiGap flags ignored on Schedule C (Form 8995-A).

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b15`: "Your QBI includes qualified items of income, gain, deduction, and loss from your trades or businesses that are effectively connected with the conduct of a trade or business in the United States."
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b15`: "This includes, but isn't limited to, unreimbursed partnership expenses, business interest expense, deductible part of self-employment tax, self-employment health insurance deduction, and contributions to qualified retirement plans."
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b19`: "The amounts reported on your Schedule K-1 as "QBI/Qualified PTP Items Subject to Taxpayer-Specific Determinations" from a partnership, S corporation, estate, or trust aren't automatically includible in your QBI."
- Engine: Unlike Form 8995-A (8995-a/bindings.ts:156), Schedule A (8995-a-schedule-a/bindings.ts:55), and Schedule B (8995-a-schedule-b/bindings.ts:63), 8995-a-schedule-c/bindings.ts never checks business.qbiGap, and qbiBeforeExcessBusinessLoss (qbi/lines.ts:178-183) returns business.statementQbi for pass-throughs and rental + form4797Ordinary for rentals without checking business.qbiGap. Consequently, pass-throughs flagged with TRUST_QBI_GAP, CARRIED_PASSIVE_QBI_GAP, NO_QBI_GAP (statementQbi = 0), FOREIGN_BUSINESS_QBI, or S_CORPORATION_PLAN_QBI, and rentals flagged with Form 4797 SHARE_GAP, emit unguarded numeric values on Schedule C column (a) and flow into lines 3–6 and columns (b)–(c).
- Effect: Taxpayer has Business A (Schedule C loss -$30,000), Business B (partnership K-1 flagged FOREIGN_BUSINESS_QBI under Form 2555, statementQbi = $100,000), and Business C (Schedule C QBI +$100,000). Schedule C includes Business B as +$100,000 instead of excluding non-ECI or returning unsupported, apportioning only $15,000 instead of $30,000 of loss to Business C (col (c) = $85,000 vs $70,000, overstated by $15,000 on Schedule C and Form 8995-A line 2_c; without Business C, line 6 carryforward prints $0 instead of $30,000 or unsupported).
- Who meets this: common
- Code: `engine/src/federal/qbi/lines.ts:173`

**8995-a-schedule-c-F5** (high confidence). K-1 allowed prior-year basis loss (priorYearQbiLoss) neither triggers nor guards Schedule C (Form 8995-A).

- Text, `irs-8995a-inst-2025::sec::line-2::b01`: "This also includes the QBI portion of losses or deductions suspended from use in calculating taxable income in the year generated that are included in taxable income in the current year. See Determining your QBI, earlier, and QBI Loss Tracking Worksheet, later."
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b19`: "treated as a qualified net loss carryforward from a separate trade or business when calculating the current year's QBI deduction."
- Text, `cfr-26-2025::sec::s1.199a-3::b-1-iv-A`: "Previously disallowed losses or deductions allowed in the taxable year generally are taken into account for purposes of computing QBI to the extent the disallowed loss or deduction is otherwise allowed by section 199A."
- Engine: The engine ingests a K-1's allowed prior-year basis loss into business.priorYearQbiLoss (qbi/resolveInfo.ts:149-164), and Form 8995-A (8995-a/bindings.ts:157) and Schedule A (8995-a-schedule-a/bindings.ts:56) both guard (business.priorYearQbiLoss ?? 0) > 0 as unsupported. However, resolve8995AScheduleCInfo ignores business.priorYearQbiLoss, and when Schedule C files due to another business's current-year loss, 8995-a-schedule-c/bindings.ts lines 3, 5, 6, and columns (b)–(c) never check business.priorYearQbiLoss and silently compute numeric results with line 2 = $0.
- Effect: Taxpayer has Business A (Schedule C loss -$10,000), Business B (Schedule C QBI +$20,000), and Business C (K-1 current QBI $0 with priorYearQbiLoss = $40,000). Schedule C outputs line 3 = $10,000 (omitting $40,000), line 5 = $10,000 (instead of $20,000), Business B col (c) = $10,000 (instead of $0), and line 6 carryforward = $0 (instead of $30,000 or unsupported).
- Who meets this: rare
- Code: `engine/src/federal/8995-a-schedule-c/bindings.ts:107`

**8995-a-schedule-c-F7** (high confidence). Four or more trades or businesses dropped from Schedule C (Form 8995-A) without a second schedule or guard.

- Text, `irs-8995a-schc-face-2025::sec::face-page-1::b01`: "If you have more than three trades, businesses, or aggregations, complete and attach as many Schedules C as needed. See instructions."
- Engine: Schedule C prints only ROWS = ['a', 'b', 'c'] (bindings.ts:22, 74-105), generates no additional Schedule C, and emits no unsupported guard (unlike Form 8995-A line 16's FOUR_OR_MORE_GAP). Although columnA() includes the 4th+ business in lines 3–6 and the column (b) denominator, the 4th+ business's row is omitted from Schedule C; moreover, if the 4th+ business is an SSTB in the phase-in range, scheduleABusinesses (8995-a-schedule-a/lines.ts:105) slices Part I to 3 businesses, causing columnA() to return undefined and blanking Schedule C lines 3–6 and columns (b)–(c).
- Effect: Taxpayer with four non-SSTB businesses (-$30,000, +$60,000, +$60,000, +$60,000) gets Schedule C line 3 = $30,000, line 4 = $180,000, line 5 = $30,000, and rows A–C ($0, $50,000, $50,000), while Business 4's $60,000 QBI / $10,000 reduction / $50,000 adjusted QBI is missing from Schedule C with no guard (Form 8995-A line 16 guards the total with FOUR_OR_MORE_GAP). If Business 4 is an in-range SSTB, Schedule C lines 3–6 and columns (b)–(c) all stay blank.
- Who meets this: rare
- Code: `engine/src/federal/8995-a-schedule-c/bindings.ts:36`

## Class 3: a text is unclear, in error, or not in the library

**8995-a-schedule-c-F9** (high confidence). Cooperative patron reduction target disagrees between Form 8995-A instructions ('reduce your cooperative QBI') and IRC § 199A(b)(7) / 26 CFR § 1.199A-1(e)(7).

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01`: "Also, if you're a patron of an agricultural or horticultural cooperative, you must reduce your cooperative QBI by the lesser of:"
- Text, `usc-26-2025::sec::s199a::b-7`: "In the case of any qualified trade or business of a patron of a specified agricultural or horticultural cooperative, the amount determined under paragraph (2) with respect to such trade or business shall be reduced by the lesser of—"
- Text, `cfr-26-2025::sec::s1.199a-1::e-7`: "the amount of section 199A deduction determined under paragraph (c) or (d) of this section with respect to such trade or business must be reduced by the lesser of:"
- Engine: The engine follows IRC § 199A(b)(7), 26 CFR § 1.199A-1(e)(7), and Form 8995-A line 14: farm QBI enters Schedule C (Form 8995-A) unreduced (qbi/farms.ts:100-131), and the Schedule D patron reduction reduces Form 8995-A line 13 on line 14 (8995-a/bindings.ts:238-245), rather than literally reducing raw QBI as stated in instructions b01.
- Effect: On $100,000 of cooperative-allocable farm QBI with ample W-2 wages, following statute/regulations (as the engine does) leaves $100,000 on Schedule C and yields $20,000 − $9,000 = $11,000 on Form 8995-A line 15, whereas literally reducing raw QBI by $9,000 per instructions b01 would enter $91,000 on Schedule C and yield 20% × $91,000 = $18,200 ($7,200 higher deduction, plus altered proportional loss netting when paired with a loss business).
- Who meets this: rare
- Code: `engine/src/federal/qbi/farms.ts:104`
- Note from the check: Reclassified from Class 2 to Class 3: irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01 is a loose overview drafting misstatement ('reduce your cooperative QBI'), whereas Form 8995-A face (lines 13–15), Schedule D, IRC § 199A(b)(7), and 26 CFR § 1.199A-1(e)(7) all agree that the patron reduction reduces the § 199A(b)(2) QBI component rather than raw QBI entering Schedule C.

## Candidates the check rejected

- **8995-a-schedule-c-F3**: Schedule C must-file resolver ignores Form 4797 ordinary losses and attributable QBI deductions. Rejected: Exact duplicate of 8995-a-F2 (same resolve8995AScheduleCInfo bug at engine/src/federal/8995-a-schedule-c/resolveInfo.ts:28-48 testing only Schedule C/F netProfit < 0 and Schedule E netIncomeOrLoss < 0 while ignoring Form 4797 ordinary losses and attributable QBI deductions).
- **8995-a-schedule-c-F6**: Multiple Schedule C/F businesses leave Schedule C (Form 8995-A) silently blank instead of allocating SE tax per 26 CFR § 1.199A-3(b)(1)(vi). Rejected: Exact duplicate of 8995-F1 (same shared selfEmploymentDeduction bug in engine/src/federal/qbi/lines.ts:87 returning undefined for two or more Schedule C/F businesses or a spouse's business instead of allocating Schedule SE line 13 per 26 CFR § 1.199A-3(b)(1)(vi) or emitting an unsupported guard; also rejected as 8995-a-F8).
- **8995-a-schedule-c-F8**: Phase-in range width ($50,000/$100,000 vs $75,000/$150,000) disagrees between 2025 instructions/regulations and usc-26-2025. Rejected: Effective-date statutory library limit (Class 3, not Class 2) and exact duplicate of 8995-F4 (same $50,000/$100,000 vs. $75,000/$150,000 phase-in range in QBI_LIMITS at engine/src/federal/qbi/lines.ts:17-23 vs. undated P.L. 119-21 text in usc-26-2025::sec::s199a::d-3-A; also rejected as 8995-a-F6, 8995-a-F21, and 8995-a-F31).
- **8995-a-schedule-c-F10**: Form 8995-A Part I instruction item 3 erroneously asks whether any business had 'QBI' instead of a qualified business loss. Rejected: Exact duplicate of 8995-a-F32 (same IRS drafting error in irs-8995a-inst-2025::sec::part-i-trade-business-and-aggregation::b01 Question 3 asking whether any business 'had QBI' instead of a qualified business loss).
