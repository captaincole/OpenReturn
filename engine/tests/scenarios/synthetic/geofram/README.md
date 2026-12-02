# geofram — a made-up household employer in two states (synthetic)

Geofram Valdane is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the Schedule H instructions, then locked (`verification: "unverified"`).

Geofram has one W-2 of his own, over $200,000, so Form 8959 files. He employs three people at home:

- an estate manager at the Reno house, paid $215,000, with $38,000 of income tax withheld at her request;
- a caretaker at a cabin on the California side of Lake Tahoe, paid $24,000;
- a 16-year-old student babysitter, paid $1,900 (no social security or Medicare tax, no W-2, but FUTA wages).

He pays unemployment contributions to Nevada and to California. California is a credit reduction state for 2025. Part of the Nevada contributions was paid after April 15, 2026. The return is federal only: Nevada has no income tax, and he has no California-source income.

The scenario fills Schedule H Part I (lines 5 and 6 included), Part II Section B with both rows of line 17, Worksheets 1 and 2 for line 23, and Part III. The total reaches Schedule 2 line 9. No input documents: the facts are the W-2 boxes and his stated answers. The branches one taxpayer cannot show (Section A, line C, a rate of 5.4% or more, a third state) are unit tests in `tests/unit/federal/schedule-h/`.

Forms that file: Form 1040, Schedule 2, Schedule H, Form 8959.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Truckee Meadows Analytics (Geofram) | box 1 $420,000, box 2 $190,000, box 5 $420,000, box 6 $8,070 |
| Household W-2, Marisol Quenby | box 2 $38,000, box 3 $176,100, box 5 $215,000 |
| Household W-2, Teodor Lisk | box 3 $24,000, box 5 $24,000 |
| FUTA cash wages (stated) | Quenby $215,000, Lisk $24,000, Pella Arno $1,900 |
| Nevada account (stated) | taxable $43,700, rate 2.95% for 2025, paid on time $900, paid late $389.15 |
| California account (stated) | taxable $7,000, rate 3.4% for 2025, paid $238, FUTA wages in CA $7,000 |
| Answers | a $1,000 quarter: yes; all paid by April 15: no; all FUTA wages state-taxable: yes |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| H line A | an employee paid $2,800 or more | Yes |
| H line 1 | box 3: 176,100 + 24,000 | 200,100 |
| H line 2 | 200,100 × 12.4% | 24,812 |
| H line 3 | box 5: 215,000 + 24,000 | 239,000 |
| H line 4 | 239,000 × 2.9% | 6,931 |
| H line 5, 6 | 215,000 − 200,000; × 0.9% | 15,000; 135 |
| H line 7 | income tax withheld | 38,000 |
| H line 8 | 24,812 + 6,931 + 135 + 38,000 | 69,878 |
| H line 9 | a $1,000 quarter | Yes |
| H lines 10, 11, 12 | two states, one a credit reduction state; a late payment; all taxable | No, No, Yes |
| H line 17 NV | (e) 43,700 × 5.4%; (f) × 2.95%; (g); (h) | 2,360; 1,289; 1,071; 900 |
| H line 17 CA | (e) 7,000 × 5.4%; (f) × 3.4%; (g); (h) | 378; 238; 140; 238 |
| H line 18 | column (g); column (h) | 1,211; 1,138 |
| H line 19 | 1,211 + 1,138 | 2,349 |
| H line 20 | 7,000 + 7,000 + 1,900 | 15,900 |
| H line 21, 22 | × 6.0%; × 5.4% | 954; 859 |
| Worksheet 1 | line 3 = 0 (line 19 > line 22), so line 8 = 859 | 859 |
| Worksheet 2 | CA 7,000 × 0.012 = 84; 859 − 84 | 775 |
| H line 23 (box checked), 24 | 775; 954 − 775 | 775; 179 |
| H line 25, 26 | line 8; 179 + 69,878 | 69,878; 70,057 |
| H line 27 | files Form 1040 | Yes |
| Schedule 2 line 9 | Schedule H line 26 | 70,057 |
| Schedule 2 line 11 | Form 8959: (420,000 − 200,000) × 0.9% | 1,980 |
| Schedule 2 line 21, 1040 line 23 | 70,057 + 1,980 | 72,037 |
| 1040 line 15 | 420,000 − 15,750 | 404,250 |
| 1040 line 16 | single rate schedule | 111,035 |
| 1040 line 24 | 111,035 + 72,037 | 183,072 |
| 1040 line 25a, 25c, 25d | 190,000; Form 8959 line 24 1,980 | 191,980 |
| 1040 line 34, 35a | 191,980 − 183,072 | 8,908 |
