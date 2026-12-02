# Schedule D (Form 1040): open questions

Each doubt below has no conflicting text. The decisions with two texts are in `DECISIONS.md`.

## Doubts

1. **Column (g) at 0 prints blank.** A box line with sales and no adjustment holds 0, so column (h) is (d) − (e) + 0, and it prints blank. Source: "For most transactions, you don't need to complete columns (f) and (g) and can leave them blank" (`irs-8949-inst-2025::sec::part-ii::b30`). The `alejandro` answer key holds 0 in the value and a blank box. No dollars change.
2. **A row's column (g) is the trade fact's `adjustmentAmount`.** Schedule D adds it for each box (`sales.ts`). Form 8949 does not print its row amounts or its column (g) total yet (`federal/8949/bindings.ts`), so a return with an adjustment has a Schedule D column (g) that its Form 8949 does not show. The amounts are the same fact, so they will agree when Form 8949 prints them. No dollars change.
3. **A code Q row's exclusion percentage comes from its date acquired.** After September 27, 2010: 100%, no entry on worksheet line 2. February 18, 2009 to September 27, 2010: 75%, 1/3 of the exclusion. On or before February 17, 2009 the exclusion is 50%, or 60% for empowerment zone stock, and no fact says which: a gap. Source: `irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b01`, `::b04`; `::line-18::b02`. A code Q row with another code holds a net column (g), so its exclusion is not known: a gap. Changes dollars only for the gaps.
4. **Line 3 of the 28% Rate Gain Worksheet is a stated answer.** The facts of Forms 4684, 6252, 6781 and 8824 do not say whether a property was a collectible. The taxpayer states the collectibles part (`capital_gains.collectibles_gain_other_forms`); absent means none, as a Form 8949 row without code C is not a collectible. Source: `irs-1040sd-inst-2025::sec::line-18::b02` (line 3). Changes dollars only when a taxpayer has one and does not state it.
5. **Worksheet lines that take no fact are 0.** The 28% gain "attributable to unrealized appreciation of collectibles" on the sale of a partnership interest (`line-18::b01`), the Unrecaptured Section 1250 Gain Worksheet line 10 (a partnership interest sale, `::line-10::b01`), and a Schedule K-1 (Form 1041) box 11 code D on worksheet lines 5 and 16. The engine has no fact for the first two. A box 11 code D item has no route yet (`federal/passThrough/routing.ts`), so it already holds Schedule E line 41. Changes dollars when one exists.
6. **Line 18 and line 19 are blank, not 0, when the worksheet's last line is 0.** "If zero or less, enter -0-. If more than zero, also enter this amount on Schedule D, line 18" (`line-18::b03`). Line 20 asks "zero or blank", so the answer is the same. No dollars change.
7. **Form 6251 line 2h.** A 50% or 75% section 1202 exclusion is an AMT preference of 7% of the excluded gain. Form 6251 does not read the code Q rows. Not a Schedule D line; noted for Form 6251's owner.

## Proposals for a discussion

1. **Form 4684's net gain on lines 4 and 11.** "Combine your short-term gains with your short-term losses and include the net short-term gain or (loss) on Schedule D (Form 1040), line 4 ... long-term ... line 11" (`irs-4684-inst-2025::sec::line-15::b01`). A loss on Form 4684 is per event (line 12, after the $100 floor), and an event can hold properties with different holding periods. Inherited property is long-term "regardless of how long you actually held it" (`::line-15::b01`), and the casualty fact does not say a property was inherited. Proposal: Form 4684 publishes a receiver with its short-term and long-term net, from each property's date acquired and an inherited flag, and splits an event's line 12 by the properties' losses. Until then a net gain makes lines 4 and 11 a gap; a net loss sends Schedule D nothing.
2. **Form 2439.** Box 1a goes on line 11, box 1b on worksheet line 11 of line 19, box 1c is a section 1202 gain, box 1d goes on line 4 of the 28% Rate Gain Worksheet, and box 2 on Schedule 3 line 13a (`irs-1040sd-inst-2025::sec::undistributed-capital::b01`). The engine has no Form 2439 input document. Proposal: a Form 2439 fact kind and document generator, with Schedule 3 line 13a as its other receiver. Until then no amount reaches these lines, and nothing is dropped: the engine never holds a Form 2439.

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
