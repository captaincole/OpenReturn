# Form 8594 — open doubts

Each item names the text, the default the engine applies, and whether it changes dollars.

1. **The allocation column is computed, not stated.** Decided by the author: `docs/rule-decisions.md` row A184 and the `DECISION` comment in `lines.ts`. Changes dollars only when an agreement departs from the residual method.

2. **Class VII's fair market value when nobody states one.** Line 4 asks for "the total fair market value of Class VI and Class VII combined" (`irs-8594-inst-2025::sec::line-4::b01`). Goodwill seldom has a stated value; the residual method gives it what is left (`::when-to-file::b08`, step 3). Default: a stated Class VII value when the fact has one, else the Class VII allocation. No dollars: the value column feeds no other line.

3. **The price is below Class I.** Step 1 reduces the consideration by the Class I assets (`::when-to-file::b08`). No text covers a remainder below zero. Default: Part II is unsupported. No dollars on a supported return.

4. **Line 3 on a supplemental statement.** "For a Supplemental Statement, complete Parts I and III" (`::specific-instructions::b01`), and line 3 is "the total consideration transferred for the assets" (`::line-3::b01`). No text says whether that is the original or the redetermined amount. Default: the redetermined total (line 8 total, third column). No dollars.

5. **The increase or (decrease) column prints a decrease in parentheses**, as its heading does. The total row has no box for the column. No dollars.

6. **Line 6 Yes.** The face asks for an attached statement of the agreement's type and its maximum consideration (`irs-8594-face-2025::sec::face-part-ii::b01`; `::line-6::b01`). The engine writes no attached statements. Default: the Yes box is unsupported. No dollars on Form 8594; a covenant not to compete is a Class VI asset and is in line 4.

7. **Line 9 rows.** The reason is split between words into rows of at most 90 characters; more than 18 rows makes row 18 unsupported (the form: "Attach additional sheets"). No dollars.

8. **The purchaser's Classes I to III change no 2025 line.** They set the basis of cash, securities and receivables, which matters when they are sold or collected. The engine reads no later sale of them. No dollars in 2025.

9. **Section 197 amortization of Classes VI and VII.** The engine amortizes them on Form 4562 line 42 over 180 months from the month of the purchase. The text starts "with the later of (a) the month the intangibles were acquired, or (b) the month the trade or business ... begins" (`irs-4562-inst-2025::sec::line-42::b07`). Default: the month of the purchase, because the purchaser buys a going business. A business that begins in a later month would amortize fewer 2025 months. Not modeled: the anti-churning rules for goodwill a related party held before August 10, 1993. Dollars: yes in those two cases.

10. **Who files.** The exceptions (a like-kind exchange of the whole group, a transfer of a partnership interest; `::who-must-file::b01`) and the trade-or-business test (`::when-to-file::b01`) are Cade's questions before he records the fact. The engine files one form for each fact. No dollars.

## Field groups and confidence

| Group | Fields | Confidence |
| --- | --- | --- |
| Header, Part I lines 1 and 2 | name, TIN, the two boxes, other party, date | stated rule |
| Line 3, line 4 allocation and totals | 14 | published example with numbers (Pub 544 SKB, Pub 537 machine shop) |
| Line 4 fair market value column | 7 | stated rule; Class VII own reading (item 2) |
| Lines 5 and 6 | 6 boxes | stated rule; line 6 Yes unsupported (item 6) |
| Line 7, line 8 | 21 | stated rule (reallocation order); line 3 on Part III own reading (item 4) |
| Line 9 | 18 rows | own reading of the row split (item 7) |

## Proposals for a discussion

The allocation sets each asset's basis or amount realized, and the engine has class totals only. Two changes would carry it to the other forms with one input:

- **The seller:** a Form 4797 sale fact (or a capital asset sale) names the Form 8594 fact and its class, and states the asset's fair market value. Its gross sales price is then the class allocation split by fair market value ("Within each class, allocate the remaining consideration to the class assets in proportion to their fair market values", `::when-to-file::b08`), like the 1099-S split the 4797 already does. Today a seller's Form 8594 makes Form 4797's summary lines a named gap (`federal/4797/resolveInfo.ts`).
- **The purchaser's Classes IV and V:** each 2025 asset of the business (Form 4562) and the inventory bought (Schedule C Part III) names the Form 8594 fact and states its fair market value; its cost is the class allocation split the same way. Today the business's line 13 is a named gap.

Both change the input of another form, so they wait for a person.
