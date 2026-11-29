# paedrig: a nonresident's business on Schedule R (California) (synthetic)

Paedrig Corvane is single and lives in Reno, Nevada all of 2025. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the instructions, then locked (`verification: "unverified"`).

He runs Corvane Survey and Mapping (Schedule C) from Reno, with a field office in Truckee, California. The firm sells inside and outside California, so its income is apportioned. He states each kind of sale everywhere and in California (`ca_schedule_r.business.corvane-survey`). Schedule R (California) apportions the income by the single-sales factor. He states Schedule CA (540NR) line 3 column E as line 18b, so the engine's check finds no difference (decision schedule-r-ca-3).

The scenario covers Schedule R Side 1 lines 17, 18a and 18b, Schedule R-1 Part A (every line but 1d), Schedule R-2 lines 1, 3 to 9 with the line 5a, 5b and 7 explanations, and the blank lines of a corporation. Part B, line 1d and the gaps are unit tests (`engine/tests/unit/state/ca/schedule-r-ca/`). No input documents: no official form holds these amounts.

## Inputs

| Input | Amounts |
| --- | --- |
| Schedule C, Corvane Survey and Mapping | gross receipts $500,000; wages 230,000, rent 48,000, supplies 26,000, travel 14,000, insurance 12,000, utilities 9,000, legal 6,000, office 5,000 |
| Schedule R, tangible sales (printed plats) | everywhere $60,000; to California from Reno 14,000, from Truckee 6,000; from Truckee to the U.S. Government 3,000, to an untaxed state 2,000 |
| Schedule R, other receipts | everywhere $440,000; California services 120,000, map data licenses 18,000, drone rentals 9,000, training 4,000 |
| Schedule R line 17 | $150,000 (no California difference) |
| Column E (stated) | line 3 $52,800; line 15 $3,730 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Schedule C line 31 | 500,000 − 350,000 | 150,000 |
| R-1 Part A total sales (a) | 60,000 + 440,000 | 500,000 |
| R-1 Part A total sales (b) | 14,000 + 6,000 + 3,000 + 2,000 + 120,000 + 18,000 + 9,000 + 4,000 | 176,000 |
| R-1 Part A line 2 = line 18a | 176,000 ÷ 500,000 × 100 | 035.2000% |
| Line 17 | stated | 150,000 |
| Line 18b | 150,000 × 35.2% | 52,800 |
| Sch CA (540NR) line 3 D / E | Schedule C / stated, equal to line 18b | 150,000 / 52,800 |
| Sch CA (540NR) line 15 D / E | Schedule 1 line 15 / stated: 52,800 ÷ 150,000 × 10,597 = 3,730.14 | 10,597 / 3,730 |
| Sch CA (540NR) line 27 D / E | 150,000 − 10,597 / 52,800 − 3,730 | 139,403 / 49,070 |
| Part IV line 3 | 49,070 ÷ 139,403 = .35200 | .3520 |
| Part IV line 4 | 5,706 × .3520 = 2,008.51 | 2,009 |
| Part IV line 5 = 540NR line 35 | 49,070 − 2,009 | 47,061 |
| 540NR line 19 | 139,403 − 5,706 | 133,697 |
| 540NR line 31 | rate schedule X on 133,697 | 8,872 |
| 540NR line 37 | 47,061 × (8,872 ÷ 133,697 = .0664) | 3,125 |
| 540NR line 39 | 153 × .3520 = 53.86 | 54 |
| 540NR lines 40 to 124 | 3,125 − 54 | 3,071 |

R-2 line 7's explanation is longer than its first box: the first 40 characters print there, the rest on the line below.
