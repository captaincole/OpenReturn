# daigian (synthetic, unverified)

Daigian Varrow is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (Davis).
- A laboratory manager with $96,000 of W-2 wages.
- Her 2024 return carried two repealed California credits to 2025:
  Commercial Solar Electric System (196, $2,600) and Orphan Drug (185,
  $4,100; not a passive activity).

## Documents

None. The carryovers come from her 2024 FTB 3540; FTB publishes no document
for them, so they are her answers.

## What it covers

- FTB 3540 Part I lines 1a and 1b. Both credits offset tax in Schedule P
  (540) Section B2, and two credits do not attach the schedule
  (`ca-540-sched-p-inst-2025::sec::b-who-must-file::b01`), so column (d) takes
  each credit in turn up to the tax left.
- Form 540 lines 43 and 44, by name and code; line 45 stays blank.
- The sister scenario `alviarin` covers Schedule P (540), five credits and
  Part II.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 540 lines 17, 19 | 96,000; 90,294 | wages; less the $5,706 standard deduction |
| 540 lines 31, 32, 35 | 4,837; 153; 4,684 | tax table; one exemption; 4,837 − 153 |
| 3540 line 1a (c), (d), (g) | 2,600; 2,600; 0 | code 196; smaller of 2,600 and 4,684; 0 |
| 3540 line 1b (c), (d), (g) | 4,100; 2,084; 2,016 | code 185; smaller of 4,100 and 4,684 − 2,600; 4,100 − 2,084 |
| 3540 lines 1a, 1b (e), (f) | 0; 0 | not a corporation; line 35 under $5,000,000 |
| 540 lines 43, 44 | 2,600 (196); 2,084 (185) | column (d) of each |
| 540 lines 47, 48, 64 | 4,684; 0; 0 | 2,600 + 2,084; 4,684 − 4,684 |
| 540 lines 71, 97, 115 | 4,200; 4,200; 4,200 | W-2 box 17; all refunded |
