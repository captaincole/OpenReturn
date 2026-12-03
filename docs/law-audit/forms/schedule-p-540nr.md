# Schedule P-540NR (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-p-540nr`
- **Audit date:** 2026-12-02
- **Kept findings:** 7 Class 1 / 0 Class 2 / 8 Class 3 / 0 Class 4 (15 total)
- **Worked examples in the instructions:** 1

## Class 1: the texts agree and the engine does something else or less

**schedule-p-540nr-F1** (high confidence). Nonresident military servicemember pay is not subtracted from federal AGI or guarded in Part I.

- Text, `ca-540nr-sched-p-inst-2025::sec::part-i-alternative-minimum-taxable-income::b01`: "If you are a military servicemember domiciled outside of California, subtract your military pay from your federal AGI."
- Text, `ca-540nr-sched-p-inst-2025::sec::military-personnel::b01`: "Servicemembers domiciled outside of California, and their spouses/RDPs, may exclude the servicemember's military compensation from gross income when computing the tax rate on nonmilitary income."
- Text, `ca-rtc-2025::sec::s17140.5::d`: "(C) "Alternative minimum taxable income" for purposes of computing tax imposed under subparagraph (B) of paragraph (3) of subdivision (b) of Section 17062."
- Engine: Although the engine accepts California residency facts with domicileState and militaryStationState (engine/src/facts/kinds/caResidency.ts:46-48), Part I line 2 multiplies raw Form 540NR line 13 federal AGI by 2.5% without subtracting non-California-domiciled military pay or returning unsupported, and Part I line 15 reads Form 540NR line 19 where Schedule CA (540NR) line 1a column B is static-unsupported and treated as $0 in totals.
- Effect: For a single military servicemember domiciled in Texas (stationed in California) with $80,000 military pay and $40,000 nonmilitary income ($120,000 federal AGI) who itemizes with $15,000 medical expenses (Schedule A line 4 = $6,000), Part I line 2 enters 2.5% × $120,000 = $3,000 instead of 2.5% × $40,000 = $1,000—overstating Part I line 2 and Part II line 34a by $2,000—and Part I line 15 fails to exclude the $80,000 military pay, inflating Total AMTI (line 21), the California AMT rate (line 42), and California TMT (line 43).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-p/bindings.ts:165`
- Note from the check: Distinct Schedule P (540NR) Part I lines 2 and 15 violation under R&TC § 17140.5(d)(1)(C); related to schedule-ca-540nr-F42 (Schedule CA Part III line 29).

**schedule-p-540nr-F4** (high confidence). Part I, line 7 and FTB 3526 gap unconditionally skip non-itemizers without checking or guarding federal Schedule E investment interest.

- Text, `ca-540nr-sched-p-inst-2025::sec::line-7-investment-interest-expense-adjustment::b02`: "If you did not itemize deductions and had investment interest expense, do not enter an adjustment. However, if you reported investment interest expense on federal Schedule E, follow the instructions above for completing form FTB 3526."
- Engine: ftb3526Gap (engine/src/state/ca/schedule-p-540nr/partII.ts:97-98) returns undefined whenever itemizes(form, info) === false (bypassing gapFor(info, "form-3526")), and 0.line.7_investment_interest_adjustment (engine/src/state/ca/schedule-p/bindings.ts:201-202) returns undefined whenever itemizesForCalifornia !== true, without checking or guarding investment interest reported on federal Schedule E (the engine accepts royalty properties with interest expenses in engine/src/facts/kinds/rental.ts:33-34, 55).
- Effect: A non-itemizing nonresident who files Schedule P (540NR) (e.g., due to an ISO exercise) and reports Schedule E royalty investment interest with a $4,000 difference between regular and AMT FTB 3526 line 8 gets blank ($0) on Part I line 7 instead of a $4,000 adjustment or an unsupported gap, misstating Total AMTI by $4,000 and Total TMT by $280 (7% × $4,000) before California proration.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-p-540nr/partII.ts:98`
- Note from the check: Verified in schedule-p-540nr/partII.ts:97-98 (ftb3526Gap) and schedule-p/bindings.ts:201-202: non-itemizers are unconditionally skipped without checking or guarding federal Schedule E investment interest.

**schedule-p-540nr-F5** (high confidence). Unsupported same-year ISO sale on Part I, line 10 and Part II, line 29d is silently treated as $0 by lines 14, 29, 45, and Form 540NR lines 71 and 74.

- Text, `ca-540nr-sched-p-inst-2025::sec::line-10-incentive-stock-options-and-california-qualified-stock-options::b01`: "• The fair market value (FMV) of the stock acquired through the exercise of the option (determined without regard to any lapse restriction) when your rights in the stock first become transferable, or when these rights are no longer subject to a substantial risk of forfeiture, over"
- Text, `ca-540nr-sched-p-inst-2025::sec::line-10-incentive-stock-options-and-california-qualified-stock-options::b01`: "Increase your AMT basis of any stock acquired through the exercise of an ISO by the amount of the AMT adjustment. If you acquired stock by exercising an ISO and you disposed of that stock in the same year, the tax treatment under regular tax and AMT is the same (no adjustment is required)."
- Engine: When Form 3921 is on file and isoSharesHeldAtYearEnd === false, 0.line.10_iso_cqso (schedule-p/bindings.ts:214-215) and 1.line.29d_iso_cqso (schedule-p-540nr/partII.ts:118) return unsupported(ISO_SOLD_IN_YEAR_UNSUPPORTED). However, 0.line.14_total_adjustments_preferences (schedule-p/bindings.ts:241-255) and 1.line.29_adjustments_preferences_total (partII.ts:130-131) call sumOrBlank, which silently discards unsupported values as $0 (and isoPartWaits at partII.ts:126-127 is false when line 10 is unsupported). Consequently, Part I lines 14, 19, 21, Part II lines 22–24, 29–30, 40–43, 45, Part III line 25, and Form 540NR lines 71 and 74 compute numeric tax totals treating the unsupported ISO adjustment as $0.
- Effect: A single part-year resident with $150,000 CA-source wages (standard deduction $5,706) who exercises ISOs on Form 3921 with a $200,000 total spread and sells half the shares in 2025 (isoSharesHeldAtYearEnd = false, leaving $100,000 of held-share ISO AMT spread) gets unsupported on line 10, yet line 14 computes $5,706 (treating line 10 as $0), AMTI = $150,000 instead of $250,000, TMT = $4,008 instead of $11,008, and Form 540NR line 71 silently prints $0 AMT instead of ~$1,000+ or unsupported, understating Form 540NR line 74 total tax.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-p/bindings.ts:241`
- Note from the check: Shares Part I line 14 bug with schedule-p-F5 and adds a distinct Schedule P (540NR) Part II bug in partII.ts:118-137 where unsupported line 29d (ISO_SOLD_IN_YEAR_UNSUPPORTED) is dropped as $0 by line 29 (sumOrBlank) and isoPartWaits, cascading to Form 540NR lines 71 and 74.

**schedule-p-540nr-F6** (high confidence). Part I, line 19 returns blank whenever an itemizer has zero Part I adjustments, blanking out Schedule P (540NR) and Form 540NR line 74 total tax.

- Text, `ca-540nr-sched-p-face-2025::sec::face-part-i::b03`: "19 Combine line 14 through line 18"
- Engine: 1.line.19_combine_lines_14_through_18 returns undefined whenever form["0.line.14_total_adjustments_preferences"] === undefined && itemizesForCalifornia(form, info) === true, assuming an undefined line 14 means line 14 is waiting on FTB 3526. Because line 14 uses sumOrBlank (bindings.ts:241), any California itemizer whose Part I lines 1–13 are all blank/zero (e.g., charitable contributions and/or acquisition mortgage interest only) gets line 14 = undefined, which blanks out lines 19–24, 36–43, 45, Part III lines 2, 3, 11, 22, 25, Form 540NR line 71, and Form 540NR line 74 (540nr/otherTaxes.ts:84-86 returns gapFor(info, "form-3526") = undefined).
- Effect: A single nonresident renter with $100,000 CA-source AGI who itemizes solely with $20,000 of cash charitable contributions (no property taxes, medical, misc, FTB 3526, or ISO; taxable income $80,000, regular CA tax ~$4,000, AMT $0) gets blank on Schedule P (540NR) lines 19–24, 36–43, 45, Part III line 25, Form 540NR line 71, and Form 540NR line 74 (Total Tax becomes blank instead of ~$4,000, breaking refund/amount due).
- Who meets this: common
- Code: `engine/src/state/ca/schedule-p/bindings.ts:307`
- Note from the check: Verified in schedule-p/bindings.ts:304-307 and 540nr/otherTaxes.ts:28,84-86: any California itemizer with blank Part I lines 1-13 (e.g., charitable gifts and/or acquisition mortgage interest only) gets undefined on line 14 and line 19, dropping line 18 (when over the AGI threshold) and blanking Schedule P lines 19-45 and Form 540NR lines 71 and 74 (Total Tax).

**schedule-p-540nr-F16** (high confidence). Part I, lines 16 and 21 silently drop upstream NOL unsupported gaps, bypassing the AMT NOL guard on Form 540NR.

- Text, `ca-540nr-sched-p-inst-2025::sec::step-1-amt-nol-for-prior-taxable-year::b01`: "For the taxable year the loss was incurred, complete another form FTB 3805V; FTB 3805Z, Enterprise Zone Deduction and Credit Summary; FTB 3807, Local Agency Military Based Recovery Area Deduction and Credit Summary; or FTB 3809, Targeted Tax Area Deduction and Credit Summary, using your AMT income"
- Text, `ca-540nr-sched-p-inst-2025::sec::step-3-amt-nol-deduction-for-the-current-taxable-year::b01`: "Enter on line 20 the lesser of the NOL carryover from Step 2 or 90% of the amount on line 19."
- Text, `usc-26-2025::sec::s56::a-4`: "(4) Alternative tax net operating loss deduction.—The alternative tax net operating loss deduction shall be allowed in lieu of the net operating loss deduction allowed under section 172."
- Engine: On Form 540NR, Schedule CA (540NR) lines 9b1 and 9b2 column B return unsupported when FTB 3805V is needed (schedule-ca-540nr/bindings.ts:47-48), and line 9b3 column B returns unsupported when FTB 3805Z, 3807, or 3809 files (3805z/figures.ts:47, 3807/figures.ts:52, 3809/figures.ts:53). Because makeFormAccessor (defineForm.ts:145-146) maps unsupported results to undefined and schedule-p-540nr/bindings.ts:102 does not attach gapFor(info, 'form-3805v') to lines 16 or 21, Part I line 16 (sumOrBlank over lines 9b1-9b3 col B) evaluates to undefined on every Form 540NR return. Part I line 21's guard (sum(form['0.line.16_nol_deductions']) > 0) therefore never triggers on Form 540NR, and lines 21-45 and Form 540NR line 71 silently compute AMTI and AMT with line 20 treated as $0.
- Effect: A single nonresident with $110,000 CA-source wages, $150,000 CA-source ISO spread, standard deduction $5,706, and a $100,000 FTB 3805V NOL carryover (also $100,000 for AMT): Schedule P (540NR) drops the FTB 3805V gap, sets line 16 blank, skips the AMT_NOL_NOT_FIGURED guard, and computes AMTI = $260,000, Total TMT = $11,708, CA TMT = $11,700, and unguarded line 45 AMT = $5,562 (against $6,138 regular tax without NOL); with the $100,000 AMT NOL (capped at 90% of $260,000), AMTI is $160,000 and Total TMT is $4,708 ($7,000 lower Total TMT).
- Who meets this: common among Form 540NR Schedule P filers who have California NOL carryovers (FTB 3805V, 3805Z, 3807, or 3809)
- Code: `engine/src/state/ca/schedule-p/bindings.ts:271`
- Note from the check: Form 540NR-specific cross-form handoff bug: Schedule CA (540NR) lines 9b1-9b3 col B return unsupported for all CA NOL forms (FTB 3805V/3805Z/3807/3809), line 16 drops them to undefined via sumOrBlank without gapFor, and line 21's AMT_NOL_NOT_FIGURED guard never triggers on Form 540NR.

**schedule-p-540nr-F17** (high confidence). Part II, line 32 does not guard when Part II, line 26 adds back a California NOL, treating unsupported line 31 as $0.

- Text, `ca-540nr-sched-p-inst-2025::sec::line-31-california-amt-net-operating-loss-nol-deduction::b01`: "Follow the instructions for Part I, line 20. Enter the AMT NOL from California sources on Part II, line 31, but not more than 90% of the amount on Part II, line 30."
- Text, `ca-rtc-2025::sec::s17062::b-3-C`: "(iii) For purposes of computing "alternative minimum taxable income of a nonresident or part-year resident," any carryover items, deferred income, suspended losses, or suspended deductions shall only be allowable to the extent that the carryover item, suspended loss, or suspended deduction was"
- Engine: Part II line 26 (partII.ts:48-55) adds back the absolute value of Schedule CA (540NR) lines 9b1-9b3 column E (which the taxpayer can state via ca_540nr.california_amount.b9b1/b9b2/b9b3). Part II line 31 (1.line.31_california_amt_nol_deduction) is in spec.unsupported, so line 32 reads it as 0 via numberOrBlank(...) ?? 0 and never guards when 1.line.26_nol_adjustment > 0 (the comment at partII.ts:140 inaccurately equates this to Part I line 20, overlooking that Part I line 21 blocks with AMT_NOL_NOT_FIGURED whenever Part I line 16 > 0). Because Part I line 16 is always blank on Form 540NR, Part II line 32 runs and silently leaves the entire California regular NOL add-back in California AMT AGI.
- Effect: A single nonresident with $200,000 total and CA-source income (before NOL), $5,706 standard deduction, $150,000 CA-source ISO spread, and a stated -$50,000 California NOL on Schedule CA (540NR) line 9b2 column E (with matching $50,000 CA AMT NOL): line 25 = $150,000, line 26 = +$50,000, line 30 = $350,000, and line 42 rate = 0.0516 (Total TMT $18,046 / Total AMTI $350,000). Treating line 31 as $0 yields line 32/40 = $350,000, line 43 CA TMT = $18,060, and line 45 AMT = $7,175 (over $10,885 regular CA tax), whereas allowing the $50,000 CA AMT NOL yields line 32/40 = $300,000, line 43 = $15,480, and line 45 AMT = $4,595 — overstating CA TMT and AMT by $2,580.
- Who meets this: rare (Form 540NR Schedule P filers with stated California NOL deductions in Schedule CA column E)
- Code: `engine/src/state/ca/schedule-p-540nr/partII.ts:141`
- Note from the check: Verified in schedule-p-540nr/partII.ts:48-55,140-149 and caCaliforniaAmounts.ts:65-67: Part II line 32 omits an AMT NOL guard when Part II line 26 adds back a stated California NOL from Schedule CA col E, silently treating unsupported line 31 as $0.

**schedule-p-540nr-F19** (medium confidence). Part I, line 19 and Part II, line 28 silently treat unsupported AMTI trade-or-business exclusion (lines 17 and 27) as $0 for Schedule C/F filers.

- Text, `ca-540nr-sched-p-inst-2025::sec::line-17-amti-exclusion::b01`: "Qualified taxpayers must exclude income from any trade or business when figuring AMTI. If you are a qualified taxpayer, see General Information G, Alternative Minimum Taxable Income (AMTI) Exclusion, and enter your taxable trade or business income on line 17. If zero or less, enter -0-."
- Text, `ca-540nr-sched-p-inst-2025::sec::line-27-amti-exclusion::b01`: "If you are a qualified taxpayer (see General Information G), enter your trade or business income attributable to both of the following: (1) California sources for any part of the year you were a nonresident, and (2) your income from all sources for any part of the year you were a resident. These"
- Text, `ca-rtc-2025::sec::s17062::b-4`: "(4) The provisions of Section 55(b)(2) of the Internal Revenue Code, relating to alternative minimum taxable income, shall be modified to provide that alternative minimum taxable income shall not include the income, adjustments, and items of tax preference attributable to any trade or business of a"
- Text, `ca-rtc-2025::sec::s17062::b-4-A`: "(ii) Has aggregate gross receipts, less returns and allowances, of less than one million dollars ($1,000,000) during the taxable year from all trades or businesses of which the taxpayer is the owner or has an ownership interest, in the amount of that taxpayer's proportionate interest in each trade"
- Engine: Although 0.line.17_amti_exclusion and 1.line.27_amti_exclusion are listed in spec.unsupported (citing 'no gross receipts fact', even though Schedule C business facts in engine/src/facts/kinds/business.ts:136 include grossReceipts), downstream 1.line.19_combine_lines_14_through_18 (schedule-p/bindings.ts:308) and 1.line.28_combine_lines_25_through_27 (partII.ts:64) read them via numberOrBlank(...) and silently treat them as $0 without guarding when Schedule C or Schedule F business income is present on Schedule CA (540NR), producing unguarded overstated AMTI and AMT on Form 540NR line 71.
- Effect: A single nonresident sole proprietor with $300,000 Schedule C gross receipts (< $1,000,000), $110,000 CA-source Schedule C net taxable business income (100% CA-source, standard deduction $5,706, Form 540NR line 19 = $104,294, regular CA tax line 37 = $6,143), and $150,000 CA-source ISO spread: excluding the $110,000 business income on lines 17 and 27 yields AMTI = $150,000, Total TMT = $4,008, CA TMT = $4,005, and line 45 AMT = $0; treating lines 17 and 27 as $0 yields AMTI = $260,000, Total TMT = $11,708, CA TMT = $11,700, and line 45 AMT = $5,557 ($5,557 overstated).
- Who meets this: common (any Form 540NR Schedule C or Schedule F business owner with aggregate gross receipts under $1,000,000 who itemizes or exercises ISOs)
- Code: `engine/src/state/ca/schedule-p/bindings.ts:308`
- Note from the check: Verified in schedule-p/bindings.ts:308,466-467, schedule-p-540nr/partII.ts:64, and business.ts:136: lines 19 and 28 silently treat unsupported AMTI trade-or-business exclusion (lines 17 and 27) as $0 for Schedule C/F filers (with stale 'no gross receipts fact' comment).

## Class 3: a text is unclear, in error, or not in the library

**schedule-p-540nr-F7** (high confidence). 2015 text of former IRC § 56(b)(1)(B) underlying the 2.5% medical expense addback is missing from library.

- Text, `ca-540nr-sched-p-face-2025::sec::face-part-i::b01`: "2 Medical and dental expenses. Enter the smaller of federal Schedule A (Form 1040), line 4, or 2½% (.025) of federal Form 1040 or 1040-SR, line 11b. See instructions."
- Text, `ca-rtc-2025::sec::s17062.1::text`: "For the purposes of this chapter, Part VI of Subchapter A of Chapter 1 of Subtitle A of the Internal Revenue Code, relating to alternative minimum tax, as it read on January 1, 2015, shall apply, except as otherwise provided."
- Engine: Uses MEDICAL_AMT_FLOOR_RATE = 0.025 (2.5% of Form 540NR line 13) capped at Schedule CA (540NR) Part III line 4 column A, matching the 2025 form face and instructions. The underlying January 1, 2015 text of former IRC § 56(b)(1)(B) (10% AMT floor versus 7.5% regular-tax floor) was repealed federally after 2019 and is not held in the 2025 IRC library.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/state/ca/schedule-p/bindings.ts:90`

**schedule-p-540nr-F10** (high confidence). Part I, line 13e instructions cite nonexistent 2025 IRC § 460(e)(5) and stale $10-million ceiling.

- Text, `ca-540nr-sched-p-inst-2025::sec::line-13e-long-term-contracts::b01`: "However, this rule does not apply to: 1) any home construction contract, as defined in IRC Section 460(e)(5), you entered into after June 20, 1988, and before 1991, if you meet the 2-year estimated completion requirement of IRC Section 460(e)(1)(B)(i) and the $10-million ceiling on average annual"
- Text, `usc-26-2025::sec::s460::e-4`: "(A) Home construction contract.—The term "home construction contract" means any construction contract if 80 percent or more of the estimated total contract costs (as of the close of the taxable year in which the contract was entered into) are reasonably expected to be attributable to activities"
- Text, `usc-26-2025::sec::s56::a-3`: "The first sentence of this paragraph shall not apply to any residential construction contract (as defined in section 460(e)(4))."
- Engine: Marks Part I line 13e (0.line.13e_long_term_contracts) and Part II line 29k (1.line.29k_long_term_contracts) as unsupported because the engine has no long-term contract facts.
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-p/bindings.ts:450`

**schedule-p-540nr-F11** (high confidence). Form is silent on four-decimal rounding for lines 38 and 42, line 38 zero floor, and line 38 when line 37 is zero or negative.

- Text, `ca-540nr-sched-p-face-2025::sec::face-part-ii::b03`: "38 AMT Itemized Deduction Percentage. Divide line 32 by line 37. Do not enter more than 1.0000 38 ___ . ___ ___ ___ ___"
- Text, `ca-540nr-sched-p-face-2025::sec::face-part-ii::b03`: "42 California AMT Rate. Divide line 41 by amount from Part I, line 21 42 ___ . ___ ___ ___ ___"
- Engine: Rounds both line 38 and line 42 half-up to four decimal places (lines.ts:8-21, 48-50, 61-63; 540nr/lines.ts:36-53, matching FTB Pub. 1100 Example 43 and Form 540NR line 36), floors line 38 at 0.0000 when line 32 is negative, and when line 37 <= 0 enters 1.0000 if line 32 > 0 else 0.0000.
- Effect: For Total TMT $24,171 / Total AMTI $420,000 = 0.05755 and California AMTI $342,858, rounding line 42 half-up to 0.0576 gives California TMT $19,749 versus $19,714 if truncated to 0.0575 ($35 difference). With California AMT AGI −$50,000, Total AMT AGI $200,000, and $20,000 AMT itemized deductions, flooring line 38 at 0.0000 gives line 39 = $0 and line 40 = −$50,000 instead of unfloored −0.2500 (line 39 = −$5,000, line 40 = −$45,000).
- Who meets this: common
- Code: `engine/src/state/ca/schedule-p-540nr/lines.ts:48`
- Note from the check: Distinct Schedule P (540NR) Part II lines 38 and 42 silence on four-decimal rounding, line 38 zero floor, and line 37 <= 0 handling (lines.ts:8-21,48-63); related to schedule-ca-540nr-F16.

**schedule-p-540nr-F12** (high confidence). Form is silent on flooring California TMT on Part II, line 43 at zero when California AMTI (line 40) is negative.

- Text, `ca-540nr-sched-p-face-2025::sec::face-part-ii::b03`: "43 California TMT. Multiply line 40 by line 42"
- Text, `ca-540nr-sched-p-face-2025::sec::face-part-iii::b01`: "2 Enter the tentative minimum tax from Side 2, Part II, line 43"
- Text, `ca-540nr-sched-p-face-2025::sec::face-part-iii::b01`: "3 Subtract line 2 from line 1. If zero or less enter 0 and see instructions.- This is your excess tax which may be offset by credits"
- Engine: californiaTmt (engine/src/state/ca/schedule-p-540nr/lines.ts:71-74) floors Part II line 43 at 0 via atLeast(0, prorated(line40, rate)) when California AMTI (line 40) is negative and line 23 > 0, even though the form face specifies no zero floor on line 43.
- Effect: For a single filer with positive Total AMTI (line 23 > 0, line 42 rate 0.0526), a California AMT loss of −$60,000 on line 40, and $0 tax, the engine enters $0 on line 43 and Part III lines 2 and 3; an unfloored literal multiplication would enter −$3,156 on line 43 and Part III line 2, creating $3,156 of phantom excess tax on Part III line 3.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-p-540nr/lines.ts:73`

**schedule-p-540nr-F13** (high confidence). Federal VAEIA/SCRA statute (50 U.S.C. § 4001) is outside library and R&TC § 17140.5 has not been updated.

- Text, `ca-540nr-sched-p-inst-2025::sec::federal-veterans-auto-and-education-improvement-act-vaeia-of-2022::b01`: "• For any taxable year of the marriage, a servicemember and the spouse of such servicemember may elect to use for purposes of taxation, regardless of the date on which the marriage of the servicemember and the spouse occurred, any of the following:"
- Engine: The engine does not determine or test residency or VAEIA spouse elections; it relies on taxpayer-stated residency and domicile facts (engine/src/facts/kinds/caResidency.ts:1-6, engine/src/state/ca/schedule-ca-540nr/partI.ts:1-8). The underlying federal SCRA provision (50 U.S.C. § 4001) is outside Title 26 and not in the library, and R&TC § 17140.5 in the library has not been updated to reflect the 2023 VAEIA election.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/facts/kinds/caResidency.ts:3`

**schedule-p-540nr-F14** (high confidence). Repealed statutory authorities for Part I, line 13c (former IRC § 56(a)(6) and former R&TC § 18152.5) are not held in library.

- Text, `ca-540nr-sched-p-inst-2025::sec::line-13c-installment-sales::b01`: "If, for regular tax purposes, you used the installment method to report a non-dealer disposition of property that occurred after August 16, 1986, but before January 1, 1990, and if the obligation that arose from the disposition was an installment obligation to which the proportionate"
- Text, `ca-540nr-sched-p-inst-2025::sec::line-13c-installment-sales::b01`: "If you received installment sale payments in the current year for sales of QSBS made before January 1, 2013, and you excluded the gain as allowed under R&TC Section 18152.5, multiply the excluded amount by 50% and enter it on this line as a positive amount."
- Engine: Marks Part I line 13c (0.line.13c_installment_sales) and Part II line 29i (1.line.29i_installment_sales) as unsupported because the engine has no installment sale facts. Both repealed statutory passages (former IRC § 56(a)(6) and former R&TC § 18152.5) are absent from the 2025 statutory library.
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-p/bindings.ts:446`

**schedule-p-540nr-F20** (high confidence). Part I, line 21 MFS worksheet mislabels the $479,188 zero-exemption threshold as 'Maximum exemption amount'.

- Text, `ca-540nr-sched-p-inst-2025::sec::line-21-alternative-minimum-taxable-income::b01`: "Married/RDP taxpayers filing separate tax returns complete the following worksheet if line 21 is more than $479,188. 1. Enter the amount from Schedule P (540NR), Part I, line 21. 2. Maximum exemption amount $479,188. 3. Subtract line 2 from line 1. 4. Multiply line 3 by 25% (.25)."
- Text, `usc-26-2025::sec::s55::d-2`: "In the case of a taxpayer described in paragraph (1)(C), alternative minimum taxable income shall be increased by the lesser of (i) 25 percent of the excess of alternative minimum taxable income (determined without regard to this sentence) over the minimum amount of such income (as so determined)"
- Engine: Follows the worksheet arithmetic and statute: sets MFS_LINE_21_THRESHOLD = 479188, MFS_LINE_21_RATE = 0.25, and MFS_LINE_21_CAP = 61830 (the actual MFS exemption amount), adding min(roundDollars((amti - 479188) * 0.25), 61830) when MFS AMTI exceeds $479,188.
- Effect: no dollars
- Who meets this: rare (MFS filers with AMTI over $479,188; label error in FTB instructions only)
- Code: `engine/src/state/ca/schedule-p/bindings.ts:60`

**schedule-p-540nr-F22** (high confidence). Part III instructions contain a wrong cross-reference ('Column (a) through Column (b) Instructions' instead of Column (d)).

- Text, `ca-540nr-sched-p-inst-2025::sec::how-to-compute-the-limitation::b03`: "• Complete column (a) through column (d) for each line on which you are taking a credit. See "Column (a) through Column (b) Instructions.""
- Text, `ca-540nr-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01`: "(a) Enter the amount of credit available to offset tax. (b) Figure the amount of credit you are able to use this year by entering the smaller of the amount in column (a) or the amount in column (c) from the previous line."
- Engine: Every Part III credit row on Schedule P (540NR) is guarded as unsupported on Form 540NR, and the underlying delegated Schedule P (540) credit-row bindings implement columns (a) through (d) per Column (a) through Column (d) Instructions.
- Effect: no dollars
- Who meets this: common (editorial cross-reference typo in FTB instructions; no dollar impact)
- Code: `engine/src/state/ca/schedule-p-540nr/partIII.ts:35`

## Candidates the check rejected

- **schedule-p-540nr-F2**: Resolver tests federal itemize_vs_standard instead of California itemizing, omitting Schedule P (540NR) for California-only itemizers. Rejected: Exact duplicate of schedule-p-F2 (and 540-F13): schedule-p-540nr/resolveInfo.ts:26 delegates directly to schedule-p/resolveInfo.ts:51 (decisions.itemize_vs_standard === 'itemized') with no distinct Schedule P (540NR) code path or violation.
- **schedule-p-540nr-F3**: Resolver omits Section A1 child and dependent care expenses credit (FTB 3506) from filing triggers and credit count. Rejected: Exact duplicate of schedule-p-F1 (delegated to schedule-p/resolveInfo.ts:83 and creditCount.ts) and guarded with no dollar impact on Form 540NR because Form 540NR lines 50, 62, and 63 independently return gapFor(info, 'form-3506').
- **schedule-p-540nr-F8**: Part I, line 8 instructions cite IRC § 704(c) instead of § 704(d) and include extraneous line 13j redirect. Rejected: Exact duplicate of schedule-p-F12: identical FTB Schedule P Part I line 8 instruction error (IRC § 704(c) vs § 704(d) and extraneous line 13j redirect) on delegated unsupported schedule-p/bindings.ts:434.
- **schedule-p-540nr-F9**: Part I, line 13d instructions cite R&TC § 17260(c) instead of amended subdivision (b). Rejected: Exact duplicate of schedule-p-F20: identical FTB Schedule P Part I line 13d instruction error (R&TC § 17260(c) vs § 17260(b)) on delegated unsupported schedule-p/bindings.ts:448.
- **schedule-p-540nr-F15**: Part II, line 22 omits the earned-income-plus-$9,750 exemption cap (and Jan 1 birthday test) for certain children under age 24. Rejected: Exact duplicate of schedule-p-F13: schedule-p-540nr delegates Part II line 22 directly to schedule-p/bindings.ts:343 with no separate Schedule P (540NR) line 22 implementation.
- **schedule-p-540nr-F18**: Part I, line 19 returns blank for any California itemizer whose Part I, lines 1-13 are all blank, dropping line 18 and blanking Form 540NR lines 71 and 74. Rejected: Exact within-form duplicate of schedule-p-540nr-F6 (merged across chunks): both report the same schedule-p/bindings.ts:304-307 check blanking Part I line 19, dropping line 18, and blanking Form 540NR lines 71 and 74 for California itemizers whose Part I lines 1-13 are all blank.
- **schedule-p-540nr-F21**: Part II, line 22 child-exemption exception instruction ('Do not complete this worksheet') is ambiguous as to regular phaseout. Rejected: Exact duplicate of schedule-p-F19: identical FTB Schedule P Part II line 22 child-exemption worksheet ambiguity ('Do not complete this worksheet') on delegated schedule-p/bindings.ts:343.
