# FTB 3514 — decisions

Each row is a rule the official texts did not settle. The code applies it
under a comment that starts with `DECISION (<date>, by the author, <id>):`.
`npm run decisions` copies the rows to `docs/rule-decisions.md`.

| # | Date | Form | Question | Text A | Text B | Decision | Dollars | Where | What the statute says (26 U.S.C.) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3514-1 | 2026-12-10 | FTB 3514 | Worksheet 3 line 1 takes the business income for California's earned income tax credit. For a licensed cannabis business subject to IRC 280E, the federal profit is larger than the profit California allows. Which one? | Worksheet 3: "Business income or (loss). Enter the amount from federal Schedule 1 (Form 1040), line 3" (`ca-3514-inst-2025::sec::worksheet-3::b01`). | R&TC 17209(a): section 280E "shall not apply" to a licensee's commercial cannabis activity (`ca-rtc-2025::sec::s17209::a`); Schedule CA line 3 column B gives the expenses back (`ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04`). | Text A: the federal Schedule 1 line 3. The form's own instructions decide how it is filled, and the worksheet names the federal line. | Yes, rarely: a store with $80,000 of federal profit and $60,000 of expenses reports $80,000, not $20,000; most such profits are above the credit's income limit either way. | `state/ca/3514/lines.ts` | Not in the library: California law. R&TC 17052(a)(1): the credit is "determined in accordance with Section 32 of the Internal Revenue Code ... as applicable for federal income tax purposes ... except as otherwise provided in this section" (`ca-rtc-2025::sec::s17052::a`), which leans to the federal amount; whether 17209 changes earned income is not stated. |
