# Form 5713 — open doubts

Each item names the text, the default the engine applies, and whether it changes dollars. The form computes no tax and sends no amount to another form. Taking part in a boycott reduces the foreign tax credit and other benefits, but Schedules A, B and C (Form 5713) figure that reduction (`irs-5713-inst-2025::sec::schedules-a-b-and-c::b01`). They come later.

## Two texts conflict

1. **Part II when lines 11 and 12 are No.** Decided by the author: row 5713-1 in `DECISIONS.md` and the `DECISION` comment in `tables.ts`. Part II stays blank. No dollars.

## The PDF cannot print No

2. **Each Yes/No pair on pages 2 to 4 is one checkbox field.** The field has two widgets, with the on states `/Yes` and `/No`. The fill calls `check()`, which sets the first state, so it can print only Yes (`render/fillFromCatalog.ts`, case `"boolean"`). No documented way sets the second state. A Yes answer checks the box. A No answer is a gap whose reason names the line. This covers lines 7a to 7j, 8 to 12, and the ten boxes of line 13a. For an individual, lines 7f and 7i are always No, so they are always a gap. Form 8609-A has the same limit (its `QUESTIONS.md`, item 24). No dollars.

## Own readings (no conflicting text)

3. **Line 6a reads Form 1116 line 32.** The instructions list the categories of the credit "before adjustment" (`irs-5713-inst-2025::sec::line-6a::b01`). They are lines 25 to 31 of the 2025 Form 1116, and line 32 adds them. Schedule C (Form 5713) names the same line in the 2018 numbering: "Enter the amount from line 30, Part IV, of Form 1116" (`irs-5713-schc-form-2025::sec::line-2a-1::b01`). The 2018 instructions say "All line references are to 2018 forms" (`irs-5713-inst-2025::sec::address-of-service-center::b01`). No tax dollars.
4. **Line 6a with the election and no Form 1116.** The instructions name only Form 1116 and Form 1118. With the election, the credit goes on Schedule 3 line 1 with no Form 1116 (`irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b01`). Default: line 6a is that credit, because the face asks for "the total amount ... of the following tax benefits: Foreign tax credit". No tax dollars.
5. **Line 7d.** Default: Yes when Form 1116 files or the election applies. A taxpayer who deducts foreign tax claims no credit, so line 7d is No.
6. **Lines 7a, 7b, 7g and 7h follow from the report's entities.** Lines 8 to 13 report the operations of "any foreign corporation in which you are a U.S. shareholder, any partnership in which you are a partner, or any trust of which you are treated as the owner" (`irs-5713-inst-2025::sec::lines-8-through-13::b01`, `b02`). So an entity of that kind that an operation or a request names answers its question Yes. An entity with no operation and no request answers nothing. Line 7b reads each foreign corporation's CFC answer.
7. **Line 7f is No for an individual.** Control under section 304(c) "means the ownership of stock" of a corporation (`usc-26-2025::sec::s304::c-1`). An individual has no stock, so no person controls the filer. The second line 7f question stays blank. Line 7i is No too: an individual is not a foreign sales corporation.
8. **Line 7j.** Default: Yes when a Form 8873 has an exclusion on line 52. A Form 8873 gap is a gap here.
9. **One row for one person in one country.** "Do not use separate lines for separate operations by the same person in the same country" (`irs-5713-inst-2025::sec::line-8::b01`). A row keeps the activity code and description of the first operation recorded. A person has one principal activity, so two codes for one person and one country is a recording error. No dollars.
10. **Column (2) for a partnership or a trust.** The instructions give the format for a foreign corporation only: "enter your EIN ... Then, in parentheses, enter the name and EIN, if available, of the foreign corporation" (`irs-5713-inst-2025::sec::line-8::b01`). Default: a partnership or a trust prints the same way. An individual's number is the SSN. No dollars.
11. **Line 13b columns (6) to (9).** One row is one type of request or agreement (`irs-5713-inst-2025::sec::line-13b::b01`). Default: columns (6) and (8) always print their total, 0 included. The code in column (7) or (9) prints only beside a total above 0. A row with no request and no agreement does not print. No dollars.
12. **Lines 11 and 12 follow from the line 13b rows.** A request received answers line 11 Yes. An agreement answers line 12 Yes ("An agreement to participate in or cooperate with an international boycott continues for the entire period that it is in effect", `irs-5713-inst-2025::sec::line-12::b01`). A Yes asks the filer to attach copies of the requests and the boycott clauses, and a general statement of the agreement (`irs-5713-face-2025::sec::face-part-i::b03`). The filer holds those papers; the engine attaches nothing and still prints Yes. No dollars.
13. **A joint return.** The instructions do not say whether spouses file one report or two. Default: one report for the return. The name line names both spouses, the identifying number is the taxpayer's SSN, line 1 is the joint AGI, and a row for the spouse's operation prints the spouse's SSN. A return that is not joint and names the spouse is a gap. No dollars.
14. **The tax year line.** The form has no calendar-year box. Default: "January 1", "25", "December 31", "25". The engine prepares calendar-year returns only.
15. **The signature's title** stays blank: it is for an officer or a fiduciary.
16. **The service center line** is the stated text: "e-file", or the address (`irs-5713-inst-2025::sec::address-of-service-center::b01`). No fact says how the return is filed, so the report fact holds it.
17. **The boycotting countries are not checked.** The list in the instructions is dated May 4, 2018, and "The list is updated quarterly" (`irs-5713-inst-2025::sec::form-8873-extraterritorial-income::b01`). The table of each operation (line 8, 9 or 10) is the taxpayer's answer. The engine holds no list.
18. **Lines 6b and 6c** are stated amounts, rounded to the nearest dollar. Line 6c takes the share of a shareholder that is not a C corporation (`irs-5713-inst-2025::sec::line-6c::b01`); the 16/17 rule is for a C corporation.
19. **Line 6e.** Form 8873 figures line 49 only with a reduction on line 50. A Form 8873 with no line 49 makes line 6e a gap. In 2025 almost every Form 8873 is a gap already, because the exclusion was repealed for transactions after 2004.
20. **Which year an entity's operations cover.** "Report the boycott activities for the tax year of the foreign corporation, partnership, or trust that ends with or within your tax year" (`irs-5713-inst-2025::sec::lines-8-through-13::b02`). Cade applies this when he records an item. The engine does not check dates.
21. **Who files.** The fact files the form when it lists an operation or a request. The exceptions (a U.S. approved boycott, an unsolicited invitation to bid that is not accepted, a partner whose partnership files and did not take part; `irs-5713-inst-2025::sec::exceptions-from-filing::b02`, `b03`) are Cade's questions before he records an item.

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
| Lines 11, 12, 13a | Own reading (from the line 13b rows) |
| Line 13b table | Stated rule; own reading (0 and the codes) |
| More-space boxes | Unsupported when a table overflows: the engine writes no attached sheet |

No published example with numbers exists for this form. The instructions' only example is about which tax years a controlled group of corporations reports (`irs-5713-inst-2025::sec::lines-8-through-13::b04`); it does not apply to an individual.

## Blind fill check

A preparer filled 15 cases by hand from the blank form and the instructions only (2026-11-29). Every amount, row count and line 13b total matched the engine. The only difference: in 12 cases with lines 11 and 12 both No, the preparer checked No in the ten line 13a boxes, and the engine leaves them blank. That is the conflict of item 1 (row 5713-1), and a No box cannot print anyway (item 2). No dollars.

## Second opinions

- **PolicyEngine-US 2.155.1** (commit c44636b2b7). It does not model Form 5713, section 999 or the boycott reduction of section 908: its IRS variables and parameters hold no "boycott", "5713" or "999(". Its `foreign_tax_credit` is the smaller of the potential credit and the limit, with no boycott reduction. So it has no constant or formula to compare, and it agrees that this form sends no amount.
- **IRS Direct File** was not compared: no checkout is in reach, and it does not take returns with this form.

## Proposals for a discussion

- **A catalog row for each widget state of a checkbox field** (item 2). A row could name its widget's on state (`/No`), and the renderer could set that state. Then every No on pages 2 to 4 prints, and the gaps of item 2 go away. It changes how the catalog and the renderer work, so it waits for a person. Form 8609-A proposes the same.
- **Attached sheets for a table that overflows.** Lines 8, 9, 10 and 13b allow "additional sheets using the exact format". The engine writes no attached sheet, so a table with more rows makes its more-space box a gap.
- **Form 1116 line 34 while Schedule C is missing.** Form 1116 line 34 is the boycott reduction (`irs-1116-inst-2025::sec::line-12-2::b05`). It is blank today, with the comment "no fact holds Form 5713". The report fact now exists. Until Schedule C (Form 5713) has rules, a return with an agreement (line 12 Yes) and a foreign tax credit claims the full credit. Proposal: make Form 1116 line 34 a named gap when line 12 is Yes. That changes Form 1116, so it waits for the Schedule C work. Changes dollars for such a return.
