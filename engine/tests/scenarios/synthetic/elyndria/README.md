# elyndria (synthetic, unverified)

Elyndria Marrow is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (Sacramento).
- One W-2: $215,000 of wages. $20,000 of it is for weeks on a Denver job.
  Her Colorado tax is $880.
- She owns part of Delta Breeze Robotics LP. The partnership met its 2025
  milestones under its California Competes Tax Credit agreement
  (240918-0001), and its K-1 passes $5,000 through to her.
- She owns part of Sutter Basin Storage LLC, which paid the PTE elective tax:
  a $2,000 credit.
- No FTB 3531 in 2024, so no carryover.

## Documents

None. The K-1s and the Colorado return are not in the engine, so their
amounts are her answers. The K-1 income is left out on purpose: this
scenario tests the credits.

## What it covers

- FTB 3531 with a K-1 credit alone: Part I and line 3 blank, line 4a, the
  partnership as the credit owner with its FEIN, one Part IV row.
- Three credits attach Schedule P (540): code 233 on Section B2 line 16, then
  the other state tax credit (B3) and the PTE credit (B4).
- Schedule S line 2 takes the tax after the California Competes credit.
- Form 540 line 45 holds the three credits; lines 43 and 44 stay blank.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 540 lines 19, 31, 35 | 209,294; 15,903; 15,750 | engine (no FTB 3531 input) |
| 3531 lines 4a, 4b, 5a, 6, 7 | 5,000; 240918-0001; 5,000; 0; 5,000 | the K-1; 3 blank + 4a; no carryover |
| Sch P line 16 (a), (b), (c) | 5,000; 5,000; 10,750 | line 7; smaller of 5,000 and 15,750; 15,750 − 5,000 |
| 3531 lines 8a, 8b, 8c, 9 | 5,000; 0; 0; 0 | Sch P line 16 (b); not a corporation; under $5,000,000; 7 − 8a |
| 3531 Part IV row 1 | 240918-0001; 2025; 5,000; 5,000; 0 | the K-1 |
| Sch S lines 2, 12 | 10,750; 880 | 15,750 − 5,000; smaller of Colorado tax and its share of line 2 |
| Sch P lines 20 (c), 21 (c) | 9,870; 7,870 | 10,750 − 880; 9,870 − 2,000 |
| 540 lines 45, 48 | 7,880; 7,870 | 5,000 + 880 + 2,000; 15,750 − 7,880 |
