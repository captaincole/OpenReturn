# jisao (synthetic, unverified)

Jisao Merrow is a made-up taxpayer. No filed return, benchmark case or IRS
test package stands behind her values. A person checked each Schedule CA
(540) line below by hand against the form and its instructions, then locked
the engine's output.

## Who she is

- Single, full-year California resident (Oakland).
- One W-2: $168,000 of wages. Box 12 code W: $1,500 of employer HSA money.
- Interest: $1,250 from a credit union, $1,800 of Treasury interest (1099-INT
  box 3), $900 of tax-exempt municipal interest (box 8). $600 of the $900 is
  from Oregon bonds.
- $12,000 of alimony under a June 2020 agreement: not federal income,
  California income.
- Gambling: a $1,500 California State Lottery prize (W-2G) and $500 in Reno.
  Losses of $800, of which $300 are lottery tickets.
- An HSA paid $2,400 of medical bills. She paid $14,000 more herself.
- She itemizes: $16,200 of mortgage interest, $8,400 of property tax, $350 of
  Japanese income tax (Schedule A line 6), $3,500 of gifts and a $1,000
  federal carryover.
- Her California answers: Oregon bond interest $600; lottery prize $1,500;
  foreign property tax $1,100; a California carryover $400 larger than the
  federal one; lottery losses $300; Form 2106 with California amounts $2,600;
  tax preparation fees $450; investment fees $1,200; PG&E loan interest $380.

## Documents

None. The W-2, the 1099-INTs, the W-2G, the 1099-SA and the Form 1098 have no
PDF: they are document types the product already reads.

## What it covers

Schedule CA (540) lines that had no rule before: 2a column A, 2b columns B
and C, Section B line 2a column C with line 2b's date, 8b column B, Part II
line 4 column C, line 6 columns B and C, line 13 and 14 column C, line 16
column B, lines 19, 20 and 27. The unit tests in
`tests/unit/state/ca/schedule-ca/` cover the other stated lines, alimony paid
and the lines blank by rule.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1a col C | 1,500 | W-2 box 12 code W |
| 2a | 900 | 1099-INT box 8 |
| 2b col A | 3,050 | 1,250 + 1,800 |
| 2b col B | 1,800 | 1099-INT box 3 |
| 2b col C | 600 | Oregon bonds (stated) |
| B2a col C, 2b | 12,000, 06/2020 | agreement after 2018 |
| 8b col A, col B | 2,000, 1,500 | 1,500 + 500; the lottery prize |
| 10 col A, B, C | 173,050, 3,300, 14,100 | 168,000 + 3,050 + 2,000; 1,800 + 1,500; 1,500 + 600 + 12,000 |
| II 4 col A, col C | 1,021, 2,400 | 14,000 − 12,979; (14,000 + 2,400 − 12,979) − 1,021 |
| II 6 col A, B, C | 350, 350, 1,100 | stated |
| II 7 col B, col C | 14,166, 1,100 | 13,816 + 350; line 6 |
| II 13, 14 col C | 400, 400 | stated carryover difference |
| II 16 col A, col B | 800, 300 | gambling losses; lottery tickets |
| II 17 A, B, C | 45,087, 14,466, 3,900 | 1,021 + 22,566 + 16,200 + 4,500 + 800; 14,166 + 300; 2,400 + 1,100 + 400 |
| II 18 | 34,521 | 45,087 − 14,466 + 3,900 |
| II 19, 20, 21, 22 | 2,600, 450, 1,200, 4,250 | stated |
| II 24, 25 | 3,461, 789 | 2% of 173,050; 4,250 − 3,461 |
| II 26, 27, 28 | 35,310, 380, 35,690 | 34,521 + 789; stated; 35,310 + 380 |
| II 29, 30 | 35,690 | AGI under $252,203; more than $5,706 |
| Sched. P 3, 14, 21, 24 | 9,500, 11,310, 159,470, 4,670 | 8,400 + 1,100 (decision schedule-ca-2); 1,021 + 9,500 + 789; 11,310 + 148,160; 7% of (159,470 − 92,749) |
| 540 lines 13 to 19 | 173,050, 3,300, 169,750, 14,100, 183,850, 35,690, 148,160 | Schedule CA line 27 and Part II line 30 |
