# Questions: Form 8949

Doubts with no conflicting text. Block ids are of `irs-8949-inst-2025` unless named. Decisions with two texts are in `DECISIONS.md`.

## Doubts

1. **A column (g) total of 0 prints blank.** The form adds column (g) on line 2. With no adjusted row, the engine holds 0 and prints nothing: "For most transactions, you don't need to complete columns (f) and (g) and can leave them blank" (`sec::part-ii::b30`). Schedule D lines 1b, 2, 8b and 9 print a 0 blank the same way. A page whose adjusted rows net to 0 (code T with -0-) also prints a blank total. Lines 3 and 10 print a 0 that a qualified opportunity fund row gives, and stay blank with no row. Dollars: none.
2. **A code with no amount.** Codes C, M, T and W, and code B with box B, E, H or K, may hold -0- (`sec::part-ii::b31`, b35, b37, b39): with no stated amount the row prints 0. Every other code needs an amount; with none, the row's column (g) is a gap, and so are its column (h), its page totals and its Schedule D line. Dollars: none when the default is right.
3. **An amount with no code.** "If you enter an amount in column (g), enter a code in column (f)" (the form). The engine prints the amount and makes only column (f) a gap. Dollars: none.
4. **The stated amount is the net amount.** With more than one code on a row, the sale's stated `adjustmentAmount` is the net adjustment (`sec::part-ii::b29`). The engine does not split it by code. Dollars: none.
5. **The amount of a sale in a foreign currency.** The trade fact converts proceeds and basis (`incomeInDollars.ts`). The engine takes `adjustmentAmount` as U.S. dollars. It waits, or is a gap, with the sale's other amounts. Dollars: the conversion, when a broker states the adjustment in the foreign currency.
6. **A digital asset's transaction ID.** "Include the sale transaction ID number, if available" (`sec::part-ii::b15`). The trade fact has no field for it, so column (a) prints the units and the name only. Dollars: none.
7. **The last copy may print an empty Part.** With more Part I pages than Part II pages, the last copy has a blank Part II page. "You don't need to complete and file an entire copy of Form 8949 (Parts I and II) if you can check a single box" (`sec::part-ii::b03`). The renderer prints both pages of each copy. Dollars: none.
8. **Negative amounts print with a minus sign.** The instructions say "Enter negative amounts in parentheses" (`sec::part-ii::b29`, b40). The engine's dollar format prints "-35" on every form. Dollars: none.
9. **The box decision is trusted.** The engine does not check that a digital asset is not in box C or F (`sec::digital-assets::b02`). Dollars: none.
10. **Code E with no statement.** "If you didn't receive a Form 1099-B, Form 1099-DA, or Form 1099-S (or substitute statement) for a transaction, enter in column (d) the net proceeds" (`sec::part-ii::b17`); code E is for "You received a Form 1099-B, Form 1099-DA, or Form 1099-S" (`sec::part-ii::b33`). A box I or L sale has no Form 1099-B or 1099-DA (`sec::part-i::b03`, b04; `sec::part-ii::b03`), so a sale there stated with code E alone prints its net proceeds in column (d) and leaves (f) and (g) blank (`lines.ts`, `netProceedsOfUnreportedSale`). A box C or F sale may have a Form 1099-S (a main home), where code E is right, and the trade fact does not say which form it came from: its code E stands as stated. A box C or F sale with no statement should be stated net. With more than one code on a box I or L row, the stated net amount is not split (item 4). Dollars: none in column (h); column (d) and (g) move by the expense (the blind fill, cases 12 and 14: $50 and $150).
11. **Line 2 adds the rows with their cents.** The blind fill rounded each row first and added the printed rows (`sec::rounding-off-to-whole-dollars::b01`, "round all amounts"): rows of $2,500.40 and $1,000.30 give a column (d) total of $3,500, and column (h) $665. The engine keeps the cents and rounds the total once (decision 8949-3 and the engine's rule for a total of rows): $3,501 and $666. Locked scenarios with cents read the engine's way. Dollars: at most $1 or $2 a page.

## Proposals for a discussion

1. **Print the qualified opportunity fund rows.** Form 8997 gives the deferrals (code Z) and inclusions (code Y), and the section 1231 pairs (code O with Z or Y) (`sec::how-to-report-an-election-to-defer-tax-on::b01`, b02; `how-to-report-eligible-gains-from-section-1231::b01`, b02; `how-to-report-gain-previously-deferred-in-a::b01`). Form 8949 does not print them: the column (g) total of the box C, I, F or L page names them (or, with no such page, every page of the Part), and Schedule D lines 3 and 10 take their amounts from Form 8997. The proposal: build the rows from Form 8997's rows in the copy plan, so Schedule D reads only Form 8949's totals. Open point: an inclusion row also needs the fund interest's own proceeds and basis in columns (d) and (e), which no fact holds today, and a sale of the interest stated as a trade would then count twice.
2. **Figure column (g) with the worksheets.** The engine takes the stated amount. The Worksheet for Basis Adjustments (code B, `sec::part-ii::b42`, b43) needs a stated correct basis. The Worksheet for Accrued Market Discount (code D, b43 to b45) needs Form 1099-B box 1f, and its amount is also interest income. The worksheet for a contingent payment debt instrument (code O) moves its amount to interest income or an ordinary loss. Each sends an amount to another form, and Forms 8960, 8615 and 8938 read the stated amount too.
3. **Exception 1.** Schedule D lines 1a and 8a stay blank (decision 8949-1). A return with many plain box A or D sales could use them.

## Second opinions

- **Blind fill (2026-11-29).** 14 cases filled by hand from the blank form and the instructions. Every row and total matched but three cases. Case 6 (code T, -0-): the blind fill printed 0 in the line 2 and Schedule D column (g) totals, the engine leaves them blank (item 1; blank against 0 only). Case 7: the line 2 rounding (item 11; engine kept). Cases 12 and 14: a digital asset or private sale with no statement and a selling expense; the blind fill put the net proceeds in column (d), the test input used code E. The text supports the blind fill (item 10): the engine now nets a box I or L code E sale, and the made-up taxpayer `jonan` states his box C sale net.
- **PolicyEngine-US 2.155.7 (commit edf32cac4b).** Not modeled: it takes short-term and long-term capital gains as inputs (`loss_limited_net_capital_gains`, `limited_capital_loss`) and has no per-sale Form 8949, no column (f) codes and no line 2 totals. Nothing to compare.
- **IRS Direct File.** Not compared: no checkout is in reach, and its supported income list did not include capital gains or Form 8949 (not checked in its code).

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Boxes A to L (one per Part page) | stated rule (`sec::part-i::b01`, `part-ii::b01`) |
| Columns (a) to (e), (h) of each row | published example with numbers (column (h) examples 1 to 6) |
| Column (f) codes, alphabetical, no separators | stated rule (`sec::part-ii::b28`, b29) |
| Column (g) amount, -0- defaults | stated rule; examples with numbers (main home, more than one code, example 4) |
| Line 2 totals (d), (e), (g), (h) | stated rule; own reading for the rounding (8949-3) |
| More than 11 rows: more copies | stated rule (the form, Parts I and II) |
| Exception 2, summary statement | own reading: not used (8949-2) |
| Qualified opportunity fund rows | unsupported in the totals that hold them (proposal 1) |
| Schedule D lines 1b, 2, 3, 8b, 9, 10 column (g) | stated rule (the form, line 2; `sec::line-2::b01`) |
