# Form 5713 — open doubts

Each item names the text, the default the engine applies, and whether it changes dollars. Form 5713 computes no tax and sends no amount to another form. Taking part in a boycott reduces the foreign tax credit and other benefits, but Schedules A, B and C (Form 5713) figure that reduction (`irs-5713-inst-2025::sec::schedules-a-b-and-c::b01`). They come later. Until they have rules, a boycott agreement makes the claimed foreign tax credit a named gap (item 3).

## Two texts conflict

1. **Line 13a when lines 11 and 12 are No.** Decided by the author: row 5713-1 in `DECISIONS.md` and the `DECISION` comment in `tables.ts`. The instruction "If no requests were received and no agreements were entered into or in effect, enter 'No'" (`irs-5713-inst-2025::sec::part-ii::b01`) wins over the note that Part II is due after a Yes (`irs-5713-face-2025::sec::face-part-i::b03`). Each line 13a box is No, which the PDF cannot print (item 2). No dollars.

## Should we do this now

2. **Each Yes/No pair on pages 2 to 4 is one checkbox field.** Not now: it changes the fill (Pattern change, below). The field has two widgets, with the on states `/Yes` and `/No`. The fill calls `check()`, which sets the first state, so it can print only Yes (`render/fillFromCatalog.ts`, case `"boolean"`). No documented way sets the second state. A Yes answer checks the box. A No answer is a gap whose reason names the line. This covers lines 7a to 7j, 8 to 12, and the ten boxes of line 13a. For an individual, lines 7f and 7i are always No, so they are always a gap. Form 8609-A has the same limit (its `QUESTIONS.md`, item 24). No dollars.
3. **The foreign tax credit after a boycott agreement.** Done. "If you agree to participate in, or cooperate with, an international boycott ... you must reduce either the total taxes available for credit or the credit otherwise allowable" (`irs-1116-inst-2025::sec::line-12-2::b04`), by the international boycott factor of Schedule A (Form 5713) on Form 1116 line 34 (`b05`). A report with an agreement (line 12 Yes) reduces the claimed credit through Schedules A or B and C (Form 5713). While their answers wait, the credit is a named gap: Form 1116 lines 34 and 35, and Schedule 3 line 1 (with or without Form 1116), so the credit forms and Form 6251 that read it are gaps too. Form 5713 line 6a prints the credit before the reduction (Form 1116 line 32 with neither line 12's attributable taxes nor line 34). A return with requests and no agreement keeps its credit. Changes dollars: the reduction.
4. **The subpart F inclusion and the IC-DISC after an agreement (lines 6b and 6c).** Not now. Schedule C (Form 5713) line 3 sends the controlled foreign corporation's boycott income "on line 22 of Worksheet A in the Form 5471 instructions" (`irs-5713-schc-form-2025::sec::face-page-1::b02`), which is Form 5471's work. Line 4 is income "the IC-DISC will include ... on line 10, Part I, Schedule J, Form 1120-IC-DISC" (`face-page-1::b03`): the entity's own return, which the engine never computes; the shareholder receives it from the IC-DISC. Both wait for Schedule C and Form 5471. The engine names no gap for them today, so a return with an agreement and a controlled foreign corporation can still miss that income. Changes dollars.
5. **Line 6a reads Form 1116 line 32.** Done. The instructions list the categories of the credit "before adjustment" (`irs-5713-inst-2025::sec::line-6a::b01`). They are lines 25 to 31 of the 2025 Form 1116, and line 32 adds them. Schedule C (Form 5713) names the same line in the 2018 numbering: "Enter the amount from line 30, Part IV, of Form 1116" (`irs-5713-schc-form-2025::sec::line-2a-1::b01`). The 2018 instructions say "All line references are to 2018 forms" (`irs-5713-inst-2025::sec::address-of-service-center::b01`). No tax dollars.
6. **Line 6a with the election and no Form 1116.** Done. The instructions name only Form 1116 and Form 1118. With the election, the credit goes on Schedule 3 line 1 with no Form 1116 (`irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b01`). Default: line 6a is that credit before the boycott reduction (`creditBeforeBoycott` in `federal/1116/credit.ts`), because the face asks for "the total amount (before reduction for boycott participation or cooperation) of the following tax benefits: Foreign tax credit". No tax dollars.
7. **Line 7d.** Done. Default: Yes when Form 1116 files or the election applies. A taxpayer who deducts foreign tax claims no credit, so line 7d is No.
8. **Lines 7a, 7b, 7g and 7h follow from the report's entities.** Done. Lines 8 to 13 report the operations of "any foreign corporation in which you are a U.S. shareholder, any partnership in which you are a partner, or any trust of which you are treated as the owner" (`irs-5713-inst-2025::sec::lines-8-through-13::b01`, `b02`). So an entity of that kind that an operation or a request names answers its question Yes. An entity with no operation and no request answers nothing. Line 7b reads each foreign corporation's CFC answer.
9. **Line 7f is No for an individual.** Done. Control under section 304(c) "means the ownership of stock" of a corporation (`usc-26-2025::sec::s304::c-1`). An individual has no stock, so no person controls the filer. The second line 7f question stays blank. Line 7i is No too: an individual is not a foreign sales corporation.
10. **Line 7j.** Done. Default: Yes when a Form 8873 has an exclusion on line 52. A Form 8873 gap is a gap here.
11. **One row for one person in one country.** Done. "Do not use separate lines for separate operations by the same person in the same country" (`irs-5713-inst-2025::sec::line-8::b01`). A row keeps the activity code and description of the first operation recorded. A person has one principal activity, so two codes for one person and one country is a recording error. No dollars.
12. **Column (2) for a partnership or a trust.** Done. The instructions give the format for a foreign corporation only: "enter your EIN ... Then, in parentheses, enter the name and EIN, if available, of the foreign corporation" (`irs-5713-inst-2025::sec::line-8::b01`). Default: a partnership or a trust prints the same way. An individual's number is the SSN. No dollars.
13. **Line 13b columns (6) to (9).** Done. One row is one type of request or agreement (`irs-5713-inst-2025::sec::line-13b::b01`). Default: columns (6) and (8) always print their total, 0 included. The code in column (7) or (9) prints only beside a total above 0. A row with no request and no agreement does not print. No dollars.
14. **Lines 11 and 12 follow from the line 13b rows.** Done. A request received answers line 11 Yes. An agreement answers line 12 Yes ("An agreement to participate in or cooperate with an international boycott continues for the entire period that it is in effect", `irs-5713-inst-2025::sec::line-12::b01`). A Yes asks the filer to attach copies of the requests and the boycott clauses, and a general statement of the agreement (`irs-5713-face-2025::sec::face-part-i::b03`). The filer holds those papers; the engine attaches nothing and still prints Yes. No dollars.
15. **A joint return.** Done. The instructions do not say whether spouses file one report or two. Default: one report for the return. The name line names both spouses, the identifying number is the taxpayer's SSN, line 1 is the joint AGI, and a row for the spouse's operation prints the spouse's SSN. A return that is not joint and names the spouse is a gap. No dollars.
16. **The tax year line.** Done. The form has no calendar-year box. Default: "January 1", "25", "December 31", "25". The engine prepares calendar-year returns only.
17. **The signature's title** stays blank: it is for an officer or a fiduciary. Done.
18. **The service center line** is the stated text: "e-file", or the address (`irs-5713-inst-2025::sec::address-of-service-center::b01`). Done. No fact says how the return is filed, so the report fact holds it.
19. **The boycotting countries are not checked.** Not now: the list changes each quarter, and the engine holds no dated copy. The list in the instructions is dated May 4, 2018, and "The list is updated quarterly" (`irs-5713-inst-2025::sec::form-8873-extraterritorial-income::b01`). The table of each operation (line 8, 9 or 10) is the taxpayer's answer.
20. **Lines 6b and 6c** are stated amounts, rounded to the nearest dollar. Done. Line 6c takes the share of a shareholder that is not a C corporation (`irs-5713-inst-2025::sec::line-6c::b01`); the 16/17 rule is for a C corporation.
21. **Line 6e.** Done. Form 8873 figures line 49 only with a reduction on line 50. A Form 8873 with no line 49 makes line 6e a gap. In 2025 almost every Form 8873 is a gap already, because the exclusion was repealed for transactions after 2004.
22. **Which year an entity's operations cover.** Not now: the fact holds no dates to check. "Report the boycott activities for the tax year of the foreign corporation, partnership, or trust that ends with or within your tax year" (`irs-5713-inst-2025::sec::lines-8-through-13::b02`). Cade applies this when he records an item.
23. **Who files.** Done. The fact files the form when it lists an operation or a request. The exceptions (a U.S. approved boycott, an unsolicited invitation to bid that is not accepted, a partner whose partnership files and did not take part; `irs-5713-inst-2025::sec::exceptions-from-filing::b02`, `b03`) are Cade's questions before he records an item.
24. **More rows than a table prints.** Not now: it needs attached sheets (Pattern change, below). Lines 8, 9, 10 and 13b say "attach additional sheets using the exact format and check this box". That is a statement, not a second Form 5713, so the copies mechanism does not fit. A table with more rows prints its first rows and makes its more-space box a named gap.

## Pattern change: proposals for a discussion

- **A catalog row for each widget state of a checkbox field** (item 2). Before: the fill checks only a field's first state, so every No on pages 2 to 4 is a gap. After: a catalog row names its widget's on state (`/No`), the renderer sets that state, and the No answers print. Form 8609-A proposes the same.
- **Attached sheets for a table that overflows** (item 24). Before: a table with more rows than it prints is a gap on its more-space box. After: the engine writes an attached sheet in the table's format and checks the box.
- **The boycott effects on other forms** (items 3 and 4). Before: an agreement makes the foreign tax credit a gap, and the subpart F inclusion has no gap. After: Schedules A, B and C (Form 5713) read the report's operations by id, Schedule C line 2 fills Form 1116 line 34 or the election's reduction, and line 3 reaches Form 5471's Worksheet A.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header, filer type, line 1 | Stated rule |
| Lines 2 to 5, line 6d, the title (not an individual's lines) | Stated rule: blank |
| Line 6a | Stated rule (Form 1116); own reading (the election) |
| Lines 6b, 6c | Stated rule, stated amounts |
| Line 6e, line 7j | Own reading |
| Lines 7a to 7j, Yes | Own reading (from the entities), stated answers (7c, 7e) |
| Lines 7a to 7j, 8 to 12 and 13a, No | Unsupported: the PDF has no reachable No box |
| Lines 8, 9, 10 tables | Stated rule (row grouping); own reading (column (2) for a partnership or trust) |
| Lines 11, 12, 13a | Own reading (from the line 13b rows); stated rule (13a No, decision 5713-1) |
| Line 13b table | Stated rule; own reading (0 and the codes) |
| More-space boxes | Unsupported when a table overflows: the engine writes no attached sheet |

No published example with numbers exists for this form. The instructions' only example is about which tax years a controlled group of corporations reports (`irs-5713-inst-2025::sec::lines-8-through-13::b04`); it does not apply to an individual.

## Blind fill check

A preparer filled 15 cases by hand from the blank form and the instructions only (2026-11-29). Every amount, row count and line 13b total matched the engine. In 12 cases with lines 11 and 12 both No, the preparer checked No in the ten line 13a boxes; the engine now answers No too (decision 5713-1), and the No box cannot print (item 2). No dollars.

## Second opinions

- **PolicyEngine-US 2.155.1** (commit c44636b2b7). It does not model Form 5713, section 999 or the boycott reduction of section 908: its IRS variables and parameters hold no "boycott", "5713" or "999(". Its `foreign_tax_credit` is the smaller of the potential credit and the limit, with no boycott reduction. So it has no constant or formula to compare, and it agrees that this form sends no amount.
- **IRS Direct File** was not compared: no checkout is in reach, and it does not take returns with this form.
