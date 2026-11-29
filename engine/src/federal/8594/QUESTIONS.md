# Form 8594 — open doubts

Each item names the text, the default the engine applies, and whether it changes dollars.

## Two texts conflict

1. **The allocation column is computed, not stated.** Decided by the author: `docs/rule-decisions.md` row 8594-1 and the `DECISION` comment in `lines.ts`. Changes dollars only when an agreement departs from the residual method.

## Should we do this now

2. **Class VII's fair market value when nobody states one.** Done: the default below. Line 4 asks for "the total fair market value of Class VI and Class VII combined" (`irs-8594-inst-2025::sec::line-4::b01`). Goodwill seldom has a stated value; the residual method gives it what is left (`::when-to-file::b08`, step 3). Default: a stated Class VII value when the fact has one, else the Class VII allocation. The blind fill read it the other way: with no stated value, the row holds Class VI's value only, or is blank when Class VI is empty (blind cases 1, 2, 8, 14; for example case 2, a $300,000 price with a $10,000 customer list and $25,000 of goodwill: engine row 35,000 and total 300,000, blind row 10,000 and total 275,000). The regulations list "T's assets other than goodwill and going concern value, and their fair market values" and give goodwill only its allocation (`cfr-26-2025::sec::s1.338-7::e-ex1`), so neither reading is stated. Changes the printed value column and its total; no other line and no tax.

3. **The price is below Class I.** Not now: only a price below the cash bought reaches it, which an arm's-length price that includes the liabilities assumed does not. Step 1 reduces the consideration by the Class I assets (`::when-to-file::b08`). No instruction covers a remainder below zero. The regulation does, for a deemed purchase under section 338: "If the amount of Class I assets exceeds AGUB, new target will immediately realize ordinary income in an amount equal to such excess" (`cfr-26-2025::sec::s1.338-6::b-1`). The instructions say to use section 1.338-6 "substituting consideration for ADSP and AGUB" (`::when-to-file::b07`), so the purchaser would allocate all of Class I and report the excess as ordinary income; the form's Total row would then exceed line 3. The blind fill instead capped Class I at the price (blind case 7: price $3,000, cash $5,000; Class I 3,000). Default: Part II is unsupported.

4. **Line 3 on a supplemental statement.** Done: the default below. "For a Supplemental Statement, complete Parts I and III" (`::specific-instructions::b01`), and line 3 is "the total consideration transferred for the assets" (`::line-3::b01`). No text says whether that is the original or the redetermined amount. Default: the redetermined total (line 8 total, third column). No dollars.

5. **The increase or (decrease) column prints a decrease in parentheses**, as its heading does. Done. The total row has no box for the column. No dollars.

6. **Line 9 rows.** Done: the reason is split between words into rows of at most 90 characters; more than 18 rows makes row 18 unsupported (the form: "Attach additional sheets"). No dollars.

7. **The purchaser's Classes I to III change no 2025 line.** Done: nothing to bind. They set the basis of cash, securities and receivables, which matters when they are sold or collected. The engine reads no later sale of them. No dollars in 2025.

8. **Section 197 amortization of Classes VI and VII.** Done for the common case; not now for the two exceptions, which need facts no business answer holds. The engine amortizes them on Form 4562 line 42 over 180 months from the month of the purchase. The text starts "with the later of (a) the month the intangibles were acquired, or (b) the month the trade or business ... begins" (`irs-4562-inst-2025::sec::line-42::b07`). Default: the month of the purchase, because the purchaser buys a going business. A business that begins in a later month would amortize fewer 2025 months. Not modeled: the anti-churning rules for goodwill a related party held before August 10, 1993. Dollars: yes in those two cases.

9. **Who files.** Done: the exceptions (a like-kind exchange of the whole group, a transfer of a partnership interest; `::who-must-file::b01`) and the trade-or-business test (`::when-to-file::b01`) are Cade's questions before he records the fact. The engine files one form for each fact. No dollars.

10. **A decrease larger than Classes II to VII hold.** Not now: only a decrease larger than everything allocated outside the cash reaches it, and the text does not settle it. A decrease comes off Class VII, then VI to II, and "You cannot decrease the amount allocated to an asset below zero" (`::when-to-file::b10`); Class I is not in the order. No text says where the rest goes. Section 1.338-7(b) reallocates the redetermined amount under 1.338-6 (`cfr-26-2025::sec::s1.338-7::b`), which leads back to item 3. The blind fill took the rest off Class I (blind case 11: a $2,501 decrease against $2,500 in Classes II and VII; Class I 1,000 to 999). Default: Part III is unsupported (`DECREASE_BELOW_ZERO` in `lines.ts`).

## Pattern change

11. **Line 6 Yes needs an attached statement.** Before: the engine fills only the form's own boxes, so line 6 Yes is unsupported and the return shows the gap (`irs-8594-face-2025::sec::face-part-ii::b01`; `::line-6::b01`). After: an attached-statement mechanism would print the type of agreement and its maximum consideration, and the Yes box would be checked. No dollars on Form 8594; a covenant not to compete is a Class VI asset and is in line 4.

12. **The seller's allocation on Form 4797, Form 8949 or Schedule C.** Before: a seller's Form 8594 makes Form 4797's summary lines a named gap (`federal/4797/resolveInfo.ts`), because the engine has class totals only. After: see "Proposals for a discussion", the seller.

13. **The purchaser's Classes IV and V as asset basis.** Before: the business's Schedule C line 13 and Form 4562 line 22 are a named gap. After: see "Proposals for a discussion", the purchaser's Classes IV and V.

## Second opinions

- Blind fill (2026-11-28, 14 cases from the blank form and the instructions): line 3, every allocation column and every Part III column agree where both filled them. The differences are items 2, 3 and 10 above; the text settles none of them, so the engine keeps its defaults.
- PolicyEngine-US 2.154.4 (commit 8769cc7): no Form 8594, no section 1060 allocation and no sale of a business. Nothing to compare.
- IRS Direct File (commit e365f9f): no Form 8594, Schedule C, Form 4797 or Form 4562. Nothing to compare.

## Field groups and confidence

| Group                                | Fields                                      | Confidence                                                                |
| ------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------- |
| Header, Part I lines 1 and 2         | name, TIN, the two boxes, other party, date | stated rule                                                               |
| Line 3, line 4 allocation and totals | 14                                          | published example with numbers (Pub 544 SKB, Pub 537 machine shop)        |
| Line 4 fair market value column      | 7                                           | stated rule; Class VII own reading (item 2)                               |
| Lines 5 and 6                        | 6 boxes                                     | stated rule; line 6 Yes unsupported (item 11)                             |
| Line 7, line 8                       | 21                                          | stated rule (reallocation order); line 3 on Part III own reading (item 4) |
| Line 9                               | 18 rows                                     | own reading of the row split (item 6)                                     |

## Proposals for a discussion

The allocation sets each asset's basis or amount realized, and the engine has class totals only. Two changes would carry it to the other forms with one input:

- **The seller:** a Form 4797 sale fact (or a capital asset sale) names the Form 8594 fact and its class, and states the asset's fair market value. Its gross sales price is then the class allocation split by fair market value ("Within each class, allocate the remaining consideration to the class assets in proportion to their fair market values", `::when-to-file::b08`), like the 1099-S split the 4797 already does. Today a seller's Form 8594 makes Form 4797's summary lines a named gap (`federal/4797/resolveInfo.ts`).
- **The purchaser's Classes IV and V:** each 2025 asset of the business (Form 4562) and the inventory bought (Schedule C Part III) names the Form 8594 fact and states its fair market value; its cost is the class allocation split the same way. Today the business's line 13 is a named gap.
- **Attached statements:** line 6 Yes (item 11) and line 9 past 18 rows (item 6) each need a sheet the engine does not write.

Both changes to the allocation change the input of another form, so they wait for a person.
