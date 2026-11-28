# ragan — a San Diego lab claims California's research credit (synthetic)

Ragan Stellmark is single and lives in San Diego, California, all year. She runs an acoustics lab (Schedule C) and materially participates in it. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against FTB 3523 and its instructions, then locked (`verification: "unverified"`).

She is also a general partner in a sonar partnership. Its federal Schedule K-1 (Form 1065) reports ordinary income. Its California K-1 reports a $2,000 research credit and a $500 carryover; that K-1 is her answer, since the engine does not read California K-1s.

## What it covers

- Federal Form 6765 Section A (start-up, 3%), with no section 280C election: line 28 comes off Schedule C line 26.
- FTB 3523 Section A in California amounts: the California fact states only what differs (contract research done in California, sales shipped to California); the fixed-base percentage is the federal fact's.
- Line 32 under the IRC section 41(g) limit, line 37 (her carryover; the K-1's carryover gets no limit left), lines 38 to 42 with a carryover.
- Schedule CA line 3: column B gives back the federal credit, column C takes off the California credit (decision A167).
- Form 540 line 43 (Research, code 183): the credit takes all of line 35.
- Not covered here: Section B, line 17b, lines 34 and 36 (see `kiruna`, `leonin` and the unit tests).

Forms that file: Form 1040, Schedules 1, 2, 3, C, E and SE, Forms 3800, 6765 and 8995-A, Schedule CA (540), FTB 3523 and Form 540.

## Input documents

- `docs/01-schedule-k1-torrey-pines-sonar-partners.pdf`: Schedule K-1 (Form 1065), made by `generate-docs.ts` with the existing K-1 generator. It is not a new type of document.

## Hand check

| Line                      | Rule                                                          | Value                     |
| ------------------------- | ------------------------------------------------------------- | ------------------------- |
| 6765 line 48              | 150,000 + 20,000 + 6,000 + (7,500 + 26,000)                   | 209,500                   |
| 6765 line 13, 28          | 20% × min(209,500 − 3% × 585,000, 50% × 209,500)              | 20,950                    |
| Schedule C line 26, 31    | 300,000 − 20,950; 700,000 − 499,050                           | 279,050; 200,950          |
| 3523 lines 5 to 8         | 150,000; 20,000; 6,000; 75% × 10,000 + 65% × 30,000           | 27,000 on line 8          |
| 3523 line 9               | lines 5 to 8                                                  | 203,000                   |
| 3523 lines 10, 11, 12     | 3%; (300,000 + 340,000 + 380,000 + 400,000) ÷ 4; 3% × 355,000 | 3; 355,000; 10,650        |
| 3523 lines 13, 14, 15     | 203,000 − 10,650; 50% × 203,000; the smaller                  | 192,350; 101,500; 101,500 |
| 3523 lines 16, 17a        | 15% × 101,500                                                 | 15,225                    |
| Schedule CA line 3 B, C   | federal line 28; FTB 3523 line 17a                            | 20,950; 15,225            |
| 540 lines 13, 17, 19      | federal AGI; 207,341 − 20,950 + 15,225; less 5,706            | 207,341; 201,616; 195,910 |
| 540 lines 31, 35          | rate schedule; less the 153 exemption credit                  | 14,658; 14,505            |
| 3523 line 32              | min(2,000, 20,000 ÷ 195,910 × 14,505 = 1,480.78)              | 1,481                     |
| 3523 line 33              | 15,225 + 1,481                                                | 16,706                    |
| 3523 lines 34, 35, 36     | no passive credit                                             | 0; 16,706; 0              |
| 3523 line 37              | 1,000 + the K-1's 500 under the 0 of limit left               | 1,000                     |
| 3523 line 38              | 16,706 + 0 + 1,000                                            | 17,706                    |
| 3523 line 39, 540 line 43 | the smaller of 17,706 and 14,505                              | 14,505                    |
| 3523 lines 40, 41, 42     | 0; 0; 17,706 − 14,505                                         | 0; 0; 3,201               |
| 540 lines 47, 48          | 14,505; 14,505 − 14,505                                       | 14,505; 0                 |
