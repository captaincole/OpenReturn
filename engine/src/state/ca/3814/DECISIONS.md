# FTB 3814 decisions

`npm run decisions` copies these rows to `docs/rule-decisions.md`.

| # | Date | Form | Question | Text A | Text B | Decision | Dollars | Where | What the statute says (26 U.S.C.) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3814-1 | 2026-12-10 | FTB 3814 | FTB 3814 line 7 is the credit carried to later years. When line 4 holds 2018 credit, whose seven years end with 2025, does line 7 keep the unused part of it? | The form, line 7: "Credit carryover available for future years. Add lines 6a, 6b, and 6c, subtract the result from line 5" (`ca-3814-face-2025::sec::face-part-ii::b01`). | F Carryover: "the unused credit may be carried over to reduce the tax in the following seven years or until exhausted, whichever occurs first" (`ca-3814-inst-2025::sec::f-carryover::b01`; R&TC 17053.88.5(f), `ca-rtc-2025::sec::s17053.88.5::f`). | Text A, the form's arithmetic, as FTB 3540 column (g) (3540-1) and FTB 3531 line 9 (`3531/QUESTIONS.md` item 7): line 7 keeps the unused 2018 credit, and next year's carryover fact leaves it out. | None in 2025 tax. A $2,000 carryover of 2018 credit with $1,200 used leaves $800 on line 7, not $0. | `state/ca/3814/lines.ts` | Not in the library: California law. |
