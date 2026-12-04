# Form 1118-SCHEDULE-I — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `1118-schedule-i`
- **Audit date:** 2026-12-03
- **Kept findings:** 0 Class 1 / 4 Class 2 / 5 Class 3 / 0 Class 4 (9 total)
- **Worked examples in the instructions:** 0

## Class 2: two texts disagree and the engine follows one

**1118-schedule-i-F1** (high confidence). Part II, line 2 omits a zero floor on the form face when line 1 is a loss, conflicting with Regs. § 1.907(c)-1(c)(6) Example 1 and IRC § 907(a).

- Text, `irs-1118-schi-form-2025::sec::face-part-ii::b01`: "2 Multiply line 1 by the highest rate of tax under section 11(b). (See the instructions for Part II, line 2, below.)"
- Text, `irs-1118-schi-form-2025::sec::face-part-ii::b01`: "4 Reduction (subtract line 2 from line 3; if zero or less, enter -0-)."
- Text, `cfr-26-2025::sec::s1.907(c)-1::c-6-ex1`: "Because X's FOGEI for 1983 is a loss of $(700), X's section 907(a) limitation for 1983 is $0 (.46 × $0)."
- Text, `cfr-26-2025::sec::s1.907(a)-1::a`: "(a) Amount of reduction. FOGEI taxes are reduced by the amount by which they exceed a limitation level (as defined in paragraph (c) of this section)."
- Text, `usc-26-2025::sec::s907::a`: "In applying section 901, the amount of any foreign oil and gas taxes paid or accrued (or deemed to have been paid) during the taxable year which would (but for this subsection) be taken into account for purposes of section 901 shall be reduced"
- Engine: Follows Regs. § 1.907(c)-1(c)(6) Example 1, Regs. § 1.907(a)-1(a), and IRC § 907(a): floors Part II, line 2 at $0 whenever Part II, line 1 is zero or negative, so Part II, line 4 equals all of Part II, line 3 and never exceeds the foreign oil and gas taxes.
- Effect: With a combined foreign oil and gas loss of -$50,000 on Part II, line 1 and $30,000 of foreign oil and gas taxes on Part II, line 3, the engine produces line 2 = $0 and line 4 = $30,000, whereas following the literal form face without a zero floor would produce line 2 = -$10,500 and line 4 = $40,500—overstating the Form 1118, Schedule G, line B reduction by $10,500 and reducing unrelated non-oil foreign taxes in the same category by $10,500.
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/lines.ts:133`
- Note from the check: Verified in lines.ts:132-135, DECISIONS.md (1118-schedule-i-1), irs-1118-schi-form-2025::sec::face-part-ii::b01, cfr-26-2025::sec::s1.907(c)-1::c-6-ex1, and usc-26-2025::sec::s907::a: the form face omits a zero floor on Part II, line 2 when line 1 is negative, which under line 4 (line 3 minus line 2) would make the Schedule G line B reduction exceed total foreign oil and gas taxes, conflicting with Regs. § 1.907(c)-1(c)(6) Example 1 ($0 limitation on a loss), Regs. § 1.907(a)-1(a), and IRC § 907(a). Engine follows the regulation/statute by flooring line 2 at $0.

**1118-schedule-i-F2** (high confidence). Part II, line 2 applies the 21% corporate rate to section 962 electing individuals instead of the individual effective-rate fraction in IRC § 907(a)(2)(B) and Pub. 514.

- Text, `irs-1118-schi-form-2025::sec::line-2::b01`: "At the time this schedule went to print, the highest rate of tax specified under section 11(b) was 21%."
- Text, `irs-1118-inst-2025::sec::who-must-file::b02`: "Also, individuals must complete and attach a Form 1118 to their income tax return if they make the election under section 962 to be taxed at corporate rates on the amount they must include in gross income under sections 951(a) and 951A from their controlled foreign corporations in order to be eligible to claim a foreign tax credit based on their share of foreign income taxes paid or accrued by the controlled foreign corporation. See sections 960 and 962 and Pub. 514 for more information on how to complete Form 1118 in this case."
- Text, `usc-26-2025::sec::s907::a`: "(A) in the case of a corporation, the percentage which is equal to the highest rate of tax specified under section 11(b), or (B) in the case of an individual, a fraction the numerator of which is the tax against which the credit under section 901(a) is taken and the denominator of which is the taxpayer's entire taxable income."
- Text, `cfr-26-2025::sec::s1.907(a)-1::c-3`: "(3) Limitation percentage for individuals. Section 907(a)(2)(B) provides that the limitation percentage for individual taxpayers is the effective rate of tax for those taxpayers. The effective rate of tax is computed by dividing the entire tax, before the credit under section 901(a) is taken, by the taxpayer's entire taxable income."
- Text, `irs-pub-514-2025::sec::taxes-on-combined-foreign-oil-and::b01`: "The amount of the reduction is the amount by which your foreign oil and gas taxes exceed the amount of your combined foreign oil and gas income multiplied by a fraction equal to your pre-credit U.S. tax liability divided by your worldwide taxable income."
- Engine: Follows Schedule I, line 2 (HIGHEST_CORPORATE_RATE = 0.21) for every filer of Schedule I, including an individual making a section 962 election, rather than computing the individual effective-rate fraction under IRC § 907(a)(2)(B) and Pub. 514. Note that IRC § 962(a) and Regs. § 1.962-1(b)(2)(ii) treat an electing individual as a domestic corporation for §§ 11, 960, 78, and 901 without explicitly addressing § 907(a)(2).
- Effect: For an individual making a section 962 election with $100,000 of combined foreign oil and gas income, $30,000 of deemed-paid foreign oil and gas taxes, and a 30% overall effective U.S. tax rate, the engine's 21% rate gives a $21,000 limitation and $9,000 reduction on line 4, whereas applying IRC § 907(a)(2)(B) and Pub. 514's 30% effective rate gives a $30,000 limitation and $0 reduction (a $9,000 difference in creditable foreign tax). If the § 907(a)(2)(B) fraction is restricted to § 962 tax over § 962 taxable income under Regs. § 1.962-1(b)(2)(iv)(A), the effective rate is 21% and both agree.
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/lines.ts:21`
- Note from the check: Verified in lines.ts:21, 130-133, DECISIONS.md (1118-schedule-i-2), irs-1118-schi-form-2025::sec::line-2::b01, irs-1118-inst-2025::sec::who-must-file::b02, irs-pub-514-2025::sec::taxes-on-combined-foreign-oil-and::b01, usc-26-2025::sec::s907::a, and cfr-26-2025::sec::s1.907(a)-1::c-3: Schedule I applies the 21% section 11(b) corporate rate to every filer, whereas Form 1118 instructions refer section 962 electing individuals to Pub. 514 and IRC § 907(a)(2)(B) / Regs. § 1.907(a)-1(c)(3) use an individual's effective tax-rate fraction while IRC § 962(a) and Regs. § 1.962-1(b)(2)(ii) do not expressly treat the elector as a corporation for § 907(a)(2). Engine follows Schedule I's 21% rate.

**1118-schedule-i-F3** (high confidence). Pre-2009 Treasury regulations under section 907 apply only to FOGEI (and exclude excess FORI taxes), disagreeing with current IRC § 907 and Schedule I covering combined FOGEI and FORI.

- Text, `usc-26-2025::sec::s907::b`: "The term "combined foreign oil and gas income" means, with respect to any taxable year, the sum of— (A) foreign oil and gas extraction income, and (B) foreign oil related income."
- Text, `cfr-26-2025::sec::s1.907(a)-1::a`: "(a) Amount of reduction. FOGEI taxes are reduced by the amount by which they exceed a limitation level (as defined in paragraph (c) of this section)."
- Text, `cfr-26-2025::sec::s1.907(a)-1::c-1`: "(1) In general. The limitation level is FOGEI for the taxable year multiplied by the limitation percentage for that year."
- Text, `cfr-26-2025::sec::s1.907(c)-3::a-1`: "Foreign taxes will not be characterized as creditable FORI taxes if section 907(b) and § 1.907(b)-1 apply."
- Text, `cfr-26-2025::sec::s1.907(c)-1::c-2`: "That portion of the income of the taxpayer for the taxable year which but for this paragraph (c) would be treated as FOGEI is reduced (but not below zero) by the excess of— (i) The aggregate amount of foreign oil extraction losses for preceding taxable years beginning after December 31, 1982"
- Text, `cfr-26-2025::sec::s1.907(f)-1::d`: "Under section 907(f)(2)(A), the "excess extraction limitation" for an excess limitation year is the amount by which that year's section 907(a) extraction limitation exceeds the sum of— (1) The FOGEI taxes paid or accrued, and"
- Text, `cfr-26-2025::sec::s1.907(f)-1::b`: "(1) In general. The "unused FOGEI tax" for purposes of this section is the excess of the FOGEI taxes for a taxable year (year of origin) over that year's limitation level (as defined in § 1.907(a)-1(b))."
- Text, `cfr-26-2025::sec::s1.907(f)-1::c`: "The unused FOGEI tax from a year of origin that may be deemed paid or accrued under section 907(f) in any preceding or succeeding taxable year ("excess limitation year") may not exceed the lesser of— (1) The excess extraction limitation for the excess limitation year, or"
- Engine: Follows current IRC § 907 (as amended by the Energy Improvement and Extension Act of 2008) and Schedule I: includes both FOGEI (col 2) and FORI (col 3) in combined foreign oil and gas income, includes all section 901-creditable FOGEI and FORI taxes in columns 11–12, subtracts combined loss recapture on Part II line 1, computes the 21% cap on combined income on Part II line 2, and computes excess limitation and carryover availability on combined amounts in Part III.
- Effect: For a corporation with $0 FOGEI, $100,000 FORI, and $30,000 of FORI taxes, IRC § 907, Schedule I, and the engine compute a $21,000 limitation and a $9,000 section 907(a) reduction on Part II, line 4, whereas pre-2009 Regs. § 1.907(a)-1(a) and (c)(1) would yield a $0 section 907(a) limitation and $0 section 907(a) reduction (and pre-2009 Regs. § 1.907(c)-3(a)(1) would instead exclude $15,000 of excess FORI taxes as non-creditable if the foreign country's general tax rate were 15%). Likewise, with $0 FOGEI, $100,000 FORI, and $10,000 FORI taxes, Part III line 1 excess limitation is $11,000 under IRC § 907(f)(2)(A) and the engine versus $0 under Regs. § 1.907(f)-1(d).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/lines.ts:74`
- Note from the check: Verified in lines.ts:74-156, usc-26-2025::sec::s907::a, ::b, ::c-4-A, ::f-1, ::f-2-A, and unamended pre-2009 26 CFR §§ 1.907(a)-1(a)/(c)(1), 1.907(c)-1(c)(2), 1.907(c)-3(a)(1), and 1.907(f)-1(b)-(d): the regulations still limit § 907(a) reduction, § 907(c)(4) loss recapture, and § 907(f) carryovers to FOGEI only and exclude excess FORI taxes under repealed former § 907(b), directly conflicting with post-2008 IRC § 907 and Schedule I covering combined FOGEI and FORI. Engine follows current IRC § 907 and Schedule I.

**1118-schedule-i-F4** (high confidence). Obsolete Regs. § 1.907(a)-1(f) restricts reduced section 907 taxes to former general category § 904(d)(1)(I), disagreeing with IRC § 904(d)(1) and Schedule I separate-category rules.

- Text, `irs-1118-schi-form-2025::sec::face-header::b01`: "Use a separate Schedule I (Form 1118) for each applicable category of income (see instructions)."
- Text, `usc-26-2025::sec::s904::d-1`: "The provisions of subsections (a), (b), and (c) and sections 902, 907, and 960 shall be applied separately with respect to— (A) any amount includible in gross income under section 951A (other than passive category income), (B) foreign branch income, (C) passive category income, and"
- Text, `cfr-26-2025::sec::s1.907(a)-1::f`: "(f) Section 904 limitation. FOGEI taxes as reduced under section 907(a) are creditable only to the extent permitted by the general limitation of section 904(d)(1)(I)."
- Engine: Follows IRC § 904(d)(1), Regs. § 1.904-4(a)/(m), and Schedule I: creates a separate Schedule I copy for each attached Form 1118 separate category (accepting all 9 current Form 1118 category codes including 951A, FB, PAS, 901j, RBT*, and GEN) and computes Parts I–III independently per category.
- Effect: For a corporation with $100,000 of foreign branch (FB) combined foreign oil and gas income and $25,000 of foreign tax, IRC § 904(d)(1), Schedule I, and the engine compute a separate FB Schedule I with $4,000 reduction and $21,000 creditable in the FB category, whereas obsolete Regs. § 1.907(a)-1(f) recognizes creditability only in the former general limitation category of § 904(d)(1)(I).
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/spec.ts:19`
- Note from the check: Verified in spec.ts:19-22, figures.ts:72-76, usc-26-2025::sec::s904::d-1, and cfr-26-2025::sec::s1.907(a)-1::f: obsolete Regs. § 1.907(a)-1(f) restricts reduced § 907 taxes solely to the former general limitation category of § 904(d)(1)(I), conflicting with IRC § 904(d)(1) (which applies § 907 separately across 951A, FB, PAS, and GEN), Regs. § 1.904-4(a)/(m), and Schedule I's separate-category copies. Engine follows current IRC § 904(d)(1) and Schedule I across all 9 Form 1118 category codes.

## Class 3: a text is unclear, in error, or not in the library

**1118-schedule-i-F6** (high confidence). Wrong statutory cross-reference in IRC §§ 907(c)(1) and 907(c)(2) cites section 904(d)(2)(A) instead of section 904(d)(2)(B) for passive income.

- Text, `usc-26-2025::sec::s907::c-1`: "Such term does not include any dividend or interest income which is passive income (as defined in section 904(d)(2)(A))."
- Text, `usc-26-2025::sec::s907::c-2`: "Such term does not include any dividend or interest income which is passive income (as defined in section 904(d)(2)(A))."
- Text, `usc-26-2025::sec::s904::d-2-A`: "(i) Passive category income.—The term "passive category income" means passive income and specified passive category income."
- Text, `usc-26-2025::sec::s904::d-2-B-i`: "(i) In general.—Except as otherwise provided in this subparagraph, the term "passive income" means any income received or accrued by any person which is of a kind which would be foreign personal holding company income (as defined in section 954(c))."
- Engine: Reads pre-classified taxpayer-stated amounts in Part I columns 2–5 (lines.ts:74-77) and does not independently classify or filter passive dividend or interest income.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/lines.ts:74`
- Note from the check: Verified verbatim in usc-26-2025::sec::s907::c-1, ::c-2, s904::d-2-A, and s904::d-2-B-i: both IRC §§ 907(c)(1) and 907(c)(2) cross-reference 'section 904(d)(2)(A)' for the definition of 'passive income', whereas § 904(d)(2)(A) defines 'passive category income' and 'general category income' and 'passive income' is defined in § 904(d)(2)(B). Engine reads pre-classified taxpayer-stated amounts in columns 2-5 (lines.ts:74-77); no dollar impact.

**1118-schedule-i-F7** (high confidence). Wrong cross-reference (section 906(a) for 960(a)) in Regs. § 1.907(c)-2(d)(4), pre-TCJA silence on section 951A/960(d), and stale references to repealed section 902 and dividends.

- Text, `cfr-26-2025::sec::s1.907(c)-2::d-4`: "(4) Amounts with respect to which taxes are deemed paid under section 906(a)—"
- Text, `cfr-26-2025::sec::s1.907(c)-2::b`: "(2) Section 78 dividend. A section 78 dividend is FORI to the extent it arises from a dividend described in section 907(c)(3)(A), or an amount described in section 907(c)(3)(C)."
- Text, `cfr-26-2025::sec::s1.907(a)-1::b`: "The terms "foreign taxes paid or accrued," "FOGEI taxes paid or accrued," and "FORI taxes paid or accrued" include foreign taxes deemed paid under sections 902 and 960."
- Text, `usc-26-2025::sec::s907::c-3`: "(C) the taxpayer's distributive share of the income of partnerships, to the extent such dividends, interest, amounts, or distributive share is attributable to foreign oil and gas extraction income, or to foreign oil related income, as the case may be"
- Engine: Reads taxpayer-stated section 951(a) and 951A inclusions (including section 78 gross-up) in column 4 and section 960 deemed-paid taxes in column 12 directly per the 2025 Schedule I instructions and current IRC §§ 907(b)(2), 907(c)(3)(B), 907(c)(5), 951A, 960(d), and 78.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/lines.ts:76`
- Note from the check: Verified verbatim in cfr-26-2025::sec::s1.907(c)-2::d-4, ::b, s1.907(a)-1::b, and usc-26-2025::sec::s907::c-3: Regs. § 1.907(c)-2(d)(4) erroneously cites 'section 906(a)' instead of 'section 960(a)', pre-TCJA §§ 1.907(c)-2(b)(2)/(d)(4) and 1.907(a)-1(b)(2) cite repealed § 902 and former § 907(c)(3)(A)/(C) and omit §§ 951A/960(d), and IRC § 907(c)(3) flush text retains a stale reference to 'dividends,'. Engine reads taxpayer-stated columns 4 and 12 (lines.ts:76, 84) per 2025 Schedule I; no dollar impact.

**1118-schedule-i-F8** (high confidence). Part I, column 5 instruction omits the statutory 'attributable to FORI' restriction for section 904(d)(3) CFC interest.

- Text, `irs-1118-schi-form-2025::sec::part-i::b02`: "Include in column 5 interest income paid by a foreign corporation to the extent the category of income of such interest is determined under section 904(d)(3)."
- Text, `usc-26-2025::sec::s907::c-3`: "to the extent such dividends, interest, amounts, or distributive share is attributable to foreign oil and gas extraction income, or to foreign oil related income, as the case may be; except that interest described in subparagraph (A) shall not be taken into account in computing foreign oil and gas"
- Text, `cfr-26-2025::sec::s1.907(c)-2::d-2`: "Interest described in section 907(c)(3)(A) is FORI to the extent the corresponding interest expense of the paying corporation is properly allocable and apportionable to the gross income of the paying corporation that would be FORI were that corporation a domestic corporation."
- Engine: Reads taxpayer-stated otherIncome directly into Part I, column 5 (lines.ts:77) without verifying whether included CFC interest is attributable to the payor's FORI.
- Effect: For a corporation with $100,000 of FOGEI and $35,000 of FOGEI taxes (21% cap = $21,000, line 4 reduction = $14,000), following the literal column 5 sentence without the statutory FORI-attribution limit and including $100,000 of untaxed non-oil active CFC look-thru interest would raise Part II, line 1 to $200,000 and the 21% cap to $42,000, eliminating the entire $14,000 section 907(a) reduction.
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/lines.ts:77`
- Note from the check: Verified verbatim in irs-1118-schi-form-2025::sec::part-i::b02, usc-26-2025::sec::s907::c-3, and cfr-26-2025::sec::s1.907(c)-2::d-2: Part I, column 5 instructions direct including § 904(d)(3) foreign-corporation interest (excluding payor-FOGEI interest) without stating the statutory limitation that such interest is included only to the extent attributable to the payor's FORI, relying only on a trailing 'See section 907(c)(3).' Engine reads taxpayer-stated otherIncome (lines.ts:77) without independently filtering CFC interest.

**1118-schedule-i-F9** (high confidence). Circular statutory cross-reference in IRC § 907(c)(4)(C)(i) cites subparagraph (A) instead of subparagraph (B).

- Text, `usc-26-2025::sec::s907::c-4-A`: "The combined foreign oil and gas income of a taxpayer for a taxable year (determined without regard to this paragraph) shall be reduced— (i) first by the amount determined under subparagraph (B), and (ii) then by the amount determined under subparagraph (C)."
- Text, `usc-26-2025::sec::s907::c-4-C`: "the combined foreign oil and gas income of the taxpayer for the taxable year (determined without regard to this paragraph), reduced by an amount equal to the reduction under subparagraph (A) for the taxable year, or"
- Engine: Subtracts the taxpayer-stated section 907(c)(4) recapture amount from Part I, column 10 Totals on Part II, line 1 (lines.ts:132) without computing recapture from prior-year loss pools.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/lines.ts:132`
- Note from the check: Verified verbatim in usc-26-2025::sec::s907::c-4-A and ::c-4-C: IRC § 907(c)(4)(C)(i) circularly reduces combined foreign oil and gas income by 'the reduction under subparagraph (A)' (the total of (B) plus (C)) instead of 'subparagraph (B)' (the pre-2009 FOGEI loss reduction applied first under (A)(i)). Engine subtracts taxpayer-stated recapture (lines.ts:132); no dollar impact.

**1118-schedule-i-F10** (high confidence). Wrong regulatory cross-reference in Regs. § 1.907(f)-1(b)(1) cites § 1.907(a)-1(b) instead of § 1.907(a)-1(c) for limitation level.

- Text, `cfr-26-2025::sec::s1.907(f)-1::b`: "(1) In general. The "unused FOGEI tax" for purposes of this section is the excess of the FOGEI taxes for a taxable year (year of origin) over that year's limitation level (as defined in § 1.907(a)-1(b))."
- Text, `cfr-26-2025::sec::s1.907(a)-1::c-1`: "(1) In general. The limitation level is FOGEI for the taxable year multiplied by the limitation percentage for that year."
- Engine: Computes the current-year limitation level as 21% of positive Part II, line 1 (lines.ts:133) and reads the taxpayer-stated carryover on Part III, line 2 (lines.ts:154).
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/1118-schedule-i/lines.ts:154`
- Note from the check: Verified verbatim in cfr-26-2025::sec::s1.907(f)-1::b and s1.907(a)-1::b, ::c-1: Regs. § 1.907(f)-1(b)(1) cites '§ 1.907(a)-1(b)' (Foreign taxes paid or accrued) instead of '§ 1.907(a)-1(c)' for the definition of 'limitation level'. Engine computes the limitation as 21% of positive Part II line 1 and reads taxpayer-stated carryover on Part III line 2 (lines.ts:133, 154); no dollar impact.

## Candidates the check rejected

- **1118-schedule-i-F5**: Pre-2004 Regs. § 1.907(f)-1(h) Example 1 applies a 5-year carryover limit, disagreeing with IRC § 907(f)(1)'s 10-year carryover period. Rejected: No genuine conflict between official texts for 2025: the operative rule in 26 CFR § 1.907(f)-1(a) does not impose a 5-year carryover limit—it explicitly states that unused taxes 'may be carried to the taxable years specified in section 907(f) under the carryback and carryover principles of this section § 1.904-2(b)', and 26 CFR § 1.904-2(b) itself prescribes the current 1-year carryback and 10-year carryover period. The '(but not to a year after 1988)' parenthetical in 26 CFR § 1.907(f)-1(h) Example merely applies 1983 law to a 1983 year of origin (alongside the 1983 46% corporate rate), rather than contradicting IRC § 907(f)(1) for 2025 carryovers.
