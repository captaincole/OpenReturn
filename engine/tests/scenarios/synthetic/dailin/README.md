# dailin — a LIFO inventory election on Form 970 (synthetic)

Dailin Thornquist is single and lives in Lubbock, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

She works as a buyer for a lumber cooperative: $58,200 in W-2 box 1. She also owns a hardware store. For 2025 she elects the last-in, first-out (LIFO) inventory method for the store's hardware, fasteners and hand tools, and files Form 970 with her return. She takes the standard deduction. The return is federal only: Texas has no income tax.

Forms that file: Form 1040, Form 970.

## What the scenario covers

- One election, one Form 970, with Parts I to VI filled.
- Line 1: the year of the return over the two date boxes, and the goods. Line 5: the goods she keeps off LIFO, over its two boxes.
- Lines 6a to 6c: last year's closing inventory was at the lower of cost or market (6a No), so she restates this year's opening inventory at cost (6b Yes) and spreads the adjustment over 3 years (6c Yes).
- Part III (bulk fasteners by the specific goods method), Part IV (the rest by the dollar-value method) and Part V (the IPIC method, Table 3 of the CPI Report, a representative month).
- Blank by rule: the applicant line (she files her own election), and the other box of each question.
- The store's Schedule C is left out. The engine does not model Schedule C Part III (cost of goods sold), so a business that sells goods leaves its profit as a named gap (`engine/src/federal/970/QUESTIONS.md`, item 1). Form 970 computes nothing and changes no other line.
- Unit tests in `tests/unit/federal/970/` cover the other branches: 6a Yes, a missing answer, line 10a No, a spouse's election, two copies, Part III only, a text too long for its box.

## Inputs

| Input | Values |
| --- | --- |
| W-2, High Plains Lumber Cooperative | box 1 $58,200, box 2 $5,140; boxes 3 and 5 $58,200, box 4 $3,608.40, box 6 $843.90 |
| LIFO election | the answers in `facts.ts`, all stated by her |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 970 name, number | the taxpayer (her store) | Dailin Thornquist, 400-00-0970 |
| 970 applicant | she is the filer | blank |
| 970 line 1 date | the end of the 2025 calendar year | December / 31, 2025 |
| 970 line 1 goods | stated | Hardware, fasteners and hand tools |
| 970 lines 3a, 4a | stated | No, No |
| 970 line 5 | stated, 10 characters then 100 | Seasonal / garden plants and live nursery stock (first-in, first-out at cost) |
| 970 lines 6a, 6b, 6c | 6b after a No on 6a, 6c after a Yes on 6b | No, Yes, Yes |
| 970 lines 7a, 8a, 9a, 10a | stated | Yes, Yes, Yes, Yes |
| 970 line 12 | specific goods: most recent cost | first box |
| 970 line 14a | stated | No |
| 970 line 16 | IPIC, 20 characters then 111 | Inventory price / index computation (IPIC) method |
| 970 line 17 | dollar value: average cost | second box |
| 970 lines 18, 19 | IPIC: double-extension, CPI Table 3 | first box, first box |
| 970 line 20 | stated | No |
| 970 line 21 | stated | December (one pool: general hardware) |
| 970 line 23 | stated | No |
| 1040 line 1a, 1z, 9, 11a, 11b | W-2 box 1 | 58,200 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 58,200 − 15,750 | 42,450 |
| 1040 line 16 | tax table 42,450–42,500: 1,192.50 + 12% × (42,475 − 11,925) = 4,858.50 | 4,859 |
| 1040 line 18, 22, 24 | line 16 | 4,859 |
| 1040 line 25a, 25d, 33 | W-2 box 2 | 5,140 |
| 1040 line 34, 35a | 5,140 − 4,859 | 281 |

The rendered Form 970 was opened and each value sits in its box.
