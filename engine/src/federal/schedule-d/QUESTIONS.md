# Schedule D (Form 1040): open questions

The decisions with two texts are rows in `DECISIONS.md`; this file names them and holds the other doubts.

## Two texts conflict

1. **Lines 1a and 8a stay blank** (decision schedule-d-1). The instructions allow the totals of basis-reported sales on lines 1a and 8a; the form's own line says to leave them blank when the sales go on Form 8949. The engine puts every sale on Form 8949. No dollars change.
2. **The 28% Rate Gain Worksheet runs for a 1099-DIV box 2d or a K-1 collectibles gain alone** (decision schedule-d-2). Line 18's text names only a section 1202 exclusion or a Form 8949 collectibles sale; the box 2d and K-1 instructions send their amounts to worksheet line 4. The engine completes the worksheet whenever any of lines 1 to 4 has an amount.
3. **A main home sale's part follows its holding period** (decision schedule-d-3). Form 8949's code H row says "Part II"; Schedule D's home sale text says Part I for a short-term sale. The engine follows the holding period.

## Should we do this now

1. **Column (g) at 0 prints blank.** Done. A box line with sales and no adjustment holds 0, so column (h) is (d) − (e) + 0, and the box prints blank. Source: "For most transactions, you don't need to complete columns (f) and (g) and can leave them blank" (`irs-8949-inst-2025::sec::part-ii::b30`). The `alejandro` answer key holds 0 in the value and a blank box. No dollars change.
2. **Column (g) comes from Form 8949.** Done (the Form 8949 branch). Lines 1b, 2, 3, 8b, 9 and 10 take the column (g) total of Form 8949's boxes (`columnG.ts`, from `8949/copyPlan.ts` totalsByBox), with Form 8997's QOF rows on lines 3 and 10: "Enter each total here and include on your Schedule D, line 1b ... line 2 ... or line 3" (Form 8949, line 2). Schedule D no longer adds the trade facts itself. The 28% Rate Gain Worksheet's Part II rows read each row's column (g) as Form 8949 prints it.
3. **A code Q row's exclusion percentage comes from its date acquired.** Done for 100% and 75%. After September 27, 2010: 100%, no entry on worksheet line 2. February 18, 2009 to September 27, 2010: 75%, 1/3 of the exclusion. Not now for an acquisition on or before February 17, 2009: the exclusion is 50%, or 60% for empowerment zone stock, and no fact says which, so the line is a gap. A code Q row with another code holds a net column (g), so its exclusion is not known: a gap. Source: `irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b01`, `::b04`; `::line-18::b02`.
4. **Line 3 of the 28% Rate Gain Worksheet is a stated answer for Forms 6252 and 8824.** Done. Their facts do not say whether a property was a collectible. A Form 6781 straddle position and a Form 4684 property do, so those forms figure their parts (`6781/plan.ts`, `4684/capitalGains.ts`) and Schedule D adds them. The taxpayer states the collectibles part (`capital_gains.collectibles_gain_other_forms`); absent means none, as a Form 8949 row without code C is not a collectible. Source: `irs-1040sd-inst-2025::sec::line-18::b02` (line 3).
5. **Worksheet lines that take no fact are 0.** Not now: no fact or route exists for them, and each is rare for the target user. They are the 28% gain "attributable to unrealized appreciation of collectibles" on the sale of a partnership interest (`line-18::b01`), the Unrecaptured Section 1250 Gain Worksheet line 10 (a partnership interest sale, `::line-10::b01`), and a Schedule K-1 (Form 1041) box 11 code D on worksheet lines 5 and 16. A box 11 code D item has no route yet (`federal/passThrough/routing.ts`), so it already makes Schedule E line 41 a gap.
6. **Line 18 and line 19 are blank, not 0, when the worksheet's last line is 0.** Done. "If zero or less, enter -0-. If more than zero, also enter this amount on Schedule D, line 18" (`line-18::b03`). Line 20 asks "zero or blank", so the answer is the same. No dollars change.
7. **Form 6251 line 2h.** Not now: it is Form 6251's line, not Schedule D's. A 50% or 75% section 1202 exclusion is an AMT preference of 7% of the excluded gain, and Form 6251 does not read the code Q rows.
8. **Form 6251 Part III with line 18 alone.** Done (2026-12-01, the tax review). Before this branch line 18 was never figured, so Form 6251 always used the QDCG worksheet. With line 18 above 0 and line 19 at 0, Form 6251 now takes its lines 13, 20 and 27 from the Schedule D Tax Worksheet's lines 13, 14 and 21 (`irs-6251-face-2025::sec::face-part-iii::b01`, `b03`, `b04`), the same for the AMT when no gain differs (`irs-6251-inst-2025::sec::part-iii-tax-computation-using::b02`). Form 6251's own Part III (`6251/partIII.ts`, from main) now reads the worksheet that Form 1040 line 16 used, so with line 18 above 0 it takes the Schedule D Tax Worksheet. Test: `tests/unit/federal/schedule-d/amtPartIII.test.ts`.
9. **A main home sale (2026-12-10, law audit schedule-d-F6).** Done for the simple rule (`homeExclusion.ts`, `realEstateSales.ts`). Not now, each a gap with its reason: a partial exclusion (Pub. 523 Worksheet 3), nonqualified use (Worksheet 2), a business or rental part outside the living area (Form 4797), a seller-financed sale (Form 6252), vacant land or a remainder interest, a home from a like-kind exchange, an expatriate, and a surviving spouse with more than $250,000 of gain. Depreciation after May 6, 1997 is figured on the row, and line 19 is the gap until the Unrecaptured Section 1250 Gain Worksheet reads a home sale.
10. **Form 1099-S box 6 (the buyer's part of real estate tax).** Not now: it changes the seller's Schedule A real estate tax, not Schedule D: "Subtract the buyer's share of real estate tax, as shown in box 6" (`irs-pub-523-2025::sec::reporting-deductions-related-to-your::b03`). Schedule A does not read box 6 yet.
11. **The ownership and residence answers count Pub. 523's exceptions.** A spouse's or former spouse's time of ownership, a suspended period of service and the care-facility rule (`irs-pub-523-2025::sec::eligibility-step-5-exceptions-to-the`) are in the seller's yes or no, not separate answers. Cade explains them when it asks.
12. **Schedule D (540) with a home sale.** When Schedule D (540) files for another reason (a California basis that differs), a home row's column (g) makes it a gap (`schedule-d-ca/lines.ts` ADJUSTED_SALE_GAP). California follows section 121 (`ftb-pub-1001-2025::sec::capital-gains-or-losses::b03`), so the code H amount could carry over as it is.

## Pattern change

1. **Form 4684's net gain on lines 4 and 11.** Done (the Form 4684 branch). Form 4684 splits a net gain by each property's holding period (`4684/capitalGains.ts`): "include the net short-term gain or (loss) on Schedule D (Form 1040), line 4 ... long-term ... line 11" (`irs-4684-inst-2025::sec::line-15::b01`). Lines 4 and 11 add it as one of their parts (`otherForms.ts`).
2. **Form 2439.** Before: the engine has no Form 2439 input document, so no undistributed capital gain reaches line 11, worksheet line 11 of line 19, the section 1202 gain or worksheet line 4 of line 18. After: a Form 2439 fact kind and document generator, with Schedule 3 line 13a as its other receiver (`irs-1040sd-inst-2025::sec::undistributed-capital::b01`).

## Proposals for a discussion

Pattern change 2 above (Form 2439). Nothing is dropped meanwhile: the engine never holds a Form 2439.

## Second opinions

- **Blind fill (2026-12-01).** A preparer filled 14 single-filer cases from the blank form and the instructions only: sales in boxes A, B, D, E and F, codes B, C, E, Q and W, 1099-DIV boxes 2a, 2b and 2d, and both carryovers. Lines 15 to 20 and Form 1040 line 16 agree in every case. The only differences are blank against 0: the engine holds 0 on line 7 (or line 15) when Part I (or Part II) has no entry, and the preparer left it blank. No dollars change. The preparer's doubt on a box 2d gain alone (line 18 completed) is decision schedule-d-2, read the same way.
- **PolicyEngine-US 2.162.1** (commit 50af7fb). Compared: the capital loss limit ($3,000, $1,500 married filing separately; `limited_capital_loss`), the 28% Rate Gain Worksheet (`capital_gains_28_percent_rate_gain`: collectibles gain or loss, section 1202 gain, less the line 7 loss and the long-term carryover, at least 0), the Unrecaptured Section 1250 Gain Worksheet lines 13 to 18 (`schedule_d_unrecaptured_section_1250_gain`), and the Schedule D Tax Worksheet rates (28%, 25%) and lines 11 to 13 (`dwks13`). The constants and the formulas agree with the engine. PolicyEngine does not model the form's lines (the boxes, lines 4 and 11 from other forms, line 17 or line 20), so those were not compared.
- **IRS Direct File**: the repository has no checkout of its tax logic, so it was not compared.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Lines 1a and 8a (blank) | stated rule (the form's own line), decision schedule-d-1 |
| Lines 1b to 3 and 8b to 10, column (g) | published example with numbers (column (h) Examples 1–3; Form 8949's home sale) |
| Line 4 and line 11 (6252, 8824, 6781, 4797, 8621) | stated rule; Form 4684's net gain unsupported |
| Line 17 No | stated rule (the form) |
| Line 18, 28% Rate Gain Worksheet | stated rule, own reading for the 1202 percentage by date; decision schedule-d-2 |
| Line 19 without Form 4797 | stated rule (the worksheet's skip of lines 1–9) |
| Line 20 | stated rule (the form) |
| Form 1040 line 16 with line 18 alone | stated rule (`schedule-d-tax-worksheet::b01`) |
| Form 6251 lines 13, 20 and 27 with line 18 alone | stated rule (the Form 6251 face) |
