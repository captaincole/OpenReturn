# Schedule 3 — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-3`
- **Audit date:** 2026-11-30
- **Kept findings:** 7 Class 1 / 2 Class 2 / 2 Class 3 / 0 Class 4 (11 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-3-F1** (high confidence). Direct FTC election ignores Form 4563 (American Samoa exclusion) and Puerto Rico excluded income.

- Text, `irs-1040-inst-2025::sec::specific-instructions-2::b01`: "4. You aren't filing Form 4563 or excluding income from sources within Puerto Rico."
- Text, `usc-26-2025::sec::s931::b`: "An individual shall not be allowed— (1) as a deduction from gross income any deductions (other than the deduction under section 151, relating to personal exemptions), or (2) any credit, properly allocable or chargeable against amounts excluded from gross income under this section."
- Text, `usc-26-2025::sec::s933::1`: "such individual shall not be allowed as a deduction from his gross income any deductions (other than the deduction under section 151, relating to personal exemptions), or any credit, properly allocable to or chargeable against amounts excluded from gross income under this paragraph."
- Engine: electionApplies (engine/src/federal/1116/resolveInfo.ts:71–81) checks !decidedToFile(inputs, "2555") on line 78, but never checks !decidedToFile(inputs, "4563") even though decidedToFile handles "4563" on line 60 and formGaps sets EXCLUDED_INCOME_GAP for Form 4563 on line 159 when Form 1116 files. It also never checks Puerto Rico excluded income (e.g., clean_vehicle_credit.puerto_rico_excluded_income). As a result, a Form 4563 filer with <= $300 ($600 MFJ) of passive 1099-DIV/1099-INT foreign tax automatically gets the direct election, bypasses Form 1116 and EXCLUDED_INCOME_GAP, and receives an unguarded credit on Schedule 3 line 1.
- Effect: A single bona fide resident of American Samoa filing Form 4563 with $200 of foreign tax on Form 1099-DIV allocable to excluded American Samoa income is barred from the Form 1116 exemption and disallowed the credit under § 931(b) ($0 credit, or must allocate on Form 1116 where the engine guards with EXCLUDED_INCOME_GAP), but the engine silently enters $200 on Schedule 3 line 1, reducing tax due by $200.
- Who meets this: rare
- Code: `engine/src/federal/1116/resolveInfo.ts:78`
- Note from the check: Extends 1116-F3: IRC sections 931(b) and 933(1) bar credits allocable to excluded Form 4563 / Puerto Rico income, and Form 1116 own EXCLUDED_INCOME_GAP is bypassed.

**schedule-3-F2** (high confidence). Schedule 3 omits section 1062 deferred farmland tax liability even though the engine accepts that fact.

- Text, `irs-1040-inst-2025::sec::virgin-islands-enter-form-8689-and::b01`: "use Form 1062 to figure the amount of your applicable net tax li- ability. On line 13z, enter 75% of your applicable net tax liability from Form 1062, line 14. Identify as "1062NL.""
- Text, `usc-26-2025::sec::s1062::a`: "In the case of gain from the sale or exchange of qualified farmland property to a qualified farmer, at the election of the taxpayer, the portion of the net income tax of such taxpayer for the taxable year of the sale or exchange which is equal to the applicable net tax liability"
- Text, `usc-26-2025::sec::s1062::b-1`: "If an election is made under subsection (a), the first installment shall be paid on the due date (determined without regard to any extension of time for filing the return) for the return of tax for the taxable year in which the sale or exchange occurs"
- Engine: The engine accepts farmer_estimated_tax.section_1062_net_tax_liability (engine/src/facts/kinds/farmerEstimatedTax.ts:32) and adds 75% of it on Form 2210-F line 4 (engine/src/federal/2210-f/lines.ts:138), yet Schedule 3 never reads it. resolveSchedule3Info (schedule-3/resolveInfo.ts:32–144) has no fallback to file Schedule 3 for it; line14 (schedule-3/partTwo.ts:69–73) reads only Form 8689 (usviCreditOf); and partTwoTotal (partTwo.ts:80–93) and Form 1040 line 31 (1040/payments.ts:123–128) silently treat line14 === "none" as undefined ($0) with no guard (and if Form 8689 also files, lines 13z and 14 silently omit the section 1062 deferral).
- Effect: A farmer recording farmer_estimated_tax.section_1062_net_tax_liability = $40,000 is entitled to report 75% ($30,000, labeled "1062NL") on Schedule 3 line 13z, line 14, line 15, and Form 1040 line 31; the engine omits the $30,000 from Schedule 3 line 15 and Form 1040 line 31, overstating tax due by $30,000.
- Who meets this: rare
- Code: `engine/src/federal/schedule-3/partTwo.ts:69`

**schedule-3-F3** (high confidence). Line 11 does not verify that total social security wages exceed $176,100.

- Text, `irs-1040-inst-2025::sec::line-11-2::b01`: "had more than one employer for 2025 and total wages of more than $176,100, too much social security or tier 1 railroad retirement (RRTA) tax may have been withheld. You can take a credit on this line for the amount with- held in excess of $10,918.20."
- Text, `usc-26-2025::sec::s6413::c-1`: "If by reason of an employee receiving wages from more than one employer during a calendar year the wages received by him during such year exceed the contribution and benefit base (as determined under section 230 of the Social Security Act) which is effective with respect to such year,"
- Engine: excessSocialSecurityOf (engine/src/federal/schedule-3/excessSocialSecurity.ts:107–117) checks only whether the person has at least two distinct employer EINs and whether the sum of per-employer capped Form W-2 box 4 amounts exceeds $10,918.20; it never checks total social security wages (W-2 boxes 3 and 7) against the $176,100 wage base, even though the file header comment quotes the > $176,100 wages requirement.
- Effect: An employee with two employers paying $100,000 (box 3) with $6,800 erroneously withheld (box 4) and $70,000 (box 3) with $4,800 erroneously withheld (box 4) has $170,000 total social security wages (<= $176,100), so § 6413(c)(1) allows $0 credit on Schedule 3 line 11 (requiring employer adjustment or Form 843), but the engine computes $6,800 + $4,800 - $10,918.20 = $681.80, entering $682 on Schedule 3 line 11 and overstating the refund by $682.
- Who meets this: rare
- Code: `engine/src/federal/schedule-3/excessSocialSecurity.ts:107`

**schedule-3-F4** (high confidence). Direct FTC election never checks section 901(j) sanctioned or unrecognized countries despite reading country on Form 1099-INT and foreign statements.

- Text, `irs-1040-inst-2025::sec::specific-instructions-2::b02`: "Paid to countries that are recog- nized by the United States and don't support terrorism."
- Text, `usc-26-2025::sec::s901::j-1`: "(A) no credit shall be allowed under subsection (a) for any income, war profits, or excess profits taxes paid or accrued (or deemed paid under section 960) to any country if such taxes are with respect to income attributable to a period during which this subsection applies to such country, and"
- Text, `usc-26-2025::sec::s901::j-2`: "(i) the government of which the United States does not recognize, unless such government is otherwise eligible to purchase defense articles or services under the Arms Export Control Act,"
- Text, `irs-5471-inst-2025::sec::line-21-2::b02`: "As of the date these instructions were revised, section 901(j) applied to Iran, North Korea, Sudan, and Syria."
- Engine: interestSources, dividendSources, and trustSource (engine/src/federal/1116/sources.ts:77–123, 170–184) read country from Form 1099-INT box 7, ForeignIncomeStatementValue.country, and Form 1041 Schedule K-1 foreignIncome.country, yet unconditionally set category: "passive" and onPayeeStatement: true without checking section 901(j) countries. electionApplies (engine/src/federal/1116/resolveInfo.ts:71–81) performs no country check.
- Effect: A single filer with a Form 1099-INT reporting box 6 = $200 and box 7 = "Iran" is allowed $0 credit under § 901(j)(1)(A) and cannot use the direct election, but the engine silently enters $200 on Schedule 3 line 1, reducing tax due by $200.
- Who meets this: rare
- Code: `engine/src/federal/1116/sources.ts:104`

**schedule-3-F5** (medium confidence). Direct FTC election omits holding-period and related-payment-obligation check for Form 1099-DIV and 1099-INT taxes.

- Text, `irs-1040-inst-2025::sec::specific-instructions-2::b01`: "3. You held the stock or bonds on which the dividends or interest were paid for at least 16 days and weren't ob- ligated to pay these amounts to someone else."
- Text, `usc-26-2025::sec::s901::k-1`: "(i) such stock is held by the recipient of the dividend for 15 days or less during the 31-day period beginning on the date which is 15 days before the date on which such share becomes ex-dividend with respect to such dividend,"
- Text, `usc-26-2025::sec::s901::k-3`: "In the case of stock having preference in dividends and dividends with respect to such stock which are attributable to a period or periods aggregating in excess of 366 days, paragraph (1)(A)(i) shall be applied— (A) by substituting "45 days""
- Text, `usc-26-2025::sec::s901::l-1`: "(A) such property is held by the recipient of the item for 15 days or less during the 31-day period beginning on the date which is 15 days before the date on which the right to receive payment of such item arises, or (B) to the extent that the recipient of the item is under an obligation"
- Engine: electionApplies (engine/src/federal/1116/resolveInfo.ts:71–81) and sources.ts never ask for or verify the holding period or related-payment-obligation test for Form 1099-DIV/1099-INT foreign taxes, assuming every payee-statement foreign tax qualifies (1116/QUESTIONS.md:99). Note also that Schedule 3 instructions' flat 'at least 16 days' wording is itself narrower/simpler than § 901(k)(1)/(3) and § 901(l)(1) (31-day window around ex-dividend/payment-right date and >45-day test in a 91-day window for >366-day preference dividends), and the engine implements neither.
- Effect: A single filer with a Form 1099-DIV reporting $150 of foreign tax on stock held for 10 days around the ex-dividend date (or preferred stock paying a >366-day dividend held for 20 days) is allowed $0 credit under § 901(k) and cannot claim the direct election, but the engine silently enters $150 on Schedule 3 line 1, reducing tax due by $150.
- Who meets this: common
- Code: `engine/src/federal/1116/resolveInfo.ts:71`
- Note from the check: Extends 1116-F3 with IRC sections 901(k) and 901(l) holding-period and related-payment statutory limits.

**schedule-3-F6** (medium confidence). Direct FTC election omits check that foreign taxes are legally owed and not refundable or reducible under a tax treaty.

- Text, `irs-1040-inst-2025::sec::specific-instructions-2::b01`: "5. All of your foreign taxes were: a. Legally owed and not eligible for a refund or reduced tax rate under a tax treaty, and"
- Text, `cfr-26-2025::sec::s1.901-2::e-2-i`: "An amount remitted to a foreign country is not an amount of foreign income tax paid to the extent that it is reasonably certain that the amount will be refunded, rebated, abated, or forgiven."
- Text, `cfr-26-2025::sec::s1.901-2::e-5-i`: "An amount remitted to a foreign country (a "foreign payment") is not a compulsory payment, and thus is not an amount of foreign income tax paid, to the extent that the foreign payment exceeds the amount of liability for foreign income tax under the foreign tax law"
- Engine: dividendSources and interestSources (engine/src/federal/1116/sources.ts:77–123) and electionApplies (engine/src/federal/1116/resolveInfo.ts:71–81) take 100% of Form 1099-DIV box 7 and Form 1099-INT box 6 as creditable without asking for or guarding against noncompulsory withholding above an applicable U.S. tax treaty rate (1116/QUESTIONS.md:99).
- Effect: A single investor whose foreign brokerage Form 1099-DIV reports $300 withheld at a 30% statutory rate when a U.S. tax treaty reduces the rate to 15% ($150 refundable from the foreign country) is eligible for at most $150 of creditable tax under 26 CFR § 1.901-2(e)(5)(i), but the engine silently enters $300 on Schedule 3 line 1, reducing tax due by $150.
- Who meets this: common
- Code: `engine/src/federal/1116/resolveInfo.ts:71`

**schedule-3-F7** (high confidence). Stale comment on line 15 and stale unsupported message on line 14 state line 14 and lines 13a–13z are not modeled.

- Text, `irs-1040s3-face-2025::sec::face-part-ii::b01`: "14 Total other payments or refundable credits. Add lines 13a through 13z"
- Text, `irs-1040s3-face-2025::sec::face-part-ii::b01`: "15 Add lines 9 through 12 and 14. Enter here and on Form 1040, 1040-SR, or 1040-NR, line 31"
- Engine: engine/src/federal/schedule-3/bindings.ts:156 comments 'Line 14 has no rules and counts as none.' above 0.line.15, and bindings.ts:26 defines LINE_14_NOT_MODELED = 'Total of lines 13a–13z, which are not modeled.' (returned on 0.line.14 whenever Form 8689 does not file). In fact, line 13z and line 14 ARE modeled for Form 8689 (bindings.ts:164–176, partTwo.ts:69–73) and included in line 15 (partTwo.ts:80–93). Similarly, partTwoWaits's comment at partTwo.ts:49–51 omits Form 8689 even though line 56 waits for usviCreditOf.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-3/bindings.ts:156`

## Class 2: two texts disagree and the engine follows one

**schedule-3-F8** (high confidence). Schedule 3 instructions limit direct FTC election to interest and dividends, whereas § 904(j) and Form 1116 instructions allow any passive category income on a qualified payee statement.

- Text, `irs-1040-inst-2025::sec::specific-instructions-2::b01`: "1. All of your foreign source gross income was from interest and dividends and all of that income and the foreign tax paid on it were reported to you on Form 1099-INT, Form 1099-DIV, or Schedule K-3 (or substitute statement)."
- Text, `irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b01`: "• All of your foreign source gross income was "passive category income" (which includes most interest and dividends)."
- Text, `irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b02`: "Qualified payee statements include Form 1099-DIV, Form 1099-INT, Schedule K-1 (Form 1041), Schedule K-3 (Form 1065), Schedule K-3 (Form 1120-S), or similar substitute statements."
- Text, `usc-26-2025::sec::s904::j-2`: "(A) the entire amount of such individual's gross income for the taxable year from sources without the United States consists of qualified passive income,"
- Text, `usc-26-2025::sec::s954::c-1-A`: "(A) Dividends, etc.—Dividends, interest, royalties, rents, and annuities."
- Engine: Follows 26 U.S.C. § 904(j) and the Form 1116 instructions: electionApplies (engine/src/federal/1116/resolveInfo.ts:76) requires only source.category === "passive" && source.onPayeeStatement, allowing a Form 1041 Schedule K-1 with passive rents/royalties (incomeKind: "rents_royalties" in 1116/sources.ts:170–184) to elect the credit without Form 1116.
- Effect: A single filer with $50,000 U.S. wages, $1,000 of foreign royalties on Form 1041 Schedule K-1, $200 foreign tax paid, and $4,000 U.S. tax on $35,000 taxable income claims $200 under § 904(j), Form 1116 instructions, and the engine (no ratio cap), whereas under Schedule 3 instructions' 'interest and dividends' restriction Form 1116 applies the § 904(a) ratio cap and limits the current-year credit to ~$81 ($119 less credit).
- Who meets this: rare
- Code: `engine/src/federal/1116/resolveInfo.ts:76`
- Note from the check: Related to 1116-F3: focuses specifically on Schedule 3 restricting income to interest/dividends vs IRC 904(j) passive category income.

**schedule-3-F10** (high confidence). Obsolete 26 CFR § 1.31-2(a)(1) states a fixed $4,200 excess social security wage cap, conflicting with 26 U.S.C. § 6413(c)(1) and 2025 instructions ($176,100).

- Text, `irs-1040-inst-2025::sec::line-11-2::b01`: "had more than one employer for 2025 and total wages of more than $176,100, too much social security or tier 1 railroad retirement (RRTA) tax may have been withheld. You can take a credit on this line for the amount with- held in excess of $10,918.20."
- Text, `usc-26-2025::sec::s6413::c-1`: "If by reason of an employee receiving wages from more than one employer during a calendar year the wages received by him during such year exceed the contribution and benefit base (as determined under section 230 of the Social Security Act) which is effective with respect to such year,"
- Text, `cfr-26-2025::sec::s1.31-2::a-1`: "permits, under certain conditions, a so-called "special refund" of the amount of employee social security tax deducted and withheld with respect to wages paid to an employee in a calendar year after 1954 in excess of $4,200 ($3,600 for the calendar year 1954)"
- Engine: Follows 26 U.S.C. §§ 6413(c)(1), 3101(a) and the 2025 Form 1040 instructions: MAX_SOCIAL_SECURITY_TAX_2025 (engine/src/federal/schedule-3/excessSocialSecurity.ts:26–29) equals 6.2% of $176,100 = $10,918.20.
- Effect: An employee with two employers paying $50,000 each ($100,000 total, $6,200 social security tax withheld) receives $0 credit under the statute, 2025 instructions, and engine, whereas the obsolete $4,200 wage cap in 26 CFR § 1.31-2(a)(1) would treat 6.2% of $95,800 ($5,939.60, rounded to $5,940) as excess credit.
- Who meets this: common
- Code: `engine/src/federal/schedule-3/excessSocialSecurity.ts:26`

## Class 3: a text is unclear, in error, or not in the library

**schedule-3-F11** (high confidence). Publication 3 excess social security worksheet line 2 misreferences Schedule 2, line 6 instead of line 13 for uncollected tax on tips and group-term life insurance.

- Text, `irs-pub-3-2025::sec::credit-for-excess-social-security-tax-withheld-worksheet::b01`: "2. Enter any uncollected social security tax on wages, tips, or group-term life insurance included in the total on Schedule 2 (Form 1040), line 6 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 2."
- Text, `irs-1040s2-face-2025::sec::face-part-ii::b01`: "6 Uncollected social security and Medicare tax on wages. Attach Form 8919"
- Text, `irs-1040s2-face-2025::sec::face-part-ii::b01`: "13 Uncollected social security and Medicare or RRTA tax on tips or group-term life insurance from Form W-2, box 12"
- Engine: engine/src/federal/schedule-3/excessSocialSecurity.ts:47–48, 111 recognizes that uncollected social security tax on tips and group-term life insurance (W-2 box 12 codes A and M) belongs to Schedule 2, line 13 (not line 6) and guards multi-employer W-2s carrying code A or M with UNCOLLECTED_TAX_GAP. Form 8919 on Schedule 2, line 6 already caps uncollected social security wages at $176,100 minus W-2 boxes 3 and 7.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/schedule-3/excessSocialSecurity.ts:47`

**schedule-3-F12** (high confidence). Repealed statutory provisions for lines 6h (former § 1400C), 6i (former § 30), and 6k (former §§ 54, 54A, 54AA) are absent from the 2025 U.S.C. library.

- Text, `irs-1040-inst-2025::sec::line-6h::b01`: "You can't claim the District of Columbia first-time homebuyer credit for a home you bought after 2011. You can claim it only if you have a credit carryforward from 2024. See Form 8859."
- Text, `irs-1040-inst-2025::sec::line-6i::b01`: "You can't claim this credit for a vehicle placed in service after 2006."
- Text, `irs-1040-inst-2025::sec::line-6k::b01`: "Enter any credit to holders of tax credit bonds. See Form 8912."
- Engine: Schedule 3 lines 6h, 6i, and 6k (engine/src/federal/schedule-3/bindings.ts:76–79, 112–115, 131–134) follow the 2025 Form 1040 instructions by copying Form 8859 line 3, Form 8834 line 7 (blank for 0), and Form 8912 line 12 (blank for 0). The repealed statutes underlying those grandfathered/carryforward credits are absent from the 2025 U.S.C. library.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/schedule-3/bindings.ts:76`

## Candidates the check rejected

- **schedule-3-F9**: Schedule 3 instructions cap direct FTC election at Form 1040 line 16 plus Schedule 2 line 1a, whereas Form 1116 instructions use Form 1040 line 16 plus Schedule 2 line 1z less Form 4972 and negative Form 8978. Rejected: Duplicate of 1116-F4 already recorded in Chunk 1 (Schedule 3 line 1a cap vs Form 1116 line 1z regular tax cap).
