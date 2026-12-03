# Schedule R — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-r`
- **Audit date:** 2026-12-02
- **Kept findings:** 6 Class 1 / 1 Class 2 / 4 Class 3 / 0 Class 4 (11 total)
- **Worked examples in the instructions:** 6

## Class 1: the texts agree and the engine does something else or less

**schedule-r-F1** (high confidence). Resolver AGI floor omits Schedule 1 deductions/losses and Form 4972/8915-F pension exclusions, wrongly suppressing Schedule R.

- Text, `irs-1040sr-inst-2025::sec::income-limits::b01`: "If your AGI or your nontaxable pensions, annuities, or disability income are equal to or more than the income limits, you can't take the credit."
- Text, `irs-1040sr-inst-2025::sec::table-1-income-limits::b01`: "* AGI is the amount on Form 1040 or 1040-SR, line 11a."
- Text, `irs-1040sr-inst-2025::sec::table-1-income-limits::b01`: "married filing separately and you lived apart from your spouse for all of 2025 $12,500 or more $3,750"
- Text, `usc-26-2025::sec::s22::d`: "If the adjusted gross income of the taxpayer exceeds— (1) $7,500 in the case of a single individual, (2) $10,000 in the case of a joint return, or (3) $5,000 in the case of a married individual filing a separate return, the section 22 amount shall be reduced by one-half of the excess"
- Engine: resolveScheduleRInfo (resolveInfo.ts:63-71, 110-116) suppresses Schedule R (mustFile = false) whenever scheduleRAgiFloor(inputs, joint) >= agiLimit(...). scheduleRAgiFloor starts from agiFloor (schedule-eic/possible.ts:252-272) and adds 100% of rowTaxable(row) for every employer-plan Form 1099-R without code G or H. agiFloor omits Schedule 1 Part I negative lines computed by the engine (line 8a NOL deduction, line 8d Form 2555 foreign earned income exclusion, line 4 Form 4797 ordinary loss) and Schedule 1 Part II adjustments computed by the engine (lines 11 educator expenses, 12 Form 2106, 14 Form 3903 moving expenses, 17 Form 7206 self-employed health insurance, 18 early withdrawal penalty, 21 student loan interest deduction, 23 Form 8853 Archer MSA deduction, and 24j foreign housing deduction). scheduleRAgiFloor also ignores Form 4972 lump-sum elections (excluded from Form 1040 line 5b and AGI) and Form 8915-F 3-year disaster spreads.
- Effect: An MFS taxpayer age 66 who lived apart all year (spouse itemizes, standard deduction $0) with $13,000 W-2 wages and a $2,000 early withdrawal penalty on Form 1099-INT box 2 (Schedule 1 line 18) has actual AGI (Form 1040 line 11a) of $11,000 (< $12,500 limit), taxable income $11,000 (tax > $1,100), and Schedule R credit of $113 (line 12 = $3,750, line 17 = $3,000, line 19 = $750, line 20 = line 22 = $113). The engine computes scheduleRAgiFloor = $13,000 >= $12,500, suppresses Schedule R, and awards $0 — understating the credit by $113 (or up to $563 for MFS / $750 for Single/MFJ with an NOL, Form 4972, or Form 8915-F).
- Who meets this: common
- Code: `engine/src/federal/schedule-r/resolveInfo.ts:63`
- Note from the check: Verified in resolveInfo.ts:63-71,110-116 and schedule-eic/possible.ts:147-158,252-272. Distinct Schedule R bug (extends shared agiFloor omissions seen in 8880-F2 with scheduleRAgiFloor's own inclusion of Form 4972 lump-sum and Form 8915-F spread pensions).

**schedule-r-F2** (high confidence). Age-65 test ignores date of death for taxpayers or spouses who died in 2025 before attaining age 65.

- Text, `usc-26-2025::sec::s22::b`: "(1) who has attained age 65 before the close of the taxable year, or"
- Text, `usc-26-2025::sec::s443::a`: "(2) Taxpayer not in existence for entire taxable year.—When the taxpayer is in existence during only part of what would otherwise be his taxable year."
- Text, `cfr-26-2025::sec::s1.443-1::a-2-p2`: "Although the return of a decedent is a return for the short period beginning with the first day of his last taxable year and ending with the date of his death,"
- Text, `cfr-26-2025::sec::s1.151-1::c-2`: "In no event shall the additional exemption for old age be allowed with respect to a spouse who dies before attaining the age of 65 even though such spouse would have attained the age of 65 before the close of the taxable year of the taxpayer."
- Text, `irs-1040sr-inst-2025::sec::age-65::b01`: "If you are preparing a return for someone who died in 2025, consider the taxpayer to be age 65 at the end of 2025 if they were age 65 or older on the day before their death. For example, if the taxpayer was born on February 14, 1960, and died on February 13, 2025, the taxpayer is considered age 65"
- Engine: Although the engine already accepts identity.date_of_death and identity.spouse.date_of_death (engine/src/facts/kinds/deceasedTaxpayer.ts:22-25), resolveScheduleRInfo (resolveInfo.ts:84-85) and boxes.ts:33,38 (via filingInfoResolvers.ts:102,108) determine age 65 solely from bornBeforeJan2_1961(dob), ignoring date of death with no guard.
- Effect: An MFS taxpayer who lived apart all year (spouse itemizes, standard deduction $0), born October 1, 1960, and died June 1, 2025 (not disabled) with $10,000 AGI and $0 nontaxable benefits died at age 64 and is entitled to $0 credit. The engine treats them as age 65, checks Box 8, and awards $188 (line 10 = $3,750, line 17 = $2,500, line 19 = $1,250, line 20 = line 22 = $188), overstating the credit by $188 (or up to $375 on an MFJ return where a spouse born in 1960 died before turning 65, triggering Box 3 $7,500 instead of Box 7 $5,000).
- Who meets this: rare
- Code: `engine/src/federal/schedule-r/resolveInfo.ts:84`
- Note from the check: Verified in resolveInfo.ts:84-85, boxes.ts:33,38, and filingInfoResolvers.ts:102,108; identity.date_of_death and identity.spouse.date_of_death exist (deceasedTaxpayer.ts:22-25) but are ignored. Distinct IRC § 22(b)(1) violation on Schedule R (cross-ref 1040-F40, schedule-1-a-F3).

**schedule-r-F3** (high confidence). U.S. citizen or resident alien requirement is not checked, allowing nonresident and dual-status aliens to claim the credit.

- Text, `usc-26-2025::sec::s22::f`: "(f) Nonresident alien ineligible for credit.—No credit shall be allowed under this section to any nonresident alien."
- Text, `cfr-26-2025::sec::s1.37-1::d`: "No credit is allowed under section 37 to any individual for any taxable year during which that individual is at any time a nonresident alien unless the individual is treated, by reason of an election under section 6013 (g) or (h), as a resident of the United States for that taxable year."
- Text, `irs-1040sr-inst-2025::sec::u-s-citizen-or-resident-alien::b01`: "You must be a U.S. citizen or resident alien (or be treated as a resident alien) to take the credit. Generally, you can't take the credit if you were a nonresident alien at any time during the tax year."
- Engine: resolveScheduleRInfo (resolveInfo.ts:35-36, 80-157) neither asks whether the taxpayer or spouse was a nonresident alien at any time during 2025 (unlike Schedule EIC, which asks eic.nonresident_alien) nor checks existing nonresident-alien facts on record (eic.nonresident_alien or Form 4563 usCitizenOrResident: false via nonresidentAlienGap).
- Effect: An MFS dual-status alien age 66 who lived apart all year (spouse itemizes, standard deduction $0; nonresident alien during part of 2025 with no § 6013(g)/(h) election, e.g., eic.nonresident_alien: true) with $10,000 AGI and $0 nontaxable benefits is ineligible under IRC § 22(f) ($0 credit). The engine files Schedule R and awards $188 (or up to $750 for Single/HOH/QSS).
- Who meets this: rare
- Code: `engine/src/federal/schedule-r/resolveInfo.ts:80`
- Note from the check: Verified in resolveInfo.ts:35-36,80-157; neither asks citizenship/residency nor checks eic.nonresident_alien or Form 4563 nonresidentAlienGap. Distinct IRC § 22(f) violation on Schedule R (cross-ref 1040-F38).

**schedule-r-F4** (high confidence). Taxable disability income omits W-2/section 105(a) accident or health plan pay and disability pensions received between minimum and mandatory retirement age.

- Text, `usc-26-2025::sec::s22::c-2-B-iii`: "the term "disability income" means the aggregate amount includable in the gross income of the individual for the taxable year under section 72 or 105(a) to the extent such amount constitutes wages (or payments in lieu of wages) for the period during which the individual is absent from work on"
- Text, `usc-26-2025::sec::s105::a`: "amounts received by an employee through accident or health insurance for personal injuries or sickness shall be included in gross income to the extent such amounts (1) are attributable to contributions by the employer which were not includible in the gross income of the employee, or (2) are paid by"
- Text, `irs-1040sr-inst-2025::sec::disability-income::b01`: "Disability income must meet both of the following requirements. 1. It must be paid under your employer's accident or health plan or pension plan. 2. It must be included in your income as wages (or payments instead of wages) for the time you are absent from work because of permanent and total"
- Text, `irs-1040sr-inst-2025::sec::disability-income::b02`: "For purposes of the credit for the elderly or the disabled, disability income doesn't include amounts you receive after you reach mandatory retirement age. Mandatory retirement age is the age set by your employer at which you would have had to retire, had you not become disabled."
- Engine: resolveScheduleRInfo (resolveInfo.ts:31-35, 86) and disabilityWages (engine/src/federal/1040/disabilityPensions.ts:57-69) include only Form 1099-R employer-plan code 3 distributions where beforeMinimumRetirementAge === true (Form 1040 line 1h). This omits (1) employer accident or health plan disability pay under IRC § 105(a) reported on Form W-2 (even when W2FactValue.box13.thirdPartySickPay is true, with no guard), and (2) Form 1099-R code 3 disability pensions received after the employer's minimum retirement age (Form 1040 lines 5a/5b, beforeMinimumRetirementAge === false) but before mandatory retirement age (most employers, including most federal agencies per Pub. 721 p. 20, have no mandatory retirement age).
- Effect: An MFS taxpayer age 60 living apart all year (spouse itemizes, standard deduction $0) retired on permanent and total disability who receives $10,000 of taxable disability income either on Form W-2 with box13.thirdPartySickPay: true or on Form 1099-R code 3 after minimum retirement age 57 with no mandatory retirement age (beforeMinimumRetirementAge: false) is entitled to $188 credit (line 10 = $3,750, line 11 = $10,000, line 12 = $3,750, line 17 = $2,500, line 19 = $1,250, line 20 = line 22 = $188). The engine computes disabilityIncome = 0, classifies the taxpayer as not qualified, suppresses Schedule R, and awards $0 — understating the credit by $188 (or $26 for a Single filer at $16,000 AGI with standard deduction $15,750, and up to $750 for Single/MFJ with sufficient tax).
- Who meets this: common
- Code: `engine/src/federal/1040/disabilityPensions.ts:57`
- Note from the check: Verified in resolveInfo.ts:31-35,86, 1040/disabilityPensions.ts:57-69, and facts/kinds/wages.ts:51 (box13.thirdPartySickPay). Omits both W-2/IRC § 105(a) disability pay and Form 1099-R code 3 disability pensions received between minimum and mandatory retirement age.

**schedule-r-F5** (high confidence). Line 13a treats an unsupported or waiting Form 1040 line 6b as $0, overstating nontaxable social security benefits.

- Text, `irs-1040sr-face-2025::sec::face-part-iii::b01`: "13 Enter the following pensions, annuities, or disability income that you (and your spouse if filing jointly) received in 2025. a Nontaxable part of social security benefits and nontaxable part of railroad retirement benefits treated as social security (see instructions)"
- Text, `irs-1040sr-inst-2025::sec::line-13a::b01`: "Also, enter any tier 1 railroad retirement benefits treated as social security that aren't taxable. If any of your social security or equivalent railroad retirement benefits are taxable, the amount to enter on this line is generally the difference between the amounts entered on Form 1040 or 1040-SR,"
- Text, `usc-26-2025::sec::s22::c-3`: "The reduction under this paragraph is an amount equal to the sum of the amounts received by the individual (or, in the case of a joint return, by either spouse) as a pension or annuity or as a disability benefit— (i) which is excluded from gross income and payable under— (I) title II of the Social"
- Engine: bindings.ts:112-117 computes atLeast(0, line6a - sum(form['form-1040.line.6b'])). In Form 1040 (1040/income.ts:182-239), a legitimately zero taxable amount returns the number 0, whereas line 6b returns unsupported(...) for a traditional IRA contribution (Pub. 590-A), Form 8839 adoption benefit exclusion, or Form 2555, and returns undefined while waiting on Form 4563 line 15. Because makeFormAccessor maps non-ok results to undefined, sum(...) silently treats an unsupported or waiting line 6b as $0 and counts 100% of line 6a as nontaxable.
- Effect: An MFS taxpayer age 66 living apart all year (spouse itemizes, standard deduction $0) with $6,000 SSA-1099 benefits, $35,000 tax-exempt interest, $5,000 wages, and a $2,000 traditional IRA contribution (making Form 1040 line 6b unsupported under PUB_590A_GAP) has 85% ($5,100) taxable SS and only $900 nontaxable SS on line 13a (AGI $8,100, line 17 = $1,550, line 18 = $2,450, line 19 = $1,300, credit = $195). The engine treats unsupported line 6b as $0, enters $6,000 on line 13a, drives line 19 negative, and awards $0 instead of propagating unsupported (a $195 understatement).
- Who meets this: rare
- Code: `engine/src/federal/schedule-r/bindings.ts:112`
- Note from the check: Verified in bindings.ts:112-117, 1040/income.ts:182-239,273-287, and defineForm.ts:143-146. sum(form['form-1040.line.6b']) silently coerces an unsupported or waiting Form 1040 line 6b to $0 instead of propagating the gap or waiting.

**schedule-r-F6** (high confidence). Line 21 silently treats unsupported or waiting Schedule 3 lines 1, 2, and 6l as $0 instead of propagating gaps.

- Text, `irs-1040sr-face-2025::sec::face-part-iii::b02`: "21 Tax liability limit. Enter the amount from the Credit Limit Worksheet in the instructions"
- Text, `irs-1040sr-inst-2025::sec::line-21::b01`: "1. Enter the amount from Form 1040 or 1040-SR, line 18 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 1. 2. Enter the amount from Schedule 3 (Form 1040), lines 1, 2, and 6l . . . . . . . . . . . . . . . . . 2. 3. Subtract line 2 from line 1. Enter this amount on Schedule R (Form 1040),"
- Text, `usc-26-2025::sec::s26::a`: "(a) Limitation based on amount of tax.—The aggregate amount of credits allowed by this subpart for the taxable year shall not exceed the sum of— (1) the taxpayer's regular tax liability for the taxable year reduced by the foreign tax credit allowable under section 27, and (2) the tax imposed by"
- Engine: bindings.ts:170-181 computes tax - sum(form['schedule-3.0.line.1'], form['schedule-3.0.line.2'], form['schedule-3.0.line.6l']). Because makeFormAccessor (defineForm.ts:145-146) returns undefined for any unsupported(...) or blocked field, sum(...) silently treats an unsupported or waiting Schedule 3 line 1 (Form 1116 gap), line 2 (Form 2441 gap/wait), or line 6l (Form 8978 gap) as $0. Unlike other credit forms (Forms 8880, 8863, 8936, 8396, 8859, 8801, 8834, 8911, 8912), Schedule R does not call foreignTaxCreditGap(form, info) or line6lGap(info) and does not check Form 2441 for gaps or pending inputs.
- Effect: An MFS taxpayer age 66 living apart all year (spouse itemizes, standard deduction $0) with $10,000 AGI ($0 nontaxable benefits), Form 1040 line 18 tax of $1,000, Schedule R line 20 tentative credit of $188, and a $900 foreign tax credit on Form 1116 hitting an engine gap (e.g., K-1 foreign tax or currency gap making schedule-3.0.line.1 unsupported) has a true line 21 limit of $100 and line 22 credit of $100. The engine treats the unsupported line as $0, sets line 21 = $1,000, and awards $188 — overstating the credit by $88 (or by $188 if prior credits equal or exceed $1,000).
- Who meets this: rare
- Code: `engine/src/federal/schedule-r/bindings.ts:170`
- Note from the check: Verified in bindings.ts:170-181, schedule-3/bindings.ts:44,46,126-129, and defineForm.ts:143-146. Unlike Form 8880 (credit.ts:39-44), Schedule R does not check foreignTaxCreditGap, line6lGap, or Form 2441 gap/wait status (cross-ref 8880-F4, 8396-F1 pattern).

## Class 2: two texts disagree and the engine follows one

**schedule-r-F7** (high confidence). Instructions and IRC § 22(b)(2) disagree on whether an under-65 disabled spouse with $0 taxable disability income is a qualified individual on a joint return.

- Text, `usc-26-2025::sec::s22::b`: "For purposes of this section, the term "qualified individual" means any individual— (1) who has attained age 65 before the close of the taxable year, or (2) who retired on disability before the close of the taxable year and who, when he retired, was permanently and totally disabled."
- Text, `usc-26-2025::sec::s22::c-2-A`: "(ii) $7,500 in the case of a joint return where both spouses are qualified individuals,"
- Text, `usc-26-2025::sec::s22::c-2-B-ii`: "(I) if both spouses have not attained age 65 before the close of the taxable year, the initial amount shall not exceed the sum of such spouses' disability income,"
- Text, `irs-1040sr-inst-2025::sec::qualified-individual::b01`: "2. You were under age 65 (discussed later) at the end of 2025 and all three of the following statements are true. a. You retired on permanent and total disability. (See Permanent and Total Disability, later). b. You receive taxable disability income for 2025. c. On January 1, 2025, you had not"
- Text, `irs-1040sr-inst-2025::sec::figure-a-are-you-a-qualified-individual-start-here::b01`: "Did you receive taxable disability benefits during the tax year?"
- Engine: Follows the Schedule R instructions: personStatus (boxes.ts:18-28) returns 'not' when disabilityIncome <= 0, and resolveScheduleRInfo (resolveInfo.ts:90) asks retired_on_disability only when (income(person) ?? 0) > 0, so an under-65 disabled spouse with $0 taxable disability income is not treated as a qualified individual.
- Effect: For an MFJ couple both under 65 and retired on permanent and total disability where Spouse A has $7,500 taxable disability income and Spouse B has $0 taxable disability income, AGI $10,000, $0 countable nontaxable benefits, and $1,200 tax on Form 1040 line 18 (e.g., from excess APTC repayment or Form 4972/6251): following the instructions, the engine checks Box 4 (initial amount $5,000, credit $750); under IRC § 22(b)(2), § 22(c)(2)(A)(ii), and § 22(c)(2)(B)(ii)(I) (and Part I Box 5 face text), both spouses qualify, Box 5 applies (initial amount $7,500, combined disability income $7,500 + $0 = $7,500, credit $1,125) — a $375 credit difference (and at $21,000 AGI, $0 under the instructions' $20,000 limit vs up to $300 under the statute's $25,000 limit).
- Who meets this: rare
- Code: `engine/src/federal/schedule-r/boxes.ts:18`
- Note from the check: Verified in boxes.ts:18-28 and resolveInfo.ts:90. Engine follows Schedule R instructions/Figure A over IRC § 22(b)(2) and § 22(c)(2)(A)(ii)/(B)(ii)(I); real dollar divergence up to $375 on MFJ Box 4 vs. Box 5 when both under-65 spouses retired on P&TD and one has $0 taxable disability income.

## Class 3: a text is unclear, in error, or not in the library

**schedule-r-F8** (high confidence). Instructions prose contradicts its own example and 26 CFR § 1.151-1(c)(2) on age-65 cutoff for a decedent dying on the day before their 65th birthday.

- Text, `irs-1040sr-inst-2025::sec::age-65::b01`: "If you are preparing a return for someone who died in 2025, consider the taxpayer to be age 65 at the end of 2025 if they were age 65 or older on the day before their death. For example, if the taxpayer was born on February 14, 1960, and died on February 13, 2025, the taxpayer is considered age 65"
- Text, `cfr-26-2025::sec::s1.151-1::c-2`: "For the purposes of the old-age exemption, an individual attains the age of 65 on the first moment of the day preceding his sixty-fifth birthday. Accordingly, an individual whose sixty-fifth birthday falls on January 1 in a given year attains the age of 65 on the last day of the calendar year"
- Text, `cfr-26-2025::sec::s1.443-1::a-2-p2`: "Although the return of a decedent is a return for the short period beginning with the first day of his last taxable year and ending with the date of his death,"
- Engine: Schedule R ignores identity.date_of_death and identity.spouse.date_of_death completely and checks only bornBeforeJan2_1961(dob) (resolveInfo.ts:84-85; boxes.ts:33,38). Thus for the boundary case (born Feb. 14, 1960, died Feb. 13, 2025), the engine treats the decedent as age 65 (matching the example and 26 CFR § 1.151-1(c)(2)), while failing for decedents dying before attaining age 65 (reported in schedule-r-F2).
- Effect: For a decedent born Feb. 14, 1960 who died Feb. 13, 2025 (attaining age 65 on the first moment of Feb. 13, 2025, the date of death, not Feb. 12, the day before death), the instructions' prose ('on the day before their death') would deny age-65 status ($0 credit) whereas its own example and 26 CFR § 1.151-1(c)(2) grant age-65 status (up to $750 credit for Single or $375 differential on MFJ).
- Who meets this: rare
- Code: `engine/src/federal/schedule-r/resolveInfo.ts:84`
- Note from the check: Verified verbatim internal contradiction in irs-1040sr-inst-2025::sec::age-65::b01 ('on the day before their death' vs. its own Feb. 14, 1960 / Feb. 13, 2025 example matching 26 CFR § 1.151-1(c)(2) and § 1.443-1(a)(2)).

**schedule-r-F9** (high confidence). Printed Physician's Statement omits the terminal-illness prong of permanent and total disability.

- Text, `usc-26-2025::sec::s22::e`: "(3) Permanent and total disability defined.—An individual is permanently and totally disabled if he is unable to engage in any substantial gainful activity by reason of any medically determinable physical or mental impairment which can be expected to result in death or which has lasted or can be"
- Text, `irs-1040sr-inst-2025::sec::instructions-for-physician-s-statement::b01`: "2. A physician determines that the disability has lasted or can be expected to last continuously for at least a year or can lead to death."
- Text, `irs-1040sr-inst-2025::sec::physician-s-statement-keep-for-your-records::b01`: "A The disability has lasted or can be expected to last continuously for at least a year . . . . . . . . Physician's signature Date B There is no reasonable probability that the disabled condition will ever improve . . . . . . . . ."
- Engine: The engine does not generate or validate the record-retention Physician's Statement and asks only the boolean elderly_or_disabled.physician_statement_on_file for Part II (bindings.ts:86-89); leaving Part II unchecked does not block Part III.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/schedule-r/bindings.ts:86`
- Note from the check: Verified textual omission in irs-1040sr-inst-2025::sec::physician-s-statement-keep-for-your-records::b01 Line A relative to IRC § 22(e)(3) and the preceding Instructions for Physician's Statement.

**schedule-r-F10** (high confidence). Substantial gainful activity, sheltered employment, and mandatory-retirement-age rules rely on former Temp. Reg. § 7.105-1 (26 CFR Part 7) not held in the library.

- Text, `irs-1040sr-inst-2025::sec::permanent-and-total-disability::b01`: "Substantial gainful activity is the performance of significant duties over a reasonable period of time while working for pay or profit, or in work generally done for pay or profit. Full-time work (or part-time work done at your employer's convenience) in a competitive work situation for at least"
- Text, `irs-1040sr-inst-2025::sec::permanent-and-total-disability::b05`: "The fact that one has accepted sheltered employment isn't proof of the person's ability to engage in substantial gainful activity."
- Text, `irs-1040sr-inst-2025::sec::disability-income::b02`: "For purposes of the credit for the elderly or the disabled, disability income doesn't include amounts you receive after you reach mandatory retirement age. Mandatory retirement age is the age set by your employer at which you would have had to retire, had you not become disabled."
- Text, `usc-26-2025::sec::s22::e`: "An individual is permanently and totally disabled if he is unable to engage in any substantial gainful activity by reason of any medically determinable physical or mental impairment"
- Engine: For substantial gainful activity and sheltered employment, the engine does not evaluate work facts and relies solely on the taxpayer's stated boolean elderly_or_disabled.*_retired_on_disability (resolveInfo.ts:87-90; boxes.ts:18-28). For mandatory retirement age, the engine never asks or checks it and substitutes Form 1040's beforeMinimumRetirementAge flag (disabilityPensions.ts:57; resolveInfo.ts:31-34; see schedule-r-F4).
- Effect: no dollars (for SGA/sheltered-employment statutory authority gap; dollar effect of substituting minimum for mandatory retirement age is in schedule-r-F4)
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-r/resolveInfo.ts:87`
- Note from the check: Library limit: SGA, sheltered employment, and mandatory-retirement-age rules originate in former Temp. Reg. § 7.105-1 (26 CFR Part 7), outside the library.

**schedule-r-F11** (high confidence). Pre-1977 disability retirement transitional rule relies on an uncodified statutory note not held in the library.

- Text, `irs-1040sr-inst-2025::sec::under-age-65::b01`: "If you retired on disability before 1977, and weren't permanently and totally disabled at the time, you can qualify for the credit if you were permanently and totally disabled on January 1, 1976, or January 1, 1977."
- Text, `usc-26-2025::sec::s22::b`: "(2) who retired on disability before the close of the taxable year and who, when he retired, was permanently and totally disabled."
- Text, `cfr-26-2025::sec::s1.37-3::d-3-ii`: "(ii) The individual was not permanently and totally disabled at the time of retirement (and was not permanently and totally disabled either on January 1, 1976, or on January 1, 1977, if the individual retired before the later date on disability"
- Engine: The engine does not model pre-1977 retirement dates separately and takes the taxpayer's stated boolean elderly_or_disabled.*_retired_on_disability (resolveInfo.ts:87-90). In tax year 2025, anyone who retired from adult employment before 1977 is already age 65 or older and qualifies automatically by age.
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-r/resolveInfo.ts:87`
- Note from the check: Library limit: pre-1977 disability retirement transitional rule in 2025 instructions rests on an uncodified statutory note absent from codified usc-26-2025 § 22(b)(2).

## Candidates the check rejected

None.
