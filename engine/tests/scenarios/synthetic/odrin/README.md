# odrin (synthetic, unverified)

Odrin Castellane is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind his values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who he is

- Single, a full-year California resident (Fresno).
- One W-2: $95,000 of wages. He takes the standard deduction.
- He owns part of Kings River Orchards LP, a partnership that gave to the
  College Access Tax Credit Fund. Its K-1 passes through a $6,400 credit.
- He had no FTB 3592 in 2024.

## Documents

None. The K-1 is not in the engine: the credit is his answer. The K-1 income
is left out on purpose: this scenario tests the credit alone.

## What it covers

- The only credit is the College Access credit, so Schedule P (540) does not
  file. FTB 3592 line 6a takes the tax left, and line 7 carries the rest.
- Form 540 line 43 names the credit (code 235).
- One entity generated the whole credit, so it is the credit owner on the
  form's header, with its FEIN.
- Line 1a is blank: "Skip line 1a and line 1b, if you are only claiming a
  credit that was allocated to you from a pass-through entity".

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1040 lines 15, 16 | 79,250; 12,355 | 95,000 − 15,750; tax table |
| 540 lines 18, 19 | 5,706; 89,294 | California standard deduction; 95,000 − 5,706 |
| 540 lines 31, 32, 35 | 4,744; 153; 4,591 | tax table; one exemption; 4,744 − 153 |
| 3592 lines 2, 3, 4, 5 | 6,400; 6,400; 0; 6,400 | K-1; line 2; no 2024 credit; 3 + 4 |
| 3592 lines 6a, 6b, 6c | 4,591; 0; 0 | smaller of 6,400 and line 35; not a corporation; tax under $5,000,000 |
| 3592 line 7 | 1,809 | 6,400 − 4,591 |
| 540 line 43 | College Access Tax, 235, 4,591 | one credit |
| 540 lines 47, 48 | 4,591; 0 | line 43; 4,591 − 4,591 |
| 540 line 115 | 3,900 | 3,900 withheld − 0 |
