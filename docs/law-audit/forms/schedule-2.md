# Schedule 2 — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-2`
- **Audit date:** 2026-11-30
- **Kept findings:** 5 Class 1 / 5 Class 2 / 2 Class 3 / 0 Class 4 (12 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-2-F1** (high confidence). Accepted W-2 box 12 codes A/B/M/N/Z/K, 1099-MISC box 15, and 1099-NEC box 3 do not trigger Schedule 2, bypassing lines 13, 17h, and 17k guards.

- Text, `irs-1040-inst-2025::sec::instructions-for-schedule-2::b01`: "Use Schedule 2 if you have additional taxes that can't be entered directly on Form 1040, 1040-SR, or 1040-NR."
- Text, `irs-1040-inst-2025::sec::line-13-2::b01`: "This tax should be shown in box 12 of Form W-2 with codes A and B or M and N."
- Text, `irs-1040-inst-2025::sec::line-17h::b01`: "This income should be shown in box 12 of Form W-2 with code Z, or in box 15 of Form 1099-MISC. The tax is 20% of the amount required to be inclu- ded in income"
- Text, `irs-1040-inst-2025::sec::line-17k::b01`: "If you received an excess parachute payment (EPP), you must pay a 20% tax on it. This tax should be shown in box 12 of Form W-2 with code K. If you received a Form 1099-NEC, the tax is 20% of the EPP shown in box 3. Enter this amount on line 17k."
- Engine: The fact schemas accept W-2 box 12 entries (wages.ts:47), Form 1099-MISC box 15 (miscIncome.ts:25), and Form 1099-NEC box 3 (nonemployeeCompensation.ts:23). Although Schedule 2 marks lines 13, 17h, and 17k as unsupported (schedule-2/bindings.ts:378-393), resolveSchedule2Info (filingInfoResolvers.ts:445-491) never checks these facts, so when no other Schedule 2 feeder applies, Schedule 2 does not file, those unsupported guards never run, and Form 1040 lines 23 and 24 silently omit the tax (with no guard on Form 1040; schedule-3/excessSocialSecurity.ts only checks codes A and M when there are 2+ employers). In addition, schedule-2/bindings.ts:379 states 'W-2 box 12 codes A/B/M/N are not exposed as summable fields', which is stale because W2FactValue.box12 is read across multiple modules.
- Effect: A tipped employee with one W-2 showing $300 in box 12 code A and $70 in box 12 code B (and no other Schedule 2 feeder) has Schedule 2 omitted and Form 1040 line 24 $370 too low; a contractor with $50,000 on Form 1099-NEC box 3 (or an employee with $10,000 in W-2 box 12 code K) has Form 1040 line 24 $10,000 too low.
- Who meets this: common
- Code: `engine/src/filingInfoResolvers.ts:445`

**schedule-2-F2** (high confidence). Accepted Form 6252 installment sales (code 1 or selling price over $150,000) do not trigger Schedule 2, bypassing line 14 and line 15 guards.

- Text, `irs-1040-inst-2025::sec::line-14-2::b01`: "Enter interest on tax due on installment income from the sale of certain residen- tial lots and timeshares under section 453(l)(3)."
- Text, `irs-1040-inst-2025::sec::line-15-2::b01`: "Enter interest on the deferred tax on gain from certain installment sales with a sales price over $150,000 under section 453A(c)."
- Engine: InstallmentSaleFactValue (installmentSale.ts:26, 72, 101) accepts propertyCode 1 (timeshare or residential lot) and propertyCode 4 with sellingPrice over $150,000. Schedule 2 marks lines 14 and 15 as unsupported (schedule-2/bindings.ts:380-383) and Form 6252 does not guard sections 453(l)(3) or 453A(c), yet resolveSchedule2Info (filingInfoResolvers.ts:445-491) does not trigger Schedule 2 for these sales. When no other Schedule 2 feeder applies (for example, a $6,000,000 installment sale with $0 payment received in 2025, where current-year gain is $0 and NIIT Form 8960 does not file), Schedule 2 never files, lines 14 and 15 unsupported guards never run, and Form 1040 line 24 silently omits the deferred-tax interest.
- Effect: On a $6,000,000 installment sale (propertyCode 4, $0 basis, $0 payment received in 2025) exceeding the $5,000,000 section 453A(b)(2) threshold by $1,000,000 (1/6 applicable percentage), deferred tax of $1,200,000 at 20% yields $200,000 allocable deferred tax and ~$14,000 of section 453A(c) interest (at 7%) silently omitted from Form 1040 line 24.
- Who meets this: rare
- Code: `engine/src/filingInfoResolvers.ts:445`

**schedule-2-F3** (high confidence). Excess HSA, traditional IRA, and Archer MSA contributions do not trigger Form 5329 or Schedule 2 line 8, and line 8 drops Parts II–IX guard when early distributions exist.

- Text, `irs-1040-inst-2025::sec::line-8::b01`: "2. Excess contributions were made to your IRA, Coverdell education sav- ings account (ESA), Archer MSA, health savings account (HSA), or ABLE account."
- Text, `usc-26-2025::sec::s4973::a-cont`: "there is imposed for each taxable year a tax in an amount equal to 6 percent of the amount of the excess contributions to such individual's accounts or annuities (determined as of the close of the taxable year)."
- Engine: The engine accepts HSA contributions (Form 8889), traditional IRA contributions (retirement.traditional_ira.*.contributions), and Archer MSA contributions (Form 8853) and computes the annual limits, but neither those forms, resolve5329Info (5329/resolveInfo.ts:24-63), nor Schedule 2 line 8 (schedule-2/bindings.ts:110-119) detects or guards excess contributions above the annual limit. Furthermore, Schedule 2 line 8 returns unsupported(OTHER_PARTS_OF_5329) only when people.length === 0; if early distributions also exist alongside an explicit Form 5329 filing for Parts II–IX, line 8 outputs only Part I tax with no unsupported guard.
- Effect: A single taxpayer under age 55 with full-year self-only HDHP coverage ($4,300 limit) who contributes $6,000 to an HSA ($1,700 excess) owes $102 (6% of $1,700) under section 4973(a) on Schedule 2 line 8, which is silently omitted ($0 reported).
- Who meets this: common
- Code: `engine/src/federal/schedule-2/bindings.ts:110`

**schedule-2-F4** (high confidence). Schedule 2 line 21 and Form 1040 line 24 FUTA guard checks only Schedule H line 9 Yes and misses Line C Yes.

- Text, `irs-1040-inst-2025::sec::line-9-2::b01`: "3. You paid total cash wages of $1,000 or more in any calendar quarter of 2024 or 2025 to household employ- ees."
- Text, `irs-1040s2-face-2025::sec::face-part-ii-2::b02`: "21 Add lines 4, 7 through 16, 18, and 19. These are your total other taxes. Enter here and on Form 1040 or 1040-SR, line 23; or Form 1040-NR, line 23b"
- Engine: When a household employer pays under $2,800 to each employee (Schedule H line A = No) and withholds $0 federal income tax (line B = No) but pays $1,000+ total cash wages in a quarter (line C = Yes), schedule-h/lines.ts:30-34 leaves schedule-h.0.line.9_yes undefined because lines7to9 is false. Schedule 2 line 21 (schedule-2/bindings.ts:348) and Form 1040 line 24 (1040/taxAndCredits.ts:183) guard against unmodeled FUTA tax only when schedule-h.0.line.9_yes === true (omitting schedule-h.0.line.C_yes === true), so Schedule 2 line 21 (when another Part II tax exists) and Form 1040 line 24 compute total tax silently omitting the FUTA tax.
- Effect: A household employer who pays $1,500 each to two employees in Q1 2025 ($3,000 total, no single employee >= $2,800, no federal withholding) owes $18 net FUTA tax at 0.6% (or $180 at 6.0% without state credit); Schedule 2 line 9 is blank, and Schedule 2 line 21 (with another Part II tax) and Form 1040 line 24 silently omit the $18–$180 FUTA tax.
- Who meets this: rare
- Code: `engine/src/federal/schedule-2/bindings.ts:347`

**schedule-2-F5** (high confidence). Stale unsupported messages on Schedule 2 line 17z state PWA penalties are not modeled.

- Text, `irs-1040-inst-2025::sec::line-17z::b01`: "• The prevailing wage and appren- ticeship penalties (PWA) from Form 4255 for the following: 1. Form 7210/Form 4255, line 1c, columns (o)(1), (o)(2), (p)(1), and/or (p) (2). If you entered an amount in more than one column, enter the total on line 17z. Identify as "PWA7210.""
- Engine: NO_OTHER_TAXES (schedule-2/bindings.ts:42) says 'No miscellaneous other-taxes (PWA penalties, etc.) scenario yet.' and NO_1294_DEFERRED_TAX (schedule-2/bindings.ts:44) says 'the other taxes of line 17z (PWA penalties, etc.) are not modeled.', even though Form 4255 PWA penalties (PWA7210, PWA8933, NPWA) are modeled and wired into line17zEntries (schedule-2/bindings.ts:79-82, 4255/schedule2.ts:72-78).
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-2/bindings.ts:42`

## Class 2: two texts disagree and the engine follows one

**schedule-2-F6** (high confidence). Schedule 2 instructions vs. Form 4255 disagree on Form 4255 line 2a, column (m)(3) for section 6418(g)(3) Form 8933 recapture.

- Text, `irs-1040-inst-2025::sec::identify-as-epe8933::b01`: "3. Recapture of any non-EPE credit from Form 8933 reported on Form 4255, line 2a, column (j). Also, any section 6418(g)(3) amounts attributable to re- capture from Form 8933 reported on Form 4255, line 2a, column (m)(3)."
- Text, `cfr-26-2025::sec::s1.6418-5::e-3`: "The transferee taxpayer is responsible for any amount of tax increase under section 45Q(f)(4) and § 1.45Q-5 upon the occurrence of a recapture event"
- Text, `irs-4255-inst-2025::sec::totals-by-type::b01`: "Column (r). Enter amount that can't be reduced by nonrefundable credits. Add amounts on: • Lines 1a through 2z in columns (o)(1), (o)(2), (o)(3), (p)(1), (p) (2), and (p)(3); • Lines 1a through 1z in columns (j), (k), and (l); and • Lines 1b, 1g, and 1j in column (m)(3)."
- Engine: Follows Form 4255's blank form grid (4255/columns.ts:124, where line 2a has no column (m)(3) cell) and Form 4255's totals-by-type instructions: 4255/partOne.ts:159-167 rejects creditTransferRecapture on line 2a with an unsupported gap ('Form 4255: line 2a has no column (m)(3) on the form.'), and 4255/schedule2.ts:88 reads only line 2a column (j) for NEPE8933.
- Effect: A transferee with $10,000 of section 45Q transferred-credit recapture adds $10,000 to Schedule 2 line 1y (NEPE8933) under the Schedule 2 instructions and 26 CFR 1.6418-5(e)(3), whereas Form 4255 provides no column (m)(3) cell on line 2a and excludes it from columns (q) and (r) (the engine blocks with unsupported).
- Who meets this: rare
- Code: `engine/src/federal/4255/schedule2.ts:88`

**schedule-2-F7** (high confidence). Form 4255 instructions vs. Schedule 2 line lists disagree on reporting columns (o)(3)/(p)(3), lines 1g/1d(k)/1h/1z, and line 2z.

- Text, `irs-4255-inst-2025::sec::lines-1-and-2::b02`: "Line 3, column (q). Generally, enter the amount from Part I, line 3, column (q) (which is the amount that can be reduced by nonrefundable credits), on the appropriate line of your tax return."
- Text, `irs-4255-inst-2025::sec::totals-by-type::b01`: "Column (q). Enter amount that can be reduced by nonrefundable credits. Add amounts on: • Lines 1a through 2z in columns (n)(1), (n)(2), and (n)(3); • Lines 2a through 2z in columns (j), (k), and (l); and • Lines 1a through 2z in columns (m)(1) and (m)(2). Column (r). Enter amount that can't be reduced by nonrefundable credits. Add amounts on: • Lines 1a through 2z in columns (o)(1), (o)(2), (o)(3), (p)(1), (p) (2), and (p)(3); • Lines 1a through 1z in columns (j), (k), and (l); and • Lines 1b, 1g, and 1j in column (m)(3)."
- Text, `irs-1040-inst-2025::sec::line-17a::b01`: "1. Amounts from Form 4255, col- umn (j), lines 1b, 1j, 1l, and 1m. Identify as "3468." 2. Non-EPE recapture applied against tax from Form 3468, Part IV, re- ported on Form 4255, line 1d, column (j). Identify as "NEPE3468.""
- Text, `irs-1040-inst-2025::sec::line-17z::b01`: "3. Any amount from Form 4255, columns (o)(1), (o)(2), (p)(1), and/or (p) (2) not reported elsewhere. If you en- tered an amount in more than one col- umn, enter the total on line 17z. Identify as "NPWA.""
- Engine: Follows Form 4255 instructions (4255/schedule2.ts:47-93): routes every column (q) and column (r) amount to Schedule 2, placing line 1g col (j), line 1d col (k), line 1h col (j), and line 1z cols (j)–(l) on line 17a; line 2z cols (j)–(l) and (m)(3) on line 1y; and non-EPE PWA penalties in columns (o)(3) and (p)(3) on line 17z.
- Effect: An individual with a $5,000 non-EPE prevailing wage cure penalty in Form 4255 column (o)(3) (or $10,000 Form 3468 Part V section 48E recapture on Form 4255 line 1g, column (j)) adds $5,000 to Schedule 2 line 17z (or $10,000 to line 17a) following Form 4255 instructions and the engine, versus $0 under a literal reading of Schedule 2's line lists.
- Who meets this: rare
- Code: `engine/src/federal/4255/schedule2.ts:64`

**schedule-2-F8** (high confidence). Schedule 2 line 17z Form 8978 worksheet footnote excludes line 17l (section 667), disagreeing with 26 U.S.C. §§ 667(a) and 6226(b)(1).

- Text, `irs-1040-inst-2025::sec::line-19-2::b02`: "* Chapter 1 taxes include taxes from sections 1 through 1400Z-2 of the Code, as well as certain amounts the Code treats as chapter 1 taxes. Generally, this does not include amounts reported on Schedule 2, lines 4, 7, 9, 11–13, 17k–17m, or 17z (other than chapter 1 taxes)."
- Text, `usc-26-2025::sec::s6226::b-1`: "each partner's tax imposed by chapter 1 for the taxable year which includes the date the statement was furnished under subsection (a) shall be adjusted by the aggregate of the correction amounts determined under paragraph (2) for the taxable years referred to therein."
- Text, `usc-26-2025::sec::s667::a`: "The tax imposed by this subtitle on a beneficiary for a taxable year in which any such amount is included in his income shall be determined only as provided in this section and shall consist of the sum of—"
- Engine: Follows the worksheet footnote's '17k–17m' exclusion in CHAPTER_1_LINES (8978/receivers.ts:86-106), excluding Schedule 2 line 17l (Form 4970, section 667, which is in Chapter 1, sections 1 through 1400Z-2) from the Chapter 1 tax cap for a negative Form 8978 adjustment.
- Effect: A partner with $0 tax on Form 1040 line 18, $5,000 of Form 4970 trust accumulation tax on Schedule 2 line 17l, and a -$5,000 Form 8978 line 14 adjustment receives $0 offset on line 17z under the footnote's '17k–17m' exclusion and the engine, versus a -$5,000 offset ($5,000 lower tax) under 26 U.S.C. §§ 667(a) and 6226(b)(1).
- Who meets this: rare
- Code: `engine/src/federal/8978/receivers.ts:86`

**schedule-2-F11** (high confidence). Schedule 2 line 9 instructions narrow the § 3121(b)(21) under-18 household employee FICA exclusion to students.

- Text, `irs-1040-inst-2025::sec::line-9-2::b01`: "But don't count amounts paid to an employee who was under age 18 at any time in 2025 and was a student."
- Text, `usc-26-2025::sec::s3121::b-21`: "(21) domestic service in a private home of the employer which— (A) is performed in any year by an individual under the age of 18 during any portion of such year; and (B) is not the principal occupation of such employee; or"
- Engine: Does not evaluate the under-18 exclusion directly: Schedule H reads pre-exempted W-2 boxes 3 and 5 from HouseholdEmployeeFactValue (householdEmployment.ts:3, schedule-h/lines.ts:11-13) and transfers Schedule H line 8 to Schedule 2 line 9.
- Effect: For a 17-year-old non-student whose principal occupation is retail work and who earns $3,000 babysitting in 2025, combined FICA tax is $0 under 26 U.S.C. § 3121(b)(21) versus $459 (15.3% of $3,000) under a literal reading of the instructions.
- Who meets this: rare
- Code: `engine/src/facts/kinds/householdEmployment.ts:3`

**schedule-2-F12** (high confidence). Schedule 2 line 12 Form 2555 AGI cutoffs disagree with § 1411(d) and 26 CFR § 1.1411-2(c) for two-earner MFJ exclusions or negative MFS AGI.

- Text, `irs-1040-inst-2025::sec::line-12-2::b01`: "If you file Form 2555, see Form 8960 and its instructions if the amount on Form 1040, 1040-SR, or 1040-NR, line 11b, is more than: • $0 if married filing separately, • $120,000 if married filing jointly or qualifying surviving spouse, or • $70,000 if single or head of house- hold."
- Text, `usc-26-2025::sec::s1411::d`: "the term "modified adjusted gross income" means adjusted gross income increased by the excess of— (1) the amount excluded from gross income under section 911(a)(1), over (2) the amount of any deductions (taken into account in computing adjusted gross income) or exclusions disallowed under section"
- Text, `cfr-26-2025::sec::s1.1411-2::c`: "For purposes of section 1411, the term modified adjusted gross income means adjusted gross income increased by the excess of— (i) The amount excluded from gross income under section 911(a)(1); over (ii) The amount of any deductions (taken into account in computing adjusted gross income)"
- Engine: Follows 26 U.S.C. § 1411(d) and 26 CFR § 1.1411-2(c) on Form 8960 (8960/bindings.ts:136-142 adds back all Form 2555 exclusions on line 13, and 8960/mustFile.ts screens using pre-exclusion income) and copies Form 8960 line 17 to Schedule 2 line 12.
- Effect: MFJ spouses who each exclude $130,000 ($260,000 total) on Form 2555 and have $50,000 of U.S. dividends have Form 1040 line 11b AGI of $50,000 (not over $120,000 under the instructions, yielding $0 NIIT if Form 8960 is skipped) versus MAGI of $310,000 and $1,900 of NIIT (3.8% of $50,000) under § 1411(d) and the engine.
- Who meets this: rare
- Code: `engine/src/federal/8960/bindings.ts:136`

## Class 3: a text is unclear, in error, or not in the library

**schedule-2-F13** (high confidence). Outdated cross-reference in 26 CFR § 1.1402(h)-1(a) cites 'section 1402(h)' instead of 26 U.S.C. § 1402(g).

- Text, `cfr-26-2025::sec::s1.1402(h)-1::a-cont`: "may file an application for exemption from the tax under section 1401. The form of insurance to which section 1402(h) and this section refer does not include liability insurance"
- Text, `usc-26-2025::sec::s1402::g-1`: "Any individual may file an application (in such form and manner, and with such official, as may be prescribed by regulations under this chapter) for an exemption from the tax imposed by this chapter if he is a member of a recognized religious sect or division thereof"
- Engine: Marks Schedule 2 line 4 box 2 (0.line.4_se_tax_exemption_4029) as unsupported (schedule-2/bindings.ts:372-373).
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/schedule-2/bindings.ts:372`

**schedule-2-F15** (high confidence). Schedule 2 instructions are silent on line 20 and Form 965-A instructions (Rev. 01-2021) name only tax year 2020 line 4, column (k).

- Text, `irs-1040s2-face-2025::sec::face-part-ii-2::b02`: "20 Section 965 net tax liability installment from Form 965-A"
- Text, `irs-965a-inst-2025::sec::line-1::b05`: "Individuals: For tax year 2020, enter the amount from Form 965-A, Part II, column (k), line 4, on Schedule 2 (Form 1040), line 9."
- Engine: Takes Form 965-A Part II Totals, column (k) (total reporting-year installment payments across all lines) for Schedule 2 line 20 (965-a/receivers.ts:23-28, schedule-2/bindings.ts:343-346) and excludes line 20 from Schedule 2 line 21.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/965-a/receivers.ts:23`

## Candidates the check rejected

- **schedule-2-F9**: 2025 Schedule 2 line 2 AMT exemption phaseout thresholds disagree with codified USC § 55(d)(4) text lacking post-2025 effective-date note. Rejected: Duplicate of Form 6251 effective-date library limit already recorded in Chunk 1 (findings.md Limits of the library).
- **schedule-2-F10**: Schedule 2 line 4 instructions and § 1402(a)(5)(A) disagree with outdated 26 CFR § 1.1402(a)-8(a) on community business SE income. Rejected: Duplicate of schedule-se-F5 already recorded in Chunk 1 (outdated 26 CFR 1.1402(a)-8(a) community business regulation).
- **schedule-2-F14**: Wrong cross-reference in 26 U.S.C. § 1401(b)(2)(B) cites 'section 3121(b)(2)' instead of 'section 3101(b)(2)'. Rejected: Duplicate of 8959-F3 already recorded in Chunk 1 (wrong cross-reference to section 3121(b)(2) in IRC 1401(b)(2)(B)).
