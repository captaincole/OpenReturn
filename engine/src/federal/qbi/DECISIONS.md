# Decisions: the qualified business income deduction (Forms 8995 and 8995-A)

Each row is a rule the official texts did not settle. The code applies it
under a comment that starts with `DECISION (<date>, by the author, <id>):`.
`npm run decisions` copies the rows to `docs/rule-decisions.md`.

| # | Date | Form | Question | Text A | Text B | Decision | Dollars | Where | What the statute says (26 U.S.C.) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| qbi-1 | 2026-12-10 | Form 8995-A | Line 4 takes the W-2 wages of a business for the wage limit. A business subject to IRC 280E paid wages it may not deduct. Do they count? | Form 8995-A line 4 asks for the W-2 wages "from the trade or business" (`irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b21`); the business fact states the wages it paid (w2WagesPaid). | "W-2 wages are properly allocable to QBI if the associated wage expense is taken into account in computing QBI" (`cfr-26-2025::sec::s1.199a-2::b-4`, and the same block of the instructions); IRC 280E disallows the wages deducted on Schedule C Part II (`usc-26-2025::sec::s280e::text`). | Text B: no W-2 wages count when Part III has no cost of labor. With a cost of labor (wages in cost of goods sold, which are taken into account), the business's QBI is a gap: no fact says how much of line 37 is W-2 wages. | Yes: $150,000 of wages give line 4 $0, not $150,000; above the threshold the deduction falls from $75,000 to $0 (nalesean). | `federal/qbi/section280E.ts` | 26 U.S.C. § 199A(b)(4)(B) (`usc-26-2025::sec::s199a::b-4`): supports. W-2 wages "shall not include any amount which is not properly allocable to qualified business income". |
