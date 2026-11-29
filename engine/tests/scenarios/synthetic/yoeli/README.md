# yoeli (synthetic, unverified)

Yoeli Marrowdene is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (Palo Alto).
- One W-2: $120,000,000 of wages, $14,500,000 of California tax withheld.
- Two entities that employ inmates under an approved joint venture pass
  prison inmate labor credits through on K-1s: $4,200,000 (an S
  corporation) and $3,300,000 (a partnership).
- A $500,000 carryover from 2024: credit the $5,000,000 limit disallowed
  then.
- She elects on FTB 3870 to have this year's disallowed credit refunded.

## Documents

None. The K-1s are not in the engine: their credits are her answers, and the
K-1 income is left out, so this scenario tests the credit alone. The W-2 has
no PDF.

## What it covers

- The credit ($8,000,000) is above both the $5,000,000 limit and the limit's
  room in the tax. Schedule P (540) line 4 column (b) stops at $5,000,000.
- FTB 3507 line 6c holds the part the limit disallowed; line 7 is 0.
- FTB 3870 line 1a, line 2 and line 3. No 2025 line takes line 3: it is paid
  in 2028 to 2032.
- Not covered: stated credits, assigned credits and more than one row. The
  unit tests in `tests/unit/state/ca/3870/` cover them.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 540 line 19 | 119,994,294 | 120,000,000 − 5,706 standard deduction |
| 540 line 31, 35 | 14,740,135 | 72,219.84 + 12.3% × (119,994,294 − 742,953); exemption credit phased out |
| Sch P line 24 | 8,400,000 | 7% × 120,000,000 (no exemption at this AMTI) |
| Sch P Part III line 3 | 6,340,135 | 14,740,135 − 8,400,000 |
| 3507 lines 3, 4, 5 | 7,500,000; 500,000; 8,000,000 | K-1s; 2024 carryover; total |
| Sch P line 4 (a), (b), (c) | 8,000,000; 5,000,000; 1,340,135 | line 5; the smallest of 8,000,000, 6,340,135 and the limit; 6,340,135 − 5,000,000 |
| 3507 line 6a | 5,000,000 | Sch P line 4 (b) |
| 3507 line 6c | 1,340,135 | the smaller of 8,000,000 and 6,340,135, less 5,000,000 |
| 3507 line 7 | 0 | all of the disallowed part is elected |
| 3870 line 1a | Prison Inmate Labor, 162, 1,340,135 | FTB 3507 line 6c |
| 3870 line 2 | 1,340,135 | the total of line 1 (c) |
| 3870 line 3 | 268,027 | 1,340,135 × 20% |
| 540 line 43, 48 | 5,000,000; 9,740,135 | the credit used; 14,740,135 − 5,000,000 |
| 540 line 62 | 1,189,943 | 1% × (119,994,294 − 1,000,000) |
| 540 line 64, 115 | 10,930,078; 3,569,922 | 9,740,135 + 1,189,943; 14,500,000 − 10,930,078 |
| 1040 line 16 | 44,351,193 | 188,769.75 + 37% × (119,984,250 − 626,350) |
