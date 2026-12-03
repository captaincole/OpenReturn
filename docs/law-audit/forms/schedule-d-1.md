# Schedule D-1 (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-d-1`
- **Audit date:** 2026-12-02
- **Kept findings:** 4 Class 1 / 5 Class 2 / 4 Class 3 / 0 Class 4 (13 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-d-1-F1** (high confidence). Form 8824 like-kind exchange gains and losses silently omitted from lines 7-21b with stale unsupported text.

- Text, `ca-540-sched-d1-face-2025::sec::face-part-i::b02`: "5 IRC Section 1231 gain or (loss) from like-kind exchanges from federal Form 8824 (completed using California amounts)"
- Text, `ca-540-sched-d1-face-2025::sec::face-part-i::b02`: "7 Combine line 2 through line 6. Enter gain or (loss) here and on the appropriate line as follows:."
- Text, `ca-540-sched-d1-face-2025::sec::face-part-ii::b01`: "16 Ordinary gain or (loss) from like-kind exchanges from federal Form 8824 (completed using California amounts)"
- Text, `ca-540-sched-d1-face-2025::sec::face-part-ii::b01`: "17 Combine line 10 through line 16"
- Text, `ca-540-sched-d1-inst-2025::sec::b-special-rules::b01`: "enter the gain or loss, if any, from federal Form 8824 (using California amounts) on line 5 or line 16, whichever applies."
- Engine: bindings.ts:228-231 marks lines 5 and 16 unsupported with a stale message stating 'Federal Form 8824 (like-kind exchanges) has no rules', and resolveInfo.ts:85-86 repeats that stale assumption. Federal Form 8824 now computes lines 5 and 16 with no form4797SummaryGap (federal/4797/resolveInfo.ts:316,351,359). Because schedule-d-1/resolveInfo.ts:97 checks only federal.form4797SummaryGap and lines 181-190 never pass likeKindExchanges to scheduleD1Lines, Schedule D-1 triggers no summary gap and silently omits Form 8824 lines 5 and 16 from California lines 7-21b and californiaSection1231Gain, while line 19 copies federal Form 4797 line 18b (which includes them). Also, differingKeys (resolveInfo.ts:44-62) ignores ca_like_kind_exchange californiaAdjustedBasis, so a standalone like-kind exchange with a California basis difference does not trigger Schedule D-1.
- Effect: A taxpayer with a section 1245 equipment sale ($10,000 federal / $8,000 California ordinary gain) and a Form 8824 like-kind exchange with $5,000 ordinary recapture gain (line 16, same federally and for CA): federal Form 4797 line 18b and Schedule D-1 line 19 are $15,000, while Schedule D-1 lines 17, 18b, and 20 silently compute $8,000 instead of $13,000 (or unsupported). Line 21a reports a $7,000 subtraction on Schedule CA line 4 col. B instead of $2,000, understating California taxable income by $5,000. Similarly, a $5,000 Form 8824 line 5 section 1231 gain is silently omitted from Schedule D-1 line 7 and Schedule D (540) line 1, understating California capital gain by $5,000.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-1/resolveInfo.ts:97`
- Note from the check: Verified in bindings.ts:228-231 (stale unsupported text claiming Form 8824 has no rules), resolveInfo.ts:44-62,85-86,97,181-190, and federal/4797/resolveInfo.ts:316,351,359: Form 8824 computes lines 5 and 16 cleanly without setting form4797SummaryGap, so Schedule D-1 omits them from lines 7-21b while line 19 copies federal Form 4797 line 18b (including them), producing a wrong Schedule CA line 4 adjustment; differingKeys also ignores ca_like_kind_exchange.givenUp.californiaAdjustedBasis.

**schedule-d-1-F2** (high confidence). Pre-1977 or inherited section 1250 additional-depreciation gap is suppressed when no California field is stated.

- Text, `ca-540-sched-d1-face-2025::sec::face-header::b01`: "Complete and attach this schedule to your tax return only if your California gains or losses are different from your federal gains or losses."
- Text, `ca-540-sched-d1-face-2025::sec::face-part-iii::b01`: "a Additional depreciation after 12/31/76. See instructions"
- Text, `ca-rtc-2025::sec::s18171.5::c`: "(c) The date "December 31, 1976" is substituted for "December 31, 1975.""
- Engine: californiaSaleGap (california.ts:69-82) detects that a section_1250 property acquired before 1977 (or INHERITED) with federal additional depreciation cannot reuse federal amounts because California's cutoff is 12/31/1976 instead of 12/31/1975, and returns a whole-form gap. However, figure() (resolveInfo.ts:177) returns files: keys.length > 0, where differingKeys (lines 44-62) includes only facts that explicitly state a differing California field. When no California field is stated on the return, files is false, resolveScheduleD1Info returns mustFile = false and drops scheduleD1Gap, californiaSection1231Gain.differs is false, and schedule-ca/otherGains.ts:38 silently prints blank ($0 adjustment) instead of reporting the gap.
- Effect: A taxpayer sells a residential rental building acquired in 1974 with $50,000 gain and $10,000 federal additionalDepreciationAfter1975 (including $3,000 from 1976) and omits California fields: under R&TC 18171.5(c) and IRC 1250(a)(2)(B)(iii), the $3,000 of 1976 additional depreciation falls in 1971-1976 (0% recapture for residential rental), so California ordinary recapture is $7,000 rather than $10,000 ($3,000 Schedule CA line 4 col. B subtraction and $3,000 more capital gain). Instead, Schedule D-1 does not file, no gap is reported on Schedule D-1 or Schedule CA line 4, and $3,000 is misclassified as ordinary income instead of capital gain.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-1/resolveInfo.ts:177`
- Note from the check: Verified in california.ts:60-82, resolveInfo.ts:44-62,175-177,214,243-244, and schedule-ca/otherGains.ts:38: when a pre-1977 or INHERITED section_1250 property has federal additional depreciation and omits California fields, californiaSaleGap returns a gap, but keys.length === 0 sets files = false, dropping scheduleD1Gap and leaving Schedule CA line 4 blank ($0 adjustment).

**schedule-d-1-F4** (high confidence). Passive-activity gains on Schedule D-1 are omitted from FTB 3801, and passive losses drop their FTB 3801 guard when no California field differs.

- Text, `ca-540-sched-d1-inst-2025::sec::b-special-rules::b07`: "get form FTB 3801, Passive Activity Loss Limitations, or form FTB 3802, Corporate Passive Activity Loss and Credit Limitations, to see how much of the loss is allowed before entering it on Schedule D-1."
- Text, `ca-540-sched-d1-inst-2025::sec::b-special-rules::b07`: "Gains from assets used in a passive activity should be reported on Schedule D-1 but should also be reported on form FTB 3801 or form FTB 3802 to offset losses, if any, from other passive activities."
- Text, `usc-26-2025::sec::s469::a`: "neither— (A) the passive activity loss, nor (B) the passive activity credit, for the taxable year shall be allowed."
- Engine: Two unguarded paths in resolveInfo.ts: (1) summaryGapOf (resolveInfo.ts:100-105) checks only losses (each.part !== 'part_iii' && each.row.gainOrLoss < 0) while FTB 3801 files; gains from assets used in a passive activity (e.g., partial disposition of a rental asset or sale of rental equipment naming a rentalId) are neither carried to FTB 3801 nor guarded (confirmed in schedule-d-1/QUESTIONS.md:164-167). (2) For passive losses, summaryGapOf produces a gap when FTB 3801 files, but figure() (resolveInfo.ts:195) sets files: keys.length > 0 && differs; if a California-passive asset (e.g., a real estate professional's rental asset, passive for California because CA does not conform to IRC 469(c)(7) while Form 8582 does not file) is sold at a loss with identical federal and California basis/depreciation (keys.length === 0), Schedule D-1 does not file, summaryGap is discarded, and schedule-ca/otherGains.ts:38 silently returns blank ($0 adjustment).
- Effect: (1) A taxpayer with a $10,000 suspended passive loss on Rental A (FTB 3801) who sells equipment used in Rental B for a $10,000 gain on Schedule D-1: FTB 3801 omits the $10,000 passive gain, leaving the $10,000 Rental A loss disallowed and overstating California taxable income by $10,000. (2) A California real estate professional (Form 8582 does not file; FTB 3801 files) who sells a rental asset at a $5,000 loss with identical federal and California basis: Schedule D-1 does not file and Schedule CA line 4 silently allows the $5,000 passive loss, understating California taxable income by up to $5,000.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-d-1/resolveInfo.ts:100`
- Note from the check: Verified in resolveInfo.ts:100-105,193-199,214,243-244, QUESTIONS.md:164-167, and schedule-ca/otherGains.ts:38 (California counterpart to federal 8582-F6, plus distinct California-specific passive-loss gap suppression when FTB 3801 files while Form 8582 does not, e.g., real estate professionals under R&TC § 17561 with identical federal/CA basis).

**schedule-d-1-F16** (medium confidence). Line 36 column (a) silently defaults to federal Section 179 expense above California's $25,000 statutory cap when California amount is omitted.

- Text, `ca-540-sched-d1-inst-2025::sec::part-iv::b01`: "Line 36, Column (a) – Enter the IRC Section 179 expense claimed on your California tax return under R&TC Section 17201 that was deducted when the property was placed in service."
- Text, `ca-rtc-2025::sec::s17255::a`: "(a) Section 179(b)(1) of the Internal Revenue Code, relating to dollar limitation, shall not apply and in lieu thereof, the aggregate cost which may be taken into account under Section 179(a) of the Internal Revenue Code for any taxable year shall not exceed twenty-five thousand dollars ($25,000)."
- Engine: In facts/kinds/section179Recapture.ts:76-85 and state/ca/schedule-d-1/resolveInfo.ts:51-54, when californiaPriorDeductions is omitted on a section_179 recapture fact, the engine unconditionally defaults California line 36 column (a) to federal priorDeductions and treats California recapture as equal to federal recapture with no guard, even when federal priorDeductions exceeds California's $25,000 single-year limit under R&TC § 17255(a).
- Effect: For a Schedule C taxpayer who expensed $50,000 federally on a 5-year machine in 2023 ($25,000 California maximum) with $35,600 federal recomputed depreciation ($14,400 federal recapture) and $17,800 California recomputed depreciation ($7,200 California recapture), omitting California fields causes the engine to default line 36 column (a) to $50,000 with no gap, skip Schedule D-1, and omit the $7,200 Schedule CA line 3 column B subtraction, overstating California income by $7,200.
- Who meets this: common
- Code: `engine/src/facts/kinds/section179Recapture.ts:81`
- Note from the check: Verified in facts/kinds/section179Recapture.ts:76-85,107-120 and state/ca/schedule-d-1/resolveInfo.ts:51-54: when californiaPriorDeductions is omitted on a section_179 recapture fact with federal priorDeductions > $25,000, the engine silently defaults California line 36 col. (a) to the federal amount above California's $25,000 statutory cap (R&TC § 17255(a)) with no guard, skipping Schedule D-1 and omitting the Schedule CA line 3 col. B subtraction.

## Class 2: two texts disagree and the engine follows one

**schedule-d-1-F10** (high confidence). Schedule D-1 line 29c/29e omits IRC Section 1250(a)(2)(B) residential-rental skip and applicable percentage; engine follows statute for residential rental property.

- Text, `ca-540-sched-d1-face-2025::sec::face-part-iii::b01`: "c Subtract line 29a from line 27. If line 27 is not more than line 29a, skip line 29d and line 29e."
- Text, `ca-540-sched-d1-face-2025::sec::face-part-iii::b01`: "e Enter the smaller of line 29c or line 29d"
- Text, `ca-rtc-2025::sec::s18151::text`: "Subchapter P of Chapter 1 of Subtitle A of the Internal Revenue Code, relating to capital gains and losses, shall apply, except as otherwise provided."
- Text, `usc-26-2025::sec::s1250::a-2-A`: "then the applicable percentage of the lower of— (i) that portion of the additional depreciation attributable to periods after December 31, 1969, and before January 1, 1976, in respect of the property, or (ii) the excess of the amount determined under paragraph (1)(A)(ii)"
- Text, `usc-26-2025::sec::s1250::a-2-B-iii`: "(iii) in the case of residential rental property (as defined in section 167(j)(2)(B)) other than that covered by clauses (i) and (ii), 100 percent minus 1 percentage point for each full month the property was held after the date the property was held 100 full months;"
- Engine: In federal/4797/properties.ts:130-135, when sale.residentialRental is true, the engine skips lines 29d and 29e ($0 recapture on line 29e), following IRC § 1250(a)(2)(B)(iii) and federal Form 4797 line 26c rather than the literal CA Schedule D-1 face. For properties without residentialRental set (including subsidized housing under clauses (i), (ii), or (iv) if residentialRental is omitted), the engine computes Math.min(line26c, line26d) at 100%, following the form face.
- Effect: For residential rental property acquired in 1972 and sold in 2025 (held 200+ full months) with $10,000 on line 29d and $50,000 on line 29c, the engine and IRC § 1250(a)(2)(B)(iii) yield $0 recapture on line 29e, whereas the literal Schedule D-1 face yields $10,000 ordinary income recapture (shifting $10,000 from Section 1231 gain to ordinary income). Conversely, for subsidized housing under IRC § 1250(a)(2)(B)(i)–(ii) entered with lowIncomeHousing: true without residentialRental: true, the engine yields $10,000 recapture whereas the statute yields $0.
- Who meets this: rare
- Code: `engine/src/federal/4797/properties.ts:130`
- Note from the check: Verified in federal/4797/properties.ts:130-135: Schedule D-1 face lines 29c/29e omit both the residential-rental skip and the IRC § 1250(a)(2)(B) applicable percentage; engine follows IRC § 1250(a)(2)(B)(iii) (via R&TC § 18151) and federal Form 4797 line 26c for residentialRental: true and applies 100% otherwise.

**schedule-d-1-F12** (high confidence). Line 30b instructions state 100% recapture for farmland held 10+ years, contradicting IRC Section 1252(a)(3) and 26 CFR § 1.1252-1(a)(3); engine follows statute.

- Text, `ca-540-sched-d1-inst-2025::sec::irc-section-1252-property::b01`: "Line 30b – Enter 100% of line 30a on line 30b if your property was held for 10 years or longer. If your property was held for less than 10 years, use the same percentage required by federal law."
- Text, `ca-540-sched-d1-inst-2025::sec::irc-section-1252-property::b01`: "You may have ordinary income on the disposition of certain farm land held more than one year but less than 10 years."
- Text, `ca-rtc-2025::sec::s18151::text`: "Subchapter P of Chapter 1 of Subtitle A of the Internal Revenue Code, relating to capital gains and losses, shall apply, except as otherwise provided."
- Text, `usc-26-2025::sec::s1252::a-3`: "Within the eighth year after it was acquired | 40 percent. Within the ninth year after it was acquired | 20 percent. 10 years or more years after it was acquired | 0 percent."
- Text, `cfr-26-2025::sec::s1.1252-1::a-3`: "Within the 10th year after it was acquired and thereafter. | 0 percent."
- Engine: By explicit author decision in state/ca/schedule-d-1/lines.ts:10-21 and federal/4797/properties.ts:91-95, 139-145, 244-250, the engine follows IRC § 1252(a)(3), 26 CFR § 1.1252-1(a)(3), the earlier sentence in irc-section-1252-property::b01, and Form 4797 line 27 instructions: it skips line 30 (0% recapture) when farmland is disposed of during the 10th or later year (9+ full years from the day after acquisition), placing it directly in Part I line 2 when there are no section 126 payments.
- Effect: On farmland held 12 years with $10,000 of IRC Section 175 expenses and $25,000 gain, the engine and IRC § 1252(a)(3) yield $0 ordinary income recapture ($25,000 Section 1231 gain), whereas the literal Line 30b instruction yields 100% × $10,000 = $10,000 ordinary income recapture.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-1/lines.ts:10`
- Note from the check: Verified in schedule-d-1/lines.ts:10-21 (explicit author DECISION) and federal/4797/properties.ts:91-95,139-145,244-250: engine follows IRC § 1252(a)(3), 26 CFR § 1.1252-1(a)(3), and Form 4797 (0% / skip in 10th or later year) rather than Schedule D-1 Line 30b instructions (100% if held 10+ years); distinct from 4797-F8.

**schedule-d-1-F13** (high confidence). Line 31a face label lists only post-1976 IDC, omitting IRC Sections 616/617 mining costs, Section 611 depletion, and pre-1987 12/31/75 cutoff required by IRC Section 1254.

- Text, `ca-540-sched-d1-face-2025::sec::face-part-iii::b02`: "31 If IRC Section 1254 property: a Intangible drilling and development costs deducted after 12/31/76"
- Text, `ca-rtc-2025::sec::s18151::text`: "Subchapter P of Chapter 1 of Subtitle A of the Internal Revenue Code, relating to capital gains and losses, shall apply, except as otherwise provided."
- Text, `usc-26-2025::sec::s1254::a-1`: "(i) expenditures which have been deducted by the taxpayer or any person under section 263, 616, or 617 with respect to such property and which, but for such deduction, would have been included in the adjusted basis of such property, and (ii) the deductions for depletion under section 611"
- Text, `cfr-26-2025::sec::s1.1254-1::b-1-i`: "(B) The deductions for depletion under section 611 that reduced the adjusted basis of the property."
- Text, `cfr-26-2025::sec::s1.1254-1::b-1-ii`: "(A) The aggregate amount of costs paid or incurred after December 31, 1975, with respect to such property, that have been deducted as intangible drilling and development costs under section 263(c)"
- Engine: In california.ts:49 and federal/4797/properties.ts:148-152, line 31a takes californiaSection1254Costs ?? section1254Costs. When californiaSection1254Costs is omitted, it defaults to federal section1254Costs (documented in businessPropertySale.ts:93-94 as IDC, mining costs, and depletion, following IRC § 1254(a)(1)(A)); when californiaSection1254Costs is supplied, its schema comment (businessPropertySale.ts:148-152) describes only California IDC, mirroring the narrow Schedule D-1 face label.
- Effect: On disposition of post-1986 mineral property with $20,000 gain, $0 IDC, and $15,000 of cost depletion that reduced adjusted basis, IRC § 1254(a)(1)(A)(ii) (and defaulting to federal section1254Costs) requires $15,000 ordinary income recapture, whereas the literal Schedule D-1 face line 31a yields $0 recapture.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-1/california.ts:49`
- Note from the check: Verified in california.ts:49, federal/4797/properties.ts:148-152, and businessPropertySale.ts:93-94,148-152: Schedule D-1 face line 31a (with no line 31 instructions) names only post-1976 IDC, disagreeing with IRC § 1254(a)(1)(A) and 26 CFR § 1.1254-1(b)(1) incorporated by R&TC § 18151; engine defaults to federal section1254Costs when California amount is omitted; distinct from 4797-F14.

**schedule-d-1-F14** (high confidence). Schedule D-1 line 32b face omits reducing gain by other Part III recapture lines as required by IRC Section 1255(a)(1); engine follows statute.

- Text, `ca-540-sched-d1-face-2025::sec::face-part-iii::b02`: "b Enter the smaller of line 27 or line 32a"
- Text, `ca-rtc-2025::sec::s18151::text`: "Subchapter P of Chapter 1 of Subtitle A of the Internal Revenue Code, relating to capital gains and losses, shall apply, except as otherwise provided."
- Text, `usc-26-2025::sec::s1255::a-1`: "Such gain shall be recognized notwithstanding any other provision of this subtitle, except that this section shall not apply to the extent such gain is recognized as ordinary income under any other provision of this part."
- Text, `irs-4797-inst-2025::sec::line-29b::b01`: "If any part of the gain shown on line 24 is treated as ordinary income under sections 1231 through 1254 (for example, section 1252), enter the smaller of (a) line 24 reduced by the part of the gain treated as ordinary income under the other provision, or (b) line 29a."
- Engine: In federal/4797/properties.ts:159-168 and 194-206, the engine follows IRC § 1255(a)(1) and federal Form 4797 line 29b instructions, capping line 32b at Math.min(atLeast(0, line24 - ordinarySoFar), line29a) where ordinarySoFar is the sum of lines 28b, 29g, 30c, and 31b.
- Effect: On farmland held 4 years with $10,000 total gain (line 27), $8,000 Section 1252 recapture (line 30c), and $6,000 applicable Section 126 excluded payments (line 32a), the engine and IRC § 1255(a)(1) yield line 32b = $2,000 (line 34 = $10,000 ordinary gain, line 35 = $0), whereas literal Schedule D-1 face line 32b yields $6,000 (line 34 = $14,000 ordinary gain, exceeding total gain by $4,000, and line 35 = -$4,000).
- Who meets this: rare
- Code: `engine/src/federal/4797/properties.ts:167`
- Note from the check: Verified in federal/4797/properties.ts:159-168,194-206: Schedule D-1 face line 32b omits reducing line 27 by other Part III recapture lines; engine follows IRC § 1255(a)(1) (via R&TC § 18151) and federal Form 4797 line 29b instructions.

**schedule-d-1-F15** (high confidence). Part IV column (a) instructions restrict Section 179 recapture to two taxable years, contradicting IRC Section 179(d)(10) and 26 CFR § 1.179-1(e)(1); engine follows statute.

- Text, `ca-540-sched-d1-face-2025::sec::face-part-iv::b01`: "Part IV Recapture Amounts Under IRC Sections 179 and 280F(b)(2) When Business Use Drops to 50% or Less"
- Text, `ca-540-sched-d1-inst-2025::sec::part-iv::b01`: "• The property was not used predominantly in your trade or business at any time. • That property ceased to be qualified property before the close of the second taxable year after it was placed in service."
- Text, `usc-26-2025::sec::s179::d-10`: "The Secretary shall, by regulations, provide for recapturing the benefit under any deduction allowable under subsection (a) with respect to any property which is not used predominantly in a trade or business at any time."
- Text, `cfr-26-2025::sec::s1.179-1::e-1`: "If a taxpayer's section 179 property is not used predominantly in a trade or business of the taxpayer at any time before the end of the property's recovery period, the taxpayer must recapture in the taxable year in which the section 179 property is not used predominantly in a trade or business"
- Engine: By explicit author decision in facts/kinds/section179Recapture.ts:53-65, the engine follows the Part IV heading, IRC § 179(d)(10), 26 CFR § 1.179-1(e)(1), and federal Form 4797 instructions (recapture whenever business use drops to 50% or less at any time before the end of the recovery period), rather than the obsolete two-year bullet in part-iv::b01.
- Effect: If a taxpayer expensed $10,000 on 5-year MACRS property in Year 1 and converted it to personal use in Year 4 (after the close of Year 3, the second taxable year after placement), with $8,272 of allowable Years 1–4 MACRS depreciation, the engine and IRC § 179(d)(10) recapture $1,728 on line 38 column (a), whereas the obsolete instruction bullet yields $0 recapture.
- Who meets this: common
- Code: `engine/src/facts/kinds/section179Recapture.ts:53`
- Note from the check: Verified in facts/kinds/section179Recapture.ts:53-65 (explicit author DECISION): engine follows the Part IV heading, IRC § 179(d)(10), and 26 CFR § 1.179-1(e)(1) (recapture throughout the recovery period) rather than the obsolete two-year bullet in Schedule D-1 Part IV col. (a) instructions.

## Class 3: a text is unclear, in error, or not in the library

**schedule-d-1-F7** (high confidence). Unclear California instruction for self-created patents and inventions (R&TC Section 18151.9) and no California asset-kind override in engine.

- Text, `ca-540-sched-d1-inst-2025::sec::general-information::b03`: "The federal Tax Cuts and Jobs Act (TCJA) amended IRC Section 1221 excluding a patent, invention, model or design (whether or not patented), and a secret formula or process held by the taxpayer who created the property (and certain other taxpayers) from the definition of a capital asset."
- Text, `ca-540-sched-d1-inst-2025::sec::general-information::b03`: "California does not conform to the amendments under the TCJA. Report your capital assets on Schedule D-1, Sales of Business Property."
- Text, `ca-rtc-2025::sec::s18151.9::text`: "The amendments made to Sections 1221(a)(3) and 1231(b)(1)(C) of the Internal Revenue Code by Section 13314 of Public Law 115-97, relating to certain self-created property not treated as a capital asset, shall not apply."
- Engine: BusinessPropertySaleFactValue (facts/kinds/businessPropertySale.ts:50,156-162) carries only one kind shared by federal Form 4797 and California Schedule D-1, and californiaSale (california.ts:43-51) has no California-specific kind override. The instructions omit R&TC 18151.9's rejection of the IRC 1231(b)(1)(C) amendment and unclearly state 'Report your capital assets on Schedule D-1, Sales of Business Property' (conflicting with Part II instructions directing capital assets to Schedule D). In the engine, a self-created patent or invention entered as kind: 'ordinary' (matching post-TCJA federal Form 4797) remains ordinary for California with no reclassification to capital gain or Section 1231 property.
- Effect: A creator selling a self-created patent held more than 1 year at a $20,000 gain (ordinary federally under post-TCJA IRC 1221(a)(3), capital or Section 1231 for California under R&TC 18151.9): entering kind: 'ordinary' keeps the $20,000 gain ordinary for California and never routes it to Schedule D (540), preventing offset against California capital losses (up to $20,000 higher California taxable income if capital losses exist).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-d-1/california.ts:43`
- Note from the check: Verified in general-information::b03, R&TC § 18151.9, businessPropertySale.ts:50,156-162, and california.ts:43-51: FTB instructions omit IRC § 1231(b)(1)(C) and unclearly direct reporting capital assets on Schedule D-1, and the engine carries no California-specific asset kind override.

**schedule-d-1-F9** (high confidence). Line 29d instructions erroneously compare straight-line depreciation against additional depreciation instead of actual depreciation.

- Text, `ca-540-sched-d1-inst-2025::sec::irc-section-1250-property::b01`: "Line 29d – Enter the additional depreciation after December 31, 1970 and before January 1, 1977. If the straight-line depreciation is more than the additional depreciation after December 31, 1970 and before January 1, 1977, reduce line 29a by the excess amount, but not below zero."
- Text, `cfr-26-2025::sec::s1.1250-2::b-6-p2`: "If the additional depreciation attributable to any such portion of the taxpayer's holding period is a deficit (that is, if the depreciation adjustments for that portion are less than the amount such adjustments would have been for that portion"
- Engine: The engine accepts only pre-computed non-negative numbers for californiaAdditionalDepreciationAfter1976 and californiaAdditionalDepreciation1971To1976 (businessPropertySale.ts:211-212) and takes no separate 1971–1976 straight-line or actual depreciation inputs, so it does not perform the deficit reduction itself and relies on the taxpayer's entered amounts.
- Effect: If 1971–1976 actual depreciation was $12,000, straight-line depreciation was $10,000 (additional depreciation $2,000), and post-1976 additional depreciation (line 29a) was $5,000, 26 CFR § 1.1250-2(b)(6) makes no reduction (line 29a stays $5,000), whereas the literal Line 29d instruction compares $10,000 straight-line to $2,000 additional depreciation and reduces line 29a by $8,000 to $0.
- Who meets this: rare
- Code: `engine/src/facts/kinds/businessPropertySale.ts:211`
- Note from the check: Verified FTB drafting error in Line 29d instructions (comparing straight-line depreciation against additional depreciation rather than actual depreciation per 26 CFR § 1.1250-2(b)(6)); engine accepts pre-computed non-negative amounts at businessPropertySale.ts:211-212.

**schedule-d-1-F11** (high confidence). Line 29f instructions inaccurately cite a California modification to IRC Section 291(a)(3) and R&TC Section 24449(b) points to repealed R&TC Section 24423.

- Text, `ca-540-sched-d1-inst-2025::sec::irc-section-1250-property::b01`: "Line 29f – Refer to the instructions for federal Form 4797, line 26f. California law generally follows IRC Section 291 except IRC Sections 291(a)(3) and 291(b)(1) have been modified. Enter the ordinary income amount computed according to the federal instructions using California figures."
- Text, `ca-rtc-2025::sec::s24449::b`: "(b) The reference in Section 291(b)(1) of the Internal Revenue Code to "Section 263(c)" shall be modified to mean the deduction under Section 24423 of this part."
- Engine: In state/ca/schedule-d-1/bindings.ts:102, line 29f always returns undefined (blank) and contributes 0 to line 29g because the engine prepares individual Form 540 returns only, and IRC § 291 applies only to corporations.
- Effect: no dollars
- Who meets this: only with an input the engine lacks (corporations only; engine handles Form 540 individuals only)
- Code: `engine/src/state/ca/schedule-d-1/bindings.ts:102`
- Note from the check: Verified official-text defects: Line 29f instructions inaccurately state IRC § 291(a)(3) is modified by California law, and R&TC § 24449(b) points to repealed R&TC § 24423; line 29f is corporate-only (blank at bindings.ts:102 on Form 540 individual returns) with no dollar impact.

**schedule-d-1-F17** (high confidence). Line 37 instructions use the ambiguous phrase 'to the current year' for both Column (a) and Column (b), which require opposite year cutoffs.

- Text, `ca-540-sched-d1-inst-2025::sec::part-iv::b02`: "Line 37, Column (a) – Enter the depreciation allowable on the IRC Section 179 amount from the time it was placed in service (on or after January 1, 1987) to the current year."
- Text, `ca-540-sched-d1-inst-2025::sec::part-iv::b02`: "Column (b) – Enter the recovery deductions that would have been allowed if the property had not been predominantly used in a qualified business. Figure the deductions from the year it was placed in service to the current year."
- Text, `cfr-26-2025::sec::s1.179-1::e-1`: "the excess of the amount expensed under this section over the total amount that would have been allowable for prior taxable years and the taxable year of recapture as a deduction under section 168 (had section 179 not been elected)"
- Text, `usc-26-2025::sec::s280f::b-2`: "the amount of the depreciation deductions allowable with respect to the property for taxable years before the 1st taxable year in which the property was not predominantly used in a qualified business use, over (ii) the amount which would have been so allowable"
- Text, `cfr-26-2025::sec::s1.280f-3t::d-2`: "(ii) The amount of the recovery deductions which would have been allowable for those years if the property had not been predominantly used in a qualified business use for the year it was acquired and there had been no section 179 election with respect to the property."
- Engine: By explicit author decision in facts/kinds/section179Recapture.ts:28-32 and 67-75, the engine follows 26 CFR § 1.179-1(e)(1), IRC § 280F(b)(2)(B)(ii), 26 CFR § 1.280F-3T(d)(2)(ii), and Form 4797 line 34 instructions: Column (a) includes depreciation from placement through the current recapture year (2025), whereas Column (b) includes depreciation for prior years only (up to, but not including, 2025).
- Effect: On a $10,000 5-year listed property placed in service in 2023 whose business use drops to 40% in 2025, reading Column (b) 'to the current year' inclusively adds $2,000 of 2025 ADS depreciation to line 37 column (b) and understates recapture by $2,000; on a $10,000 5-year non-listed Section 179 asset, reading Column (a) exclusively omits $1,920 of 2025 MACRS depreciation and overstates recapture by $1,920.
- Who meets this: common
- Code: `engine/src/facts/kinds/section179Recapture.ts:67`
- Note from the check: Verified in facts/kinds/section179Recapture.ts:28-32,67-75 (explicit author DECISION): Schedule D-1 Line 37 instructions use the identical ambiguous phrase 'to the current year' for both col. (a) (inclusive of 2025 per 26 CFR § 1.179-1(e)(1)) and col. (b) (exclusive of 2025 per IRC § 280F(b)(2)(B)(ii)); engine follows the statutory cutoffs.

## Candidates the check rejected

- **schedule-d-1-F3**: Section 1250 straight-line check drops 1971-1976 additional depreciation when post-1976 field is undefined. Rejected: Exact duplicate of already-kept finding 4797-F6 (and internal duplicate of schedule-d-1-F8): Schedule D-1 delegates directly to shared section1250Lines at engine/src/federal/4797/properties.ts:126, which returns { line26g: 0 } whenever additionalDepreciationAfter1975 is undefined without checking additionalDepreciation1970To1975; fixing 4797-F6 resolves Schedule D-1 line 29d/29g as well.
- **schedule-d-1-F5**: Line 1a omits Form 1099-B gross proceeds. Rejected: Informational/printing only with no dollar impact (line 1a does not feed any gain, loss, or tax computation), and out of scope / unreachable today because BusinessPropertySaleFactValue has no Form 1099-B linkage and section 475(f) traders or barter exchanges are not modeled on Form 4797 or Schedule D-1 (consistent with 4797-R43).
- **schedule-d-1-F6**: Line 29c residential rental skip follows IRC Section 1250(a)(2)(B)(iii) and federal Form 4797 against California Schedule D-1 face. Rejected: Exact duplicate of schedule-d-1-F10 across merged chunks (same Class 2 disagreement between Schedule D-1 face lines 29c/29e and IRC § 1250(a)(2)(B)(iii) / R&TC § 18151 at engine/src/federal/4797/properties.ts:130; schedule-d-1-F10 covers both lines 29c and 29e and subsidized housing more completely).
- **schedule-d-1-F8**: Line 29d additional depreciation (1971–1976) is dropped when post-1976 additional depreciation is omitted. Rejected: Exact duplicate of already-kept finding 4797-F6 and internal duplicate of schedule-d-1-F3 (same shared section1250Lines early return at engine/src/federal/4797/properties.ts:126).
