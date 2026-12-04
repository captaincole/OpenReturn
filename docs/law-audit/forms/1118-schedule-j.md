# Form 1118-SCHEDULE-J — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `1118-schedule-j`
- **Audit date:** 2026-12-03
- **Kept findings:** 2 Class 1 / 2 Class 2 / 4 Class 3 / 0 Class 4 (8 total)
- **Worked examples in the instructions:** 4

## Class 1: the texts agree and the engine does something else or less

**1118-schedule-j-F1** (high confidence). Schedule J does not auto-file when Form 1118 has current-year separate limitation, overall foreign, or overall domestic losses.

- Text, `irs-1118-inst-2025::sec::line-7::b01`: "If the corporation has a current-year overall domestic loss or recapture of an overall domestic loss account, or, in any of its separate categories, a current-year separate limitation loss, an overall foreign loss, recapture of an overall foreign loss, or current-year separate limitation income in a category in which it has a beginning balance of income that must be recharacterized, adjustments must be made. See the separate Instructions for Schedule J (Form 1118) to determine if that schedule must be filed."
- Text, `irs-1118-face-2025::sec::face-part-ii::b01`: "7 Enter the amount from the applicable column of Schedule J, Part I, line 11 (see instructions). If Schedule J is not required to be completed, enter the result from the "Totals" line of column 17 of the applicable Schedule A"
- Text, `usc-26-2025::sec::s904::f-5-B`: "The separate limitation losses for any taxable year (to the extent such losses do not exceed the separate limitation incomes for such year) shall be allocated among (and operate to reduce) such incomes on a proportionate basis."
- Text, `usc-26-2025::sec::s904::f-5-D`: "Any loss from sources in the United States for any taxable year (to the extent such loss does not exceed the separate limitation incomes from such year) shall be allocated among (and operate to reduce) such incomes on a proportionate basis."
- Engine: resolve1118ScheduleJInfo triggers filing only when decisions.scope.must_file_1118_schedule_j is explicitly true or when decisions.scope.must_file_1118 is true and the corporate_ftc.schedule_j fact is stated. It never checks Form 1118's Schedule A column 17 totals or Schedule B, Part II, line 8c for current-year separate limitation losses, overall foreign losses, or overall domestic losses; when Schedule J does not file, Form 1118 (links.ts:86-97, scheduleB.ts:173-176) silently uses unadjusted Schedule A column 17 on Schedule B, Part II, line 7.
- Effect: A corporation filing Form 1118 with $100,000 General income, ($40,000) Passive loss, $100,000 U.S. income ($160,000 worldwide taxable income, $33,600 U.S. tax at 21%), $25,000 General foreign tax paid, and no prior-year balances (so corporate_ftc.schedule_j is not stated) does not trigger Schedule J; Form 1118 enters $100,000 instead of $60,000 on General Part II line 7, overstating the foreign tax credit by $8,400 ($21,000 instead of $12,600) and omitting Part II recharacterization tracking.
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-j/resolveInfo.ts:60`
- Note from the check: Verified in resolveInfo.ts:60-75, 1118/links.ts:86-97, 1118/scheduleB.ts:173-176, and QUESTIONS.md ('Who files'): resolve1118ScheduleJInfo triggers filing only from an explicit decisions.scope.must_file_1118_schedule_j or when must_file_1118 is true and corporate_ftc.schedule_j is stated. It never inspects Form 1118 Schedule A column 17 totals or Schedule B Part II line 8c for current-year separate limitation, overall foreign, or overall domestic losses; when Schedule J does not file, Form 1118 silently enters unadjusted Schedule A column 17 on Schedule B, Part II, line 7, violating IRC §§ 904(f)(5)(B), 904(f)(5)(D), and Form 1118 line 7 instructions.

**1118-schedule-j-F3** (high confidence). recapturable() caps OFL/ODL recapture at beginning balance (blocking new consolidated-member additions) while letting year-end otherAdditions offset pre-recapture reductions.

- Text, `cfr-26-2025::sec::s1.1502-9::c-1`: "At the time that a corporation becomes a member of a group (a new member), the group adds to the balance of its COFL, CSLL or CODL account the balance of the new member's corresponding OFL account, SLL account or ODL account. ... If the group does not have a COFL, CSLL or CODL account corresponding to the new member's account, it creates a COFL, CSLL or CODL account with a balance equal to the balance of the member's account."
- Text, `cfr-26-2025::sec::s1.904(f)-1::d-1`: "A taxpayer's overall foreign loss as determined under paragraph (c) of this section shall be added to the applicable overall foreign loss account at the end of its taxable year to the extent that the overall foreign loss has reduced United States source income during the taxable year or during a year to which the loss has been carried back."
- Text, `cfr-26-2025::sec::s1.904(g)-1::b-2-p2`: "An overall domestic loss account is established, or increased under paragraph (d) of this section, at the end of the taxable year in which the overall domestic loss is treated as sustained and will be recaptured from U.S. source income arising in subsequent taxable years."
- Text, `cfr-26-2025::sec::s1.904(f)-1::e`: "(1) Pre-recapture reduction for amounts allocated to other taxpayers. An overall foreign loss account is reduced by the amount of any overall foreign loss which is allocated to another taxpayer in accordance with § 1.904(f)-5 (relating to overall foreign losses of domestic trusts) or § 1.1502-9 (relating to consolidated overall foreign losses)."
- Engine: recapturable() bundles all stated non-line-4/5 additions into account.otherAdditions and computes atLeast(0, Math.min(beginning, beginning + sum(account.otherAdditions) - sum(account.reductions))). This caps recapture at beginning even for a joining consolidated member's account added upon joining under Reg. § 1.1502-9(c)(1) (which is subject to current-year recapture under § 1.1502-9(b)(5)), while simultaneously letting end-of-year additions (such as carrybacks under Reg. §§ 1.904(f)-1(d)(1) or 1.904(g)-1(d)(1)) offset pre-recapture reductions.
- Effect: A consolidated group with $0 beginning general OFL balance, a $1,000 OFL account from a joining member (otherAdditions = $1,000), and $2,000 general foreign income recaptures $0 on line 7 instead of $1,000 ($1,000 under-recapture). Conversely, with $1,000 beginning OFL, $400 year-end carryback addition (otherAdditions = $400), ($400) pre-recapture reduction (reductions = $400), $1,000 category income, and $2,000 total foreign income, the engine recaptures $1,000 instead of $600 ($400 over-recapture).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-j/parts.ts:87`
- Note from the check: Verified in parts.ts:81-91 and corporateFtcScheduleJ.ts:30-38: recapturable() computes atLeast(0, Math.min(beginning, beginning + sum(account.otherAdditions) - sum(account.reductions))). Bundling all non-line-4/5 additions into otherAdditions with a Math.min(beginning, ...) cap simultaneously (1) caps recapture at beginning balance so a joining consolidated-group member's OFL/ODL account added on joining under 26 CFR § 1.1502-9(c)(1) (or a trust beneficiary allocation under § 1.904(f)-5(c)) cannot be recaptured above beginning balance, and (2) lets year-end additions (such as carryback additions under §§ 1.904(f)-1(d)(1) and 1.904(g)-1(b)(2), (d)(1), which are only recapturable in subsequent years) offset pre-recapture reductions under §§ 1.904(f)-1(e)(1) and 1.904(g)-1(e)(1).

## Class 2: two texts disagree and the engine follows one

**1118-schedule-j-F2** (high confidence). Schedule J line 7 and line 10 instructions use beginning OFL/ODL balances (Part III/IV line 1), while regulations subtract pre-recapture reductions first.

- Text, `irs-1118-schj-inst-2025::sec::line-7::b02`: "The maximum potential recapture amount for the overall foreign loss account in any given category is the smaller of the current year separate limitation income in that category (the applicable amount entered in Part I, line 6), or the balance in the applicable overall foreign loss account (the applicable line 1 amount in Part III)."
- Text, `irs-1118-schj-inst-2025::sec::line-10::b01`: "The total amount of any current year U.S. income subject to recapture is the smaller of the total balance in the applicable overall domestic loss accounts (the applicable column(s) in Part IV, line 1) or 50% of the amount entered on Part I, line 6."
- Text, `cfr-26-2025::sec::s1.904(f)-1::e`: "(1) Pre-recapture reduction for amounts allocated to other taxpayers. An overall foreign loss account is reduced by the amount of any overall foreign loss which is allocated to another taxpayer in accordance with § 1.904(f)-5 (relating to overall foreign losses of domestic trusts) or § 1.1502-9 (relating to consolidated overall foreign losses). (2) Reduction for amounts recaptured."
- Text, `cfr-26-2025::sec::s1.904(g)-1::e`: "(1) Pre-recapture reduction for amounts allocated to other taxpayers. An overall domestic loss account is reduced by the amount of any overall domestic loss which is allocated to another taxpayer in accordance with § 1.1502-9 (relating to consolidated overall domestic losses). (2) Reduction for amounts recaptured."
- Engine: recapturable() follows the regulations (decision 1118-schedule-j-2) by subtracting stated non-recapture reductions (Part III/IV line 3) from the recapturable balance rather than using the unreduced beginning balance on Part III, line 1 or Part IV, line 1.
- Effect: With a $1,000 beginning OFL balance, ($400) pre-recapture reduction (Part III, line 3), $1,000 category income, and $2,000 total foreign income (50% = $1,000), the engine (regulations) recaptures $600 (ending balance $0), while the line 7 instruction (Part III, line 1) recaptures $1,000 ($400 more foreign income treated as U.S. source, leaving a -$400 ending balance). On line 10, with $1,000 beginning ODL, ($400) pre-recapture reduction, and $1,600 line 6 U.S. income (50% = $800), the engine recaptures $600 versus $800 under the line 10 instruction ($200 difference).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-j/parts.ts:81`
- Note from the check: Verified in parts.ts:81-91, DECISIONS.md (1118-schedule-j-2), irs-1118-schj-inst-2025::sec::line-7::b02, ::line-10::b01, cfr-26-2025::sec::s1.904(f)-1::e, and ::s1.904(g)-1::e: the line 7 and line 10 instructions parenthetically cap recapture at the beginning balance (Part III, line 1 / Part IV, line 1), whereas 26 CFR §§ 1.904(f)-1(e) and 1.904(g)-1(e) subtract pre-recapture reductions allocated to other taxpayers (Part III/IV, line 3) before recapture. Engine follows the regulations on pre-recapture reductions.

**1118-schedule-j-F4** (high confidence). Part II instructions omit consolidated-group SLL account additions and pre-recapture reductions required by Reg. § 1.904(f)-7(d)(2) and (e)(1).

- Text, `irs-1118-schj-inst-2025::sec::part-ii::b02`: "1. Add the current year separate limitation loss allocations (adjusted as required by Regulations section 1.904(b)-1(h)(1) relating to capital gains) to last year's year-end balances; 2. Net any offsetting separate limitation loss accounts as described in the instructions for Part I, line 2; 3. Subtract the amounts recharacterized during the current tax year; and"
- Text, `cfr-26-2025::sec::s1.904(f)-7::d-2`: "If any portion of any separate limitation loss account of another taxpayer is allocated to the taxpayer in accordance with § 1.1502-9 (relating to consolidated separate limitation losses) the taxpayer shall add such amount to its applicable separate limitation loss account."
- Text, `cfr-26-2025::sec::s1.904(f)-7::e`: "(1) Pre-recapture reduction for amounts allocated to other taxpayers. A separate limitation loss account is reduced by the amount of any separate limitation loss account that is allocated to another taxpayer in accordance with § 1.1502-9 (relating to consolidated separate limitation losses)."
- Engine: nettedBalances() and yearEndBalances() follow the Part II instructions' four-step list, combining only priorRecharacterizationBalances and current-year line 2 allocations before netting and subtracting line 9, with no input or adjustment for SLL accounts allocated from or to other consolidated group members under § 1.1502-9 (unlike Parts III and IV, which model otherAdditions and reductions).
- Effect: A consolidated group with a $1,000 prior-year General-to-Passive SLL balance that adds a joining member's $400 General-to-Passive SLL account under Reg. § 1.1502-9(c)(1) and has $1,400 General income on line 8 recharacterizes $1,000 under the instructions/engine instead of $1,400 under Reg. § 1.904(f)-7(d)(2) ($400 less Passive income and $400 more General income on line 11).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-j/recharacterization.ts:52`
- Note from the check: Verified in recharacterization.ts:52-62, 93-101, corporateFtcScheduleJ.ts:50-58, irs-1118-schj-inst-2025::sec::part-ii::b02, and cfr-26-2025::sec::s1.904(f)-7::d-2, ::e: Part II instructions list only four steps (last year's balances + current-year line 2 allocations, net offsetting accounts, subtract line 9 recharacterizations) and omit consolidated-group SLL additions and pre-recapture reductions required by 26 CFR § 1.904(f)-7(d)(2) and (e)(1) (referencing § 1.1502-9). Engine follows the Part II instructions.

## Class 3: a text is unclear, in error, or not in the library

**1118-schedule-j-F5** (high confidence). Texts are silent on dividing insufficient U.S. source income among multiple foreign loss categories on Part I, line 4.

- Text, `irs-1118-schj-inst-2025::sec::line-4::b01`: "In columns (i) through (v), enter the overall foreign losses for the tax year (from line 3) as positive numbers if they have reduced U.S. source income for the tax year. In column (vi), enter the total amount of overall foreign losses that have reduced U.S. source income for the tax year as a negative number."
- Text, `cfr-26-2025::sec::s1.904(g)-3::d-2`: "If the taxpayer's separate limitation losses for the taxable year exceed the taxpayer's separate limitation income for the year, so that the taxpayer has separate limitation losses remaining after the application of paragraph (d)(1) of this section, the taxpayer shall allocate those losses to its U.S. source income for the taxable year, to the extent thereof, and shall increase its overall foreign loss accounts to that extent in accordance with § 1.904(f)-1."
- Engine: When multiple foreign categories have remaining losses on Part I, line 3 whose sum exceeds positive line 3 U.S. source income, overallForeignLosses() divides the available U.S. source income among those loss categories in proportion to each category's line 3 loss magnitude via sharesOf(used, losses).
- Effect: Total current-year line 4 reduction of U.S. income is unchanged, but the per-category Part III, line 2 OFL additions and remaining NOL components shift: with ($600) General loss, ($400) Passive loss, and $500 U.S. income on line 3, the engine allocates $300 General and $200 Passive to Part III OFL accounts versus $500 General and $0 Passive under a sequential allocation, shifting up to $200 of future-year OFL recapture between categories.
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-j/lines.ts:153`
- Note from the check: Verified in lines.ts:148-154, QUESTIONS.md ('Should we do this now', item 1), irs-1118-schj-inst-2025::sec::line-4::b01, cfr-26-2025::sec::s1.904(g)-3::d-2, and usc-26-2025::sec::s904::f-5: unlike SLLs allocated to foreign income (§ 904(f)(5)(B), § 1.904(g)-3(d)(1)) and U.S. losses allocated to foreign income (§ 904(f)(5)(D), § 1.904(g)-3(e)), neither statute, regulations, nor instructions state how insufficient positive U.S. source income on Part I, line 3 is divided among multiple foreign loss categories on line 4. Engine prorates by each category's line 3 loss magnitude via sharesOf(used, losses), affecting per-category Part III OFL additions and NOL components.

**1118-schedule-j-F6** (high confidence). Schedule J instructions (Rev. Dec. 2020) cross-reference nonexistent Schedule A column 18 instead of 2025 Schedule A column 17.

- Text, `irs-1118-schj-inst-2025::sec::line-1::b01`: "For columns (i) through (v), enter in each applicable column, the income or (loss) from column 18 of the corresponding Schedule A for that separate category."
- Text, `irs-1118-face-2025::sec::face-header::b03`: "17. Total Income or (Loss) Before Adjustments"
- Text, `irs-1118-face-2025::sec::face-part-ii::b01`: "If Schedule J is not required to be completed, enter the result from the "Totals" line of column 17 of the applicable Schedule A"
- Engine: line1Of() reads 0.sched_a.total_col_17 (column 17, Total Income or (Loss) Before Adjustments) of the Rev. Dec. 2025 Form 1118 Schedule A.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-j/figures.ts:74`
- Note from the check: Verified verbatim in irs-1118-schj-inst-2025::sec::line-1::b01, irs-1118-face-2025::sec::face-part-ii::b01, and figures.ts:31, 74: the Rev. Dec. 2020 Schedule J line 1 instructions cross-reference 'column 18 of the corresponding Schedule A', whereas the 2025 Form 1118 Schedule A has 17 columns and column 17 is 'Total Income or (Loss) Before Adjustments'. Engine reads 0.sched_a.total_col_17; no dollar impact.

**1118-schedule-j-F7** (high confidence). Schedule J line 7 Note mispoints CFC stock dispositions to 'the previous paragraph' instead of the full section 904(f)(3) disposition rule.

- Text, `irs-1118-schj-inst-2025::sec::line-7::b04`: "For dispositions after October 22, 2004, the previous paragraph applies to certain dispositions of stock in a controlled foreign corporation (CFC). See section 904(f)(3)(D) for details."
- Text, `usc-26-2025::sec::s904::f-3-D-i`: "This paragraph shall apply to an applicable disposition in the same manner as if it were a disposition of property described in subparagraph (A), except that the exception contained in subparagraph (C)(i) shall not apply."
- Engine: answerGap() returns unsupported for all non-header fields whenever section904f3Disposition is true (though the fact comment in corporateFtcScheduleJ.ts:73-74 cites only line-7::b03 foreign trade or business property dispositions and does not mention CFC stock dispositions under section 904(f)(3)(D)).
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-j/figures.ts:82`
- Note from the check: Verified verbatim in irs-1118-schj-inst-2025::sec::line-7::b03, ::b04, usc-26-2025::sec::s904::f-3-D-i, and figures.ts:82: the line 7 Note states 'the previous paragraph applies to certain dispositions of stock in a controlled foreign corporation (CFC)', literally pointing to the immediately preceding paragraph on special ordering rules for nonrecognition/branch-loss/DCL dispositions rather than the full section 904(f)(3) disposition recapture paragraph above it (contrary to IRC § 904(f)(3)(D)(i)). Engine returns unsupported for all non-header fields when section904f3Disposition is true; no dollar impact.

**1118-schedule-j-F8** (high confidence). Schedule J instructions Examples 3 and 4 cross-reference 'Example 1 on page 1' (Example 1 is on page 2).

- Text, `irs-1118-schj-inst-2025::sec::line-9::b02`: "Example 3. Assume the same facts as in Example 1 on page 1."
- Text, `irs-1118-schj-inst-2025::sec::part-ii::b02`: "Example 4. Assume the same facts as in Example 1 on page 1."
- Text, `irs-1118-schj-inst-2025::sec::line-2::b04`: "Example 1. Corporation X has a separate limitation loss of $2,000 in its general category (line 1, column (iv)) and separate limitation income of $4,000 in its passive category (line 1, column (iii))."
- Engine: recharacterizedIncome() and yearEndBalances() implement the Example 3 and Example 4 recharacterization and Part II year-end balance rules accurately.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-j/recharacterization.ts:76`
- Note from the check: Verified verbatim in irs-1118-schj-inst-2025::sec::line-2::b04 (page 2), ::line-9::b02 (page 3), and ::part-ii::b02 (page 4): Examples 3 and 4 both state 'Assume the same facts as in Example 1 on page 1', whereas Example 1 appears on page 2. Engine implements the Example 3 and Example 4 calculations accurately in recharacterization.ts:76-101; no dollar impact.

## Candidates the check rejected

None.
