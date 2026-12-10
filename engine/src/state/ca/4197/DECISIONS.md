# FTB 4197 — decisions

Each row is a rule the official texts did not settle. The code applies it
under a comment that starts with `DECISION (<date>, by the author, <id>):`.
`npm run decisions` copies the rows to `docs/rule-decisions.md`. Decisions A157
and A158 are in `docs/rule-decisions.md`.

| # | Date | Form | Question | Text A | Text B | Decision | Dollars | Where | What the statute says (26 U.S.C.) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4197-1 | 2026-12-10 | FTB 4197 | Column (b) of the cannabis row reports the deductions the business claimed. For a business subject to IRC 280E, the federal Schedule C claims none. Does column (b) report 0, or the deductions California allows? | Column (b): "Enter in column (b) the total deductions claimed this year for the trade or business activity listed in column (a) ... using California amounts" (`ca-4197-inst-2025::sec::column-a::b02`). | The federal Schedule C claims no expense of such a business (IRC 280E, `usc-26-2025::sec::s280e::text`; decision schedule-c-2), so its lines 28 and 30 are blank. | The deductions California allows: Schedule C lines 28 and 30 as figured without IRC 280E, with the same California differences as before. California allows a licensee the expenses (R&TC 17209, `ca-rtc-2025::sec::s17209::a`), and an FTB 4197 activity is licensed. | Yes, on this form only: $310,000 of expenses print $310,000, not 0 (nalesean). | `state/ca/4197/cannabisActivities.ts` | Not in the library: California law. R&TC 17209(a) (`ca-rtc-2025::sec::s17209::a`) makes section 280E not apply to a licensee. |
