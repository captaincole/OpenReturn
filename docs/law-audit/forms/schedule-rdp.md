# Schedule RDP (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-rdp`
- **Audit date:** 2026-12-02
- **Kept findings:** 11 Class 1 / 3 Class 2 / 5 Class 3 / 0 Class 4 (19 total)
- **Worked examples in the instructions:** 4

## Class 1: the texts agree and the engine does something else or less

**schedule-rdp-F2** (high confidence). Separate California RDP returns do not split community income on lines without a Column C box.

- Text, `ftb-pub-737-2025::sec::division-of-income::b01`: "If the state of domicile is a community property state, when filing separate returns, each RDP reports half of the community property plus all separate income on his or her return."
- Text, `ftb-pub-737-2025::sec::page-6-ftb-pub-737-2025::b02`: "Income from separate property is income of the RDP who owns the property. When filing separate returns, the domicile of the RDP who earns the income determines the division of income between the RDPs."
- Text, `ca-rtc-2025::sec::s18521::d`: "A separate return filed by a domestic partner of a registered domestic partnership shall be subject to the same conditions and limitations applicable to the separate return of a spouse."
- Text, `cfr-26-2025::sec::s1.66-1::a`: "Married individuals domiciled in a community property state who do not elect to file a joint individual Federal income tax return under section 6013 generally must report half of the total community income earned by the spouses during the taxable year except at times when one of the following"
- Engine: On a Married/RDP Filing Separately return (mode === "separate"), Schedule RDP copies Form 1040 lines 1a-7a and Schedule 1 lines 1-26 straight into Column A (sources.ts:51-53), leaves Column B blank (worksheet.ts:38-41), has no Column C adjustment box on 48 detail lines including W-2 wages (1a), taxable interest (2b), and ordinary dividends (3b) (rows.ts:58-175), and has no unsupported guard for separate returns. Because federal Form 1040 in the engine sums the filer's own W-2/1099 documents in full without reading Form 8958 (federal/1040/income.ts:32-39), Schedule RDP silently outputs 100% of the filer's unsplit community income on Column D, line 27 Column D, and Form 540 line 13 (which 540/rdpFiling.ts:29 keeps active on RDP filings).
- Effect: For California-domiciled RDPs filing separately where Partner One earns $100,000 community W-2 wages and Partner Two earns $40,000 community W-2 wages, Partner One should report $70,000 (half of $140,000), but Schedule RDP line 1a Column D, line 10 Column D, line 27 Column D, and Form 540 line 13 report $100,000 — overstating federal AGI for California by $30,000 (and understating Partner Two's return by $30,000).
- Who meets this: common
- Code: `engine/src/state/ca/schedule-rdp/worksheet.ts:80`
- Note from the check: Distinct Schedule RDP bug on separate and former RDP returns (cross-ref federal 1040-F20): Schedule RDP never reads modeled Form 8958 facts or emits an unsupported(...) guard for community-property splits, silently passing 100% of unsplit Column A income into Column D and Form 540 line 13 (also leaves a stale 'no fact holds' comment in QUESTIONS.md:72).

**schedule-rdp-F3** (high confidence). Column A transfer silently drops upstream unsupported Form 1040, Schedule 1, and Schedule D lines as $0.

- Text, `ftb-pub-737-2025::sec::column-a::b01`: "Taxpayer One, transfer the amounts from your federal Form 1040, line 1a through line 7a and from your federal Schedule 1 (Form 1040), Additional Income and Adjustments to Income, line 1 through line 26, to column A of the worksheet."
- Engine: worksheetInput (engine/src/state/ca/schedule-rdp/sources.ts:51-53) reads every upstream Form 1040 and Schedule 1 line through numberOrBlank(form[row.source]). Because makeFormAccessor (defineForm.ts:145-146) returns undefined when an upstream binding returns unsupported(...), own[row.line] silently becomes undefined ($0). ownColumnGap (lines.ts:192-198) only checks sum(own.b10) === input.ownTotalIncome && sum(own.c27) === input.ownAgi; because form-1040.line.9 (federal/1040/income.ts:278) and schedule-1.1.line.26 (federal/schedule-1/bindings.ts:221) also ignore unsupported lines via sum(...), both sides drop unsupported lines (such as Form 1040 lines 1f, 1h, 4b, 5a, 5b, 6b or Schedule 1 Part II lines 12, 21) as $0 and ownColumnGap passes with no gap. Likewise, sources.ts:61 computes ownNetCapital as numberOrBlank(form["schedule-d.1.line.16_combined_gain_loss"]) ?? sum(own["7a"]), which always yields a number (0 when Schedule D line 16 is unsupported or waiting and Form 1040 line 7a is blank), making the guard in lines.ts:184 (if (input.ownNetCapital === undefined) return true) unreachable dead code.
- Effect: Taxpayer One has $50,000 W-2 wages and a $10,000 taxable pension distribution triggering pensionDistributionsGap (unsupported on Form 1040 line 5b); Partner Two has $60,000 W-2 wages on a joint California RDP return. Because both Form 1040 line 9 and Schedule RDP sources.ts:52 drop unsupported line 5b as $0, ownColumnGap passes ($50,000 === $50,000), Schedule RDP line 5b Column A prints blank, and line 27 Column D (carried to Form 540 line 13) reports $110,000 instead of $120,000 or an unsupported gap ($10,000 too low). Similarly, an unsupported or waiting Schedule D line 16 paired with Partner Two's $5,000 capital gain prints $5,000 on line 7a Column D as if Taxpayer One's capital gain/loss were $0.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/sources.ts:51`

**schedule-rdp-F7** (high confidence). Joint line 6b Social Security recalculation omits Form 8815, Form 8839, and partner Form 4563 exclusion add-backs and guards.

- Text, `usc-26-2025::sec::s86::b`: "(2) Modified adjusted gross income.—For purposes of this subsection, the term "modified adjusted gross income" means adjusted gross income— (A) determined without regard to this section and sections 85(c), 135, 137, 221, 911, 931, and 933, and (B) increased by the amount of interest received or accrued by the taxpayer during the taxable year which is exempt from tax."
- Text, `irs-1040-inst-2025::sec::use-the-social-security-benefits::b01`: "• You file Form 2555, 4563, or 8815, or you exclude employer-provided adoption benefits or income from sour- ces within Puerto Rico. Instead, use the worksheet in Pub. 915."
- Text, `ftb-pub-737-2025::sec::line-3b::b03`: "To figure the total taxable amount of your social security benefits, calculate the taxable benefit amount using the Social Security Benefits Worksheet found in the federal Form 1040 instructions."
- Engine: hasExclusion in sources.ts:32-35 checks only files2555(info), files4563(info), partner.b8d, and partner.c24j. Unlike federal/1040/income.ts:187-188,211-213, Schedule RDP does not add back or guard Form 8815 (IRC § 135 savings bond interest exclusion), Form 8839 (IRC § 137 employer-provided adoption benefits exclusion), or the partner's Form 4563 (IRC § 931 American Samoa exclusion, despite comments at sources.ts:17-22 claiming it covers an American Samoa exclusion on the couple's return), and calls socialSecurityTaxable directly with columnD('2b') (lines.ts:237-248).
- Effect: Joint RDPs with $20,000 combined gross Social Security benefits, $22,000 other income, and $6,000 excluded Series EE/I savings bond interest on Taxpayer One's Form 8815 (or $6,000 excluded adoption benefits on Taxpayer One's Form 8839 when Partner Two receives the Social Security) have $38,000 combined income and $3,000 taxable benefits under IRC § 86(b)(2)(A), but the engine computes $32,000 combined income and $0 taxable benefits—understating line 6b Column D and line 27 Column D by $3,000.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/sources.ts:32`

**schedule-rdp-F9** (high confidence). Section B lines 3 and 6 do not compute, prompt for, or guard IRC § 179 MFS or joint limits even when Form 4562 § 179 expensing is present.

- Text, `usc-26-2025::sec::s179::b-1`: "(1) Dollar limitation.—The aggregate cost which may be taken into account under subsection (a) for any taxable year shall not exceed $2,500,000."
- Text, `usc-26-2025::sec::s179::b-4`: "(4) Married individuals filing separately.—In the case of a husband and wife filing separate returns for the taxable year— (A) such individuals shall be treated as 1 taxpayer for purposes of paragraphs (1) and (2), and (B) unless such individuals elect otherwise, 50 percent of the cost"
- Text, `ca-rtc-2025::sec::s18521::d`: "A separate return filed by a domestic partner of a registered domestic partnership shall be subject to the same conditions and limitations applicable to the separate return of a spouse."
- Text, `ftb-pub-737-2025::sec::line-3::b01`: "If you are an RDP filing separately, your deduction is limited to 50% of the total allowable. Enter 50% of the total deduction as a positive number on line 3, column C."
- Text, `ftb-pub-737-2025::sec::line-6::b01`: "If you are an RDP filing separately, your deduction is limited to 50% of the total allowable. Enter 50% of the total deduction as a positive number on line 6, column C."
- Engine: Although federal/4562/bindings.ts:19-51 models IRC § 179 expensing up to $2,500,000 on an RDP's single federal return (and guards MFS only when federal filing status is MFS), Schedule RDP marks lines b3 and b6 as optional stated adjustments (rows.ts:102,108) and omits both from requiredAdjustments (resolveInfo.ts:122-141), leaving Column C silently at $0 with no prompt or unsupported(...) guard.
- Effect: A separate-filing RDP who places $1,500,000 of IRC § 179 property in service on Schedule C or Schedule F (partner $0) deducts $1,500,000 on their single federal return; under IRC § 179(b)(4)'s 50% MFS dollar limit ($1,250,000), federal AGI for California must increase by $250,000 (or $750,000 under Pub. 737's literal text), but the engine defaults Column C to $0, understating line 27 Column D by $250,000.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/resolveInfo.ts:122`

**schedule-rdp-F11** (high confidence). Section B line 3 does not enforce, prompt for, or guard the $5,000 MFS IRC § 194(b) reforestation expensing limit.

- Text, `ftb-pub-737-2025::sec::line-3::b02`: "The aggregate amount of reforestation expenditures, with respect to each qualified timber property, shall not exceed $10,000 ($5,000 if you file as married/RDP filing separately)."
- Text, `usc-26-2025::sec::s194::b-1`: "The aggregate amount of reforestation expenditures which may be taken into account under subparagraph (A) with respect to each qualified timber property for any taxable year shall not exceed— (i) except as provided in clause (ii) or (iii), $10,000, (ii) in the case of a separate return"
- Text, `ca-rtc-2025::sec::s18521::d`: "A separate return filed by a domestic partner of a registered domestic partnership shall be subject to the same conditions and limitations applicable to the separate return of a spouse."
- Engine: Although federal/t-timber/lines.ts:15-16 models Form T reforestation limits ($10,000 single vs. $5,000 MFS) and Schedule C business expenses, Schedule RDP leaves line b3 as an optional stated adjustment (rows.ts:102) omitted from requiredAdjustments (resolveInfo.ts:122-141) with no check on Form T timber facts and no unsupported(...) guard.
- Effect: A separate-filing RDP who deducted $10,000 of qualified reforestation expenses on Schedule C on their single federal return must add back $5,000 under IRC § 194(b)(1)(B)(ii); because Schedule RDP defaults line 3 Column C to $0 without prompting or guarding, line 27 Column D is $5,000 too low.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/resolveInfo.ts:122`
- Note from the check: Covers trade-or-business reforestation (heldFor: 'trade_or_business') on Section B line 3 (b3); see schedule-rdp-F22 for investment timber reforestation on Section C line 24d (c24d).

**schedule-rdp-F15** (high confidence). Section B line 8c does not compute, prompt for, or guard IRC § 108(h)(2) qualified mortgage forgiveness caps ($750,000 joint / $375,000 separate) even when Form 982 is filed.

- Text, `ftb-pub-737-2025::sec::mortgage-forgiveness-debt-relief-act::b01`: "Federal allows taxpayers to exclude from income up to $750,000 ($375,000 for married filing separately) of mortgage forgiveness debt. For RDPs filing jointly, if you and your RDP excluded more than $750,000 on your federal tax returns, your federal AGI for California purposes is increased"
- Text, `ftb-pub-737-2025::sec::mortgage-forgiveness-debt-relief-act::b01`: "For RDPs filing separately, if you excluded more than $375,000 on your federal tax return, your federal AGI for California purposes is increased by the amount which exceeds $375,000."
- Text, `usc-26-2025::sec::s108::h-2`: "the term "qualified principal residence indebtedness" means acquisition indebtedness (within the meaning of section 163(h)(3)(B), applied by substituting "$750,000 ($375,000" for "$1,000,000 ($500,000" in clause (ii) thereof"
- Text, `ca-rtc-2025::sec::s18521::d`: "A separate return filed by a domestic partner of a registered domestic partnership shall be subject to the same conditions and limitations applicable to the separate return of a spouse."
- Engine: Although facts/kinds/canceledDebt.ts and federal/982/lines.ts:14-15 model Form 982 qualified principal residence indebtedness and apply the $750,000 single cap on an RDP's federal return, Schedule RDP marks line b8c as an optional stated adjustment (rows.ts:117) and omits it from requiredAdjustments (resolveInfo.ts:122-141), silently leaving Column C at $0 with no prompt or unsupported(...) guard.
- Effect: A separate-filing RDP who excluded $500,000 of qualified principal residence mortgage forgiveness on federal Form 982 must add back $125,000 (excess over $375,000) on line 8c Column C (and joint RDPs who excluded $500,000 and $400,000 must add back $150,000); because Schedule RDP defaults Column C to $0 without prompting or guarding, line 8c Column D and line 27 Column D are $125,000 (or $150,000) too low.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/resolveInfo.ts:122`

**schedule-rdp-F17** (high confidence). Line 24c carries a partner's Olympic/Paralympic medal exclusion into Column D without checking the $1,000,000 joint AGI limit or guarding.

- Text, `ftb-pub-737-2025::sec::line-8m::b01`: "To see if these amounts are nontaxable, first figure your adjusted gross income, including the amount of your medals and prize money. If your AGI is not more than $1,000,000 ($500,000 if married filing separately), these amounts are nontaxable"
- Text, `usc-26-2025::sec::s74::d`: "(A) In general.—Paragraph (1) shall not apply to any taxpayer for any taxable year if the adjusted gross income (determined without regard to this subsection) of such taxpayer for such taxable year exceeds $1,000,000 (half of such amount in the case of a married individual filing a separate return)."
- Text, `ca-rtc-2025::sec::s17024.5::h-2`: "adjusted gross income, for the purposes of computing limitations based upon adjusted gross income, shall mean the adjusted gross income on a federal tax return computed as if the registered domestic partner or former registered domestic partner was treated as a spouse"
- Engine: ca_rdp.partner_federal_return accepts both b8m and c24c (facts/kinds/caRdp.ts:77,102), and rows.ts:127,164 copies both into Column B and directly into Column D (worksheet.ts:80-90) with columnC: 'none' and no check or unsupported(...) guard when combined AGI including the medals and prize money exceeds $1,000,000.
- Effect: If Taxpayer One has $700,000 AGI and Partner Two has $400,000 other income plus $50,000 Olympic prize money (b8m: 50000, c24c: 50000, excluded on Partner Two's single return since single AGI was $450,000 <= $1,000,000), joint AGI including the prize is $1,150,000 > $1,000,000, disallowing the $50,000 exclusion under IRC § 74(d)(2)(A); the engine copies c24c = $50,000 into Column D unguarded, making line 27 Column D $50,000 too low.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/rows.ts:127`

**schedule-rdp-F18** (high confidence). Line 12 unguarded for MFS performing artist disallowance.

- Text, `ftb-pub-737-2025::sec::line-12::b01`: "RDPs may only claim expenses as a performing artist if they file jointly, unless they lived apart from their RDP for the entire year."
- Text, `usc-26-2025::sec::s62::b-3`: "Except in the case of a husband and wife who lived apart at all times during the taxable year, if the taxpayer is married at the close of the taxable year, subsection (a)(2)(B) shall apply only if the taxpayer and his spouse file a joint return for the taxable year."
- Text, `ca-rtc-2025::sec::s17021.7::b-1`: "Except as otherwise provided, the domestic partner or former domestic partner of a taxpayer shall be treated as the spouse or former spouse of that taxpayer"
- Engine: Form 2106 evaluates performingArtistTests using federal filingStatusOf(inputs) (Single or HOH for an RDP), so federal Schedule 1 line 12 includes the performing-artist deduction. Schedule RDP copies schedule-1.1.line.12 into Column A and Column D (rows.ts:144, worksheet.ts:80-89), does not disallow performing-artist expenses when californiaFilingStatus is married_filing_separately (even though Form 2106 facts carry qualification and livedApartFromSpouseAllYear), and omits c12 from requiredAdjustments (resolveInfo.ts:122-141).
- Effect: An RDP filing Single federally and Married/RDP Filing Separately for California who lived with their RDP during 2025 and deducted $4,000 of qualified performing artist expenses on Form 2106 (Schedule 1 line 12) gets $4,000 on Schedule RDP line 12 Column D instead of $0 unless they volunteer optional ca_rdp.adjustment.c12, overstating line 26 by $4,000 and understating line 27 (and Form 540 line 13) AGI by $4,000.
- Who meets this: rare (qualified performing artist who is an RDP filing Married/RDP Filing Separately, fully reachable with supported Form 2106 inputs)
- Code: `engine/src/state/ca/schedule-rdp/resolveInfo.ts:122`

**schedule-rdp-F19** (high confidence). Line 17 omits c17 from required RDP adjustments.

- Text, `ftb-pub-737-2025::sec::line-17::b01`: "Do not include health insurance costs for any month you were eligible to participate in any subsidized health plan maintained by your employer or your domestic partner's employer."
- Text, `ftb-pub-737-2025::sec::line-17::b01`: "Enter the amount of health insurance cost included for any month you were eligible to participate in any subsidized health plan maintained by your RDP's employer on line 17, column C, as a negative amount."
- Text, `ftb-pub-737-2025::sec::line-17::b01`: "Enter the amount of health insurance coverage for your RDP and their dependents on line 17, column C, as a positive amount."
- Text, `usc-26-2025::sec::s162::l-2-B`: "Paragraph (1) shall not apply to any taxpayer for any calendar month for which the taxpayer is eligible to participate in any subsidized health plan maintained by any employer of the taxpayer or of the spouse of, or any dependent, or individual described in subparagraph (D)"
- Engine: Schedule RDP copies Schedule 1 line 17 (from se_health_plan.* / Form 7206) into Column A and partner.lines.c17 into Column B, and marks c17 as stated (rows.ts:150), but omits c17 from requiredAdjustments (resolveInfo.ts:122-141). Column D therefore computes A + B without prompting for ca_rdp.adjustment.c17 or guarding for months eligible for the RDP's employer-maintained subsidized health plan, and accepts any voluntary positive adjustment without checking the IRC § 162(l)(2)(A) earned-income limit.
- Effect: A self-employed RDP who deducted $6,000 of self-employed health insurance on federal Schedule 1 line 17 (via se_health_plan.*) while eligible all year for their RDP's employer-maintained subsidized health plan gets $6,000 on Schedule RDP line 17 Column D instead of $0 unless they volunteer optional ca_rdp.adjustment.c17, overstating line 26 by $6,000 and understating line 27 (and Form 540 line 13) AGI by $6,000.
- Who meets this: common (self-employed RDP with a W-2-employed partner, fully reachable with supported se_health_plan.* and partner return inputs)
- Code: `engine/src/state/ca/schedule-rdp/resolveInfo.ts:122`

**schedule-rdp-F21** (high confidence). Line 21 skips joint-return dependent checks.

- Text, `ftb-pub-737-2025::sec::line-21::b01`: "Use the Student Loan Interest Deduction Worksheet in the federal Schedule 1 (Form 1040) instructions to determine your student loan interest deduction."
- Text, `irs-1040-inst-2025::sec::line-21::b01`: "You, or your spouse if filing jointly, aren't claimed as a dependent on someone else's (such as your parent's) 2025 tax return."
- Text, `usc-26-2025::sec::s221::c`: "No deduction shall be allowed by this section to an individual for the taxable year if a deduction under section 151 with respect to such individual is allowed to another taxpayer for the taxable year beginning in the calendar year in which such individual's taxable year begins."
- Engine: In federal/schedule-1/studentLoanInterest.ts:71-75, resolveStudentLoanInterest returns { info: {}, missing: [] } immediately whenever Taxpayer One has no Form 1098-E, without reading or asking for student_loan.claimed_as_dependent. On a joint Schedule RDP return where only Taxpayer Two paid qualified student loan interest (partner.studentLoanInterestPaid > 0), sources.ts:39 sees studentLoanClaimedAsDependent === undefined and lines.ts:262 computes up to $2,500 without checking or prompting whether Taxpayer One is claimed as a dependent; additionally, the partner return fact has no field or guard for whether Taxpayer Two is claimed as a dependent (nor for Taxpayer Two's Form 1098-E box 2 or Form 4563).
- Effect: Joint RDPs with $120,000 combined MAGI where Taxpayer One has no Form 1098-E and can be claimed as a dependent (or where Taxpayer Two can be claimed as a dependent) and Taxpayer Two paid $2,500 of student loan interest get a $2,500 deduction on Schedule RDP line 21 Column D instead of $0, understating line 27 (and Form 540 line 13) AGI by $2,500.
- Who meets this: rare (joint RDPs where one partner is claimed as a dependent and the other paid student loan interest, reachable with supported partner studentLoanInterestPaid input)
- Code: `engine/src/state/ca/schedule-rdp/sources.ts:37`

**schedule-rdp-F22** (high confidence). Line 24d unguarded for $5,000 MFS reforestation cap.

- Text, `ftb-pub-737-2025::sec::line-24d::b01`: "The reforestation expenditures shall be allowed as a deduction. The aggregate amount of reforestation expenditures, with respect to each qualified timber property, shall not exceed $10,000 ($5,000 if you file as married/RDP filing separately)."
- Text, `usc-26-2025::sec::s194::b-1`: "The aggregate amount of reforestation expenditures which may be taken into account under subparagraph (A) with respect to each qualified timber property for any taxable year shall not exceed— (i) except as provided in clause (ii) or (iii), $10,000,"
- Text, `ca-rtc-2025::sec::s17021.7::b-1`: "the domestic partner or former domestic partner of a taxpayer shall be treated as the spouse or former spouse of that taxpayer"
- Engine: Form T Part IV (federal/t-timber/resolveInfo.ts:58, lines.ts:15-16) determines the $5,000 vs. $10,000 IRC § 194(b) cap using federal filingStatusOf(inputs) (Single/HOH for RDPs), placing up to $10,000 per property on schedule-1.1.line.24d. Schedule RDP copies line 24d into Column A and Column D (rows.ts:166, worksheet.ts:80-89), omits c24d from requiredAdjustments (resolveInfo.ts:122-141), and neither caps Column D at $5,000 for Married/RDP Filing Separately nor guards joint co-owned properties exceeding $10,000 combined.
- Effect: An RDP with $10,000 of reforestation expenditures on one investment timber property (Form T Part IV or stated adjustments.reforestation) who files Single federally and Married/RDP Filing Separately for California gets a $10,000 deduction on Schedule RDP line 24d Column D instead of $5,000 unless they volunteer optional ca_rdp.adjustment.c24d, overstating lines 25 and 26 by $5,000 and understating line 27 (and Form 540 line 13) AGI by $5,000.
- Who meets this: rare (timber-owning RDP filing Married/RDP Filing Separately, fully reachable with supported timber.stand.* Form T or reforestation adjustment inputs)
- Code: `engine/src/state/ca/schedule-rdp/resolveInfo.ts:122`
- Note from the check: Covers investment timber reforestation (heldFor: 'investment') fed directly from Form T Part IV to Schedule 1 line 24d (c24d); see schedule-rdp-F11 for trade-or-business reforestation on Section B line 3 (b3).

## Class 2: two texts disagree and the engine follows one

**schedule-rdp-F5** (high confidence). Pub. 737 instructions allow Column C adjustments across lines 1a–7a, 1–8z, and 11–24z while the worksheet form face shades out 48 of 68 detail lines.

- Text, `ftb-pub-737-2025::sec::column-c::b01`: "Use column C to make California RDP adjustments in Part I, Section A, line 1a through line 7a; Section B, line 1 through line 8z; and Section C, line 11 through line 24z"
- Text, `ftb-pub-737-2025::sec::section-b::b01`: "a Federal net operating loss ( ) ( ) ( )"
- Engine: Follows the official PDF worksheet form face (catalog.json / rows.ts:58-175), which shades out Column C on 48 of the 68 detail lines (lines 1a–1d, 1f–1g, 2b, 3b; Section B lines 1, 2a, 7, 8a, 8b, 8d–8s, 8u; Section C lines 11, 13–16, 18, 19a, 23, 24a–24c, 24e–24k) and provides Column C boxes only on the remaining 20 detail lines.
- Effect: When a separate-filing RDP needs a -$30,000 community property adjustment on line 1a wages (or joint RDPs with AGI over $1,000,000 need a -$50,000 adjustment on line 24c for disallowed Olympic medal exclusions), following the form face gives $0 adjustment (leaving line 27 Column D off by $30,000 or $50,000), whereas following the instructions allows entering the Column C adjustment.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-rdp/rows.ts:58`

**schedule-rdp-F10** (high confidence). Pub. 737 lines 3 and 6 add back 50% of the actual § 179 deduction on a separate return, disagreeing with IRC § 179(b)(4) and 26 CFR § 1.179-2(b)(6)(i).

- Text, `ftb-pub-737-2025::sec::line-3::b01`: "If you are an RDP filing separately, your deduction is limited to 50% of the total allowable. Enter 50% of the total deduction as a positive number on line 3, column C."
- Text, `ftb-pub-737-2025::sec::line-6::b01`: "If you are an RDP filing separately, your deduction is limited to 50% of the total allowable. Enter 50% of the total deduction as a positive number on line 6, column C."
- Text, `usc-26-2025::sec::s179::b-4`: "(4) Married individuals filing separately.—In the case of a husband and wife filing separate returns for the taxable year— (A) such individuals shall be treated as 1 taxpayer for purposes of paragraphs (1) and (2), and (B) unless such individuals elect otherwise, 50 percent of the cost"
- Text, `cfr-26-2025::sec::s1.179-2::b-6-i`: "the dollar limitation of this paragraph (b) for such taxable year is the amount that would be determined under paragraph (b)(5)(i) of this section if the individual filed a joint income tax return under section 6013(a) multiplied by either the percentage elected by the individual"
- Engine: Delegates lines b3 and b6 Column C to optional unprompted taxpayer-stated adjustments defaulting to $0 (rows.ts:102,108), so by default it matches IRC § 179(b)(4) when the deduction is at or below $1,250,000 and enforces neither text above $1,250,000.
- Effect: A separate-filing RDP who placed $100,000 of IRC § 179 property in service on Schedule C or Schedule F (partner $0) and deducted $100,000 federally has $0 addback under IRC § 179(b)(4) and 26 CFR § 1.179-2(b)(6)(i) ($100,000 <= $1,250,000 MFS dollar cap), whereas Pub. 737's literal instruction adds back $50,000 on Column C (increasing line 27 Column D by $50,000).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/rows.ts:102`

**schedule-rdp-F13** (high confidence). Pub. 737 line 5 rental real estate passive loss rules for separate RDPs disagree with IRC § 469(i)(5)'s $12,500 living-apart cap and $0 living-together disallowance.

- Text, `ftb-pub-737-2025::sec::line-5::b01`: "Get federal Form 8582, Passive Activity Loss Limitations, if your modified AGI is over $100,000. If you or your RDP actively participated in a passive rental real estate activity, you can deduct up to $25,000 of loss from the activity from your nonpassive income."
- Text, `ftb-pub-737-2025::sec::line-5::b01`: "The maximum amount of the special allowance is reduced if your modified AGI is more than $100,000 ($50,000 if you are an RDP filing separately)."
- Text, `usc-26-2025::sec::s469::i-5`: "(A) In general.—Except as provided in subparagraph (B), in the case of any married individual filing a separate return, this subsection shall be applied by substituting— (i) "$12,500" for "$25,000" each place it appears, (ii) "$50,000" for "$100,000" in paragraph (3)(A)"
- Text, `usc-26-2025::sec::s469::i-5`: "(B) Taxpayers not living apart.—This subsection shall not apply to a taxpayer who— (i) is a married individual filing a separate return for any taxable year, and (ii) does not live apart from his spouse at all times during such taxable year."
- Engine: Does not compute Form 8582 for RDPs; requires taxpayer-stated ca_rdp.adjustment.b5 as a missing input whenever this filing must file Schedule E or the partner's Section B line 5 is nonzero (resolveInfo.ts:129-135, rows.ts:106).
- Effect: A separate-filing RDP living with their partner who has $40,000 MAGI and a $20,000 active rental real estate loss is allowed $0 under IRC § 469(i)(5)(B) (+$20,000 addback on line 5 Column C), whereas Pub. 737 states to get Form 8582 only if MAGI exceeds $100,000 and allows up to $25,000 phased out above $50,000 MAGI ($0 addback)—a $20,000 difference in line 27 Column D.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-rdp/resolveInfo.ts:135`
- Note from the check: Distinct Pub. 737 line 5 (federal Form 8582 recalculation) text conflict with IRC § 469(i)(5)(A)-(B); related to 3801-F7 (C2) on Form FTB 3801 face line 8.

## Class 3: a text is unclear, in error, or not in the library

**schedule-rdp-F8** (high confidence). Pub. 737 line 6 instructions reverse the Column C subtraction direction and refer to 'line 6' instead of 'line 6b'.

- Text, `ftb-pub-737-2025::sec::line-3b::b04`: "Subtract that amount from the total of the amounts on line 6, combine column A and column B on your California RDP Adjustment Worksheet. Enter the result on line 6, column C."
- Engine: Applies the adjustment to line 6b (taxable benefits, rows.ts:79) rather than line 6a, and computes Column C as Column D minus (Column A + Column B) (DECISION schedule-rdp-2, worksheet.ts:117-122) so that (Column A + Column B) + Column C always equals Column D.
- Effect: If Column A + Column B taxable Social Security is $10,000 and recalculated joint taxable Social Security is $15,000, subtracting literally gives -$5,000 in Column C, which under (A + B) + C = D would produce $5,000 in Column D ($10,000 too low); the engine computes +$5,000 in Column C so Column D is $15,000.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-rdp/worksheet.ts:117`

**schedule-rdp-F12** (high confidence). Pub. 737 line 3 reforestation adjustment assumes joint RDPs were capped at $5,000 federally and omits MFS addback instructions.

- Text, `ftb-pub-737-2025::sec::line-3::b02`: "If you claimed a reforestation expense deduction in the amount of $5,000 on your federal tax return and you are an RDP filing jointly, enter the difference between your total reforestation expense (up to $10,000 for each qualified timber property) and the amount you deducted"
- Text, `usc-26-2025::sec::s194::b-1`: "shall not exceed— (i) except as provided in clause (ii) or (iii), $10,000, (ii) in the case of a separate return by a married individual (as defined in section 7703), $5,000, and"
- Engine: Delegates line 3 Column C to an optional taxpayer-stated signed adjustment (rows.ts:102, worksheet.ts:55-56,80-89) without computing or checking IRC § 194(b) reforestation limits.
- Effect: Single federal filers already receive the $10,000 per-property limit under IRC § 194(b)(1)(B)(i), so Pub. 737's negative adjustment for a joint RDP capped at $5,000 federally rests on an erroneous premise, while Pub. 737 omits instructions for the $5,000 positive addback when a separate-filing RDP deducted $10,000 federally (or when joint RDPs exceed $10,000 combined on the same qualified timber property).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/rows.ts:102`
- Note from the check: Pub. 737 repeats the exact same erroneous $5,000-federal-cap reforestation instruction verbatim on line 24d (ftb-pub-737-2025::sec::line-24d::b01), and rows.ts:165 echoes it in a comment.

**schedule-rdp-F14** (high confidence). Pub. 737 line 5 Column C subtraction wording is ambiguous for negative losses and omits negative adjustments when joint Form 8582 allows a larger loss.

- Text, `ftb-pub-737-2025::sec::line-5::b01`: "If you have a loss, subtract the total allowable loss shown on your recalculated federal Form 8582 from the total of the amounts on line 5, column A and column B. Enter the result on line 5, column C, as a positive number."
- Text, `usc-26-2025::sec::s469::i-6`: "(D) Participation by spouse.—In determining whether a taxpayer actively participates, the participation of the spouse of the taxpayer shall be taken into account."
- Engine: Accepts any signed adjustment (positive or negative) in ca_rdp.adjustment.b5 (rows.ts:106) and computes Column D as Column A + Column B + Column C (worksheet.ts:80-89).
- Effect: If joint RDPs had -$20,000 of disallowed passive rental loss on separate federal returns that becomes allowable on a joint Form 8582 (e.g., via partner passive income or spousal active participation under IRC § 469(i)(6)(D)), a -$20,000 negative Column C adjustment is required; entering +$20,000 as Pub. 737 instructs would overstate line 27 Column D by $40,000, whereas the engine allows entering -$20,000 cleanly.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-rdp/worksheet.ts:80`

**schedule-rdp-F16** (high confidence). Pub. 737 pools employer student-loan educational assistance to a $10,500 joint cap under line 8c, disagreeing with IRC § 127(a)(2)'s $5,250 per-individual limit.

- Text, `ftb-pub-737-2025::sec::mortgage-forgiveness-debt-relief-act::b01`: "An employee currently may exclude $5,250 from income for benefits from an employer-sponsored educational assistance program. For RDPs filing jointly, if you and your RDP excluded more than $10,500 on your federal tax returns, your federal AGI income for California purposes is increased by the amount"
- Text, `usc-26-2025::sec::s127::a`: "(2) $5,250 maximum exclusion.—If, but for this paragraph, this section would exclude from gross income more than $5,250 of educational assistance furnished to an individual during a calendar year, this section shall apply only to the first $5,250 of such assistance so furnished."
- Text, `usc-26-2025::sec::s127::c-1`: "(B) the payment by an employer, whether paid to the employee or to a lender, of principal or interest on any qualified education loan (as defined in section 221(d)(1)) incurred by the employee for education of the employee"
- Engine: Takes no input for employer-sponsored IRC § 127 educational assistance and computes neither cap; line 8c accepts only an optional unprompted taxpayer-stated Column C adjustment (rows.ts:117).
- Effect: If Taxpayer One excluded $7,000 of employer educational assistance and Partner Two excluded $0, IRC § 127(a)(2) allows only $5,250 per individual ($1,750 income inclusion), whereas Pub. 737's pooled $10,500 joint test adds back $0—a $1,750 difference in line 27 Column D (and Pub. 737 also misplaces this IRC § 127 fringe-benefit rule under line 8c Cancellation of debt).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-rdp/rows.ts:117`
- Note from the check: Reclassified from Class 2 to Class 3: the engine has no IRC § 127 input, and on validly filed single federal returns each partner is already capped at $5,250 under IRC § 127(a)(2) so combined exclusions cannot exceed $10,500 ($0 RDP adjustment under either text). The issue is a Pub. 737 drafting and placement error misstating the per-individual cap as a pooled $10,500 joint cap and misplacing § 127 fringe benefits under Line 8c (Cancellation of debt).

**schedule-rdp-F20** (high confidence). Pub. 737 line 20 sign-convention error.

- Text, `ftb-pub-737-2025::sec::line-20::b01`: "Enter the adjustment amount on line 20, column C, as a positive amount."
- Text, `ftb-pub-737-2025::sec::section-c-3::b01`: "Line 20 IRA Deduction A Taxpayer One B Taxpayer Two C Adjustments D Adjusted Federal Amounts ($5,000) $0 $5,000 $0"
- Text, `ftb-pub-737-2025::sec::line-26::b01`: "Add line 11 through line 23 and line 25 in column D. Enter the result on line 26, column D."
- Text, `ftb-pub-737-2025::sec::line-27-total::b01`: "Subtract line 26, column D from line 10, column D. Enter the amount here and on Form 540 or 540NR, line 13."
- Engine: Per DECISION schedule-rdp-1 (lines.ts:163-172), the engine follows the form's arithmetic (lines 26 and 27) and line 17's sign convention: Column A copies federal Schedule 1 line 20 as a positive deduction ($5,000) and Column C takes a negative adjustment (-$5,000) when the couple's allowable deduction is smaller, producing $0 in Column D.
- Effect: No dollars on Column D, line 27, or Form 540 line 13 when ca_rdp.adjustment.c20 is entered with the engine's signed-change convention ($5,000 + (-$5,000) = $0, matching ($5,000) + $5,000 = $0); however, a preparer following Pub. 737 line 20's literal instruction to enter +$5,000 in Column C alongside the engine's positive $5,000 Column A would get $10,000 in Column D instead of $0 ($10,000 understatement of AGI).
- Who meets this: common among joint RDPs whose combined MAGI phases out a traditional IRA deduction
- Code: `engine/src/state/ca/schedule-rdp/lines.ts:163`

## Candidates the check rejected

- **schedule-rdp-F1**: Form 540 line 8 denies blind exemption credit for a blind RDP with no income on a separate return (Pub. 737 vs. R&TC § 17054(f)). Rejected: Duplicate of prior-kept 540-F4 (C1), which already records the same omission of the CA R&TC § 17054(f) MFS blind-spouse/RDP credit at engine/src/state/ca/540/exemptions.ts:53. Moreover, this is a Form 540 line 8 issue rather than a Schedule RDP field, and Pub. 737's sentence refers to Form 540 line 7's personal exemption credit.
- **schedule-rdp-F4**: Separate and former RDP returns do not model or guard community property adjustments in Column C. Rejected: Exact duplicate within this form of schedule-rdp-F2 (same unguarded omission of community property adjustments on separate and former RDP returns, with the same line 1a $100,000/$40,000 example).
- **schedule-rdp-F6**: Codified 26 U.S.C. § 129(a)(2)(A) prints $7,500/$3,750 without its statutory effective-date note, conflicting with Pub. 737's $5,000/$2,500 dependent care caps. Rejected: Duplicate of prior-kept 2441-F5 (C3), which already records the same unannotated effective-date library limit on 26 U.S.C. § 129(a)(2)(A) ($7,500/$3,750 printed without effective-date note vs. 2025 $5,000/$2,500). Schedule RDP does not hardcode either cap and requires taxpayer-stated ca_rdp.adjustment.1e (resolveInfo.ts:133).
- **schedule-rdp-F23**: Pub. 737 line 24d erroneous $5,000 federal-cap instruction. Rejected: Exact duplicate across merged chunks of schedule-rdp-F12 (same verbatim FTB Pub. 737 erroneous $5,000-federal-cap reforestation instruction repeated on line 24d; cross-referenced in schedule-rdp-F12's note).
