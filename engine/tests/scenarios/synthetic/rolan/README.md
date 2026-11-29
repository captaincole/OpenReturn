# rolan (synthetic, unverified)

Rolan Quillfeather is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind his values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked
(`verification: "unverified"`).

## Who he is

- Single, a full-year California resident in Oakland.
- A W-2 as a logistics planner: $118,000 wages.
- Quillfeather Gatherings, a sole proprietorship with a DCC cannabis event
  organizer license. It sells no goods. Receipts $96,000, expenses $34,000.
  The DCC approved its equity fee waiver for the license period that began in
  2025, so he is a qualified taxpayer for the Cannabis Equity Tax Credit.
- His 2024 FTB 3821 line 6 carried $1,800 to 2025.
- A partner in Emerald Tide Collective LP, an equity licensee. The statement
  attached to its Schedule K-1 (565) passes through a $2,500 credit, and his
  2024 FTB 3821 for it carried $400.

## Documents

None. The DCC approval, the K-1 statement and the 2024 forms are his answers:
no official document holds them for the engine. The K-1's income is left out
on purpose: the engine has no California K-1, so the scenario tests the
credit alone. For the same reason FTB 4197 Part II has no row for the
partnership.

## What it covers

- FTB 3821 lines A, B, 1 to 6 on the own form, and a second form for the K-1
  (lines 2 to 6; checked in `tests/unit/state/ca/3821/form.test.ts`).
- Schedule P (540) Section A2 line 6, code 247: the tax over TMT uses part of
  the credit (decision 3821-1).
- Form 540 line 43 (name, code, amount).
- FTB 4197's CBIS row columns (c) and (d), read from FTB 3821.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch C lines 28, 31 | 34,000; 62,000 | expenses; 96,000 − 34,000 |
| 1040 line 11a | 175,620 | 118,000 + 62,000 − 4,380 (half of SE tax 8,760) |
| 540 lines 17, 18, 19 | 175,620; 5,706; 169,914 | no adjustments; standard deduction |
| 540 lines 31, 32, 35 | 12,241; 153; 12,088 | rate schedule; one exemption |
| Sch P lines 21 to 24 | 175,620; 92,749; 82,871; 5,801 | AMTI; exemption; × 7% |
| Sch P Part III line 3 | 6,287 | 12,088 − 5,801 |
| 3821 own lines 1, 3, 4 | 10,000; 1,800; 11,800 | fixed credit; 2024 line 6; sum |
| 3821 K-1 lines 2, 3, 4 | 2,500; 400; 2,900 | statement; 2024 line 6; sum |
| Sch P line 6 (a), (b), (c), (d) | 14,700; 6,287; 0; 8,413 | 11,800 + 2,900; smaller of 14,700 and 6,287; 6,287 − 6,287; 14,700 − 6,287 |
| 3821 own lines 5a, 5b, 5c, 6 | 6,287; 0; 0; 5,513 | the own form first; not a corporation; tax under $5,000,000; 11,800 − 6,287 |
| 3821 K-1 lines 5a, 6 | 0; 2,900 | nothing left; 2,900 − 0 (5,513 + 2,900 = 8,413) |
| 540 lines 43, 47, 48 | 6,287; 6,287; 5,801 | code 247; the tax stops at TMT |
| 540 lines 64, 71, 97 | 5,801; 7,400; 1,599 | W-2 box 17 less the tax |
| 4197 CBIS (b), (c), (d) | 34,000; 10,000; 6,287 | Sch C line 28; 3821 line 1; own form line 5a |
