# Schedule D — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-d`
- **Audit date:** 2026-11-30
- **Kept findings:** 9 Class 1 / 10 Class 2 / 5 Class 3 / 0 Class 4 (24 total)
- **Worked examples in the instructions:** 11

## Class 1: the texts agree and the engine does something else or less

**schedule-d-F1** (high confidence). Col(h) drops adjustmentAmount.

- Text, `irs-1040sd-face-2025::sec::face-part-i::b01`: "Subtract column (e) Proceeds Cost to gain or loss from from column (d) and This form may be easier to complete if you round off cents (sales price) (or other basis) Form(s) 8949, Part I, combine the result to whole dollars. line 2, column (g) with column (g)"
- Text, `irs-1040sd-face-2025::sec::face-part-ii::b01`: "Subtract column (e) Proceeds Cost to gain or loss from from column (d) and This form may be easier to complete if you round off cents (sales price) (or other basis) Form(s) 8949, Part II, combine the result to whole dollars. line 2, column (g) with column (g)"
- Text, `irs-1040sd-inst-2025::sec::certain-nondeductible-losses::b04`: "Enter $1,000 in column (d) and $5,000 in column (e). Because the loss isn't deductible, enter "L" in column (f) and $4,000 (the difference between $1,000 and $5,000) in column (g). In column (h), enter -0- ($1,000 - $5,000 + $4,000)."
- Engine: TradeFactValue accepts adjustmentCode and adjustmentAmount (engine/src/facts/kinds/trade.ts:24-25), which other forms read, but totalsByBox (engine/src/federal/8949/copyPlan.ts:65-77) omits adjustmentAmount. On Schedule D, lines 1b, 2, 8b, and 9 col (g) are statically unsupported and lines 3 and 10 col (g) return only QOF qofColumnG (or unsupported). Because FormAccessor (defineForm.ts:143-146) returns undefined for unsupported fields, col (h) at bindings.ts:107-117 computes sum(proceeds, -cost, undefined) = proceeds - cost with no unsupported guard, flowing directly into lines 7, 15, 16, and Form 1040 line 7a. On lines 3 and 10 when a QOF adjustment is also present, col (g) itself returns only the QOF amount and silently drops trade adjustments.
- Effect: A Form 1099-B Box A sale with $1,000 proceeds, $5,000 basis, adjustmentCode 'L', and adjustmentAmount $4,000 (or a $4,000 wash sale with code 'W') produces line 1b col (h) = -$4,000 instead of $0, creating an erroneous $3,000 capital loss deduction on line 21 and Form 1040 line 7a (understating tax by $660 in the 22% bracket).
- Who meets this: common
- Code: `engine/src/federal/schedule-d/bindings.ts:107`
- Note from the check: Verified at 8949/copyPlan.ts:65-77 and schedule-d/bindings.ts:107-117: TradeFactValue.adjustmentAmount is never aggregated or guarded, so unsupported col (g) becomes undefined via makeFormAccessor and col (h) silently computes proceeds - cost.

**schedule-d-F2** (high confidence). 1099-DIV 2b/2d skip Sch D.

- Text, `irs-1040sd-inst-2025::sec::general-instructions::b01`: "• To report capital gain distributions not reported directly on Form 1040 or 1040-SR, line 7a (or effectively connected capital gain distributions not reported directly on Form 1040-NR, line 7a); and • To report a capital loss carryover from 2024 to 2025."
- Text, `irs-1040-inst-2025::sec::line-7a::b01`: "Exception 1. You don't have to file Form 8949 or Schedule D if you aren't deferring any capital gain by investing in a qualified opportunity fund and both of the following apply. 1. You have no capital losses, and your only capital gains are capital gain distributions from Form(s) 1099-DIV, box 2a (or substitute statements); and 2. None of the Form(s) 1099-DIV (or substitute statements) have an amount in box 2b (unrecaptured section 1250 gain), box 2c (section 1202 gain), or box 2d (collectibles (28%) gain)."
- Text, `irs-1040sd-inst-2025::sec::capital-gain-distributions::b01`: "If there is an amount in box 2b, include that amount on line 11 of the Unrecaptured Section 1250 Gain Worksheet in these instructions if you complete line 19 of Schedule D. If there is an amount in box 2c, see Exclusion of Gain on Qualified Small Business (QSB) Stock, later."
- Text, `irs-1040sd-inst-2025::sec::capital-gain-distributions::b01`: "If there is an amount in box 2d, include that amount on line 4 of the 28% Rate Gain Worksheet in these instructions if you complete line 18 of Schedule D."
- Engine: DividendBoxes ingests box2b and box2d (engine/src/facts/kinds/dividends.ts:14-15) and resolveScheduleDInfo reads both (filingInfoResolvers.ts:317-318), yet neither is included in resolveScheduleDInfo's mustFile['schedule-d'] fallbacks (filingInfoResolvers.ts:279-303; its comment at line 266 also falsely says it fires for capital-gain distributions without 8949). capitalGainDistributionsNoScheduleD (1040/resolveInfo.ts:255-263) likewise ignores box2b and box2d. Thus a taxpayer whose only capital gain is a Form 1099-DIV with box 2b or box 2d skips Schedule D, checks line 7b 'Schedule D not required', and has Form 1040 line 16 compute tax via the QDCG worksheet (0%/15%/20%) with no unsupported guard.
- Effect: A single filer with $250,000 taxable income (35% ordinary bracket, 15% LTCG bracket) and a Form 1099-DIV with $10,000 box 2a including $4,000 box 2b (unrecaptured section 1250 gain) pays 15% ($600) instead of 25% ($1,000) on the $4,000, understating tax by $400 (or by $520 if the $4,000 is box 2d collectibles gain taxed at 15% instead of 28%).
- Who meets this: common
- Code: `engine/src/filingInfoResolvers.ts:272`
- Note from the check: Verified at filingInfoResolvers.ts:272-318 and 1040/resolveInfo.ts:255-263: 1099-DIV box 2b and box 2d fail to trigger Schedule D, so Exception 1 applies and Form 1040 line 16 taxes them via the QDCG worksheet.

**schedule-d-F3** (high confidence). Form 4684 skips Sch D.

- Text, `irs-1040sd-inst-2025::sec::general-instructions::b01`: "• To report a gain or loss from Form 4684, 6781, or 8824;"
- Text, `irs-1040sd-face-2025::sec::face-part-i::b01`: "4 Short-term gain from Form 6252 and short-term gain or (loss) from Forms 4684, 6781, and 8824"
- Text, `irs-1040sd-face-2025::sec::face-part-ii::b01`: "11 Gain from Form 4797, Part I; long-term gain from Forms 2439 and 6252; and long-term gain or (loss) from Forms 4684, 6781, and 8824"
- Engine: Form 4684 computes a net personal casualty gain on Section A line 15 with no unsupported error (engine/src/federal/4684/lines.ts:208-210; 4684/bindings.ts:173-175). However, resolveScheduleDInfo (engine/src/filingInfoResolvers.ts:272-303) has no Form 4684 fallback trigger. When a taxpayer has a Form 4684 net casualty gain and no other Schedule D trigger, Schedule D does not file, Schedule D's form-4684 unsupported guards on lines 4 and 11 never run, and Form 1040 line 7a stays blank.
- Effect: A taxpayer with a $10,000 long-term personal casualty gain on Form 4684 line 15 and no other capital transactions omits $10,000 from Form 1040 line 7a and taxable income, understating tax by $1,500 at a 15% long-term rate (or $2,200 at a 22% short-term rate).
- Who meets this: rare
- Code: `engine/src/filingInfoResolvers.ts:272`
- Note from the check: Verified at 4684/lines.ts:208-210, 4684/bindings.ts:173-175, and filingInfoResolvers.ts:272-303: Form 4684 Section A net casualty gain has no Schedule D fallback trigger, so Schedule D and its Form 4684 guards never run.

**schedule-d-F4** (high confidence). Line 20/1040 misroute 25%/28% gains.

- Text, `irs-1040sd-face-2025::sec::face-part-iii::b01`: "20 Are lines 18 and 19 both zero or blank and you are not filing Form 4952? Yes. Complete the Qualified Dividends and Capital Gain Tax Worksheet in the instructions for Form 1040, line 16. Don't complete lines 21 and 22 below. No. Complete the Schedule D Tax Worksheet in the instructions."
- Text, `irs-1040sd-inst-2025::sec::capital-gain-distributions::b01`: "If there is an amount in box 2b, include that amount on line 11 of the Unrecaptured Section 1250 Gain Worksheet in these instructions if you complete line 19 of Schedule D. If there is an amount in box 2c, see Exclusion of Gain on Qualified Small Business (QSB) Stock, later."
- Text, `irs-1040sd-inst-2025::sec::capital-gain-distributions::b01`: "If there is an amount in box 2d, include that amount on line 4 of the 28% Rate Gain Worksheet in these instructions if you complete line 18 of Schedule D."
- Engine: line20Gap (schedule-d/bindings.ts:162-167) checks only K-1 28% and unrecaptured section 1250 gains, omitting dividendUnrecaptured1250Gain (1099-DIV box 2b) and dividendCollectiblesGain (box 2d). Because FormAccessor (defineForm.ts:143-146) reads unsupported fields as undefined, qualifiedDividendsWorksheetApplies (bindings.ts:170-181) treats unsupported line 18 and line 19 as zero and silently checks line 20 Yes when a Schedule D filer has positive box 2b (without Form 4797) or positive box 2d (with or without Form 4797). Downstream, scheduleDWorksheet (1040/qdcgInputs.ts:94-99) and taxOnIncome (1040/taxOnIncome.ts:52-53) also read unsupported lines 18 and 19 as 0 and silently fall back to qdcg.tax on Form 1040 line 16 with no guard — affecting box 2b (without 4797), box 2d, and K-1 28%/1250 gains, and even dropping Form 4797's computed line 19 gain whenever box 2d or a K-1 amount makes line 19 unsupported. Separately, bindings.ts:423-430 evaluates line20Gap before checking line 17, falsely marking line 20 unsupported for a K-1 when line 17 is not Yes (contrary to comment at bindings.ts:169).
- Effect: A single filer with $250,000 taxable income (35% ordinary bracket, 15% LTCG bracket), a $5,000 long-term stock gain (triggering Schedule D and line 17 Yes), and a Form 1099-DIV with $10,000 box 2a including $4,000 box 2b (no Form 4797) gets line 20 = Yes and Form 1040 line 16 taxed via QDCG at 15% ($600) instead of 25% ($1,000) on the Schedule D Tax Worksheet, understating tax by $400 (or by $520 for $4,000 in box 2d or K-1 28% rate gain taxed at 15% instead of 28%).
- Who meets this: common
- Code: `engine/src/federal/schedule-d/bindings.ts:170`
- Note from the check: Verified at schedule-d/bindings.ts:162-181,423-430, 1040/qdcgInputs.ts:94-99, and 1040/taxOnIncome.ts:52-53. Consolidates schedule-d-F19 and schedule-d-F28: also affects capital-asset Form 6252 section 1250 gain (worksheetLine12 at 6252/totals.ts:128) when Form 4797 does not file.

**schedule-d-F5** (high confidence). Stale lines 18–19 comment.

- Text, `irs-1040sd-face-2025::sec::face-part-iii::b01`: "19 If you are required to complete the Unrecaptured Section 1250 Gain Worksheet (see instructions), enter the amount, if any, from line 18 of that worksheet"
- Engine: The comment at engine/src/federal/schedule-d/bindings.ts:126-127 states 'Neither worksheet is modeled: with a K-1 amount the line names it; otherwise it keeps the reason it had.' In reality, the Unrecaptured Section 1250 Gain Worksheet is implemented in engine/src/worksheets/unrecapturedSection1250.ts and bound to line 19 (bindings.ts:367-397) whenever Form 4797 files. Additionally, WORKSHEETS.line19.worksheet at bindings.ts:137 labels all K-1 unrecaptured section 1250 gains as 'line 11', though partnership/S corporation K-1 amounts go on worksheet line 5 (as noted at bindings.ts:363).
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/schedule-d/bindings.ts:126`
- Note from the check: Verified at schedule-d/bindings.ts:126-127,137,367-397: stale comment claims neither line 18 nor line 19 worksheet is modeled, and WORKSHEETS.line19.worksheet labels all K-1 unrecaptured section 1250 gains as line 11 instead of line 5 for partnerships/S corporations.

**schedule-d-F6** (medium confidence). Unlinked 1099-S ignored.

- Text, `irs-1040sd-inst-2025::sec::sale-of-your-home::b01`: "Report the sale or exchange of your main home on Form 8949 if: • You can't exclude all of your gain from income, or • You received a Form 1099-S for the sale or exchange."
- Text, `irs-1040sd-inst-2025::sec::capital-assets-held-for::b02`: "Loss from the sale or exchange of a capital asset held for personal use isn't deductible. But if you had a loss from the sale or exchange of real estate held for personal use for which you received a Form 1099-S, you must report the transaction on Form 8949 even though the loss isn't deductible."
- Engine: The engine accepts Form 1099-S facts via Form1099SFactValue (engine/src/facts/kinds/form1099S.ts:10-59), which Form 4797 reads only when referenced by a businessPropertySale fact (4797/resolveInfo.ts:145,327). Neither resolve8949Info nor resolveScheduleDInfo (engine/src/filingInfoResolvers.ts:249-320) inspects getForm1099SFacts or guards unlinked Form 1099-S facts, so a Form 1099-S for a main home or personal-use real estate sale is silently ignored without filing Form 8949/Schedule D or reporting unsupported.
- Effect: A single filer with a Form 1099-S reporting $600,000 proceeds on a main home with $250,000 basis ($350,000 gain, $250,000 excluded, $100,000 taxable long-term capital gain) omits $100,000 from Form 8949, Schedule D, and Form 1040 line 7a, understating tax by $15,000 at a 15% rate.
- Who meets this: common
- Code: `engine/src/filingInfoResolvers.ts:272`
- Note from the check: Verified: getForm1099SFacts is read only by Form 4797 (and CA Schedule D-1) when linked from a businessPropertySale fact; unlinked Form 1099-S facts for home or personal-use real estate sales are silently ignored.

**schedule-d-F16** (high confidence). Form 1099-DIV boxes 9 and 10 (corporate liquidation distributions) are silently ignored.

- Text, `irs-1040sd-inst-2025::sec::items-for-special::b03`: "• Amounts received by shareholders in corporate liquidations. See Pub. 550."
- Text, `usc-26-2025::sec::s331::a`: "(a) Distributions in complete liquidation treated as exchanges.—Amounts received by a shareholder in a distribution in complete liquidation of a corporation shall be treated as in full payment in exchange for the stock."
- Engine: DividendBoxes (engine/src/facts/kinds/dividends.ts:21-22) explicitly accepts box9 (cash liquidation distributions) and box10 (non-cash liquidation distributions), but resolveScheduleDInfo (engine/src/filingInfoResolvers.ts:272-320) only reads box2a, box2b, and box2d; neither Schedule D nor Form 8949 nor Form 1040 reads, reports, triggers filing for, or guards box9 or box10.
- Effect: A shareholder receiving a $10,000 cash liquidation distribution in Form 1099-DIV box 9 on stock with $4,000 basis owes capital gain tax on $6,000, but the engine neither files Schedule D nor reports the $6,000 gain (nor raises an unsupported gap), understating Form 1040 line 7a and taxable income by $6,000.
- Who meets this: rare
- Code: `engine/src/filingInfoResolvers.ts:272`
- Note from the check: Verified: DividendBoxes accepts box9 and box10 (facts/kinds/dividends.ts:21-22), but no resolver or binding in the engine reads, triggers Schedule D for, or guards them.

**schedule-d-F18** (high confidence). S corporation Schedule K-1 boxes 8b and 8c are omitted from ROUTES['1120-S'], bypassing Schedule D line 19 and line 20 guards.

- Text, `irs-1040sd-inst-2025::sec::unrecaptured-section-1250-gain-worksheet-line-19::b01`: "5. Enter the total of any amounts reported to you on a Schedule K-1 from a partnership or an S corporation as "unrecaptured section 1250 gain""
- Text, `irs-1040sd-inst-2025::sec::line-18::b02`: "4. Enter the total of any collectibles gain reported to you on: • Form 1099-DIV, box 2d; • Form 2439, box 1d; and • Schedule K-1 from a partnership, S corporation, estate, or trust."
- Text, `usc-26-2025::sec::s1::h-10`: "the term "pass-thru entity" means— (A) a regulated investment company; (B) a real estate investment trust; (C) an S corporation; (D) a partnership; (E) an estate or trust;"
- Engine: S_CORPORATION_BOXES (engine/src/federal/passThrough/sCorporationBoxes.ts:35, 37) parses Schedule K-1 (Form 1120-S) box 8b as collectibles_gain and box 8c as unrecaptured_section_1250_gain, but unlike ROUTES['1065'] (routing.ts:138-140) and ROUTES['1041'] (routing.ts:178-180), ROUTES['1120-S'] (engine/src/federal/passThrough/routing.ts:78-113) omits both item types. As a result, receivedAt(routed, 'schedule_d_line_18') and receivedAt(routed, 'schedule_d_line_19') return empty receipts for S corporation K-1s. Although Schedule E line 41 carries an unrouted-item gap, Schedule D line 19 (schedule-d/bindings.ts:367-397) does not return unsupported when Form 4797 files—computing a numeric line 19 with partnershipOrSCorporation: 0 and rate28Gain: 0 (4797/receivers.ts:74, 78)—and Schedule D line 20 (bindings.ts:162-181) checks Yes instead of returning unsupported, allowing Form 1040 line 16 to tax those gains at 15%/20%.
- Effect: A single taxpayer ($250,000 taxable income, 15% LTCG / 25% § 1250 / 32% ordinary) with a $50,000 Form 4797 line 7 land gain and an S corporation K-1 reporting $20,000 in box 8a and $20,000 in box 8c gets Schedule D line 19 blank instead of $20,000; Form 1040 line 16 taxes the $20,000 at 15% ($3,000) instead of 25% ($5,000), understating tax by $2,000 (and a $10,000 box 8b collectibles gain is similarly omitted from worksheet line 14 and taxed at 15% instead of 28%, a $1,300 understatement).
- Who meets this: common
- Code: `engine/src/federal/passThrough/routing.ts:88`
- Note from the check: Verified at passThrough/sCorporationBoxes.ts:35,37, passThrough/routing.ts:78-113, and passThrough/receipts.ts:56: ROUTES['1120-S'] omits collectibles_gain and unrecaptured_section_1250_gain, so receivedAt returns empty receipts and bypasses Schedule D lines 19 and 20 guards.

**schedule-d-F29** (high confidence). Worksheet line 12 omits May 6, 1997–Aug. 24, 1999 installment sale transition rule.

- Text, `irs-1040sd-inst-2025::sec::line-12::b02`: "Figure the amount of gain treated as unrecaptured section 1250 gain for installment payments received in 2025 as the smaller of (a) the amount from line 26 or line 37 of your 2025 Form 6252, whichever applies; or (b) the amount of unrecaptured section 1250 gain remaining to be reported."
- Text, `cfr-26-2025::sec::s1.453-12::c`: "If the amount of unrecaptured section 1250 gain in an installment payment that is properly taken into account after May 6, 1997, and on or before August 23, 1999, is less than the amount that would have been taken into account under this section, the lesser amount is used"
- Engine: saleForm (engine/src/federal/6252/sale.ts:68,149-181) accepts any installment sale with dateSold <= 2025, including pre-August 24, 1999 sales, and unrecapturedSection1250 (engine/src/federal/6252/lines.ts:217-228) unconditionally computes reportedEarlier = roundDollars((inputs.line23 ?? 0) * inputs.line19) with no input or guard for pre-August 24, 1999 sales where the taxpayer elected under 26 CFR section 1.453-12(c) not to treat all May 7, 1997-August 23, 1999 installment gain as unrecaptured section 1250 gain.
- Effect: For a Single taxpayer in the 32% bracket (with Form 4797 also filing) collecting in 2025 on a 30-year installment sale from June 1997 with $50,000 total unrecaptured section 1250 gain, $20,000 gain reported in 1997-1999 of which $0 was treated as unrecaptured section 1250 gain, $30,000 gain reported in 2000-2024, and $10,000 gain in 2025: the engine computes reportedEarlier = $50,000 and worksheet line 12 = $0 instead of $10,000, understating Schedule D line 19 by $10,000 and Form 1040 line 16 tax by $1,000 (15% vs. 25%).
- Who meets this: rare
- Code: `engine/src/federal/6252/lines.ts:217`
- Note from the check: Verified at 6252/sale.ts:68,149-181 and 6252/lines.ts:217-228 against irs-1040sd-inst-2025::sec::line-12::b02 and 26 CFR 1.453-12(c). Also applies to worksheet line 4 (business installment sales) via the same unrecapturedSection1250 helper.

## Class 2: two texts disagree and the engine follows one

**schedule-d-F7** (high confidence). Reg 1.1211-1 vs §1211(b).

- Text, `irs-1040sd-face-2025::sec::face-part-iii::b02`: "21 If line 16 is a loss, enter here and on Form 1040, 1040-SR, or 1040-NR, line 7a, the smaller of: • The loss on line 16; or ( ) • ($3,000), or if married filing separately, ($1,500) Note: When figuring which amount is smaller, treat both amounts as positive numbers."
- Text, `usc-26-2025::sec::s1211::b`: "losses from sales or exchanges of capital assets shall be allowed only to the extent of the gains from such sales or exchanges, plus (if such losses exceed such gains) the lower of— (1) $3,000 ($1,500 in the case of a married individual filing a separate return), or (2) the excess of such"
- Text, `cfr-26-2025::sec::s1.1211-1::b-2`: "(iii) The sum of the excess of the net short-term capital loss over the net long-term capital gain, plus one-half of the excess of the net long-term capital loss over the net short-term capital gain."
- Engine: Follows IRC § 1211(b) and Schedule D line 21 face/instructions (engine/src/federal/schedule-d/lines.ts:10-17): allows 100% of net capital loss (short-term or long-term) up to $3,000 ($1,500 MFS) without the pre-1986 50% haircut on long-term losses in outdated 26 CFR § 1.1211-1(b)(2).
- Effect: With $4,000 net long-term capital loss and $0 short-term gain/loss, the engine and IRC § 1211(b) allow a $3,000 deduction on Form 1040 line 7a, whereas 26 CFR § 1.1211-1(b)(2)(iii) allows only $2,000 ($1,000 more taxable income; $220 more tax in the 22% bracket).
- Who meets this: common
- Code: `engine/src/federal/schedule-d/lines.ts:10`
- Note from the check: Outdated pre-1986 regulation (26 CFR 1.1211-1(b)(2)(iii)); engine follows IRC section 1211(b) and 2025 Schedule D line 21.

**schedule-d-F8** (high confidence). Instructions omit §1031 real-property limit.

- Text, `irs-1040sd-inst-2025::sec::other-forms-you-may-have::b02`: "Use Form 8824 to report like-kind exchanges. A like-kind exchange occurs when you exchange business or investment property for property of a like kind."
- Text, `usc-26-2025::sec::s1031::a-1`: "No gain or loss shall be recognized on the exchange of real property held for productive use in a trade or business or for investment if such real property is exchanged solely for real property of like kind which is to be held either for productive use in a trade or business or for investment."
- Text, `cfr-26-2025::sec::s1.1031(a)-1::a-3`: "for exchanges beginning after December 31, 2017, section 1031 and §§ 1.1031(a)-1, 1.1031(b)-2, 1.1031(d)-1T, 1.1031(d)-2, 1.1031(j)-1, 1.1031(k)-1, and references to section 1031 in §§ 1.1031(b)-1, 1.1031(c)-1, and 1.1031(d)-1, apply only to qualifying exchanges of real property"
- Engine: Follows IRC § 1031(a)(1), 26 CFR § 1.1031(a)-1(a)(3), and Form 8824 instructions by restricting like-kind exchange facts to real property held for use in a trade or business or for investment (engine/src/facts/kinds/likeKindExchange.ts:2-3).
- Effect: Exchanging business equipment (personal property) with $10,000 realized gain for like-kind equipment results in $10,000 recognized gain under IRC § 1031(a)(1) ($2,200 tax at 22%), whereas Schedule D instructions' unqualified 'business or investment property' phrasing implies $0 recognized gain.
- Who meets this: rare
- Code: `engine/src/facts/kinds/likeKindExchange.ts:2`
- Note from the check: Verified at facts/kinds/likeKindExchange.ts:2-3: engine follows IRC section 1031(a)(1), 26 CFR 1.1031(a)-1(a)(3), and Form 8824 instructions (real property only) rather than Schedule D instructions' unqualified phrasing.

**schedule-d-F9** (high confidence). Reg 1.1221-1(e) vs §1221 T-bills.

- Text, `irs-1040sd-inst-2025::sec::capital-asset::b01`: "A capital asset is any property owned by you except the following. 1. Stock in trade or other property included in inventory or held mainly for sale to customers in the ordinary course of your trade or business."
- Text, `usc-26-2025::sec::s1221::a`: "For purposes of this subtitle, the term "capital asset" means property held by the taxpayer (whether or not connected with his trade or business), but does not include—"
- Text, `cfr-26-2025::sec::s1.1221-1::e`: "issued on or after March 1, 1941, on a discount basis and payable without interest at a fixed maturity date not exceeding one year from the date of issue, are excluded from the term capital assets."
- Engine: Schedule D has no capital-asset exclusion filter; Form 1099-B trades of short-term Treasury bills ingested as trades flow onto Form 8949 and Schedule D as capital assets (engine/src/federal/schedule-d/bindings.ts:26-33), aligning with IRC § 1221(a) and the Schedule D instructions rather than outdated 26 CFR § 1.1221-1(e).
- Effect: On a $100,000 90-day T-bill bought at $99,000 and sold mid-term with $500 accrued acquisition discount and $200 additional market gain, IRC §§ 1221 and 1271(a)(3) treat the $200 excess as capital gain (offsettable by capital losses), whereas outdated 26 CFR § 1.1221-1(e) treats the entire $700 as ordinary income ($200 higher taxable income if the taxpayer has unused capital losses).
- Who meets this: rare
- Code: `engine/src/federal/schedule-d/bindings.ts:26`
- Note from the check: Outdated pre-1981 regulation (26 CFR 1.1221-1(e)); engine treats 1099-B T-bill trades as capital assets aligned with IRC section 1221(a).

**schedule-d-F10** (high confidence). Reg 1.1221-1(c)(1) vs §1221(a)(3).

- Text, `irs-1040sd-inst-2025::sec::capital-asset::b01`: "5. A patent, invention, model, or design (whether or not patented); a secret formula or process; a copyright; a literary,"
- Text, `usc-26-2025::sec::s1221::a-3`: "(3) a patent, invention, model or design (whether or not patented), a secret formula or process, a copyright, a literary, musical, or artistic composition, a letter or memorandum, or similar property, held by— (A) a taxpayer whose personal efforts created such property"
- Text, `cfr-26-2025::sec::s1.1221-1::c-1`: "but does not include a patent or an invention, or a design which may be protected only under the patent law and not under the copyright law."
- Engine: Out of scope: the engine has no self-created patent/IP fact kind or capital-asset classification filter on Schedule D.
- Effect: An inventor selling a self-created patent for $100,000 gain has $100,000 ordinary income under IRC § 1221(a)(3) and Schedule D instructions, whereas outdated 26 CFR § 1.1221-1(c)(1) treats it as $100,000 long-term capital gain (a $9,000 tax difference between 24% ordinary and 15% LTCG rates).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-d/bindings.ts:26`
- Note from the check: Outdated pre-TCJA regulation (26 CFR 1.1221-1(c)(1)) vs IRC section 1221(a)(3) and 2025 instructions; engine does not model self-created patent dispositions.

**schedule-d-F11** (high confidence). Reg 1.121-2 Ex 6 vs §121(b)(4).

- Text, `irs-1040sd-inst-2025::sec::reduced-exclusion::b01`: "If your spouse died before the sale or exchange, you can still exclude up to $500,000 of gain if: • The sale or exchange is no later than 2 years after your spouse's death; • Just before your spouse's death, both spouses met the use requirement of Test 1"
- Text, `usc-26-2025::sec::s121::b-4`: "In the case of a sale or exchange of property by an unmarried individual whose spouse is deceased on the date of such sale, paragraph (1) shall be applied by substituting "$500,000" for "$250,000" if such sale occurs not later than 2 years after the date of death of such spouse"
- Text, `cfr-26-2025::sec::s1.121-2::a-4-ex6`: "Because W's filing status for the taxable year of the sale is single, the special rules for joint returns under paragraph (a)(3) of this section do not apply and W may exclude only $250,000 of the gain."
- Engine: Out of scope: the engine does not model the section 121 main home gain exclusion.
- Effect: On Example 6's $350,000 home-sale gain by an unmarried surviving spouse selling within 2 years of the spouse's death, IRC § 121(b)(4) and Schedule D instructions exclude all $350,000 ($0 taxable), whereas outdated 26 CFR § 1.121-2(a)(4) Example 6 excludes only $250,000 ($100,000 taxable; $15,000 tax at 15%).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-d/bindings.ts:26`
- Note from the check: Outdated pre-2007 regulation (26 CFR 1.121-2(a)(4) Ex. 6) vs IRC section 121(b)(4) and 2025 instructions; engine does not model the section 121 exclusion.

**schedule-d-F12** (high confidence). Reg 1.121-5(a) omits Peace Corps/IC.

- Text, `irs-1040sd-inst-2025::sec::exceptions-to-test-1::b01`: "suspended during any period you or your spouse serves outside the United States as a Peace Corps volunteer or serves on qualified official extended duty as a member of the uniformed services or Foreign Service of the United States, as an employee of the intelligence community"
- Text, `usc-26-2025::sec::s121::d-9-A`: "shall be suspended during any period that such individual or such individual's spouse is serving on qualified official extended duty— (i) as a member of the uniformed services, (ii) as a member of the Foreign Service of the United States, or (iii) as an employee of the intelligence community."
- Text, `usc-26-2025::sec::s121::d-12`: "shall be suspended during any period that such individual or such individual's spouse is serving outside the United States— (i) on qualified official extended duty (as defined in paragraph (9)(C)) as an employee of the Peace Corps, or (ii) as an enrolled volunteer or volunteer leader"
- Text, `cfr-26-2025::sec::s1.121-5::a`: "a taxpayer who is serving (or whose spouse is serving) on qualified official extended duty as a member of the uniformed services or Foreign Service of the United States may elect to suspend the running of the 5-year period of ownership and use during such service but for not more than 10 years."
- Engine: Out of scope: the engine does not model the section 121 main home gain exclusion or 5-year period suspension.
- Effect: An intelligence community employee or Peace Corps volunteer outside the U.S. with $100,000 gain needing an 8-year suspension to meet Test 1 excludes $100,000 ($0 taxable) under IRC § 121(d)(9)/(d)(12) and Schedule D instructions, whereas outdated 26 CFR § 1.121-5(a) denies suspension ($100,000 taxable; $15,000 tax at 15%).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-d/bindings.ts:26`
- Note from the check: Outdated pre-2006/2008 regulation (26 CFR 1.121-5(a)) vs IRC sections 121(d)(9)(A)(iii), 121(d)(12), and 2025 instructions; engine does not model section 121 suspension.

**schedule-d-F21** (high confidence). QOF 5-year basis increase threshold disagrees between Schedule D instructions ('more than 5 years') and IRC section 1400Z-2(b)(2)(B)(iii) ('at least 5 years').

- Text, `irs-1040sd-inst-2025::sec::deferral-of-gain-invested::b01`: "If you have held that investment for more than 5 years, see the Instructions for Form 8997 for additional information regarding the basis of that investment."
- Text, `usc-26-2025::sec::s1400z-2::b-2-B`: "(iii) Investments held for 5 years.—In the case of any investment held for at least 5 years, the basis of such investment shall be increased by an amount equal to 10 percent of the amount of gain deferred by reason of subsection (a)(1)(A)."
- Engine: The engine does not evaluate the 5-year holding-period boundary from dateAcquired and event.date or compute the 10% basis increase; instead it accepts taxpayer-stated event.basisAdjustment (5_year or 7_year) and event.includedGain on qof_investment.* facts (engine/src/facts/kinds/qofInvestment.ts:67-71, engine/src/federal/8997/lines.ts:189-203) and excludes Part III basis-adjustment rows from Schedule D lines 3 and 10 column (g) code Y inclusions (8997/resolveInfo.ts:38, 8997/lines.ts:244).
- Effect: On a $100,000 deferred long-term capital gain invested in a QOF on May 1, 2020 and disposed of on May 1, 2025 (held exactly 5 years), IRC section 1400Z-2(b)(2)(B)(iii) ('at least 5 years') grants a $10,000 (10%) basis increase (reducing included gain to $90,000, saving $2,000 tax at 20%), whereas a literal 'more than 5 years' reading of the Schedule D instructions yields a $0 basis increase ($100,000 included gain).
- Who meets this: rare
- Code: `engine/src/federal/8997/lines.ts:189`
- Note from the check: Verified in irs-1040sd-inst-2025::sec::deferral-of-gain-invested::b01 ('more than 5 years') vs IRC section 1400Z-2(b)(2)(B)(iii) ('at least 5 years'); engine accepts taxpayer-stated basisAdjustment and includedGain.

**schedule-d-F22** (high confidence). Section 1042 ESOP rollover holding period disagrees between outdated Temp. Reg. section 1.1042-1T ('more than 1 year') and IRC section 1042(b)(4) / 2025 instructions ('at least 3 years').

- Text, `irs-1040sd-inst-2025::sec::rollover-of-gain-from::b01`: "You can postpone all or part of any gain from the sale of qualified securities, held for at least 3 years, to an employee stock ownership plan (ESOP) or eligible worker-owned cooperative, if you buy qualified replacement property."
- Text, `usc-26-2025::sec::s1042::b-4`: "(4) 3-year holding period.—The taxpayer's holding period with respect to the qualified securities is at least 3 years (determined as of the time of the sale)."
- Text, `cfr-26-2025::sec::s1.1042-1t::qa1-b`: "(3) as of the time of the sale, the employer securities have been held by the taxpayer for more than 1 year;"
- Engine: The engine does not model section 1042 ESOP rollovers (no fact schema exists; Form 8949 columns (f)-(g) and Schedule D column (g) adjustments are marked unsupported in engine/src/federal/8949/bindings.ts:179-181 and engine/src/federal/schedule-d/bindings.ts:488-503).
- Effect: On a $100,000 long-term capital gain from qualified securities held for 2 years and sold to an ESOP with timely qualified replacement property, IRC section 1042(b)(4) and the 2025 instructions permit $0 deferral ($20,000 tax at 20%), whereas outdated Temp. Reg. section 1.1042-1T Q&A-1(b) ('more than 1 year') would allow $100,000 deferral ($0 current tax).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-d/bindings.ts:488`
- Note from the check: Outdated pre-1989 temporary regulation (Temp. Reg. 1.1042-1T Q&A-1(b)(3)) vs IRC section 1042(b)(4) and 2025 instructions; engine does not model section 1042 ESOP rollovers.

**schedule-d-F23** (high confidence). Long-term capital loss carryover reduction disagrees between pre-1986 26 CFR section 1.1212-1(b)(2)(ii)(b) (2-for-1) and IRC section 1212(b)(2) / 2025 Worksheet (dollar-for-dollar).

- Text, `irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b03`: "13. Long-term capital loss carryover for 2025. Subtract line 12 from line 9. If zero or less, enter -0-. If more than zero, also enter this amount on Schedule D, line 14"
- Text, `usc-26-2025::sec::s1212::b-2`: "there shall be treated as a short-term capital gain in the taxable year an amount equal to the lesser of— (i) the amount allowed for the taxable year under paragraph (1) or (2) of section 1211(b), or (ii) the adjusted taxable income for such taxable year."
- Text, `cfr-26-2025::sec::s1.1212-1::b-2-ii-b`: "an amount equal to the sum of the additional allowance for the taxable year (determined as provided in section 1211(b) and § 1.1211-1(b)(2)), plus the excess of such additional allowance over the net short-term capital loss"
- Engine: The engine follows the 2025 Capital Loss Carryover Worksheet (and IRC section 1212(b)(2)) by accepting the taxpayer-supplied worksheet line 13 output as capital_gains.long_term_loss_carryover (engine/src/facts/kinds/capitalLossCarryover.ts:12, engine/src/federal/schedule-d/bindings.ts:480), without computing the worksheet from 2024 return lines.
- Effect: For a single taxpayer with $50,000 taxable income in 2024, $0 short-term gain/loss, and a $10,000 net long-term capital loss ($3,000 allowed under section 1211(b)), IRC section 1212(b)(2) and the 2025 Worksheet produce a $7,000 LTCL carryover to 2025, whereas pre-1986 26 CFR section 1.1212-1(b)(2)(ii)(b) treats $6,000 as deemed STCG and produces only a $4,000 carryover (a $3,000 carryover difference worth $450-$600 at 15%-20% LTCG rates, or up to $660-$1,110 against ordinary income).
- Who meets this: common
- Code: `engine/src/federal/schedule-d/bindings.ts:480`
- Note from the check: Companion pre-1986 outdated regulation to schedule-d-F7, governing the section 1212(b)(2) carryover calculation on line 14 rather than the section 1211(b) current-year deduction limit on line 21.

**schedule-d-F31** (high confidence). Schedule D line 21 carryover trigger conflicts with IRC § 1212(b)(2) for 2025 § 151 senior deduction.

- Text, `irs-1040sd-inst-2025::sec::line-21::b01`: "You have a capital loss carryover from 2025 to 2026 if you have a loss on line 16 and either: • That loss is more than the loss on line 21; or • The amount on Form 1040, 1040-SR, or 1040-NR, line 15, would be less than zero if you could enter a negative amount on that line."
- Text, `usc-26-2025::sec::s1212::b-2`: "the term "adjusted taxable income" means taxable income increased by the sum of— (i) the amount allowed for the taxable year under paragraph (1) or (2) of section 1211(b), and (ii) the deduction allowed for such year under section 151 or any deduction in lieu thereof."
- Text, `usc-26-2025::sec::s151::d-5-C-i`: "In the case of a taxable year beginning before January 1, 2029, there shall be allowed a deduction in an amount equal to $6,000 for each qualified individual with respect to the taxpayer."
- Engine: The engine does not compute a 2025-to-2026 Capital Loss Carryover Worksheet (engine/src/federal/schedule-d/lines.ts:20 transfers line 16 or -line 21 to Form 1040 line 7a, and no 2025 form line reports the 2025-to-2026 carryover), so the engine follows neither text on the 2025 return.
- Effect: No dollars change on the 2025 return. For 2026 carryover purposes, a Single senior age 65+ with $19,000 AGI, $15,000 standard deduction, $6,000 section 151(d)(5)(C) senior deduction, and a $3,000 net capital loss (line 16 = -$3,000, line 21 = -$3,000) has negative taxable income of -$2,000: the 2025 instructions indicate a $2,000 carryover to 2026, whereas IRC section 1212(b)(2) adds back both the $3,000 section 1211(b) loss and the $6,000 section 151 deduction for adjusted taxable income of $7,000 (>= $3,000), yielding a $0 carryover (a $2,000 carryover difference, up to $3,000).
- Who meets this: common
- Code: `engine/src/federal/schedule-d/lines.ts:20`
- Note from the check: Verified in irs-1040sd-inst-2025::sec::line-21::b01, IRC section 1212(b)(2)(B)(ii), and IRC section 151(d)(5)(C)(i) (effective for 2025). Engine does not compute the 2025-to-2026 carryover worksheet.

## Class 3: a text is unclear, in error, or not in the library

**schedule-d-F13** (high confidence). Reg 1.857-6(b) wrong cross-ref.

- Text, `usc-26-2025::sec::s857::b-3-A`: "A capital gain dividend shall be treated by the shareholders or holders of beneficial interests as a gain from the sale or exchange of a capital asset held for more than 1 year."
- Text, `cfr-26-2025::sec::s1.857-6::b`: "Under section 857(b)(3)(B), shareholders of a real estate investment trust who receive capital gain dividends (as defined in paragraph (e) of this section)"
- Engine: Enters positive Form 1099-DIV box 2a capital gain distributions on Schedule D Part II line 13 as long-term capital gain regardless of holding period (engine/src/federal/schedule-d/bindings.ts:469-474), matching IRC § 857(b)(3)(A) and the Schedule D instructions.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-d/bindings.ts:469`

**schedule-d-F24** (high confidence). 2025 Schedule D instructions cite wrong Form 6251 line ('line 13' instead of 'line 2h') for the 7% section 1202 AMT preference.

- Text, `irs-1040sd-inst-2025::sec::alternative-minimum-tax::b01`: "If you qualify for the 50%, 60%, or 75% exclusion, enter 7% of your allowable exclusion for the year on line 13 of Form 6251. If you qualify for the 100% exclusion, leave line 13 of Form 6251 blank."
- Text, `irs-6251-inst-2025::sec::line-2h-qualified-small-business-stock::b01`: "If you claimed the exclusion under section 1202 for gain on qualified small business stock acquired before September 28, 2010, and held more than 5 years, multiply the excluded gain (as shown on Form 8949 in column (g)) by 7% (0.07). Enter the result on line 2h as a positive amount."
- Engine: The engine follows the 2025 Form 6251 instructions by placing the 7% section 1202 AMT preference on Form 6251 line 2h (0.line.2h_qualified_small_business_stock), which is guarded as unsupported (engine/src/federal/6251/bindings.ts:531-532) because Form 8949 column (g) is not modeled; Form 6251 line 13 is Part III qualified dividends/capital gain amount (6251/bindings.ts:376-377).
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/6251/bindings.ts:531`

**schedule-d-F25** (high confidence). Repealed-with-savings-clause statutes for DC Zone (former IRC section 1400B) and qualified community assets (former IRC section 1400F) are absent from the 2025 library.

- Text, `irs-1040sd-inst-2025::sec::exclusion-of-gain-from-dc::b01`: "If you sold or exchanged a District of Columbia Enterprise Zone (DC Zone) asset that you acquired after 1997 and before 2012 and held for more than 5 years, you may be able to exclude the amount of qualified capital gain that you would otherwise include in income."
- Text, `irs-1040sd-inst-2025::sec::exclusion-of-gain-from::b01`: "If you sold or exchanged a qualified community asset that you acquired after 2001 and before 2010 and held for more than 5 years, you may be able to exclude the qualified capital gain that you would otherwise include in income."
- Engine: The engine does not model DC Zone assets (former IRC section 1400B) or qualified community assets (former IRC section 1400F); no fact schema captures either exclusion, and Form 8949 columns (f)-(g) and Schedule D column (g) are marked unsupported (engine/src/federal/8949/bindings.ts:179-181, engine/src/federal/schedule-d/bindings.ts:488-503).
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-d/bindings.ts:488`

**schedule-d-F26** (high confidence). Line 18 trigger bullets omit non-Form-8949 collectibles gains and 28% Rate Gain Worksheet line 5 omits the IRC section 911(f)(2)(A)(iii) Form 2555 capital-gain-excess rule.

- Text, `irs-1040sd-inst-2025::sec::line-18::b01`: "If you checked "Yes" on line 17, complete the 28% Rate Gain Worksheet in these instructions if either of the following applies for 2025. • You reported in Part II of Form 8949 a section 1202 exclusion from the eligible gain on QSB stock"
- Text, `irs-1040sd-inst-2025::sec::line-18::b02`: "3. Enter the total of all collectibles gain or (loss) from Form 4684, line 4 (but only if Form 4684, line 15, is more than zero); Form 6252; Form 6781, Part II; and Form 8824"
- Text, `irs-1040sd-inst-2025::sec::line-18::b03`: "5. Enter your long-term capital loss carryovers from Schedule D, line 14; and Schedule K-1 (Form 1041), box 11, code D"
- Text, `usc-26-2025::sec::s911::f-2-A`: "(iii) adjusted net capital gain, unrecaptured section 1250 gain, and 28-percent rate gain shall each be determined after increasing the amount described in section 1(h)(4)(B) by such capital gain excess."
- Engine: Schedule D line 18 (engine/src/federal/schedule-d/bindings.ts:436-437) always returns unsupported and does not compute the 28% Rate Gain Worksheet (while Schedule D line 20 and Form 1040 line 16 treat unsupported line 18 as zero; see schedule-d-S3F2 and schedule-d-S3F3).
- Effect: A taxpayer with $20,000 of collectibles gain solely on Form 1099-DIV box 2d (none on Form 8949 Part II) following the literal line 18 trigger bullets would skip the worksheet and pay 15% ($3,000) instead of 28% ($5,600), a $2,600 tax difference; a Form 2555 filer with $10,000 of capital gain excess over taxable income omitting the section 911(f)(2)(A)(iii) adjustment on worksheet line 5 would overstate 28% rate gain by $10,000.
- Who meets this: common
- Code: `engine/src/federal/schedule-d/bindings.ts:436`

**schedule-d-F27** (high confidence). Line 19 trigger bullets omit Form 1099-R and zero/loss partnership-interest look-through gain, and Treasury Regs. sections 1.1(h)-1(b)(3) and 1.453-12(a) carry stale pre-2003 IRC section 1(h) cross-references.

- Text, `irs-1040sd-inst-2025::sec::line-19::b02`: "• You received a Form 1099-DIV or Form 2439 from a real estate investment trust or regulated investment company (including a mutual fund) that reports "unrecaptured section 1250 gain." • You reported a long-term capital gain from the sale or exchange of an interest in a partnership"
- Text, `irs-1040sd-inst-2025::sec::unrecaptured-section-1250-gain-worksheet-line-19::b02`: "11. Enter the total of any amounts reported to you as "unrecaptured section 1250 gain" on a Schedule K-1, Form 1099-DIV, or Form 2439 from an estate, a trust, a real estate investment trust, or a mutual fund (or other regulated investment company) or in connection with a Form 1099-R"
- Text, `cfr-26-2025::sec::s1.1(h)-1::b-3-ii`: "When an interest in a partnership held for more than one year is sold or exchanged in a transaction in which all realized gain is recognized, there shall be taken into account under section 1(h)(7)(A)(i) in determining the partner's unrecaptured section 1250 gain"
- Text, `cfr-26-2025::sec::s1.453-12::a`: "If gain from an installment sale includes unrecaptured section 1250 gain and adjusted net capital gain (as defined in section 1(h)(4)), the unrecaptured section 1250 gain is taken into account before the adjusted net capital gain."
- Engine: The engine runs the Unrecaptured Section 1250 Gain Worksheet (engine/src/worksheets/unrecapturedSection1250.ts) only when Form 4797 files (engine/src/federal/schedule-d/bindings.ts:367-397), hardcodes partnershipInterestSale: 0 (4797/receivers.ts:75), does not ingest Form 1099-R unrecaptured section 1250 gain statements, and follows the current IRC section 1(h)(6) front-loading rule for prior-year Form 6252 installment sales (engine/src/federal/6252/lines.ts:217-228).
- Effect: A beneficiary with $10,000 of unrecaptured section 1250 gain reported in connection with Form 1099-R or a partner selling a partnership interest at $0 pre-look-through LTCG with $10,000 of look-through section 1250 gain (and $10,000 residual LTCL) who skips line 19 under the trigger bullets would understate tax by up to $1,000 (15% vs. 25%); the stale regulation citations to 'section 1(h)(7)' and 'section 1(h)(4)' (now sections 1(h)(6) and 1(h)(3)) have no dollar effect.
- Who meets this: rare
- Code: `engine/src/federal/schedule-d/bindings.ts:367`

## Candidates the check rejected

- **schedule-d-F14**: Ex 2 typo "$5.000". Rejected: Printing/typesetting typo only (period for comma in '$5.000' in Example 2, immediately clarified as '$5,000' four times and '$4,000' loss in the same example) with no legal ambiguity or dollar impact.
- **schedule-d-F15**: Schedule D column (h) silently drops trade adjustmentAmount (wash sales, QSB, section 1244, option premiums). Rejected: Exact duplicate of schedule-d-F1 (same code bug at 8949/copyPlan.ts:65-77 and schedule-d/bindings.ts:107-117 silently dropping TradeFactValue.adjustmentAmount from Schedule D lines 1b, 2, 3, 8b, 9, and 10 column (h)).
- **schedule-d-F17**: Schedule D column (h) silently ignores TradeFactValue.adjustmentAmount on lines 1b, 2, 3, 8b, 9, and 10. Rejected: Exact duplicate of schedule-d-F1 (same code bug at 8949/copyPlan.ts:65-77 and schedule-d/bindings.ts:107-117 silently dropping TradeFactValue.adjustmentAmount from Schedule D lines 1b, 2, 3, 8b, 9, and 10 column (h)).
- **schedule-d-F19**: Form 1099-DIV box 2b and box 2d (and capital-asset Form 6252 section 1250 gain) receive 15%/20% QDCG tax rates when Form 4797 does not file. Rejected: Duplicate of schedule-d-F2 (1099-DIV box 2b/2d failing to trigger Schedule D) and schedule-d-F4 (Schedule D line 20 and Form 1040 line 16 falling back to QDCG when lines 18/19 are unsupported); the additional Form 6252 worksheetLine12 detail is recorded in schedule-d-F4's note.
- **schedule-d-F20**: Stale comment at schedule-d/bindings.ts:126-127 claims neither the line 18 nor line 19 worksheet is modeled. Rejected: Exact duplicate of schedule-d-F5 (same stale comment at schedule-d/bindings.ts:126-127 and WORKSHEETS.line19.worksheet label at bindings.ts:137).
- **schedule-d-F28**: Form 1040 line 16 silently falls back to QDCG when Schedule D line 18/19 is unsupported. Rejected: Duplicate of schedule-d-F4 (same 1040/qdcgInputs.ts:94-99, 1040/taxOnIncome.ts:52-53, and schedule-d/bindings.ts:162-181,423-430 fallback to QDCG when lines 18/19 are unsupported); Form 6252 worksheetLine12 detail is recorded in schedule-d-F4's note.
- **schedule-d-F30**: Stale comment claims neither Schedule D line 18 nor line 19 worksheet is modeled. Rejected: Exact duplicate of schedule-d-F5 (same stale comment at schedule-d/bindings.ts:126-127 and WORKSHEETS.line19.worksheet label at bindings.ts:137).
