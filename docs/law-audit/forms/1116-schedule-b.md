# Form 1116-SCHEDULE-B — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `1116-schedule-b`
- **Audit date:** 2026-12-03
- **Kept findings:** 4 Class 1 / 3 Class 2 / 0 Class 3 / 1 Class 4 (8 total)
- **Worked examples in the instructions:** 2

## Class 1: the texts agree and the engine does something else or less

**1116-schedule-b-F1** (high confidence). currentYearExcess adds Form 1116 Line 12 instead of subtracting it.

- Text, `irs-1116-schb-inst-2025::sec::who-must-file::b01`: "Excess limitation. If your foreign tax credit limitation (Form 1116, Part III, line 23) exceeds your current year foreign taxes available for credit (the sum of Form 1116, Part III, lines 9, 12, and 13), you have an excess limitation."
- Text, `irs-1116-schb-inst-2025::sec::who-must-file::b01`: "Excess foreign taxes. If your current year foreign taxes available for credit (the sum of Form 1116, Part III, lines 9, 12, and 13) exceed your foreign tax credit limitation (Form 1116, Part III, line 23), you have excess foreign taxes."
- Text, `irs-1116-inst-2025::sec::part-iii-figuring-the-credit::b01`: "You can carry back 1 year and then forward 10 years any foreign tax you paid or accrued to any foreign country or U.S. territory (reduced as described under Line 12, later) on income in a separate category that is more than the limitation."
- Text, `cfr-26-2025::sec::s1.904-2::c-1`: "Unused foreign tax does not include any amount for which a credit is disallowed, including foreign income taxes for which a credit is disallowed or reduced when the tax is paid, accrued, or deemed paid."
- Engine: Form 1116 stores Line 12 (boycottTaxesOf in engine/src/federal/1116/copies.ts:94-98, 159 for Schedule C (Form 5713) specific attribution) as a non-negative number and subtracts it on Line 14 (eleven - twelve + thirteen in engine/src/federal/1116/lines.ts:239). However, currentYearExcess in schedule.ts:39 computes roundDollars(line23 - (line9 + line12 + line13)), adding the positive line12 reduction to line9 instead of subtracting it.
- Effect: With $1,000 current-year foreign tax (Form 1116 Line 9), $300 boycott tax reduction (Line 12), $0 Line 13, $900 limitation (Line 23), and $500 prior-year carryover (Schedule B Line 3): true current-year creditable taxes are $700, yielding $200 excess limitation (Line 4 = -$200, Line 6 blank, Line 8 = $300). The engine computes 900 - (1000 + 300) = -400 (excess foreign taxes), leaving Line 4 blank, generating $400 on Line 6, and reporting $900 on Line 8 — overstating carryover to the following year by $600 (2 × Line 12).
- Who meets this: rare (taxpayers with a Form 5713 international boycott agreement using specific attribution alongside Schedule B (Form 1116), fully supported by existing engine inputs with no guard)
- Code: `engine/src/federal/1116-schedule-b/schedule.ts:39`
- Note from the check: Verified in schedule.ts:36-41, 1116/copies.ts:94-98,159, 1116/lines.ts:237-240, and 5713-schedule-c/family.ts:145-165: Form 1116 stores the Schedule C (Form 5713) specific-attribution boycott reduction on copy.line12 as a positive number and subtracts it on Line 14 (eleven - twelve + thirteen), whereas currentYearExcess computes roundDollars(line23 - (line9 + line12 + line13)), adding line12 instead of subtracting it and causing a 2 × line12 error on Schedule B Lines 4, 6, and 8.

**1116-schedule-b-F2** (high confidence). Schedule B omitted for current-year and single-amount carryovers.

- Text, `irs-1116-schb-inst-2025::sec::who-must-file::b01`: "With respect to each separate category of income, if you're filing Form 1116 that has a foreign tax carryover in the prior tax year, the current tax year, or both, you must file Schedule B for that separate category of income."
- Text, `irs-1116-inst-2025::sec::part-iii-figuring-the-credit::b01`: "Attach Schedule B (Form 1116) to your Form 1116 for each applicable separate category of income if you enter a carryover of foreign taxes from a prior tax year on Form 1116, line 10, or if you generated a foreign tax carryover in the current year."
- Text, `cfr-26-2025::sec::s1.904-2::f`: "Every taxpayer claiming the benefit of a carryback or carryover of the unused foreign tax to any taxable year for which he chooses to claim a credit under section 901 shall file with his return (or with his claim for refund, if appropriate) for that year as an attachment to his Form 1116"
- Engine: resolve1116ScheduleBInfo (resolveInfo.ts:76-92) files Schedule B only for Form 1116 categories that have a prior_year.foreign_tax_carryover_by_year_<category> fact recorded, unless decisions.scope.must_file_1116_schedule_b is explicitly true. Without that explicit decision, a filed Form 1116 category that generates a current-year carryover (excess foreign taxes in 2025) or claims a positive prior-year carryover via the single-amount fact prior_year.foreign_tax_carryover_<category> silently files no Schedule B and reports no unsupported gap.
- Effect: No change to current-year Form 1116 credit, but the required Schedule B is omitted: a taxpayer with $1,000 current-year foreign tax, $600 Form 1116 Line 23 limitation, and no prior-year per-year fact generates a $400 carryover that should appear on Schedule B Line 6 and Line 8 for 2026, yet no Schedule B is filed; similarly, a taxpayer with a $310 single-amount prior-year carryover claims $310 on Form 1116 Line 10 without attaching Schedule B.
- Who meets this: common (any taxpayer generating excess foreign taxes for the first time, or carrying a single-amount prior-year carryover fact)
- Code: `engine/src/federal/1116-schedule-b/resolveInfo.ts:76`
- Note from the check: Verified in resolveInfo.ts:72-93 and QUESTIONS.md item 1: absent explicit decisions.scope.must_file_1116_schedule_b = true, Schedule B files only for Form 1116 categories with a recorded prior_year.foreign_tax_carryover_by_year_<category> fact, silently omitting required Schedule B (with no gap or missingInput) for categories that generate current-year excess foreign taxes or claim a positive single-amount prior_year.foreign_tax_carryover_<category>.

**1116-schedule-b-F3** (high confidence). scheduleBCarryover swallows Schedule B gaps as undefined.

- Text, `irs-1116-schb-face-2025::sec::face-page-2::b01`: "Include the column (xiv) total on the current year Form 1116, Part III, line 10."
- Text, `irs-1116-schb-inst-2025::sec::line-3::b01`: "It is included on Form 1116, Part III, line 10 (and, if filing an amended return, combined with carrybacks into the current tax year) to determine the total amount of foreign taxes that are available for credit in the current tax year."
- Engine: When prior_year.foreign_tax_carryover_by_year_<category> is malformed (null) or produces a Schedule B gap (more than five other adjustments or a negative year on Line 3), scheduleBCarryover (carryover.ts:27-29) returns undefined instead of propagating unsupported(...). In engine/src/federal/1116/resolveInfo.ts:49-50, carryoverOf then falls back to prior_year.foreign_tax_carryover_<category>; if that single-amount fact is absent and passive foreign tax is within the $300/$600 limit, electionOpen (1116/resolveInfo.ts:84) evaluates (carryoverOf(inputs, 'passive') ?? 0) <= 0 as true, elects out of Form 1116, and omits both Form 1116 and Schedule B with no gap.
- Effect: A single taxpayer with $200 passive foreign tax on a 1099-DIV and a per-year carryover fact with $1,000 carryover and 6 other adjustments (no single-amount carryover fact): Schedule B's unsupported gap is swallowed as undefined, Form 1116 treats carryover as $0 for the exemption election and neither Form 1116 nor Schedule B files, claiming $200 on Schedule 3 Line 1 with no gap instead of flagging the $1,000 carryover. If Form 1116 files alongside a stale $0 single-amount fact, Form 1116 Line 10 silently uses $0 while Schedule B reports unsupported.
- Who meets this: rare (requires a malformed per-year carryover fact, more than five other adjustments, or a negative Line 3 year)
- Code: `engine/src/federal/1116-schedule-b/carryover.ts:27`
- Note from the check: Verified in carryover.ts:22-30 and 1116/resolveInfo.ts:49-50, 79-86: scheduleBCarryover returns undefined when prior_year.foreign_tax_carryover_by_year_<category> is malformed (null) or produces a Schedule B gap (TOO_MANY_ADJUSTMENTS or NEGATIVE_CARRYOVER). carryoverOf then falls back to the single-amount carryover fact or undefined; for passive filers within the $300/$600 limit without a single-amount carryover fact, electionOpen treats carryover as $0 and suppresses both Form 1116 and Schedule B with no gap, and when Form 1116 files alongside a stale single-amount fact, Line 10 silently uses that number while Schedule B reports unsupported.

**1116-schedule-b-F4** (high confidence). currentOf ignores Form 1116 boycottGap.

- Text, `irs-1116-schb-inst-2025::sec::who-must-file::b01`: "Excess limitation. If your foreign tax credit limitation (Form 1116, Part III, line 23) exceeds your current year foreign taxes available for credit (the sum of Form 1116, Part III, lines 9, 12, and 13), you have an excess limitation."
- Text, `irs-1116-inst-2025::sec::line-12-2::b04`: "In addition, you must reduce either the total taxes available for credit or the credit otherwise allowable by your foreign taxes resulting from boycott activities. If you can figure the taxes specifically attributable to boycott operations, enter the amount on line 12."
- Engine: When Form 5713 line 12 shows an international boycott agreement whose reduction is waiting for answers or has a gap, Form 1116 records info.foreignTax.boycottGap (1116/resolveInfo.ts:267-274) and checks it only on Part IV Lines 34-35 (1116/bindings.ts:85) and Schedule 3 Line 1 (1116/credit.ts:27); form1116Set leaves copy.line12 at 0 (1116/copies.ts:96, 159). currentOf in schedule.ts:49-54 reads form1116Set without checking info.foreignTax?.boycottGap, so Schedule B Lines 4-8 compute concrete dollar amounts assuming Form 1116 Line 12 is $0 instead of propagating unsupported(boycottGap).
- Effect: With $1,000 current-year foreign tax, $900 Form 1116 Line 23 limitation, $500 prior-year carryover, and an unresolved Form 5713 boycott agreement (whose specific-attribution reduction on Line 12 would be $300): instead of returning unsupported on Schedule B Lines 4-8, the engine treats Line 12 as $0, generates $100 on Line 6, uses $0 on Line 4, and reports $600 on Line 8 rather than $200 excess limitation (-$200 on Line 4, $300 on Line 8 — a $300 error on Line 8).
- Who meets this: rare (taxpayers with a Form 5713 boycott agreement whose Schedule A/B/C (Form 5713) answers are missing or produce a gap while filing Schedule B (Form 1116))
- Code: `engine/src/federal/1116-schedule-b/schedule.ts:49`
- Note from the check: Verified in schedule.ts:43-60, 1116/resolveInfo.ts:259-275, 1116/copies.ts:94-98,159,285-309, 1116/bindings.ts:82-89, and 1116/credit.ts:25-29: when Form 5713 line 12 reports an international boycott agreement whose reduction is waiting or gapped, Form 1116 records info.foreignTax.boycottGap (checked only on Part IV lines 34-35 and Schedule 3 line 1) while leaving copy.line12 at 0. currentOf reads form1116Set without checking info.foreignTax?.boycottGap, so Schedule B Lines 4-8 emit concrete amounts assuming Line 12 is $0 instead of propagating unsupported(boycottGap).

## Class 2: two texts disagree and the engine follows one

**1116-schedule-b-F5** (high confidence). Line 4 sign conflict (form face vs. instructions).

- Text, `irs-1116-schb-face-2025::sec::face-page-1::b02`: "4 Foreign tax carryover used in current tax year (enter as a negative number)"
- Text, `irs-1116-schb-face-2025::sec::face-page-1::b02`: "8 Foreign tax carryover to the following tax year. Combine lines 3 through 7."
- Text, `irs-1116-schb-inst-2025::sec::line-4-2::b01`: "Bob enters $80 on line 4, column (i); $60 on line 4, column (ii); $110 on line 4, column (iii); the $250 subtotal on line 4, column (vii); the $250 subtotal on line 4, column (viii); and the $250 total on line 4, column (xiv)."
- Engine: Follows the form face (and IRC § 904(c) / Reg. § 1.904-2(d)(1)), entering utilized carryovers on Line 4 as negative numbers (used.map(negative) at lines.ts:226) so combining Lines 3 through 7 on Line 8 subtracts utilized carryover from Line 3.
- Effect: In Bob's example (Line 3 = $80, $60, $130, total $270; excess limitation $250): entering negative numbers per the form face (-$80, -$60, -$110, total -$250) yields $20 on Line 8 column (xiv). Entering positive numbers per the instructions (+$80, +$60, +$110, total +$250) and combining Lines 3 through 7 on Line 8 yields $520 — $500 (2 × $250) higher. No change to current-year credit.
- Who meets this: common (every taxpayer using prior-year foreign tax carryover on Schedule B Line 4)
- Code: `engine/src/federal/1116-schedule-b/lines.ts:226`
- Note from the check: Verified in lines.ts:226 against irs-1116-schb-face-2025::sec::face-page-1::b02 and irs-1116-schb-inst-2025::sec::line-4-2::b01: the form face instructs entering Line 4 as a negative number so Line 8 ('Combine lines 3 through 7') subtracts utilized carryover, whereas the instructions treat Line 4 entries as positive in both the operative formula ('less • The sum of all amounts entered in all previous columns of line 4') and Bob's example ($80, $60, $110, $250) with no Line 8 subtraction rule. Engine follows the form face (matching IRC § 904(c)).

**1116-schedule-b-F6** (high confidence). Line 5 sign conflict (form face vs. instructions).

- Text, `irs-1116-schb-face-2025::sec::face-page-1::b02`: "5 Foreign tax carryover expired unused in current tax year (enter as a negative number)"
- Text, `irs-1116-schb-face-2025::sec::face-page-1::b02`: "8 Foreign tax carryover to the following tax year. Combine lines 3 through 7. -0-"
- Text, `irs-1116-schb-inst-2025::sec::line-5::b01`: "For the 10th preceding tax year (column (i)), combine lines 3 and 4 and enter the result on line 5, column (i)."
- Text, `usc-26-2025::sec::s904::c`: "in the first preceding taxable year and in any of the first 10 succeeding taxable years"
- Engine: Per decision 1116-schedule-b-1, follows the form face and IRC § 904(c) / Reg. § 1.904-2(b) by entering the expiring 10th-preceding-year remainder on Line 5 column (i) as a negative number (negative(expired) at lines.ts:229) so Line 8 column (i) combines to 0.
- Effect: If column (i) has Line 3 = $100 and Line 4 = -$60 ($40 expiring): entering -$40 per the form face makes Line 8 column (i) = $0. Following the instructions literally (combining $100 and -$60 to enter +$40 on Line 5) and combining Lines 3 through 7 makes Line 8 column (i) = +$80 ($80 higher; in scenario jesse with $450 expiring, Line 8 column (xiv) would be $6,483 instead of $5,583, $900 higher). No change to current-year credit.
- Who meets this: common among taxpayers with 10th-preceding-year foreign tax carryovers expiring unused
- Code: `engine/src/federal/1116-schedule-b/lines.ts:229`
- Note from the check: Verified in lines.ts:229, DECISIONS.md (1116-schedule-b-1), and QUESTIONS.md item 9 against irs-1116-schb-face-2025::sec::face-page-1::b02 and irs-1116-schb-inst-2025::sec::line-5::b01: instructions literally direct combining lines 3 and 4 and entering the (positive) result on line 5, column (i), conflicting with the form face ('enter as a negative number') and Line 8 ('Combine lines 3 through 7. -0-'). Engine follows the form face (matching IRC § 904(c)).

**1116-schedule-b-F7** (high confidence). Line 7 sign conflict (form face vs. instructions).

- Text, `irs-1116-schb-face-2025::sec::face-page-2::b01`: "7 Actual or estimated amount of line 6 to be carried back to prior tax year (enter as a negative number)"
- Text, `irs-1116-schb-face-2025::sec::face-page-2::b02`: "8 Foreign tax carryover to the following tax year. Combine lines 3 through 7."
- Text, `irs-1116-schb-inst-2025::sec::line-7::b01`: "Note. When this line 7 carryback amount is subtracted from line 6, the difference is the amount of the foreign tax carryover generated in the current tax year which will be carried forward to your subsequent tax year."
- Text, `irs-1116-schb-inst-2025::sec::line-2a::b02`: "Sam enters $20 on line 7 as the estimated amount of line 6 to be carried back to 2021. He enters $80 on line 8 as the carryover amount for following years."
- Engine: Follows the form face, entering a positive Line 7 carryback in column (xiii) as a negative number (negative(carriedBack) at lines.ts:235) so combining Lines 3 through 7 on Line 8 yields line 6 plus negative line 7.
- Effect: In Sam's example (Line 6 = $100, estimated carryback = $20): entering -$20 per the form face and combining Lines 3 through 7 on Line 8 yields $80. Entering +$20 per the instructions example while combining Lines 3 through 7 (or subtracting -$20 from $100 per the instructions Note) yields $120 on Line 8 column (xiii) — $40 (2 × $20) higher. No change to current-year credit.
- Who meets this: common among taxpayers carrying back current-year excess foreign taxes to the 1st preceding tax year
- Code: `engine/src/federal/1116-schedule-b/lines.ts:235`
- Note from the check: Verified in lines.ts:235 against irs-1116-schb-face-2025::sec::face-page-2::b01,b02 and irs-1116-schb-inst-2025::sec::line-7::b01,line-2a::b02: the form face requires entering Line 7 as a negative number so Line 8 ('Combine lines 3 through 7') adds Line 6 and Line 7, whereas the instructions enter positive '$20' in Sam's example and state in the Line 7 Note that Line 7 is 'subtracted from line 6' (mixing either text's Line 7 sign with the other's Line 8 rule overstates Line 8 by 2 × Line 7). Engine follows the form face.

## Class 4: a possible loophole

**1116-schedule-b-F8** (medium confidence). Unverified Line 7 carryback allows skipping mandatory carryback.

- Text, `usc-26-2025::sec::s904::c`: "shall be deemed taxes paid or accrued to foreign countries or possessions of the United States in the first preceding taxable year and in any of the first 10 succeeding taxable years, in that order and to the extent not deemed taxes paid or accrued in a prior taxable year"
- Text, `cfr-26-2025::sec::s1.904-2::b`: "any unused foreign tax paid or accrued in that year is carried first to the immediately preceding taxable year and then, as applicable, to each of the ten succeeding taxable years, in chronological order"
- Text, `cfr-26-2025::sec::s1.904-2::c-3-ii`: "Excess limitation for a taxable year absorbs unused foreign tax, regardless of whether the taxpayer chooses to claim a credit under section 901 for the year."
- Text, `irs-1116-schb-inst-2025::sec::line-7::b01`: "Note. In order to carry back amounts to the first preceding tax year, that first preceding tax year must be an excess limitation year (as defined earlier under Definitions)."
- Text, `irs-1116-schb-inst-2025::sec::lines-5-through-8::b01`: "Furthermore, you will generate a foreign tax carryover in the current tax year which can be carried back to the prior tax year and/or carried forward to future tax years"
- Engine: Line 7 accepts any taxpayer-stated non-negative foreign_tax_credit.carryback_to_2024_<category> up to Line 6 (lines.ts:223-224), rejecting a positive carryback only when carrybackWithNoRoom (lines.ts:154-161) finds a positive entry in prior.line1.years or prior.carriedBackFrom2024. Nothing checks 2024's actual excess limitation (including a 2024 deduction year under Reg. § 1.904-2(c)(3)(ii)), nor does carrybackWithNoRoom check prior.line3.years (if Line 2b/2c adds positive carryover while Line 1 was $0) or a 2024 year whose entire excess foreign tax was carried back to 2023 using an actual (non-estimated) carryback.
- Effect: If a taxpayer has $1,000 excess foreign taxes on Line 6 and had $500 excess limitation in 2024 (including if they deducted foreign taxes in 2024), IRC § 904(c) requires absorbing $500 in 2024 first and carrying only $500 forward on Line 8; stating carryback_to_2024 = 0 carries forward the full $1,000 on Line 8 ($500 overstatement for 2026-2035). Conversely, if 2024 had only $200 excess limitation (or $0 after a positive Line 2b adjustment or full actual carryback to 2023), stating $600 on Line 7 understates Line 8 carryforward by $400 (or $600).
- Who meets this: common (every taxpayer generating excess foreign taxes on Line 6 states carryback_to_2024 with no 2024 excess-limitation check)
- Code: `engine/src/federal/1116-schedule-b/lines.ts:154`
- Note from the check: Verified in lines.ts:154-161, 223-224 and facts/kinds/foreignTaxCarryover.ts:27-35, 139-148: Line 7 accepts any taxpayer-stated non-negative carryback_to_2024_<category> up to Line 6, guarding only when prior.line1.years has a positive entry or prior.carriedBackFrom2024 is true. Nothing verifies 2024's actual excess limitation (including a 2024 deduction year under Reg. § 1.904-2(c)(3)(ii)), letting a taxpayer state $0 to skip mandatory 1-year carryback under IRC § 904(c) or state a carryback exceeding 2024 room; carrybackWithNoRoom also inspects prior.line1.years instead of prior.line3.years (missing positive Line 2b/2c adjustments) and misses an actual (non-estimated) full carryback from 2024 to 2023.

## Candidates the check rejected

None.
