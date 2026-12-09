# Form 1118-SCHEDULE-L — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `1118-schedule-l`
- **Audit date:** 2026-12-03
- **Kept findings:** 5 Class 1 / 4 Class 2 / 5 Class 3 / 1 Class 4 (15 total)
- **Worked examples in the instructions:** 1

## Class 1: the texts agree and the engine does something else or less

**1118-schedule-l-F1** (high confidence). Fallback must-file suppresses Schedule L when Form 1118 is not filed in 2025.

- Text, `irs-1118-schl-inst-2025::sec::who-must-file::b01`: "Any taxpayer that has a foreign tax redetermination under section 905(c) must complete this schedule and attach it to the income tax return for the tax year in which the foreign tax redetermination occurs. This schedule must be submitted irrespective of whether the foreign tax redetermination"
- Text, `cfr-26-2025::sec::s1.905-4::b-1-v`: "does not change the amount of U.S. tax due for any taxable year, the taxpayer may, in lieu of applying the applicable rules of paragraphs (b)(1)(i) through (iv) of this section, notify the IRS of such redetermination by attaching a statement to the original return for the taxpayer's taxable year"
- Text, `cfr-26-2025::sec::s1.905-1::d-4-iv`: "For each taxable year following the year in which an election pursuant to paragraph (d)(4) of this section is made up to and including the taxable year in which the contest is resolved, the taxpayer must include with its timely-filed return the information described in paragraphs (d)(4)(iii)(A)"
- Engine: In resolve1118ScheduleLInfo, the fallback rule sets mustFile to form1118Files && hasReport(value), requiring decisions.scope.must_file_1118 === true before a corporate_ftc.schedule_l fact with redeterminations or reportable contests triggers Schedule L (unless an explicit decisions.scope.must_file_1118_schedule_l decision is set).
- Effect: No direct 2025 tax-liability dollars on Schedule L, but a taxpayer who filed Form 1118 in an earlier year (e.g., under a 2023 section 962 election) and has a 2025 redetermination or ongoing 2023 contest without filing Form 1118 in 2025 fails to file Schedule L unless an explicit Schedule L decision overrides the fallback, risking section 6689 failure-to-notify penalties.
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/resolveInfo.ts:125`
- Note from the check: Verified in engine/src/federal/1118-schedule-l/resolveInfo.ts:123-136: fallback mustFile evaluates form1118Files && hasReport(value) where form1118Files checks decisions.scope.must_file_1118 === true. When Form 1118 does not file in 2025 (e.g., a prior-year section 962 elector with a 2025 redetermination or ongoing contest), a recorded corporate_ftc.schedule_l fact is silently suppressed unless an explicit decisions.scope.must_file_1118_schedule_l decision is set, contrary to irs-1118-schl-inst-2025::sec::who-must-file::b01, 26 CFR § 1.905-4(b)(1)(v), and 26 CFR § 1.905-1(d)(4)(iv).

**1118-schedule-l-F2** (high confidence). Schedule L supports only one separate income category with no guard for multi-category filers.

- Text, `irs-1118-schl-face-2025::sec::face-header::b01`: "Use a separate Schedule L (Form 1118) for each applicable category of income. See instructions."
- Text, `irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b01`: "If Schedule L reports a foreign tax redetermination in a category of income for which a Form 1118 is not filed in the current tax year, file such Schedule L with the category of income that completes Schedule B, Part III. In addition, complete and file a separate Schedule L for each category of"
- Text, `usc-26-2025::sec::s904::d-1`: "The provisions of subsections (a), (b), and (c) and sections 902, 907, and 960 shall be applied separately with respect to— (A) any amount includible in gross income under section 951A (other than passive category income), (B) foreign branch income, (C) passive category income, and (D) general"
- Engine: form1118ScheduleLSpec declares no copies, Form1118ScheduleLValue holds a single category code, and getForm1118ScheduleLFact reads only .at(-1) of corporate_ftc.schedule_l facts with no unsupported guard when redeterminations or contested taxes span multiple Form 1118 categories (even though Form 1118 supports multiple corporate_ftc.category.<slug> copies).
- Effect: For a filer with a $20,000 redetermination in category 951A and a $10,000 redetermination in category GEN, the engine can print at most one category copy (silently dropping the earlier fact if two corporate_ftc.schedule_l facts exist), omitting $10,000 of reportable redeterminations with no guard (no 2025 U.S. tax dollars change directly).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/spec.ts:18`
- Note from the check: Verified in engine/src/federal/1118-schedule-l/spec.ts:18-25, resolveInfo.ts:124, and engine/src/facts/kinds/corporateForeignTaxRedetermination.ts:122-147: form1118ScheduleLSpec declares no copies, Form1118ScheduleLValue accepts a single category code, and getForm1118ScheduleLFact reads only .at(-1), silently dropping earlier corporate_ftc.schedule_l facts with no unsupported guard when redeterminations or contested taxes span multiple Form 1118 separate income categories (distinct from F7's single-category 'TOTAL'-copy conflict).

**1118-schedule-l-F3** (high confidence). Part IV omits other affected tax years (such as carryover years) with no guard.

- Text, `irs-1118-schl-face-2025::sec::face-part-iv::b01`: "Part IV Change in U.S. Tax Liability Enter the information below for the change in U.S. tax liability for each relation back year and other affected year. This information is reported on an overall taxpayer basis and not on a per payor entity basis."
- Text, `irs-1118-schl-inst-2025::sec::general-instructions::b02`: "Use Part IV to report foreign tax redeterminations that resulted in a change in the U.S. tax liability for any relation back year or other affected tax year(s) (for example, by reason of a change in allowable foreign tax credit carryovers)."
- Text, `irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b02`: "• In cases where reporting is required for more than three payor entities for a relation back year, expand Schedule L for those payor entities following the format of Schedule L. • In cases where reporting is required for more than 2 relation back years, or there are other affected years in addition"
- Text, `cfr-26-2025::sec::s1.905-3::b-1-i`: "a redetermination of U.S. tax liability is required for the taxable year in which the tax was claimed as a credit and any year to which unused foreign taxes from such year were carried under section 904(c)."
- Engine: changeRows builds Parts III and IV exclusively from yearsOf(value.redeterminations), ignoring any other affected tax year (including extra entries supplied in earlierReturns) and emitting no unsupported guard for carryover or carryback years.
- Effect: If a 2022 foreign tax refund reduces an excess FTC carryover used in 2024 (where original 2024 U.S. tax was $200,000 and redetermined 2024 U.S. tax rises by $15,000), Part IV omits the 2024 row entirely ($200,000 original tax omitted from col 3 and no unsupported guard for the $15,000 change; no 2025 return tax dollars change).
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-l/plan.ts:198`
- Note from the check: Verified in engine/src/federal/1118-schedule-l/plan.ts:198-224, bindings.ts:233-245, and QUESTIONS.md item 12: changeRows builds Parts III and IV strictly from yearsOf(value.redeterminations), silently ignoring other affected tax years (such as FTC or NOL carryover/carryback years, even if supplied in earlierReturns) with no unsupported guard or >2-years expansion check (distinct engine code on Schedule L parallel to 1116-schedule-c-F2).

**1118-schedule-l-F4** (high confidence). Part V contest filter compares 4-digit calendar year instead of fiscal tax year.

- Text, `cfr-26-2025::sec::s1.905-1::d-4-iv`: "For each taxable year following the year in which an election pursuant to paragraph (d)(4) of this section is made up to and including the taxable year in which the contest is resolved, the taxpayer must include with its timely-filed return the information described in paragraphs (d)(4)(iii)(A)"
- Text, `cfr-26-2025::sec::s1.905-1::c-3-p2`: "In addition, the taxpayer must, for each subsequent taxable year up to and including the taxable year in which the contest is resolved, file the annual notice described in paragraph (d)(4)(iv) of this section."
- Engine: Although resolveInfo and headerBindings support fiscal-year filers via filer.fiscalYear, reportsContest checks Number(yearOf(contest.relationBackYearEnd)) >= 2025 (dropping contests) and Number(yearOf(contest.dateResolved)) >= 2025 (keeping resolved contests) using only the 4-digit calendar year against TAX_YEAR = 2025.
- Effect: For a fiscal-year filer whose 2025 tax year runs 07/01/2025–06/30/2026, an ongoing $50,000 contest from its 2024 fiscal year ending 06/30/2025 is silently dropped from Part V (omitting $50,000 in col 5 and preventing fallback filing if no other items exist), while a $50,000 contest resolved on 04/15/2025 (during the 2024 fiscal year) is erroneously re-reported on the 2025 Schedule L (no direct 2025 tax-liability dollars change).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/plan.ts:233`
- Note from the check: Verified in engine/src/federal/1118-schedule-l/plan.ts:233-239, resolveInfo.ts:97,147-151, bindings.ts:85-91, and engine/src/facts/kinds/corporateForeignTaxCredit.ts:150: although Form1118FilerValue and the header support fiscalYear, reportsContest ignores fiscalYear and compares only 4-digit calendar years (Number(yearOf(...)) >= 2025), dropping a prior fiscal year's contest ending in 2025 (e.g., 06/30/2025) and re-reporting a contest resolved in early 2025 during the prior fiscal year.

**1118-schedule-l-F5** (high confidence). Parts III and IV match earlierReturns by 4-digit calendar year instead of full year-end date.

- Text, `irs-1118-schl-inst-2025::sec::part-iii::b01`: "Columns 2 and 3. Enter in column 2 the redetermined direct section(s) 901 and/or 903 taxes paid or accrued, and enter in column 3 the direct section(s) 901 and/or 903 taxes paid or accrued per the taxpayer's original or previously amended return."
- Text, `irs-1118-schl-inst-2025::sec::part-iv::b01`: "Enter in column 2 the total redetermined U.S. tax liability, and enter in column 3 the total U.S. tax liability reported on the taxpayer's original or previously amended return."
- Text, `cfr-26-2025::sec::s1.905-4::c`: "The information must be in a form that enables the IRS to verify and compare the original computation of U.S. tax liability, the revised computation resulting from the foreign tax redetermination, and the net changes resulting therefrom."
- Engine: yearsOf groups rows by the full relationBackYearEnd date string, but changeRows looks up the earlier return via value.earlierReturns.find((entry) => yearOf(entry.relationBackYearEnd) === yearOf(yearEnd)) (and resolveInfo.ts:74-75 checks completeness by yearOf as well), matching only the 4-digit calendar year.
- Effect: If a corporation has two short tax years ending in 2023 (06/30/2023 with $10,000 original direct taxes and 12/31/2023 with $80,000 original direct taxes) and a $5,000 Part I increase for the 12/31/2023 short year, the engine matches 12/31/2023 to the 06/30/2023 earlier-return entry, printing $10,000 instead of $80,000 in Part III col 3 and $15,000 instead of $85,000 in Part III col 2 (off by $70,000, and similarly corrupting Part III cols 4–16 and Part IV col 3; no 2025 tax-liability dollars change).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/plan.ts:203`
- Note from the check: Verified in engine/src/federal/1118-schedule-l/plan.ts:165-167,203-205 and resolveInfo.ts:74-75,82: yearsOf groups redeterminations by full relationBackYearEnd date strings, but both changeRows and factIncomplete match earlierReturns using yearOf(...) (4-digit calendar year only). When a corporation has two short tax years ending in the same calendar year (e.g., 06/30/2023 and 12/31/2023), both rows match the first earlierReturns entry for that year, corrupting Part III columns 2–16 and Part IV column 3.

## Class 2: two texts disagree and the engine follows one

**1118-schedule-l-F6** (high confidence). Schedule L instructions require filing for all redeterminations while 26 CFR § 1.905-3(b)(1)(i) waives de minimis currency fluctuations.

- Text, `irs-1118-schl-inst-2025::sec::who-must-file::b01`: "Any taxpayer that has a foreign tax redetermination under section 905(c) must complete this schedule and attach it to the income tax return for the tax year in which the foreign tax redetermination occurs. This schedule must be submitted irrespective of whether the foreign tax redetermination"
- Text, `cfr-26-2025::sec::s1.905-3::b-1-i-p2`: "tax liability is not required (and a taxpayer need not notify the IRS) if the foreign income taxes are taken into account when accrued but translated into dollars on the date of payment, the difference between the dollar value of the accrued foreign income tax and the dollar value of the foreign"
- Engine: Follows the Schedule L instructions: resolve1118ScheduleLInfo triggers Schedule L whenever redeterminations.length > 0 (and Form 1118 files or an explicit decision is set), with no de minimis currency-fluctuation waiver under 26 CFR § 1.905-3(b)(1)(i) (lesser of $10,000 or 2% of initial accrued tax per country).
- Effect: On $100,000 of initially accrued payment-date-translated tax with a $1,500 currency-fluctuation-only difference (< 2%, i.e., $2,000, and < $10,000), 26 CFR § 1.905-3(b)(1)(i) requires $0 U.S. tax redetermination and no IRS notification, whereas following the instructions reports the $1,500 redetermination on Schedule L.
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/resolveInfo.ts:126`
- Note from the check: Verified in corpus.db (irs-1118-schl-inst-2025::sec::who-must-file::b01 vs. irs-1118-inst-2025::sec::foreign-tax-redeterminations::b01-b02), federal.db (26 CFR § 1.905-3(b)(1)(i)), and engine/src/federal/1118-schedule-l/resolveInfo.ts:105-109,126-135: Schedule L Who Must File unconditionally mandates Schedule L for any section 905(c) foreign tax redetermination, whereas 26 CFR § 1.905-3(b)(1)(i) (cross-referenced by Form 1118 instructions) waives redetermination and IRS notification when payment-date-translated accrued taxes differ solely from currency fluctuations by less than the lesser of $10,000 or 2% per country. Engine follows Schedule L instructions.

**1118-schedule-l-F7** (high confidence). Schedule L instructions require a separate 'TOTAL' copy with Part IV even for one category while IRS individual e-file list caps Schedule L at one copy.

- Text, `irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b01`: "Complete and file a separate Schedule L using code "TOTAL" that aggregates all amounts listed for each line and column of all other separate category of income Schedules L for Parts I, II, III, and V. Complete this "TOTAL" Schedule L even if you only have one separate category of income."
- Text, `irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b01`: "Because Part IV is based on overall U.S. tax liability, complete Part IV only once in the "TOTAL" version. Such "TOTAL" Schedule L should be filed with the same category of income that completes Schedule B, Part III"
- Engine: Per DECISION 1118-schedule-l-1, follows the IRS 2025 accepted forms list for individual e-file returns (maxPerReturn: 1 for Form 1118 Schedule L) over the Schedule L instructions: prints one copy with the separate category code on line a (rejecting 'TOTAL' in resolveInfo.ts:73-78) and places Part IV on that single category copy.
- Effect: No dollars for a single-category filer (all amounts print once; only the missing 'TOTAL' copy, line a code, and Part IV placement differ).
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-l/spec.ts:18`
- Note from the check: Verified in corpus.db (irs-1118-schl-inst-2025::sec::computer-generated-schedule-l::b01), engine/scripts/formLists/federal-2025.json (maxPerReturn: '1' for Form 1118 Schedule L on individual returns), DECISIONS.md (1118-schedule-l-1), spec.ts:8-18, and resolveInfo.ts:73-78: the instructions require a separate 'TOTAL' Schedule L carrying Part IV even with one separate category (minimum 2 copies), directly contradicting the IRS individual e-file accepted forms list cap of 1 Schedule L per return. Engine follows the 1-copy e-file cap, rejects 'TOTAL' on line a, and places Part IV on the single category copy.

**1118-schedule-l-F8** (high confidence). Part I column 9 instructions require the original exchange rate while IRC § 986(a) and 26 CFR § 1.986(a)-1(a)(2)(i) require the payment-date spot rate after 24 months.

- Text, `irs-1118-schl-inst-2025::sec::part-i::b03`: "Column 9. Enter the exchange rate originally used to convert the local currency (in which the redetermined foreign tax was paid) to U.S. dollars."
- Text, `usc-26-2025::sec::s986::a-1-B`: "Subparagraph (A) shall not apply to any foreign income taxes— (i) paid after the date 2 years after the close of the taxable year to which such taxes relate,"
- Text, `usc-26-2025::sec::s986::a-2`: "such taxes shall be translated into dollars using the exchange rates as of the time such taxes were paid to the foreign country or possession of the United States,"
- Text, `cfr-26-2025::sec::s1.986(a)-1::a-2-i`: "Any foreign income taxes denominated in foreign currency that are paid more than 24 months after the close of the section 901 taxpayer's U.S. taxable year to which they relate are translated into dollars using the spot rate on the date of payment of the foreign income taxes."
- Text, `cfr-26-2025::sec::s1.905-4::c-2`: "the exchange rate used to translate each such amount, as provided in § 1.986(a)-1(a) or (b);"
- Engine: Follows the Part I, column 9 instructions: the fact field is originalExchangeRate (documented as the exchange rate originally used) and rowAmounts divides column 7 by originalExchangeRate without checking whether column 4's payment date is more than 24 months after the relation back year-end (or whether an inflationary currency or spot-rate election applies).
- Effect: If 100,000 units of additional Year 1 foreign tax are paid in Year 5 (>24 months after Year 1 end) when the payment-date spot rate is 0.8000 ($1.25/unit) vs. a Year 1 original average rate of 1.0000 ($1.00/unit), following the instruction gives $100,000 in Part I col 10 (and Part III col 2) whereas IRC § 986(a)(1)(B)(i)/(2)(A) and 26 CFR § 1.986(a)-1(a)(2)(i) give $125,000—a $25,000 difference in creditable foreign tax.
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-l/lines.ts:93`
- Note from the check: Verified in corpus.db (irs-1118-schl-inst-2025::sec::part-i::b03), federal.db (IRC §§ 986(a)(1)(B)(i), 986(a)(2)(A), 26 CFR §§ 1.986(a)-1(a)(2)(i), 1.905-4(c)(2)), corporateForeignTaxRedetermination.ts:67-72, and lines.ts:92-96: Schedule L Part I column 9 instructions direct using the exchange rate originally used, whereas statute and regulations mandate the payment-date spot rate for taxes paid more than 24 months after the relation-back year (and inflationary-currency/spot-rate-election cases). Engine follows Schedule L instructions without checking the 24-month rule (distinct IRS instructions/code on Schedule L parallel to 1116-schedule-c-F8).

**1118-schedule-l-F9** (high confidence). Parts I–IV column 1 instructions assign all pre-2018 redeterminations under a § 1.905-5(e) election to the last pooling year while 26 CFR § 1.905-5(e)(1) excludes § 1.905-3T(d)(3) exceptions.

- Text, `irs-1118-schl-inst-2025::sec::part-i::b01`: "Column 1. Enter the ending date of the relation back year. See definition of relation back year, earlier. If an election under Regulations section 1.905-5(e) has been made, report all foreign tax redeterminations with respect to pre-2018 tax years under the last pooling year."
- Text, `irs-1118-schl-inst-2025::sec::part-iv::b01`: "Column 1. Enter the ending date of the relation back year or affected year. See the definitions of relation back year and affected tax year, earlier. If an election under Regulations section 1.905-5(e) has been made, report all foreign tax redeterminations with respect to pre-2018 tax years under"
- Text, `cfr-26-2025::sec::s1.905-5::e-1-p2`: "Therefore, unless an exception in § 1.905-3T(d)(3) applies, a foreign tax redetermination to which an election under this paragraph (e) applies is accounted for under paragraph (a)(2) of this section by adjusting the foreign corporation's pools of post-1986 undistributed earnings and post-1986"
- Engine: Prints the stated relationBackYearEnd in column 1 and checks line d when poolingYearElection is true without checking or modeling § 1.905-3T(d)(3) exceptions (QUESTIONS.md item 11 documents following the instructions by stating the last pooling year in column 1).
- Effect: For a $100,000 pre-2018 foreign tax redetermination subject to a § 1.905-3T(d)(3) exception, following the instructions reports the $100,000 adjustment under the foreign corporation's last pooling year (2017) rather than the pre-2018 relation-back year required by 26 CFR § 1.905-5(e)(1), shifting the $100,000 tax adjustment across tax years.
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/bindings.ts:99`
- Note from the check: Verified in corpus.db (irs-1118-schl-inst-2025::sec::part-i::b01, part-ii::b01, part-iv::b01), federal.db (26 CFR § 1.905-5(e)(1)), bindings.ts:99, and QUESTIONS.md item 11: Parts I–IV column 1 instructions direct reporting 'all' pre-2018 foreign tax redeterminations under the last pooling year when a § 1.905-5(e) election is in effect, whereas 26 CFR § 1.905-5(e)(1) requires accounting in the pre-2018 relation-back year whenever an exception in 26 CFR § 1.905-3T(d)(3) (as revised Apr. 1, 2019; not held in the 2025 CFR library) applies. Engine follows the instructions.

## Class 3: a text is unclear, in error, or not in the library

**1118-schedule-l-F10** (high confidence). Schedule L instructions conflict internally on whether the divide-by exchange rate divides functional currency or local currency.

- Text, `irs-1118-schl-inst-2025::sec::reporting-exchange-rates-on-schedule-l::b01`: "All exchange rates must be reported using a "divide-by convention" rounded to at least four places. That is, the exchange rate must be reported in terms of the amount by which the functional currency amount must be divided in order to reflect an equivalent amount of U.S. dollars."
- Text, `irs-1118-schl-face-2025::sec::face-part-i::b02`: "dollars (divide column 7 original/amended (add column 10 applicable tax exception/ or foreign corporation by column 9)"
- Text, `irs-1118-schl-inst-2025::sec::part-i::b03`: "Column 9. Enter the exchange rate originally used to convert the local currency (in which the redetermined foreign tax was paid) to U.S. dollars."
- Engine: Follows the form face and Part I col 9 instruction: rateOf and rowAmounts treat column 9 as units of local currency per 1 U.S. dollar and divide column 7 (local currency, not functional currency column 8) by column 9 to compute column 10.
- Effect: When a payor's functional currency (col 8, e.g., EUR at 0.9000/USD) differs from the local currency in which tax is payable (col 7, e.g., CHF at 0.8500/USD), the two sentences prescribe different exchange rates; using the functional-currency rate on 85,000 CHF in col 7 would yield $94,444 instead of $100,000 (off by $5,556).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/lines.ts:53`
- Note from the check: Verified in corpus.db (irs-1118-schl-inst-2025::sec::reporting-exchange-rates-on-schedule-l::b01 vs. irs-1118-schl-face-2025::sec::face-part-i::b02 and irs-1118-schl-inst-2025::sec::part-i::b03) and lines.ts:53-57,93-96: Reporting Exchange Rates defines the divide-by rate as dividing 'the functional currency amount' into USD, contradicting the form face and Part I column 9 instructions which divide column 7 (local currency, not column 8 functional currency) by the local-currency-to-USD rate. Engine follows the form face and Part I column 9 instructions.

**1118-schedule-l-F11** (medium confidence). Column 6 currency is ambiguous between U.S. dollars (general rule) and foreign tax return currency.

- Text, `irs-1118-schl-inst-2025::sec::specific-instructions::b01`: "All information reported on Schedule L (Form 1118) must be in English. All amounts must be stated in U.S. dollars, unless otherwise specified on Schedule L."
- Text, `irs-1118-schl-face-2025::sec::face-part-i::b01`: "6. Payor entity's income"
- Text, `irs-1118-schl-inst-2025::sec::part-i::b03`: "Column 6. Enter the payor entity's income subject to tax in the foreign jurisdiction, as reported on the foreign tax return."
- Engine: rowAmounts prints payorIncomeSubjectToTax rounded to whole units without converting it to U.S. dollars, treating column 6 as denominated in the foreign tax return's currency (QUESTIONS.md item 9).
- Effect: No U.S. tax dollars change (col 6 feeds no total), but for €1,000,000 of foreign-return income at 0.8000 EUR/USD, printing the foreign-return figure gives 1,000,000 whereas converting to USD under the general rule gives $1,250,000.
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-l/lines.ts:99`
- Note from the check: Verified in corpus.db (irs-1118-schl-inst-2025::sec::specific-instructions::b01 vs. irs-1118-schl-face-2025::sec::face-part-i::b01 and irs-1118-schl-inst-2025::sec::part-i::b03), lines.ts:99, corporateForeignTaxRedetermination.ts:16-17,54-55, and QUESTIONS.md item 9: unlike Schedule C (Form 1116) (cf. 1116-schedule-c-F1), Schedule L Part I column 6 instructions explicitly specify 'as reported on the foreign tax return' without stating a currency, creating ambiguity against specific-instructions::b01 ('All amounts must be stated in U.S. dollars, unless otherwise specified on Schedule L'). Engine prints payorIncomeSubjectToTax verbatim without USD conversion (note also the comment mismatch between corporateForeignTaxRedetermination.ts:16-17 and QUESTIONS.md item 9).

**1118-schedule-l-F12** (high confidence). Parts I and II column 8 instructions mis-cite 26 CFR § 1.904-4(f)(3)(vii) ('foreign branch') as defining 'QBU'.

- Text, `irs-1118-schl-inst-2025::sec::part-i::b03`: "Column 8. Enter the amounts of the additional tax denominated in the functional currency of the taxpayer's QBU (as defined under Regulations section 1.904-4(f)(3) (vii)) or foreign corporation that accrued the additional tax."
- Text, `irs-1118-schl-inst-2025::sec::part-ii::b01`: "Column 8. Enter the amount refunded or deemed refunded denominated in the functional currency of the taxpayer's QBU (as defined under Regulations section 1.904-4(f)(3)(vii)) or foreign corporation that paid or accrued the refunded amount."
- Text, `cfr-26-2025::sec::s1.904-4::f-3-vii-A`: "The term foreign branch means a qualified business unit (QBU), as defined in § 1.989(a)-1(b)(2)(ii) and (b)(3), that conducts a trade or business outside the United States."
- Text, `cfr-26-2025::sec::s1.989(a)-1::b-1`: "A QBU is any separate and clearly identified unit of a trade or business of a taxpayer provided that separate books and records are maintained."
- Engine: functionalAmount prints the stated amountInFunctionalCurrency, or col 7 when payorFunctionalCurrency is 'local', or col 10 when 'us_dollar', without restricting column 8 to foreign branches under § 1.904-4(f)(3)(vii).
- Effect: No dollars (informational column and wrong regulatory citation in instructions; engine handles any QBU or corporation functional currency).
- Who meets this: common
- Code: `engine/src/federal/1118-schedule-l/lines.ts:79`
- Note from the check: Verified in corpus.db (irs-1118-schl-inst-2025::sec::part-i::b03 and part-ii::b01), federal.db (26 CFR § 1.904-4(f)(3)(vii)(A) and § 1.989(a)-1(b)(1)), and lines.ts:79-84: Parts I and II column 8 instructions cite § 1.904-4(f)(3)(vii) as defining 'QBU', but that paragraph defines 'foreign branch' (outside the U.S.) and cross-references § 1.989(a)-1(b) for the QBU definition. Engine handles any QBU or corporation functional currency without restricting to foreign branches.

**1118-schedule-l-F13** (high confidence). Part V form face omits cash-basis elections under § 1.905-1(c)(3) and remittance-year label, and 26 CFR § 1.905-1(d)(4) contains broken internal cross-references.

- Text, `irs-1118-schl-face-2025::sec::face-part-v::b01`: "Part V Annual Reporting for Contested Taxes Taxpayers will enter the information below for each contested foreign income tax liability (or portion thereof) for which the taxpayer has previously made an election under Regulations section 1.905-1(d)(4) to claim a provisional foreign tax credit."
- Text, `irs-1118-schl-face-2025::sec::face-part-v::b01`: "1. Relation back year"
- Text, `irs-1118-schl-inst-2025::sec::part-v::b01`: "Column 1. For taxpayers that claim credits on the accrual basis, enter the relation back year. For taxpayers that claim credits on the cash basis, enter the year in which the contested foreign income tax was remitted to the foreign country."
- Text, `cfr-26-2025::sec::s1.905-1::c-3-p2`: "In addition, the taxpayer must, for each subsequent taxable year up to and including the taxable year in which the contest is resolved, file the annual notice described in paragraph (d)(4)(iv) of this section."
- Text, `cfr-26-2025::sec::s1.905-1::d-4-iv`: "For each taxable year following the year in which an election pursuant to paragraph (d)(4) of this section is made up to and including the taxable year in which the contest is resolved, the taxpayer must include with its timely-filed return the information described in paragraphs (d)(4)(iii)(A)"
- Engine: reportsContest and contestRows report Part V for both accrual-basis and cash-basis filers and print relationBackYearEnd (documented in the fact schema as the relation back year for accrual basis or the remittance year for cash basis) in Part V column 1.
- Effect: No dollars (text omissions on the form face and broken cross-references to '(d)(4)(iii)' instead of '(d)(4)(iv)' in 26 CFR § 1.905-1(d)(4)(i) and (iv); engine follows the instructions and § 1.905-1(c)(3)/(d)(4)(iv) for both methods).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/plan.ts:233`
- Note from the check: Verified in corpus.db (irs-1118-schl-face-2025::sec::face-part-v::b01 vs. irs-1118-schl-inst-2025::sec::part-v::b01), federal.db (26 CFR § 1.905-1(c)(3), (d)(4)(i), and (d)(4)(iv)), and plan.ts:233-258: the Schedule L form face Part V heading cites only accrual-basis § 1.905-1(d)(4) (omitting cash-basis § 1.905-1(c)(3)) and labels column 1 solely 'Relation back year' (omitting cash-basis remittance year), and 26 CFR § 1.905-1(d)(4)(i)/(iv) mis-cite paragraph (d)(4)(iii) instead of (d)(4)(iv). Engine supports both methods (form-face omissions are distinct to Schedule L; the 26 CFR § 1.905-1(d)(4) citation error is shared with 1116-schedule-c-F10).

**1118-schedule-l-F14** (medium confidence). Part V columns 8–10 instructions are silent on interim refunds or additional payments while a contest is ongoing.

- Text, `irs-1118-schl-inst-2025::sec::part-v::b01`: "Columns 8, 9, and 10. Enter in column 8 the date the contest was resolved. Enter in column 9 the amount of tax refunded, if any."
- Text, `irs-1118-schl-inst-2025::sec::part-v::b02`: "Enter in column 10 the amount of additional tax paid, if any."
- Text, `cfr-26-2025::sec::s1.905-1::d-4-iv-B`: "With the return for the taxable year in which the contest is resolved, notification that the contest has been resolved."
- Text, `cfr-26-2025::sec::s1.905-1::d-4-iv-B`: "Such notification must include the date of final resolution and the amount of the finally determined foreign income tax liability."
- Engine: contestRows populates columns 8, 9, and 10 only when contest.resolved is true, leaving columns 9 and 10 blank for ongoing contests even if an interim taxRefunded or additionalTaxPaid amount is stated on the fact.
- Effect: No U.S. tax dollars change (Part V feeds no total), but for an ongoing contest with a $10,000 interim refund, column 9 is blank rather than $10,000.
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/plan.ts:253`
- Note from the check: Verified in corpus.db (irs-1118-schl-inst-2025::sec::part-v::b01-b02), federal.db (26 CFR § 1.905-1(d)(4)(iv)(A)-(B)), plan.ts:252-255, and QUESTIONS.md item 17: the instructions group columns 8, 9, and 10 together without stating whether interim refunds or additional payments received while a contest is still ongoing (col 6 checked) should be entered in columns 9–10 or left blank until final resolution (col 7 checked); the blind fill printed an interim refund in col 9 while the engine blanks cols 8–10 whenever contest.resolved is false.

## Class 4: a possible loophole

**1118-schedule-l-F15** (high confidence). Part V contested tax refund is not cross-checked against Part II foreign tax redeterminations.

- Text, `irs-1118-schl-inst-2025::sec::part-v::b02`: "Any portion of a contested foreign income tax for which a provisional credit is claimed that is subsequently refunded results in a foreign tax redetermination that must be reported on Schedule L and, if applicable, an amended return for the tax year(s) with respect to the U.S. tax liability changes"
- Text, `cfr-26-2025::sec::s1.905-1::d-4-i-p2`: "Any portion of a contested foreign income tax liability for which a provisional credit is claimed under this paragraph (d)(4) that is subsequently refunded by the foreign country results in a foreign tax redetermination under § 1.905-3(a)."
- Text, `cfr-26-2025::sec::s1.905-1::c-3-p2`: "Any portion of a contested foreign income tax liability for which a provisional credit is claimed under this paragraph (c)(3) that is subsequently refunded by the foreign country results in a foreign tax redetermination under § 1.905-3(a)."
- Engine: resolveInfo and contestRows accept a resolved contest with taxRefunded > 0 (printing the refund in Part V col 9) without checking whether redeterminations contains a corresponding Part II decrease row, allowing Parts II, III, and IV to remain completely blank with no missingInputs flag or unsupported guard.
- Effect: If a taxpayer reports a $25,000 refund of a provisionally credited contested tax in Part V col 9 and omits it from redeterminations, Schedule L prints $25,000 in Part V col 9 while omitting the $25,000 decrease from Part II, leaving Part III direct taxes unreduced by $25,000, and skipping Part IV's unsupported amended-return notice (no 2025 return tax dollars change directly).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-l/plan.ts:254`
- Note from the check: Verified in engine/src/federal/1118-schedule-l/resolveInfo.ts:60-85, plan.ts:245-282, and QUESTIONS.md item 13 against irs-1118-schl-inst-2025::sec::part-v::b02 and 26 CFR § 1.905-1(c)(3), (d)(4)(i): contestRows prints a resolved contest's taxRefunded > 0 in Part V column 9 without checking whether redeterminations contains a matching Part II decrease row (and similarly does not cross-check accrual-basis additionalTaxPaid > 0 in column 10 against Part I), letting Parts II–IV and their amended-return guards remain blank (distinct engine code on Schedule L parallel to 1116-schedule-c-F12).

## Candidates the check rejected

None.
