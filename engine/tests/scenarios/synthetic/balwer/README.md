# balwer (synthetic, unverified)

Balwer Quillon is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind his values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who he is

- Single, a full-year California resident (Fresno).
- He owns a valve factory as a sole proprietor (Schedule C): $940,000 of
  receipts, $246,000 of profit.
- GO-Biz gave the factory two California Competes Tax Credit agreements. In
  2025 he met the milestones of both: $12,000 (230731-0001) and $4,000
  (241188-0002, milestones of 2024 and 2025 certified together).
- He owns shares of Kings River Castings, Inc., an S corporation with its own
  agreement (220412-0001). Its K-1 passes through $2,500.40.
- His 2024 FTB 3531 carried three rows: $700 earned in 2019 (its sixth and
  last year), $1,800 earned in 2021, $3,200 earned in 2023.
- The Committee recaptured $6,000 of his 2021 agreement in 2025. His 2021 to
  2024 returns used $4,500 of it.
- An LLC passes a $600 prison inmate labor credit through.

## Documents

None. A credit agreement and a GO-Biz milestone letter are not FTB forms, so
their amounts are his answers. The K-1s are his answers too; their income is
left out on purpose, because the engine has no California K-1.

## What it covers

- FTB 3531 lines 1a to 10b and all six Part IV rows. The tax limits the credit.
- Part IV spreads line 8a oldest year first (decision 3531-3).
- Line 4a rounds the K-1 credit before it adds (decision 3531-1).
- Schedule P (540) Section B2: code 233 on line 16, with the tax the Section
  A1 prison inmate labor credit leaves. Its place before College Access
  (decision 3531-2) is in the unit test `creditOrder.test.ts`.
- Form 540 lines 43 and 44: the two credits used. Line 63: the recapture used.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 540 lines 19, 31, 33, 35 | 226,082; 17,464; 17,311; 17,311 | engine (no FTB 3531 input) |
| Sch P Part III lines 1, 2, 3 | 17,311; 9,733; 7,578 | 540 line 35; TMT; 17,311 − 9,733 |
| Sch P line 4 (a), (b), (c) | 600; 600; 6,978 | FTB 3507 |
| Sch P line 11 (c) | 16,711 | 17,311 − 600 |
| 3531 lines 1a, 1b, 2, 3 | 12,000; 4,000; 16,000; 16,000 | agreements; 1a + 1b; line 2 |
| 3531 lines 4a, 4b | 2,500; 220412-0001 | 2,500.40 rounded; the K-1 |
| 3531 lines 5a, 6, 7 | 18,500; 5,700; 24,200 | 3 + 4a; 700 + 1,800 + 3,200; 5a + 6 |
| Sch P line 16 (a), (b), (c), (d) | 24,200; 16,711; 0; 7,489 | line 7; smaller of 24,200 and 16,711; 0; 24,200 − 16,711 |
| 3531 lines 8a, 8b, 8c, 9 | 16,711; 0; 0; 7,489 | Sch P line 16 (b); not a corporation; tax under $5,000,000; 7 − 8a |
| 3531 Part IV (d) | 700; 1,800; 3,200; 11,011; 0; 0 | oldest first: 16,711 − 5,700 = 11,011 |
| 3531 Part IV (e) | 0; 0; 0; 989; 4,000; 2,500 | (c) − (d); adds to line 9 |
| 3531 lines 10a, 10b | 6,000; 4,500 | the recapture |
| 540 lines 43, 44, 47, 48 | 600; 16,711; 17,311; 0 | 162; 233; 43 + 44; 35 − 47 |
| 540 lines 63, 64 | 4,500; 4,500 | 3531 line 10b; 48 + 63 |
| 540 line 115 | 4,500 | 9,000 paid − 4,500 |
