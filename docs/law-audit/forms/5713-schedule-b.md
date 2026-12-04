# Form 5713-SCHEDULE-B — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `5713-schedule-b`
- **Audit date:** 2026-12-03
- **Kept findings:** 0 Class 1 / 1 Class 2 / 2 Class 3 / 1 Class 4 (4 total)
- **Worked examples in the instructions:** 1

## Class 2: two texts disagree and the engine follows one

**5713-schedule-b-F2** (high confidence). Column (6) individual IC-DISC share conflicts across instructions, statute, and regulation.

- Text, `irs-5713-schb-form-2025::sec::columns-1-through-7::b03`: "3. If you are a C corporation, determine your pro rata share of the remainder and multiply that amount by 16/17. If you are not a C corporation, determine your pro rata share of the remainder. 4. Enter the result in column (6)."
- Text, `usc-26-2025::sec::s995::b-1-F`: "(i) in the case of a shareholder which is a C corporation, one-seventeenth of the excess of the taxable income of the DISC for the taxable year, before reduction for any distributions during the year, over the sum of the amounts deemed distributed for the taxable year under subparagraphs (A), (B), (C), (D), and (E), (ii) an amount equal to 16⁄17 of the excess referred to in clause (i), multiplied by the international boycott factor determined under section 999,"
- Text, `cfr-26-2025::sec::s1.995-2::a-6-i`: "(B) In the case of a non-corporate share holder, an amount equal to one-half of the excess (if any) of the taxable income of the DISC for such year"
- Text, `cfr-26-2025::sec::s1.995-2::a-6-ii`: "(ii)(A) An amount equal to the amount under subdivision (i) of paragraph (a)(6) of this section multiplied by the international boycott factor as determined under section 999 (c)(1) , or"
- Text, `cfr-26-2025::sec::s1.995-2::a-6-ii`: "(B) In lieu of the amount determined under subdivision (ii)(A) of paragraph (a)(6) of this section, the amount described under section 999 (c)(2) of such international boycott income"
- Engine: icDiscColumn6 (lines.ts:65-68) follows the Schedule B instructions, multiplying atLeast(0, icDisc.taxableIncome - icDisc.scheduleJLine7Portion) by 100% of icDisc.proRataShare for an individual filer without applying 16/17 or 50%.
- Effect: For a 100% individual IC-DISC shareholder with a $170,000 boycott remainder (taxableIncome minus Schedule J Part I line 7 portion): Schedule B instructions and the engine yield $170,000 in column (6), literal IRC § 995(b)(1)(F)(ii) (which does not restrict 16/17 to C corporations) yields $160,000 ($10,000 lower deemed dividend), and unamended pre-1984 26 CFR § 1.995-2(a)(6)(i)(B) and (ii) yields $85,000 ($85,000 lower deemed dividend).
- Who meets this: rare: individual shareholder of an IC-DISC with international boycott operations.
- Code: `engine/src/federal/5713-schedule-b/lines.ts:65`
- Note from the check: Verified in lines.ts:65-68, corpus.db (irs-5713-schb-form-2025::sec::columns-1-through-7::b03), and federal.db (usc-26-2025::sec::s995::b-1-F, usc-26-2025::sec::s999::c-2, cfr-26-2025::sec::s1.995-2::a-6-i/a-6-ii): icDiscColumn6 follows the Schedule B instructions by applying 100% of an individual (non-C-corporation) shareholder's pro rata share to the Step 2 remainder, whereas literal IRC § 995(b)(1)(F)(ii) applies 16/17 without restricting 16/17 to C corporations and unamended pre-1984 26 CFR § 1.995-2(a)(6)(i)(B) and (ii)(B) applies 50%. Distinct IRS Schedule B instructions and icDiscColumn6 specific-attribution formula under § 999(c)(2) (parallel to 5713-F5 on Form 5713 line 6c for the boycott-factor method).

## Class 3: a text is unclear, in error, or not in the library

**5713-schedule-b-F3** (high confidence). Column (4) disallowance rules cite missing Treasury Guidelines and outdated sections.

- Text, `irs-5713-schb-form-2025::sec::columns-1-through-7::b02`: "Omit foreign taxes otherwise disallowed under sections 901 through 907, 911, and 6038. For more information, see Part N of the Treasury Department's International Boycott Guidelines."
- Text, `cfr-26-2025::sec::s1.901-1::b`: "Certain Code sections, including sections 245A(d) and (e)(3), 814, 901(e) through (m), 904, 906, 907, 908, 909, 911, 965(g), 999, and 6038, reduce, defer, or otherwise limit the credit against the tax imposed by chapter 1 of the Code for certain amounts of foreign income taxes."
- Engine: Prints the taxpayer-stated USD amount entry.foreignTaxes directly (lines.ts:125, bindings.ts:76) without checking or subtracting foreign taxes disallowed under sections 901-907, 911, 6038, or newer sections such as 909 and 965(g). Part N of the Treasury Department's International Boycott Guidelines is not in the library (and no 26 CFR Part 1 regulations exist under sections 908 or 999), while the Rev. September 2018 instruction cites repealed section 902 and omits newer FTC disallowance sections listed in 26 CFR § 1.901-1(b).
- Effect: If a taxpayer includes $2,000 of foreign taxes already suspended under section 909 (omitted from the Rev. 2018 instruction list) in column (4), Schedule B line o and Schedule C line 2b are $2,000 too high, reducing creditable foreign taxes on Form 1116 line 12 by an extra $2,000.
- Who meets this: rare: only with an input the engine lacks (raw per-operation taxes broken out by overlapping FTC disallowance provisions).
- Code: `engine/src/federal/5713-schedule-b/bindings.ts:76`
- Note from the check: Verified in lines.ts:125, bindings.ts:76, corpus.db (irs-5713-schb-form-2025::sec::columns-1-through-7::b02), and federal.db (usc-26-2025::sec::s908::a, cfr-26-2025::sec::s1.901-1::b): Part N of the Treasury Department's International Boycott Guidelines is absent from the library (and no 26 CFR Part 1 regulations exist under §§ 908 or 999), while the Rev. Sept. 2018 column (4) instructions cite repealed § 902 ('sections 901 through 907, 911, and 6038') and omit newer FTC disallowance/suspension sections listed in 26 CFR § 1.901-1(b) (such as §§ 245A(d), 909, and 965(g)). The engine prints taxpayer-stated entry.foreignTaxes directly with no per-operation disallowed-tax inputs or checks.

**5713-schedule-b-F4** (high confidence). Repealed ETI (§ 941) and FSC (§ 923(a)(2)) rules absent from library.

- Text, `irs-5713-schb-form-2025::sec::who-must-file::b01`: "Do not use Schedule B (Form 5713) to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion. Instead, use Schedule A (Form 5713)."
- Text, `irs-5713-schb-form-2025::sec::columns-1-through-7::b02`: "(This includes your share of the nonexempt income of an FSC. See section 923(a)(2), as in effect before its repeal.)"
- Engine: Schedule B has no ETI column and never figures ETI reductions (Schedule A and Schedule C line 6 compute ETI reductions using the boycott factor); for column (5), Schedule B prints the taxpayer-stated USD amount entry.subpartFIncome (lines.ts:126, bindings.ts:77) with no separate FSC field or computation. Because repealed former IRC §§ 941 and 923 and their uncodified binding-contract transition notes (AJCA 2004 and FSC Repeal Act of 2000) are not in the 2025 IRC or 26 CFR Parts 1 and 301 in the library, those underlying statutory boycott rules cannot be verified against statutory text.
- Effect: no dollars
- Who meets this: rare: grandfathered pre-2005 ETI or pre-2000 FSC binding-contract transactions only.
- Code: `engine/src/federal/5713-schedule-b/bindings.ts:77`
- Note from the check: Verified in lines.ts:126,183, bindings.ts:77,79, QUESTIONS.md items 8 and 18, and federal.db: repealed former IRC §§ 941 (ETI) and 923(a)(2)/927(e)(2) (FSC) and their uncodified binding-contract transition notes (FSC Repeal Act of 2000; AJCA 2004) are absent from the 2025 IRC and 26 CFR library, so the Schedule B ETI exclusion (who-must-file::b01) and column (5) FSC nonexempt income inclusion (columns-1-through-7::b02) cannot be verified against statutory text.

## Class 4: a possible loophole

**5713-schedule-b-F5** (high confidence). Unchecked boycottOperation flag lets admitted boycotter zero out all reductions.

- Text, `irs-5713-schb-form-2025::sec::boycott-operations::b01`: "All of your operations in a boycotting country are considered to be boycott operations, unless you rebut the presumption of participation in or cooperation with the boycott (as explained below)."
- Text, `usc-26-2025::sec::s999::b-1`: "all operations of the taxpayer or such group in that country and in any other country which requires participation in or cooperation with the boycott as a condition of doing business within that country, or with the government, a company, or a national of that country, shall be treated as operations"
- Text, `usc-26-2025::sec::s999::b-1`: "except to the extent that the person can clearly demonstrate that a particular operation is a clearly separate and identifiable operation in connection with which there was no participation in or cooperation with an international boycott."
- Engine: scheduleBCopies (lines.ts:145-154) relies solely on the taxpayer-stated boolean entry.boycottOperation (internationalBoycottAttribution.ts:63) to include or exclude each operation. Nothing checks whether an operation matches an admitted boycott agreement in report.requests (same country, person, entity, and activity with agreements > 0) or requires any rebuttal showing; marking every operation boycottOperation: false yields a blank Schedule B (bindings.ts:51-63) and blank ($0) totals exported to Schedule C and Form 1116.
- Effect: A taxpayer who admits a boycott agreement in a boycotting country on Form 5713 line 12 (agreements: 1) with $10,000 of attributable foreign taxes on that operation can set boycottOperation: false on every operation, reducing Schedule B line o column (4), Schedule C line 2b, and Form 1116 line 12 from $10,000 to $0 (lowering tax due by $10,000) with no guard or consistency error.
- Who meets this: rare: any individual taxpayer with an international boycott agreement who chooses specific attribution.
- Code: `engine/src/federal/5713-schedule-b/lines.ts:148`
- Note from the check: Verified in internationalBoycott.ts:147-174, internationalBoycottAttribution.ts:63,124-137, lines.ts:139-155, bindings.ts:34-64, totals.ts:24-35, 5713-schedule-c/family.ts:153,188, 1116/resolveInfo.ts:266, and QUESTIONS.md item 14: scheduleBCopies relies solely on the unchecked taxpayer-stated boolean entry.boycottOperation without cross-checking report.requests (which shares the same country/person/entityId/activityCode/activityDescription fields and records agreements > 0) or requiring a rebuttal showing under IRC § 999(b)(1). Marking every operation boycottOperation: false renders a blank Schedule B (name/SSN only) and exports $0 to Schedule C line 2b and Form 1116 line 12 with no guard.

## Candidates the check rejected

- **5713-schedule-b-F1**: Fallback filing ignores section 304(c) controlled corporation boycott cooperation. Rejected: Exact duplicate of already-recorded finding 5713-F1: the root bug is the shared helper agreesToBoycott (engine/src/facts/kinds/internationalBoycott.ts:226-227) ignoring report.value.controlsCorporation and controlledCorporationCooperated under IRC § 999(e)(1). 5713-F1 already explicitly cites 5713-schedule-{a,b,c}/resolveInfo.ts and documents Schedules A/B/C not filing and Form 1116 remaining unreduced; 5713-schedule-b/resolveInfo.ts:34,86 adds no distinct Schedule B bug or statutory violation.
