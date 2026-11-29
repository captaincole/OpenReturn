# Form 970 — open questions

Form 970 computes no amount. No item below changes a tax amount on this return. Sources: the form and its own instructions, `irs-970-form-2025` (Rev. November 2020). No published example with numbers exists for this form.

## Two texts conflict

1. **The form or a statement (970-1, decided).** "If you prefer, you can file an election statement that gives the same information requested on Form 970" (`purpose-of-form::b01`) against "File Form 970 (or a similar statement)" (`when-to-file::b01`). Done: the engine always files Form 970; the row is in `DECISIONS.md` and the comment is in `resolveInfo.ts`. No dollars.

## Should we do this now

2. **Schedule C Part III is not modeled.** The election changes how the business values its inventory: LIFO needs cost (line 9a), and the closing inventory on Schedule C line 41 changes. Main's Schedule C does not compute Part III: lines 33a to 42 are unsupported ("Part III (cost of goods sold) is not modeled: no fact gives inventory, purchases or the valuation method", `federal/schedule-c/bindings.ts`), and a business that sells goods leaves line 4 and lines 5 and 7 to 31 as a named gap. Not now: it needs a new family of inputs (see the proposals below). Form 970 does not change Schedule C, and the scenario `dailin` has no Schedule C for this reason. No dollars on Form 970.
3. **No link to a business.** The election fact does not name the Schedule C business it is for. Done: the fact has an owner (taxpayer or spouse), which gives the header. Not now: a business key, because Schedule C reads nothing from the election. No dollars.
4. **Line 1 date.** "for the tax year ending (enter month, day, year) ▶" (`face-part-i::b01`) has a 36-point box after the arrow and a 115-point box on the next row. Done: "December" in the first, "31, 2025" in the second. The election is for the year of this return ("with your tax return for the first tax year you intend to use the LIFO method", `when-to-file::b01`), and the engine prepares calendar-year returns only. No dollars.
5. **An election on an amended return.** "you can make the election by filing an amended return within 12 months ... write 'Filed pursuant to section 301.9100-2' at the top of Form 970" (`when-to-file::b01`). Not now: the engine prepares the original return only. No dollars.
6. **Filer and applicant.** "In general, the filer of the Form 970 is the applicant ... An individual's identifying number is his or her social security number" (`specific-instructions::b01`). Done: the name and SSN of the election's owner; the spouse's on a joint return when the business is the spouse's. The applicant line stays blank: a taxpayer's own election is never filed on behalf of another. No dollars.
7. **Line 5 when every good is covered.** The form gives no word for "none". Done: line 5 is a required answer, and the taxpayer states "None". The engine adds no default. No dollars.
8. **Line 10a No.** "If 'No' to line 10a, the applicant is not eligible to use the LIFO inventory method and does not need to file Form 970" (`face-part-ii::b02`). Done: such an election files no Form 970. A decision that files the form anyway prints it, with the No box checked. No dollars.
9. **Lines 6b and 6c.** Done: line 6b prints only after a No on 6a, and line 6c only after a Yes on 6b, as the form asks (`face-part-ii::b01`). A stated answer that the form does not ask stays blank. No dollars.
10. **Parts III, IV and V.** "complete Parts III, IV, and V, as applicable" (`how-to-use-form-970::b01`). Done: the fact states the specific goods method (Part III), the dollar-value method (Part IV), or both; at least one is needed. Part V prints only when line 16 is the IPIC method. Part V answers next to another line 16 method are a missing answer, so Cade asks again. No dollars.
11. **Line 16 wording.** Done: the engine prints the method's name ("Double-extension method", "Link-chain method", "Index method", "Inventory price index computation (IPIC) method"), or the taxpayer's own name for another method (the simplified dollar-value method, the new or used vehicle alternative LIFO method, `line-15::b01`, `line-16::b01`). No dollars.
12. **Line 19 table rules.** "Manufacturers, processors, wholesalers, jobbers, and distributors must select BLS price indexes from Table 6 ... Retailers can select ... either Table 3 ... or from Table 6" (`line-19::b01`). Not now: the engine prints the stated table and does not test the taxpayer's trade, because no fact states the trade. No dollars.
13. **One form for each election.** The instructions do not say whether two businesses share one Form 970. Done: one Form 970 for each election fact (the `copies` entry in `spec.ts`). No dollars.
14. **What fits in a box.** The instructions give no width. Done: the character counts in `lines.ts`, measured from the PDF widgets at the form's 8-point font. A word is never cut: a word that does not fit a box moves to the next box, so a long first word on line 5 or line 16 leaves the short box after the arrow empty and starts whole in the row below (line 5 "Electronics and appliances": box 1 blank, box 2 the whole text). A text longer than every box, or a word longer than the last box, is a gap with its reason (item 15). No dollars.
15. **Attached statements: the engine writes none.** The form asks for statements on lines 1 (the detailed analysis of inventories, `line-1::b01`, and goods that do not fit), 2, 3b, 4b, 5, 6b and 6c (an explanation after a No), 7b, 8b, 9b, 11, 12 and 17 ("Other"), 13, 14b, 15, 16 (a link-chain, index or other method), 19 ("Other table"), 21 and 22. These are not fields. The form prints its boxes; a text that needs a statement is a gap on its box. Not now: a statement page is a new output kind (the proposal below). No dollars.

## Pattern change

### Proposals for a discussion

- **Statement pages.** Before: a text that does not fit, and the statements lines 2, 11, 13, 15 and 22 always need, are not written. After: an attached-statement output kind (name, SSN, "Form 970, line N", the text), the same proposal as Form 8275 item 14. It changes how the engine writes output, so it waits for a person.
- **Schedule C Part III.** Before: cost of goods sold is a gap. After: facts for the inventory amounts and the valuation method, and the LIFO election linked to its business, so line 33a (Cost) and line 34 (a change in valuation in the election year) print. It adds a family of inputs, so it waits for a person.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 14 cases from the blank form and its instructions only. Every line agrees with the engine, including the cases that file no form (line 10a No; the spouse who does not own the business). The preparer's doubts (line 10a No, the filer on a joint return, lines 6b and 6c) are items 6, 8 and 9. One more doubt changes no amount: case 9 already uses LIFO for other goods (line 3a Yes) and had IRS consent through Form 3115 (line 23 Yes). The engine still files the form. Line 3a asks about "any other goods" (`face-part-i::b01`), so the election covers new goods, and the line 23 instruction says only not to attach the consent letter (`line-23::b01`).
- **PolicyEngine-US 2.154.4 (commit 8769cc75bc).** It does not model LIFO, inventories, cost of goods sold or Form 970. Its IRS variables and parameters have no such variable, so it has nothing to compare.
- **IRS Direct File.** Not compared. The repo names no checkout of it, and Direct File does not cover a business with inventory.

## The statute

Not read. No two instructions disagree on a line of this form.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header: filer name, filer SSN | stated rule (`specific-instructions::b01`); the owner's name is own reading (item 6) |
| Header: applicant | stated rule: blank for a taxpayer's own election (item 6) |
| Line 1 date boxes | stated rule (the year of the return); the split over two boxes is own reading (item 4) |
| Line 1 goods, line 5 boxes | stated answers; widths and the word rule are own reading (item 14) |
| Lines 3a, 4a, 6a, 7a, 8a, 9a, 10a, 14a, 20, 23 (Yes/No) | stated answers |
| Lines 6b, 6c | stated rule (`face-part-ii::b01`) |
| Lines 12, 17, 18, 19 (one box of a list) | stated answers |
| Line 16 boxes | stated answer; wording is own reading (item 11) |
| Line 21 | stated answer, blank when not elected (`face-part-v::b01`) |
| Parts III to V, which print | stated rule (`how-to-use-form-970::b01`); the Part V check is own reading (item 10) |

No published example with numbers exists for this form.
