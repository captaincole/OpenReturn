# FTB 3523 — decisions

Each row is a rule the official texts did not settle. The code applies it
under a comment that starts with `DECISION (<date>, by the author, <id>):`.
`npm run decisions` copies the rows to `docs/rule-decisions.md`.

| # | Date | Form | Question | Text A | Text B | Decision | Dollars | Where | What the statute says (26 U.S.C.) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3523-1 | 2026-12-11 | FTB 3523, Schedule CA (540) | Spouses or RDPs who file separate California returns may divide the research credit equally. The form has no line for the division: which lines take this return's part? | The instructions: "A taxpayer and spouse/RDP may claim only one credit. If separate tax returns are filed, the credit may be taken by either or divided equally between them" (`ca-3523-inst-2025::sec::c-limitations::b01`; R&TC 17039(e)(3), `ca-rtc-2025::sec::s17039::e`). | The form: line 33 "add line 17a or line 31a to line 32" (`ca-3523-face-2025::sec::face-part-i::b04`); line 37 is last year's carryover (`::line-42-credit-carryover::b01`). | A stated answer says whether this return takes all of the year's credit, half or none. Line 33 takes that part of lines 17a or 31a and 32; lines 1 to 31 keep the whole figures; line 37 is not divided. The deduction the credit lowers (Schedule CA (540) line 3) takes the same part. | A $15,225 credit divided equally: line 33 $7,613 on this return, and Schedule CA line 3 column C $7,613, not $15,225. | `state/ca/3523/separateReturn.ts` | Not in the library: California law. |
