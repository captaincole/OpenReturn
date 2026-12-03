# Schedule 1 — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-1`
- **Audit date:** 2026-11-30
- **Kept findings:** 5 Class 1 / 4 Class 2 / 3 Class 3 / 1 Class 4 (13 total)
- **Worked examples in the instructions:** 4

## Class 1: the texts agree and the engine does something else or less

**schedule-1-F1** (high confidence). Line 11 does not reduce educator expenses by Form 8815 excludable savings bond interest.

- Text, `irs-1040-inst-2025::sec::adjustments-to::b02`: "You must reduce your qualified ex- penses by the following amounts. • Excludable U.S. series EE and I savings bond interest from Form 8815. • Nontaxable qualified tuition pro- gram earnings or distributions. • Any nontaxable distribution of Coverdell education savings account earnings."
- Text, `usc-26-2025::sec::s62::d-2`: "(2) Coordination with exclusions.—A deduction shall be allowed under subsection (a)(2)(D) for expenses only to the extent the amount of such expenses exceeds the amount excludable under section 135, 529(c)(1), or 530(d)(2) for the taxable year."
- Engine: Reads stated adjustments.educator_expenses.taxpayer (and .spouse on MFJ), floors at $0, and caps at $300 each without subtracting Form 8815 line 14 (which the engine computes) and with no guard when Form 8815 files. Relying on a pre-reduced fact also conflicts with Form 8815 Line 9 Worksheet, which reads Schedule 1 line 11 and requires unreduced educator expenses.
- Effect: An eligible educator with $300 of qualified expenses and $200 of excludable savings bond interest on Form 8815 line 14 receives a $300 deduction on Schedule 1 line 11 instead of $100, overstating line 11 and line 26 by $200.
- Who meets this: rare
- Code: `engine/src/federal/schedule-1/adjustments.ts:17`

**schedule-1-F2** (high confidence). Line 20 IRA compensation fails to subtract W-2 box 12 code Z nonqualified deferred compensation.

- Text, `irs-1040-inst-2025::sec::use-the-ira-deduction-worksheet-to::b01`: "5. If you received income from a nonqualified deferred compensation plan or nongovernmental section 457 plan that is included in box 1 of your Form W-2, or in box 1 of Form 1099-NEC, don't include that income on line 8 of the worksheet."
- Text, `irs-1040-inst-2025::sec::use-the-ira-deduction-worksheet-to::b02`: "The income should be shown in (a) box 11 of your Form W-2, (b) box 12 of your Form W-2 with code Z, or (c) box 15 of Form 1099-MISC."
- Text, `usc-26-2025::sec::s219::f-1`: "For purposes of this section, the term "compensation" includes earned income (as defined in section 401(c)(2)). The term "compensation" does not include any amount received as a pension or annuity and does not include any amount received as deferred compensation."
- Engine: Computes iraWages as w2.box1 minus w2.box11 plus W-2 box 12 code Q, without subtracting W-2 box 12 code Z (section 409A nonqualified deferred compensation included in box 1) even though W2FactValue stores box12 entries.
- Effect: A single filer under age 50 whose only W-2 has $5,000 in box 1, $0 in box 11, and $5,000 in box 12 code Z, and who contributes $5,000 to a traditional IRA, has $0 eligible IRA compensation ($0 deduction); the engine computes $5,000 of compensation and allows a $5,000 deduction on line 20 (overstating line 20 by $5,000).
- Who meets this: rare
- Code: `engine/src/federal/schedule-1/answers.ts:70`

**schedule-1-F3** (high confidence). Line 24f section 501(c)(18)(D) deduction omits the statutory $7,000 and 25%-of-compensation cap.

- Text, `usc-26-2025::sec::s501::c-18-D`: "in the case of a plan under which an employee may designate certain contributions as deductible— (i) such contributions do not exceed the amount with respect to which a deduction is allowable under section 219(b)(3),"
- Text, `usc-26-2025::sec::s219::b-3`: "(3) Plans under section 501(c)(18).—Notwithstanding paragraph (1), the amount allowable as a deduction under subsection (a) with respect to any contributions on behalf of an employee to a plan described in section 501(c)(18) shall not exceed the lesser of— (A) $7,000, or (B) an amount equal to 25 percent of the compensation (as defined in section 415(c)(3)) includible in the individual's gross income for such taxable year."
- Text, `irs-pub-525-2025::sec::elective-deferrals::b05`: "If you're a participant in a section 501(c)(18) plan (a trust created before June 25, 1959, funded only by employee contributions), you should have deferred no more than the lesser of $7,000 or 25% of your compensation."
- Text, `irs-pub-525-2025::sec::elective-deferrals::b09`: "The amount you contributed should be identified with code H in box 12. You may deduct the amount defer- red subject to the limits that apply. Include your deduction in the total on Schedule 1 (Form 1040), line 24f."
- Engine: Sums all Form W-2 box 12 code H entries across all W-2s (answers.ts:105-107, 131-132) and enters the rounded sum directly on line 24f (answerBindings.ts:217) with no $7,000 cap, no 25%-of-compensation cap, no per-spouse separation on joint returns, and no guard.
- Effect: A single taxpayer with $20,000 in W-2 box 1 wages and $6,000 in W-2 box 12 code H is limited to min($7,000, 25% of $20,000) = $5,000 under IRC § 219(b)(3); the engine deducts $6,000 on line 24f, overstating lines 24f, 25, and 26 by $1,000.
- Who meets this: rare
- Code: `engine/src/federal/schedule-1/answers.ts:105`

**schedule-1-F4** (high confidence). Line 8b has a stale comment claiming non-W-2G gambling winnings are not included.

- Text, `irs-1040-inst-2025::sec::line-8b::b01`: "Enter gambling winnings not attributable to a trade or business. Gambling winnings include lotteries, raffles, a lump-sum payment from the sale of a right to receive future lottery payments, etc."
- Engine: The comment at bindings.ts:35 states 'line 8b = W-2G box 1. Winnings with no W-2G have no fact and are not included.' That gap no longer exists: resolveInfo.ts:60-65 reads GAMBLING_KEYS.winningsNotOnW2G and adds it to W-2G box 1 in gamblingWinnings.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-1/bindings.ts:35`

**schedule-1-F5** (high confidence). Line 10 has a stale comment claiming lines 2a and 4 are unsupported.

- Text, `irs-1040s1-face-2025::sec::face-part-i::b02`: "10 Combine lines 1 through 7 and 9. This is your additional income. Enter here and on Form 1040, 1040-SR, or 1040-NR, line 8"
- Engine: The comment at bindings.ts:149 states 'The other terms are blank only when empty: 1, 2a, 4 are unsupported'. Lines 2a and 4 are no longer unsupported: line 2a is computed from alimony answers (answerBindings.ts:137-142) and line 4 is computed from Form 4797 line 18b when Form 4797 files (bindings.ts:45-46).
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-1/bindings.ts:149`

## Class 2: two texts disagree and the engine follows one

**schedule-1-F6** (high confidence). Line 8n: Form 1040 instructions omit Form 5471 Schedule I line 4 while Form 5471 instructions include it; engine follows Form 5471.

- Text, `irs-1040-inst-2025::sec::line-8n::b01`: "Enter on line 8n the sum of any amounts reported on lines 1a through 1h and line 2 of your Forms 5471, Schedule(s) I."
- Text, `irs-5471-inst-2025::sec::reporting-amounts-on-lines-1-through-4-on-your::b01`: "and enter the results from remaining Form 5471, Schedule I, lines 1c through 1h, 2, and 4 on Form 1120, Schedule C, line 16c; or on the comparable line of other corporate tax returns. For a noncorporate U.S. shareholder, enter the results on Schedule 1 (Form 1040), line 8n (Other income–section 951(a) inclusion), or on the comparable line of other noncorporate tax returns."
- Engine: Follows the Form 5471 instructions (5471/lines.ts:207-219, 5471/receivers.ts:99-112), summing Schedule I lines 1 through 4 (including factoringIncome on line 4) onto Schedule 1 line 8n.
- Effect: For an individual U.S. shareholder with $10,000 of CFC factoring income on Form 5471 Schedule I line 4, the engine (Form 5471 instructions) reports $10,000 on Schedule 1 line 8n, whereas literal Form 1040 line 8n instructions exclude line 4 (lowering Schedule 1 line 8n and AGI by $10,000).
- Who meets this: rare
- Code: `engine/src/federal/5471/lines.ts:207`

**schedule-1-F7** (high confidence). Line 17: Form 1040 worksheet subtracts lines 15 and 16 from S-corporation wages while Form 7206 skips them; engine follows Form 7206.

- Text, `irs-1040-inst-2025::sec::line-17::b04`: "2. Enter your net profit* and any other earned income** from the business under which the insurance plan is established, minus any deductions on Schedule 1, lines 15 and 16."
- Text, `irs-1040-inst-2025::sec::line-17::b05`: "If you were a more-than-2% shareholder in the S corporation under which the insurance plan is established, earned income is your Medicare wages (box 5 of Form W-2) from that corporation."
- Text, `irs-7206-face-2025::sec::face-page-1::b02`: "4 Enter your net profit* and any other earned income** from the trade or business under which the insurance plan is established. Don't include Conservation Reserve Program payments exempt from self-employment tax. If the business is an S corporation, skip to line 11"
- Text, `irs-7206-face-2025::sec::face-page-1::b03`: "11 Enter your Medicare wages (box 5 of Form W-2) from an S corporation in which you are a more- than-2% shareholder and in which the insurance plan is established 12 Enter any amount from Form 2555, line 45, attributable to the amount entered on line 4 or 11 above 13 Subtract line 12 from line 10 or 11, whichever applies"
- Engine: Follows Form 7206 (7206/results.ts:74-80, 7206/resolveInfo.ts:84-114), capping an S-corporation shareholder's line 17 deduction at W-2 box 5 Medicare wages minus Form 2555 line 45 without subtracting Schedule 1 lines 15 and 16 from an unrelated Schedule C or F business.
- Effect: A more-than-2% S-corporation shareholder with $10,000 Medicare wages, $10,000 health premiums, and $3,000 on Schedule 1 lines 15-16 from a separate Schedule C business gets a $10,000 deduction under Form 7206 (engine) vs. $7,000 under a literal reading of Form 1040 Worksheet line 2 ($3,000 difference in line 17 and AGI).
- Who meets this: rare
- Code: `engine/src/federal/7206/results.ts:74`

**schedule-1-F8** (high confidence). Line 20: Form 1040 instructions give Qualifying Surviving Spouse the joint-return IRA phaseout while IRC § 219(g) gives the single tier; engine follows instructions.

- Text, `irs-1040-inst-2025::sec::your-ira-spouse-s-ira::b01`: "• Single, head of household, or married filing separately and you lived apart from your spouse for all of 2025, enter $89,000. • Qualifying surviving spouse, enter $146,000. 2a. 2b. • Married filing jointly, enter $146,000 in both columns."
- Text, `irs-1040-inst-2025::sec::ira-deduction-worksheet-continued::b01`: "• Married filing jointly or qualifying surviving spouse, multiply by 35% (0.35) (or by 40% (0.40) in the column for the IRA of a person who is age 50 or older at the end of 2025)."
- Text, `usc-26-2025::sec::s219::g-3`: "(i) In the case of a taxpayer filing a joint return, $80,000. (ii) In the case of any other taxpayer (other than a married individual filing a separate return), $50,000. (iii) In the case of a married individual filing a separate return, zero."
- Text, `usc-26-2025::sec::s219::g-2`: "(ii) $10,000 ($20,000 in the case of a joint return)."
- Engine: Follows the Form 1040 instructions (iraDeduction.ts:15, 19, 23-24, 97, 112-117), giving Qualifying Surviving Spouse the $146,000 upper threshold, $20,000 phaseout range, and 35%/40% phaseout multipliers.
- Effect: A covered Qualifying Surviving Spouse under age 50 with $100,000 MAGI and a $7,000 traditional IRA contribution gets a $7,000 deduction under the instructions (engine) vs. $0 under IRC § 219(g)(3)(B)(ii) ($7,000 difference in line 20 and AGI); at $85,000 MAGI, gets $7,000 vs. $2,800 ($4,200 difference).
- Who meets this: rare
- Code: `engine/src/federal/schedule-1/iraDeduction.ts:15`

**schedule-1-F9** (high confidence). Line 21: Form 4563 requires allocating unrelated deductions while Pub. 970 Worksheet 4-1 allows the full student loan interest deduction; engine follows Pub. 970.

- Text, `irs-4563-form-2025::sec::filing-form-1040-or-1040-sr::b01`: "Deductions and credits that are not definitely related to a particular type of income must be allocated between your excluded income and your other income to find the amount you can take on your tax return."
- Text, `irs-pub-970-2025::sec::student-loan-interest-deduction-worksheet::b02`: "8. Enter the amount of income from American Samoa you are excluding (Form 4563, line 15) . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 8."
- Text, `irs-pub-970-2025::sec::student-loan-interest-deduction-worksheet::b03`: "14. Student loan interest deduction. Subtract line 13 from line 1. Enter the result here and on Schedule 1 (Form 1040), line 21."
- Engine: Follows Pub. 970 Worksheet 4-1 (studentLoanInterest.ts:58, 99-135), adding Form 4563 line 15 back to MAGI and allowing the entire worksheet deduction on Schedule 1 line 21 without allocating between excluded American Samoa income and U.S. gross income.
- Effect: A single filer with $30,000 U.S. gross income, $30,000 excluded American Samoa income (Form 4563 line 15), and $2,500 qualified student loan interest gets a $2,500 deduction under Pub. 970 (engine) vs. $1,250 if prorated 50% under Form 4563 instructions ($1,250 difference in line 21 and AGI).
- Who meets this: rare
- Code: `engine/src/federal/schedule-1/studentLoanInterest.ts:99`

## Class 3: a text is unclear, in error, or not in the library

**schedule-1-F10** (high confidence). Line 1 refund worksheet cites 2024 Schedule A line 5d instead of line 5a for state and local income taxes.

- Text, `irs-1040-inst-2025::sec::line-7::b03`: "1. Enter the income tax refund from Form(s) 1099-G (or similar statement). But don't enter more than the amount of your state and local income taxes shown on your 2024 Schedule A, line 5d"
- Text, `cfr-26-2025::sec::s1.111-1::a-2`: "Furthermore, the term "recovery" does not include the gain resulting from the receipt of an amount on account of a section 111 item which, together with previous such receipts, exceeds the deduction or credit previously allowed for such item."
- Engine: Line 1 is currently guarded in the unsupported list (bindings.ts:244), so the engine does not evaluate the State and Local Income Tax Refund Worksheet.
- Effect: For a taxpayer with $2,000 of 2024 state income tax (Schedule A line 5a), $5,000 of real estate tax (line 5b; line 5d = $7,000), and a $2,500 refund, following line 5d literally allows $2,500 instead of capping at $2,000 (up to $500 difference); no dollars in the engine today because line 1 is unsupported.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-1/bindings.ts:244`

**schedule-1-F11** (high confidence). Uncodified TCJA § 11051(c) statutory note grandfathering pre-2019 alimony rules is not in the statutory library.

- Text, `irs-1040-inst-2025::sec::lines-2a-and-2b::b01`: "Enter amounts received as alimony or separate maintenance pursuant to a di- vorce or separation agreement entered into on or before December 31, 2018, unless that agreement was changed after December 31, 2018, to expressly pro- vide that alimony received isn't included in your income."
- Text, `usc-26-2025::sec::s62::a-10`: "[(10) Repealed. Pub. L. 115–97, title I, § 11051(b)(2)(A), Dec. 22, 2017, 131 Stat. 2089].—"
- Text, `cfr-26-2025::sec::s1.71-1t::a`: "A-1 Alimony or separate maintenance payments are, under section 71, included in the gross income of the payee spouse and, under section 215, allowed as a deduction from the gross income of the payor spouse."
- Engine: Follows the 2025 Form 1040 instructions (answers.ts:36-40, answerBindings.ts:112, 137-142, 199-202): includes alimony received on line 2a (and in IRA compensation on line 20) and deducts alimony paid on line 19a only for agreements entered into on or before December 31, 2018 not modified after 2018 to opt out.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-1/answers.ts:36`

**schedule-1-F12** (high confidence). Instructions are silent on where to report SEC, CFTC, and State false claims act whistleblower attorney fees under IRC § 62(a)(21)(A)(ii).

- Text, `irs-1040-inst-2025::sec::line-24i::b01`: "Enter attorney fees and court costs you paid in connection with an award from the IRS for information you provided that helped the IRS detect tax law viola- tions, up to the amount of the award in- cludible in your gross income."
- Text, `irs-1040-inst-2025::sec::line-24z::b01`: "Leave line 24z blank."
- Text, `usc-26-2025::sec::s62::a-21`: "(A) In general.—Any deduction allowable under this chapter for attorney fees and court costs paid by, or on behalf of, the taxpayer in connection with any award under— (i) section 7623(b), or (ii) in the case of taxable years beginning after December 31, 2017, any action brought under— (I) section 21F of the Securities Exchange Act of 1934 (15 U.S.C. 78u–6), (II) a State false claims act, including a State false claims act with qui tam provisions, or (III) section 23 of the Commodity Exchange Act (7 U.S.C. 26)."
- Engine: Copies stated whistleblowerAwardFees (documented in facts/kinds/adjustments.ts:22-23 as IRS whistleblower award fees) to line 24i (answerBindings.ts:219) and leaves line 24z unsupported (bindings.ts:266-267), with no separate line or fact for SEC, CFTC, or State false claims act whistleblower fees.
- Effect: A taxpayer who pays $10,000 of attorney fees on a $50,000 SEC or CFTC whistleblower award is entitled to a $10,000 above-the-line deduction under IRC § 62(a)(21)(A)(ii), for which the 2025 Schedule 1 instructions provide no reporting line.
- Who meets this: rare
- Code: `engine/src/federal/schedule-1/answerBindings.ts:219`

## Class 4: a possible loophole

**schedule-1-F13** (high confidence). Lines 24h and 24i accept stated attorney fee deductions with no gross-income cap check.

- Text, `irs-1040-inst-2025::sec::line-24h::b01`: "Enter attorney fees and court costs for actions involving certain unlawful dis- crimination claims, but only to the ex- tent of gross income from such actions (see Pub. 525)."
- Text, `irs-1040-inst-2025::sec::line-24i::b01`: "Enter attorney fees and court costs you paid in connection with an award from the IRS for information you provided that helped the IRS detect tax law viola- tions, up to the amount of the award in- cludible in your gross income."
- Text, `usc-26-2025::sec::s62::a-21`: "(B) May not exceed award.—Subparagraph (A) shall not apply to any deduction in excess of the amount includible in the taxpayer's gross income for the taxable year on account of such award."
- Engine: Copies stated discriminationClaimFees directly to line 24h and whistleblowerAwardFees directly to line 24i (answerBindings.ts:218-219), relying solely on fact comments in facts/kinds/adjustments.ts:20-23 without modeling judgment/award gross income or checking the deduction even against Form 1040 line 9 total income.
- Effect: A taxpayer with $20,000 of unlawful discrimination settlement income (or $20,000 total income on Form 1040 line 9) who states $35,000 of attorney fees gets a $35,000 deduction on line 24h instead of $20,000, overstating line 25 and line 26 by $15,000 (and likewise for line 24i).
- Who meets this: rare
- Code: `engine/src/federal/schedule-1/answerBindings.ts:218`

## Candidates the check rejected

None.
