# Form 5713-SCHEDULE-A — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `5713-schedule-a`
- **Audit date:** 2026-12-03
- **Kept findings:** 3 Class 1 / 1 Class 2 / 3 Class 3 / 0 Class 4 (7 total)
- **Worked examples in the instructions:** 1

## Class 1: the texts agree and the engine does something else or less

**5713-schedule-a-F2** (high confidence). Form 8873 forces Schedule A with $0 exclusion.

- Text, `irs-5713-scha-form-2025::sec::who-must-file::b01`: "You must use the international boycott factor to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion."
- Text, `irs-5713-scha-form-2025::sec::who-must-file::b01`: "To figure the loss of all other applicable tax benefits, you may either use the international boycott factor or you may specifically attribute taxes and income by operation on Schedule B (Form 5713)."
- Text, `irs-5713-scha-form-2025::sec::face-page-1::b01`: "Complete only if you are not computing a loss of tax benefits using the specifically attributable taxes and income method on Schedule B (Form 5713)"
- Engine: claimsExtraterritorialExclusion checks only whether any well-formed Form 8873 fact has transactionsBefore2005 === true, without checking whether Form 8873 computes any positive qualifying foreign trade income or exclusion (unlike 5713/lines.ts:244-253 excludesExtraterritorialIncome, which checks part4?.line52 > 0) or whether decisions.scope.must_file_8873 is false. A Schedule B (specific_attribution) filer with a pre-2005 Form 8873 fact whose expenses exceed receipts (line 20 <= 0, $0 exclusion) or whose Form 8873 is declined is still forced to file Schedule A and supply international_boycott.factor_amounts.
- Effect: no dollars (Schedule C line 6 does not fill when Form 8873 line 52 is $0, so tax is unchanged, but Schedule A erroneously files and leaves Schedule C waiting for international_boycott.factor_amounts).
- Who meets this: rare
- Code: `engine/src/federal/5713-schedule-a/resolveInfo.ts:27`
- Note from the check: Verified in resolveInfo.ts:27-30, 59-68 against 8873/figures.ts:119, 150-161, 8873/resolveInfo.ts:45-58, 5713/lines.ts:244-253, and 5713-schedule-c/family.ts:101-103: claimsExtraterritorialExclusion inspects only form.value.transactionsBefore2005 without checking whether Form 8873 computes a positive exclusion (part4.line52 > 0), has a gap, or was declined via decisions.scope.must_file_8873 = false. A Schedule B (specific_attribution) filer with a pre-2005 Form 8873 fact whose expenses exceed receipts (line 20 <= 0, $0 exclusion) is still forced to file Schedule A, leaving both Schedule A and Schedule C waiting on international_boycott.factor_amounts (and skipping the loss_method wait when unstated).

**5713-schedule-a-F3** (high confidence). Presumption skips line 10 non-Israel operations.

- Text, `irs-5713-scha-form-2025::sec::boycott-operations::b01`: "All your operations in a boycotting country are considered to be boycott operations, unless you rebut the presumption of participating in or cooperating with the boycott (as explained below)."
- Text, `usc-26-2025::sec::s999::b-1`: "all operations of the taxpayer or such group in that country and in any other country which requires participation in or cooperation with the boycott as a condition of doing business within that country, or with the government, a company, or a national of that country, shall be treated as operations"
- Engine: missingAmounts filters report.operations through inIsraelTables (operation.table !== "other_boycott") only when an Israel schedule is present, and never checks Form 5713 line 10 (other_boycott) operations for completeness. When a taxpayer files Schedule A for a non-Israel boycott and omits a non-rebutted line 10 operation from international_boycott.factor_amounts (even leaving operations empty), the engine raises no missing input or gap and silently excludes that operation from the numerator.
- Effect: A taxpayer participating in a non-Israel boycott with two line 10 operations of $100,000 each ($200,000 total) out of $400,000 non-U.S. sales and a $10,000 foreign tax credit who omits the second unrebutted operation from factor_amounts: Line 1 is $100,000 instead of $200,000, Line 3 is 0.2500 instead of 0.5000, and the foreign tax credit reduction is understated by $2,500 (understating tax by $2,500).
- Who meets this: rare
- Code: `engine/src/federal/5713-schedule-a/schedules.ts:82`
- Note from the check: Verified in schedules.ts:32, 76-95: missingAmounts checks report.operations completeness only for inIsraelTables (operation.table !== 'other_boycott') when an Israel schedule is present, and never checks Form 5713 line 10 (other_boycott) operations. When a non-Israel boycott schedule omits an unrebutted line 10 operation (even leaving operations empty), no missing input or gap is raised, silently excluding the operation from Line 1 and understating Line 3 and boycott benefit reductions.

**5713-schedule-a-F4** (high confidence). Presumption covers outside-country related operations.

- Text, `irs-5713-scha-form-2025::sec::boycott-operations::b01`: "The presumption applies only to operations in countries that carry out the boycott."
- Text, `irs-5713-scha-form-2025::sec::boycott-operations::b02`: "Therefore, you do not need to rebut the presumption for operations that are related to those countries if the operations take place outside of those countries."
- Text, `usc-26-2025::sec::s999::b-1`: "all operations of the taxpayer or such group in that country and in any other country which requires participation in or cooperation with the boycott as a condition of doing business within that country"
- Text, `irs-5713-inst-2025::sec::line-8::b01`: "The question on line 8 concerns operations in or related to countries on the Secretary's list of countries associated in the boycott of Israel."
- Engine: missingAmounts requires every operation listed on Form 5713 lines 8 and 9 (inIsraelTables) to appear in international_boycott.factor_amounts with purchases, sales, and payroll or with rebutted: true. Because BoycottOperation does not distinguish operations physically inside a boycotting country from operations outside boycotting countries that are merely related to them (and reportable on Form 5713 line 8 or 9), omitting an unrelated outside-country operation stalls Schedule A indefinitely (waitingFor, leaving all lines blank and withholding Line 3 from Schedule C) unless the taxpayer works around it by setting rebutted: true or erroneously entering its amounts.
- Effect: no dollars if the taxpayer works around the block by marking the outside-country operation rebutted: true; if omitted as the instructions allow, Schedule A stalls and withholds Line 3 from Schedule C; if a taxpayer enters $100,000 of unrelated outside-country sales against $400,000 non-U.S. sales and a $10,000 foreign tax credit because the engine demands amounts, Line 3 is overstated by 0.2500 and tax is overstated by $2,500.
- Who meets this: rare
- Code: `engine/src/federal/5713-schedule-a/schedules.ts:83`
- Note from the check: Verified in schedules.ts:82-95, resolveInfo.ts:105-107, and facts/kinds/internationalBoycott.ts:59-71: BoycottOperation has no flag distinguishing operations physically inside a boycotting country from operations outside boycotting countries that are merely related to them (both reportable on Form 5713 lines 8-9). Because missingAmounts requires every line 8-9 operation to appear in factor_amounts with dollar amounts or rebutted: true, properly omitting an unrelated outside-country operation per IRC § 999(b)(1) and boycott-operations::b01-b02 stalls Schedule A indefinitely (withholding Line 3 from Schedule C and blocking Form 1116) unless misstated as rebutted: true or erroneously included in Line 1.

## Class 2: two texts disagree and the engine follows one

**5713-schedule-a-F5** (high confidence). Face vs instructions: Schedule B with ETI.

- Text, `irs-5713-scha-form-2025::sec::face-page-1::b01`: "Complete only if you are not computing a loss of tax benefits using the specifically attributable taxes and income method on Schedule B (Form 5713)"
- Text, `irs-5713-scha-form-2025::sec::who-must-file::b01`: "You must use the international boycott factor to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion."
- Text, `irs-5713-scha-form-2025::sec::who-must-file::b01`: "To figure the loss of all other applicable tax benefits, you may either use the international boycott factor or you may specifically attribute taxes and income by operation on Schedule B (Form 5713)."
- Text, `irs-5713-inst-2025::sec::schedules-a-b-and-c::b01`: "You must use the international boycott factor (Schedule A) to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion. To figure the loss of all other tax benefits, you can use either the international boycott factor (Schedule A) or determine taxes and income specifically attributable to boycott operations (Schedule B)."
- Engine: Follows the instructions (decision 5713-schedule-a-1 in resolveInfo.ts:44-59): when a taxpayer has a boycott agreement and a pre-2005 Form 8873 fact, Schedule A files regardless of whether international_boycott.loss_method is "specific_attribution" (Schedule B), supplying the boycott factor for Schedule C line 6b.
- Effect: For a Schedule B filer with a 0.1500 boycott factor and $40,000 of qualifying foreign trade income (Form 8873 line 49), following the instructions reduces qualifying foreign trade income by $6,000 on Schedule C line 6c (reducing the ETI exclusion); following the form face literally would omit Schedule A and leave Schedule C line 6b with no factor ($0 reduction from Schedule A).
- Who meets this: rare
- Code: `engine/src/federal/5713-schedule-a/resolveInfo.ts:59`
- Note from the check: Verified in resolveInfo.ts:44-59 and DECISIONS.md (5713-schedule-a-1) against irs-5713-scha-form-2025::sec::face-page-1::b01 ('Complete only if you are not computing a loss of tax benefits using ... Schedule B') versus who-must-file::b01 and irs-5713-inst-2025::sec::schedules-a-b-and-c::b01 ('You must use the international boycott factor to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion'). Engine follows the instructions, filing Schedule A alongside Schedule B when a pre-2005 Form 8873 fact exists so Schedule C line 6b has a factor.

## Class 3: a text is unclear, in error, or not in the library

**5713-schedule-a-F6** (high confidence). Line 3 decimal precision unstated.

- Text, `irs-5713-scha-form-2025::sec::face-page-1::b02`: "3 International boycott factor (divide line 1 by line 2d). Enter here and on Schedule C (Form 5713) (see instructions) ▶"
- Text, `usc-26-2025::sec::s999::c-1`: "For purposes of sections 908(a), 952(a)(3), and 995(b)(1)(F)(ii), the international boycott factor is a fraction, determined under regulations prescribed by the Secretary"
- Engine: Divides rounded line 1 by rounded line 2d, rounds half-up to 4 decimal places (BOYCOTT_FACTOR_PLACES = 4, roundToPlaces with 1e-9 tolerance), formats as a 4-decimal string (e.g., "0.1500"), and exports that 4-decimal number to Schedule C. Neither the form face, instructions, nor IRC section 999(c)(1) specifies decimal places or rounding, and 26 CFR Part 7 (Temp. Reg. 7.999-1) is absent from the law library.
- Effect: With line 1 = $100,000, line 2d = $300,000 (exact fraction 1/3), and a $100,000 foreign tax credit, rounding Line 3 to 4 decimal places (0.3333) produces a $33,330 credit reduction instead of $33,333 unrounded ($3 difference in tax).
- Who meets this: rare
- Code: `engine/src/federal/5713-schedule-a/lines.ts:91`
- Note from the check: Verified in lines.ts:18, 91-93, 140-146, factor.ts:37, 5713-schedule-c/lines.ts:16-17, and QUESTIONS.md item 2: neither the form face, instructions, nor IRC § 999(c)(1) specifies decimal precision or rounding for Line 3 (and 26 CFR Part 7 is absent from federal.db). Engine rounds half-up to 4 decimal places (BOYCOTT_FACTOR_PLACES = 4) and multiplies by the rounded 4-decimal factor on Schedule C and Form 1116, changing dollars (e.g., $3 on a $100,000 credit at 1/3).

**5713-schedule-a-F7** (high confidence). 26 CFR Part 7 boycott regulations absent.

- Text, `usc-26-2025::sec::s999::c-1`: "the international boycott factor is a fraction, determined under regulations prescribed by the Secretary, the numerator of which reflects the world-wide operations of a person"
- Text, `irs-5713-scha-form-2025::sec::international-boycott-factor::b01`: "Your international boycott factor reflects boycott purchases, boycott sales, and boycott payroll."
- Text, `irs-5713-scha-form-2025::sec::international-boycott-factor::b01`: "Partnerships and trusts. You are deemed to have a prorated share of the purchases, sales, and payroll of each partnership in which you are a partner"
- Text, `irs-5713-scha-form-2025::sec::international-boycott-factor::b01`: "and of each trust of which you are treated as the owner under section 671. As a result, your international boycott factor may also reflect purchases, sales, and payroll of partnerships or trusts."
- Engine: Follows the Schedule A form face and instructions by combining stated whole-dollar boycott purchases, sales, and payroll into a single combined numerator (Line 1) and worldwide non-U.S. purchases, sales, and payroll into a single combined denominator (Line 2d), accepting taxpayer-stated prorated shares for partnerships and section 671 grantor trusts. Because 26 CFR Part 7 (Temp. Reg. 7.999-1) is not in the law library (which holds 26 CFR Parts 1 and 301 only), the regulatory definitions of purchases, sales, payroll, combined weighting, and entity proration cannot be verified against regulation text.
- Effect: no dollars (engine follows Schedule A form face and instructions; 26 CFR Part 7 is absent from the law library so regulatory rules cannot be independently verified).
- Who meets this: rare
- Code: `engine/src/federal/5713-schedule-a/lines.ts:118`
- Note from the check: Verified in lines.ts:118-137, facts/kinds/internationalBoycottFactor.ts:1-71, and canon/.data/law/federal.db: IRC § 999(c)(1) delegates the international boycott factor formula (purchases, sales, and payroll components, additive combination, and partnership/§ 671 grantor-trust proration) to regulations (26 CFR Part 7, Temp. Reg. § 7.999-1), which are absent from federal.db (26 CFR Parts 1 and 301 only). Engine follows the Schedule A form face and instructions using taxpayer-stated prorated shares.

**5713-schedule-a-F9** (high confidence). Repealed ETI statutes absent from library.

- Text, `irs-5713-scha-form-2025::sec::who-must-file::b01`: "You must use the international boycott factor to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion."
- Text, `irs-5713-scha-form-2025::sec::line-3::b01`: "Are required to reduce foreign trade income qualifying for the extraterritorial income exclusion, Line 6b."
- Text, `usc-26-2025::sec::s999::c-1`: "For purposes of sections 908(a), 952(a)(3), and 995(b)(1)(F)(ii), the international boycott factor is a fraction"
- Engine: Follows the Rev. December 2010 Schedule A instructions by triggering Schedule A for a pre-2005 Form 8873 fact (resolveInfo.ts:27-30, 59) and exporting Line 3 (factor.ts:30-39) for Schedule C line 6b. In the 2025 IRC in the law library, section 999(c)(1) lists only sections 908(a), 952(a)(3), and 995(b)(1)(F)(ii), and former ETI sections 114 and 941 (repealed for post-2004 transactions, surviving only via uncodified transition notes) are absent from the library.
- Effect: no dollars (engine follows the Schedule A Rev. December 2010 instructions; statutory authority for pre-2005 ETI transition transactions is absent from the 2025 law library).
- Who meets this: rare
- Code: `engine/src/federal/5713-schedule-a/factor.ts:30`
- Note from the check: Verified in resolveInfo.ts:27-30, 59, factor.ts:30-39, DECISIONS.md, and canon/.data/law/federal.db: Schedule A (Rev. Dec. 2010) instructions require computing and carrying the boycott factor to Schedule C line 6b for ETI foreign trade income reduction, which the engine follows, but usc-26-2025::sec::s999::c-1 lists only §§ 908(a), 952(a)(3), and 995(b)(1)(F)(ii) and repealed former ETI §§ 114 and 941 (and their uncodified pre-2005 transition notes) are absent from federal.db.

## Candidates the check rejected

- **5713-schedule-a-F1**: Must-file ignores controlled-corporation cooperation (7e). Rejected: Exact duplicate of already-recorded finding 5713-F1 (Class 1), which already verified and recorded the identical IRC § 999(e)(1) defect in the shared agreesToBoycott helper (facts/kinds/internationalBoycott.ts:226-227) and its direct effect in 5713-schedule-a/resolveInfo.ts:57 leaving Schedule A (along with Schedules B and C) unfiled and Form 1116 unreduced when Form 5713 line 7e controlsCorporation and controlledCorporationCooperated are true without a personal agreement in report.requests.
- **5713-schedule-a-F8**: 2025 Treasury country list absent and unchecked. Rejected: Exact duplicate of already-recorded finding 5713-F10 (Class 3), which already documents the identical library limit (absence of 2025 quarterly Federal Register lists under IRC § 999(a)(3), with only the May 4, 2018 list in the Rev. Sept. 2018 Form 5713 instructions) and the identical lack of country validation on international_boycott.report. Schedule A instructions merely cross-reference Form 5713's instructions and schedules.ts:109 copies operation.country verbatim from Form 5713's report (where listed_israel validation belongs, as noted in QUESTIONS.md item 17).
