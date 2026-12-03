# harilin: a cooperative patron and the patron reduction

Harilin Dovarre is made up. Every name and amount is invented. He is single and
lives in Brookings, South Dakota, so the return is federal only.

**Verification: unverified.** No answer key exists. The expected values are
engine output that was checked by hand, so a failure means "the engine
changed", not "the engine is wrong".

## Who he is

- He farms corn and soybeans (Schedule F, cash method). He sells part of the
  crop to an independent elevator and markets the rest through a grain
  marketing cooperative, a specified agricultural cooperative.
- The cooperative's Forms 1099-PATR show $64,000 of patronage dividends and
  per-unit retain allocations (Schedule F line 3a), of which $58,000 are
  qualified payments (box 7). Box 6 passes $2,500 of the cooperative's
  section 199A(g) deduction through to him. The attachment reports all
  $64,000 as qualified items of income, none from a specified service
  business, so all of line 3b is QBI.
- He allocates the farm's expenses by bushels delivered (26 CFR
  1.199A-7(f)(2)): the QBI allocable to the qualified payments is $11,500, and
  the W-2 wages allocable to them are $15,000.
- In the winter he works for a seed company (a W-2).

## What it covers

Every line of Schedule D (Form 8995-A), column A, and Form 8995-A line 14,
which takes Schedule D line 6. The Form 8995-A line 1 patron box is checked.
Taxable income is under the threshold, so Form 8995-A line 13 is 20% of the
QBI, and the patron reduction comes off it. The income limit (20% of taxable
income) is higher, so the reduction lowers Form 1040 line 13a. Form 8995-A
line 38 adds the cooperative's section 199A(g) deduction (Form 1099-PATR box
6), up to line 33 minus line 37.

## Input documents

None are made. The farm amounts, the Form 1099-PATR totals among them, are
stated from the farm's books, as in the other farm scenarios. The allocation
has no official document. The W-2 is its boxes as stated.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Schedule F line 34 | 236,000 + 64,000 − 248,500 | 51,500 |
| Schedule SE line 13 | half of 5,897 + 1,379 | 3,638 |
| 8995-A line 2 | 51,500 − 3,638 | 47,862 |
| 8995-A line 3, 13 | 20% of 47,862 (under the threshold) | 9,572 |
| Sch. D line 2 | stated | 11,500 |
| Sch. D line 3 | 9% of 11,500 | 1,035 |
| Sch. D line 4 | stated | 15,000 |
| Sch. D line 5 | 50% of 15,000 | 7,500 |
| Sch. D line 6 | smaller of 1,035 and 7,500 | 1,035 |
| 8995-A line 14 | Schedule D line 6 | 1,035 |
| 8995-A line 15, 16, 27 | 9,572 − 1,035 | 8,537 |
| 8995-A line 36 | 20% of 90,112 | 18,022 |
| 8995-A line 37 | smaller of 8,537 and 18,022 | 8,537 |
| 8995-A line 38 | box 6, at most 90,112 − 8,537 | 2,500 |
| 8995-A line 39, 1040 line 13a | 8,537 + 2,500 | 11,037 |
| 1040 line 15 | 105,862 − 15,750 − 11,037 | 79,075 |
| 1040 line 16 | tax table, single, 79,050–79,100 | 12,311 |
| 1040 line 34, 35a | 5,900 + 14,000 − (12,311 + 7,276) | 313 |
