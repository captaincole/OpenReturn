# kairen (synthetic, unverified)

Kairen Ashwick is a made-up taxpayer. No filed return, benchmark case or answer key stands behind her values. The lines below were checked by hand against the forms and their instructions, then the engine's output was locked (`verification: "unverified"`).

## Who she is

- Single, 67, a full-year California resident. She rents an apartment in Sacramento.
- A part-time W-2 as an archivist: $47,000 wages.
- Ashwick Ledger Services, a bookkeeping sole proprietorship: receipts $14,000, profit $10,000.
- A 2022 California NOL with $3,000 left (her 2024 FTB 3805V). Her AMT NOL carryover is $2,000.
- Two repealed solar credit carryovers on FTB 3540: code 180 $2,400, code 181 $1,800.
- AMT adjustments from her records: a family trust's Schedule K-1 (541) line 12a ($140,000), a partnership's AMT statement (line 11 and lines 13a to 13l), a duplex she sold in 2024 (lines 8 and 9) and a 2023 property tax refund (line 6).
- Head of household in 2024 for her mother, who died that year: the senior head of household credit.
- The renter's credit record: rented all year, no exemption claimed.

## Documents

One W-2. Everything else is her answer: the AMT adjustments, the AMT NOL carryover, the AMTI exclusion, the household credit answer and the renter's record have no official document. The trust's and the partnership's regular income is left out on purpose: the engine has no California Schedule K-1, so the scenario tests Schedule P (540).

## What it covers

- Schedule P (540) Part I lines 6, 8, 9, 11, 12, 13a to 13l and 13 from stated answers, line 17 (a qualified taxpayer), line 20 (the AMT NOL deduction).
- Part III Section B1 line 14 (senior head of household) and line 15 (renter's credit), Section B2 lines 16 and 17 (the solar carryovers), Section C lines 23 to 25.
- Form 540 lines 43 and 44 (the senior credit and the code 181 credit), 46 (the renter's credit) and 61 (Part III line 25).
- FTB 3540 column (d) with the Section C part.

Unit tests cover the rest: line 4, the child's exemption, lines 12 and 13, line 9 and line 19 (`tests/unit/state/ca/schedule-p/`).

## Hand check

| Line | Value | How |
| --- | --- | --- |
| P line 1 | 5,706 | Form 540 line 18, the standard deduction |
| P line 13 | 11,000 | 900 + 2,400 − 700 + 3,100 + 1,200 + 800 + 1,600 − 400 + 500 + 1,300 + 650 − 350 |
| P line 14 | 165,906 | 5,706 − 300 + 4,200 − 1,500 + 6,800 + 140,000 + 11,000 |
| P line 16 | 3,000 | Schedule CA line 9b1 to 9b3, the FTB 3805V deduction |
| P line 17 | 9,293 | Receipts $14,000 are under $1,000,000; business income $9,293 |
| P line 19 | 207,200 | 165,906 + 47,587 + 3,000 − 9,293 |
| P line 20 | 2,000 | The carryover; 90% of line 19 is more |
| P line 21 | 205,200 | 207,200 − 2,000 |
| P line 22 | 92,749 | Line 21 is under $347,808 |
| P line 24 | 7,872 | 112,451 × 7% |
| P line 26 | 6,481 | 7,872 − 1,391 |
| P III line 3 | 0 | 1,085 − 7,872 is below 0 |
| P III line 11 | 1,085 | Line 3 is 0: line 1 |
| P III line 14 | 952 / 952 / 133 | 2% of 47,587; AGI $53,293 is under $98,652 |
| P III line 15 | 60 / 60 / 73 | Single, AGI under $53,994 |
| P III line 16 (181) | 1,800 / 73 / 0 / 1,727 | FTB 3540 order: 181 before 180 |
| P III line 17 (180) | 2,400 / 0 / 0 / 2,400 | No tax left |
| P III line 23 | 2,400 / 2,400 / 4,081 / 0 | Code 180's column (d) against the AMT 6,481 |
| P III line 24 | 1,727 / 1,727 / 2,354 / 0 | Code 181's column (d) |
| P III line 25 | 2,354 | Line 24 column (c) |
| 540 line 43 | 952 | Senior HOH, code 163 |
| 540 line 44 | 73 | Commercial Solar Energy, code 181 |
| 540 line 46 | 60 | Schedule P line 15 column (b) |
| 540 line 47 | 1,085 | 952 + 73 + 60 |
| 540 line 61 | 2,354 | Schedule P Part III line 25 |
| 540 line 64 | 2,354 | 0 + 2,354 |
| FTB 3540 line 1a (d) | 1,800 | 73 (Section B2) + 1,727 (Section C) |
| FTB 3540 line 1b (d) | 2,400 | 0 + 2,400 |
