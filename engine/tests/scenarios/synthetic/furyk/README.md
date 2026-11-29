# furyk — a made-up partner who received property from two partnerships (synthetic)

Furyk Hallowmere is single and lives in Reno, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He has one W-2. He is a partner in two partnerships, works in both, and each K-1 has ordinary business income. Each partnership gave him property in 2025, with a statement of each property's basis and value:

- **High Desert Orchard Partners**, March 14: $4,000 cash, inventory, land and equipment. He stays a partner. The property's basis to the partnership ($36,000) is more than his basis left after the cash ($32,000), so the property's basis is decreased (section 732(a)(2)): first by the equipment's unrealized depreciation, then by the bases.
- **Sierra Timber Holdings LLC**, October 20: $5,000 cash, receivables, inventory, a timber lot and a truck, in complete liquidation of his interest (his final K-1). His basis left after the cash ($45,000) is more than the property's basis ($24,000), so the other property's basis is increased (section 732(b)): first by the lot's unrealized appreciation, then by value.

The return is federal only: Nevada has no income tax. Forms that file: Form 1040, Schedule 1, Schedule E, and Form 7217 in two copies (one for each date; the golden PDF holds the first copy). The published examples that check the rules are unit tests (`tests/unit/federal/7217/`).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Truckee Valley Surveyors | box 1 $85,000, box 2 $9,800 |
| K-1, High Desert Orchard Partners | box 1 $6,000; box 19 A $4,000, C $36,000; basis at the start $30,000 |
| K-1, Sierra Timber Holdings LLC (final) | box 1 $2,000; box 19 A $5,000, C $24,000; basis at the start $48,000 |
| Orchard statement, 03/14/2025 | inventory (b) $3,000 (d) $5,000; land (b) $18,000 (d) $25,000, 743(b); equipment (b) $15,000 (d) $13,000 |
| Timber statement, 10/20/2025 | receivables (b) $0 (d) $4,000; inventory (b) $6,000 (d) $7,500, 732(d); lot (b) $10,000 (d) $30,000; truck (b) $8,000 (d) $8,000, 734(b) |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 7217 (1) line 1, 2 | not a liquidation; no 751(b) | No; No |
| 7217 (1) line 3 | 3,000 + 18,000 + 15,000 | 36,000 |
| 7217 (1) line 4 | worksheet line 7: 30,000 + 6,000 | 36,000 |
| 7217 (1) lines 5a, 5c, 6 | cash; 5a + 5b; smaller of 36,000 and 4,000 | 4,000 |
| 7217 (1) line 7 | 4,000 − 4,000 | 0 |
| 7217 (1) line 9 | 36,000 − 4,000 | 32,000 |
| 7217 (1) line 10 | smaller of 36,000 and 32,000 | 32,000 |
| 7217 (1) row 1 (e) | inventory first, at its basis | 3,000 |
| 7217 (1) rows 2, 3 (e) | 29,000 left, 33,000 assigned: decrease 4,000; equipment's 2,000 of depreciation, then 2,000 by 18,000 : 13,000 (1,161 : 839) | 16,839; 12,161 |
| 7217 (1) line B (b), (d), (e) | totals | 36,000; 43,000; 32,000 |
| 7217 (2) line 1 | liquidation | Yes |
| 7217 (2) line 3 | 0 + 6,000 + 10,000 + 8,000 | 24,000 |
| 7217 (2) line 4 | 48,000 + 2,000 | 50,000 |
| 7217 (2) lines 5a, 5c, 6; 7 | cash; no gain | 5,000; 0 |
| 7217 (2) lines 9, 10 | 50,000 − 5,000; line 9 for a liquidation | 45,000 |
| 7217 (2) rows 1, 2 (e) | receivables and inventory at their bases | 0; 6,000 |
| 7217 (2) rows 3, 4 (e) | 39,000 left, 18,000 assigned: increase 21,000; lot's 20,000 of appreciation, then 1,000 by 30,000 : 8,000 (789 : 211) | 30,789; 8,211 |
| 7217 (2) line B (b), (d), (e) | totals | 24,000; 49,500; 45,000 |
| Worksheet, orchard | 36,000 − 4,000 cash − 32,000 property: no basis left, no loss to limit | 0 |
| Worksheet, timber | 50,000 − 5,000 − 45,000: none left after the liquidation | 0 |
| Schedule E line 28 (k) rows A, B; 29a, 30, 32, 41 | nonpassive income | 6,000; 2,000; 8,000 |
| Schedule 1 lines 5, 10 | Schedule E line 41 | 8,000 |
| 1040 lines 1a, 1z | W-2 | 85,000 |
| 1040 lines 8, 9, 11a | 85,000 + 8,000 | 93,000 |
| 1040 lines 12e, 15 | single standard deduction; 93,000 − 15,750 | 15,750; 77,250 |
| 1040 lines 16, 24 | tax table, 77,250–77,300, single | 11,915 |
| 1040 lines 25a, 33, 37 | withheld 9,800; owed 11,915 − 9,800 | 9,800; 2,115 |
