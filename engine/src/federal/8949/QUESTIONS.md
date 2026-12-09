# Questions: Form 8949

Block ids are of `irs-8949-inst-2025` unless named. Decisions with two texts are rows of `DECISIONS.md`.

## Two texts conflict

1. **Exception 1 is not used** (decision 8949-1). Every sale is a row; Schedule D lines 1a and 8a stay blank (`sec::part-ii::b04`, b05 against `sec::line-1::b01`). Dollars: none.
2. **Exception 2, the summary statement, is not used** (decision 8949-2). Each sale is its own row, with as many copies as the rows need (`sec::part-ii::b06` against `sec::line-1::b02`). Dollars: none.
3. **Line 2 adds the rows with their cents** (decision 8949-3). The blind fill rounded each row first and added the printed rows (`sec::rounding-off-to-whole-dollars::b01`, "round all amounts"): rows of $2,500.40 and $1,000.30 give a column (d) total of $3,500, and column (h) $665. The engine keeps the cents and rounds the total once: $3,501 and $666. Dollars: at most $1 or $2 a page.

## Should we do this now

1. **A column (g) total of 0 prints blank.** Done. With no adjusted row, the engine holds 0 and prints nothing: "For most transactions, you don't need to complete columns (f) and (g) and can leave them blank" (`sec::part-ii::b30`). Schedule D lines 1b, 2, 8b and 9 print a 0 blank the same way; lines 3 and 10 print a 0 that a qualified opportunity fund row gives. Dollars: none.
2. **A code with no amount.** Done. Codes C, M, T and W, and code B with box B, E, H or K, may hold -0- (`sec::part-ii::b31`, b35, b37, b39): with no stated amount the row prints 0. Every other code needs an amount; with none, the row's column (g), its column (h), its page totals and its Schedule D line are gaps. Dollars: none when the default is right.
3. **An amount with no code.** Done. "If you enter an amount in column (g), enter a code in column (f)" (the form). The engine prints the amount and makes only column (f) a gap. Dollars: none.
4. **The stated amount is the net amount.** Done. With more than one code on a row, the sale's stated `adjustmentAmount` is the net adjustment (`sec::part-ii::b29`); the engine does not split it by code. Dollars: none.
5. **Code D and contingent payment debt code O also make interest income or ordinary loss.** Done: general code O ("You have an adjustment not explained earlier in this column", `sec::part-ii::b40`) prints its stated column (g) amount and flows into column (h), line 2, and Schedule D. Code D ("Enter it as a negative amount (in parentheses) in Form 8949, column (g). Also, report it as interest income on your tax return", `sec::part-ii::b44`; b32) and code O when `contingentPaymentDebt: true` (a contingent payment debt instrument whose gain "is ordinary income (interest income)" and whose loss is an ordinary loss up to prior OID inclusions, b12, b38) stay gaps with a nonzero amount (`lines.ts`, `ordinaryIncomeGap`) because the engine does not carry the amount to Form 1040 line 2b or to an ordinary loss. Code D with -0- (market discount included each year) prints. Example: a bond sold for $10,000 with basis $9,000 and $500 of market discount would otherwise lose $500 of income. The full rule is the Pattern change item 2.
6. **Schedule D lines 7 and 15 add a gap line as 0.** Not now: Schedule D is another form, and every gap there (an exchange rate, a code with no amount, codes D and O) already behaves this way; the gap stays visible on its own line. Example: the code D bond above leaves line 8b a gap and line 16 at $0.
7. **The amount of a sale in a foreign currency.** Not now: no broker in a scenario states the adjustment in a foreign currency. The trade fact converts proceeds and basis (`incomeInDollars.ts`) and takes `adjustmentAmount` as U.S. dollars.
8. **A digital asset's transaction ID.** Not now: the trade fact is shared with Cade's ingest tools and has no field for it. "Include the sale transaction ID number, if available" (`sec::part-ii::b15`); column (a) prints the units and the name only. Dollars: none.
9. **The last copy may print an empty Part.** Not now: the renderer prints both pages of each copy, and an empty page changes no amount. "You don't need to complete and file an entire copy of Form 8949 (Parts I and II) if you can check a single box" (`sec::part-ii::b03`).
10. **Negative amounts print with a minus sign.** Not now: the dollar format is shared by every form. The instructions say "Enter negative amounts in parentheses" (`sec::part-ii::b29`, b40); the engine prints "-35". Dollars: none.
11. **The box decision is trusted.** Not now: the box is Cade's decision from the statement. The engine does not check that a digital asset is not in box C or F (`sec::digital-assets::b02`). Dollars: none.
12. **Code E with no statement.** Done. "If you didn't receive a Form 1099-B, Form 1099-DA, or Form 1099-S (or substitute statement) for a transaction, enter in column (d) the net proceeds" (`sec::part-ii::b17`); code E is for "You received a Form 1099-B, Form 1099-DA, or Form 1099-S" (`sec::part-ii::b33`). A box I or L sale stated with code E alone prints its net proceeds in column (d) and leaves (f) and (g) blank (`lines.ts`, `netProceedsOfUnreportedSale`). A box C or F sale may have a Form 1099-S (a main home), so its code E stands as stated. Dollars: none in column (h); columns (d) and (g) move by the expense ($50 in `jonan`).

## Pattern change

1. **Print the qualified opportunity fund rows.** Before: Form 8997 gives the code Z and Y rows (and the section 1231 pairs with code O), Form 8949 does not print them, and Schedule D lines 3 and 10 take their amounts from Form 8997 (`sec::how-to-report-an-election-to-defer-tax-on::b01`, b02; `how-to-report-gain-previously-deferred-in-a::b01`). After: the copy plan builds the rows from Form 8997's rows, so Schedule D reads only Form 8949's totals; an inclusion row then needs the fund interest's own proceeds and basis, which no fact holds today.
2. **Figure column (g) with the worksheets, and send the ordinary part to its line.** Before: the engine takes the stated amount, and a code D or O amount is a gap (Should we do this now, item 5). After: the Worksheet for Basis Adjustments (code B, `sec::part-ii::b42`, b43), the Worksheet for Accrued Market Discount (code D, b43 to b45, Form 1099-B box 1f) and the contingent payment debt instrument worksheet (code O) figure the amount, and codes D and O also carry it to Form 1040 line 2b (Schedule B) or to an ordinary loss, which Forms 8960, 8615 and 8938 then read.
3. **Exception 1.** Before: Schedule D lines 1a and 8a stay blank (decision 8949-1). After: plain box A or D sales could go to lines 1a and 8a as one total, which needs a sale-level flag for "no adjustment and basis reported" on the trade fact.

## Second opinions

- **Blind fill (2026-11-29).** 14 cases filled by hand from the blank form and the instructions. Every row and total matched but three cases. Case 6 (code T, -0-): the blind fill printed 0 in the line 2 and Schedule D column (g) totals, the engine leaves them blank (Should we do this now, item 1). Case 7: the line 2 rounding (decision 8949-3). Cases 12 and 14: a sale with no statement and a selling expense; the text supports the blind fill (item 12): the engine nets a box I or L code E sale, and `jonan` states his box C sale net.
- **PolicyEngine-US 2.155.7 (commit edf32cac4b).** Not modeled: it takes short-term and long-term capital gains as inputs and has no per-sale Form 8949. Nothing to compare.
- **IRS Direct File.** Not compared: no checkout is in reach.

## Confidence by field group

| Field group                                                | Confidence                                                                                   |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Boxes A to L (one per Part page)                           | stated rule (`sec::part-i::b01`, `part-ii::b01`)                                             |
| Columns (a) to (e), (h) of each row                        | published example with numbers (column (h) examples 1 to 6)                                  |
| Column (f) codes, alphabetical, no separators              | stated rule (`sec::part-ii::b28`, b29)                                                       |
| Column (g) amount, -0- defaults                            | stated rule; examples with numbers (main home, more than one code, example 4)                |
| Code D, and code O on a contingent payment debt instrument | gap with an amount (Pattern change 2); general code O prints as stated (`sec::part-ii::b40`) |
| Line 2 totals (d), (e), (g), (h)                           | stated rule; own reading for the rounding (8949-3)                                           |
| More than 11 rows: more copies                             | stated rule (the form, Parts I and II)                                                       |
| Exception 2, summary statement                             | own reading: not used (8949-2)                                                               |
| Qualified opportunity fund rows                            | unsupported in the totals that hold them (Pattern change 1)                                  |
| Schedule D lines 1b, 2, 3, 8b, 9, 10 column (g)            | stated rule (the form, line 2; `sec::line-2::b01`)                                           |
