# fera: three specified service businesses in the QBI phase-in range

Fera Talvenor is made up. Every name and amount is invented. She is single and
lives in Austin, Texas, so the return is federal only.

**Verification: unverified.** No answer key exists. The expected values are
engine output that was checked by hand, so a failure means "the engine
changed", not "the engine is wrong".

## Who she is

- She runs Talvenor Strategy Advisors, a management consulting firm
  (Schedule C). Consulting is a specified service trade or business (SSTB).
  One analyst is on payroll; the research associates are contractors.
- She owns a quarter of Lakeline Physical Therapy, Inc. (health, an SSTB) and
  a tenth of Hill Country Wealth Partners, Inc. (financial services, an SSTB).
  Both are S corporations. She works in both, so the income is nonpassive.
- Her taxable income before the QBI deduction is $236,453: above the $197,300
  threshold and inside the $50,000 phase-in range.
- She paid $74,000 of estimated tax.

## What it covers

Every Part I line of Schedule A (Form 8995-A), in columns A, B and C. Form
8995-A lines 2, 4 and 7 take Schedule A lines 11, 12 and 13. Column A then goes
through Form 8995-A Part III, because its W-2 wage limit is less than 20% of
its QBI. Part II of Schedule A (an SSTB that is a PTP) is blank.

## Input documents

- `docs/01-schedule-k1-lakeline-physical-therapy.pdf` and
  `docs/02-schedule-k1-hill-country-wealth-partners.pdf`: Schedules K-1 (Form
  1120-S), made by `generate-docs.ts` with the existing generator. The box 17
  code V statement prints on the second page, with the SSTB box.
- The consulting firm has no official document: its amounts are stated.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Schedule C line 31 | 420,000 less 205,000 of expenses | 215,000 |
| Schedule SE line 13 | half of 21,836 + 5,758 | 13,797 |
| 1040 line 11a | 215,000 + 38,400 + 12,600 − 13,797 | 252,203 |
| Sch. A line 2, A / B / C | 215,000 − 13,797; the two statements | 201,203 / 38,400 / 12,600 |
| Sch. A lines 3, 4 | the W-2 wage and UBIA answers | 52,000 / 92,000 / 8,000; 48,000 / 210,000 / 5,000 |
| Sch. A line 5 | 252,203 − 15,750 | 236,453 |
| Sch. A lines 6 to 8 | 197,300; 236,453 − 197,300; 50,000 | 197,300; 39,153; 50,000 |
| Sch. A line 9 | 39,153 / 50,000, five places | 0.78306 |
| Sch. A line 10 | 100% − 78.306% | 21.694% |
| Sch. A line 11 | line 2 × 21.694% | 43,649 / 8,331 / 2,733 |
| Sch. A line 12 | line 3 × 21.694% | 11,281 / 19,958 / 1,736 |
| Sch. A line 13 | line 4 × 21.694% | 10,413 / 45,557 / 1,085 |
| 8995-A lines 2, 4, 7 | Schedule A lines 11, 12, 13 | as above |
| 8995-A line 3 | 20% of line 2 | 8,730 / 1,666 / 547 |
| 8995-A line 10 | greater of 50% of line 4 and 25% of line 4 + 2.5% of line 7 | 5,641 / 9,979 / 868 |
| 8995-A Part III, column A | 8,730 − 5,641 = 3,089; × 78.306% = 2,419; 8,730 − 2,419 | 6,311 |
| 8995-A line 13 | A: greater of 5,641 and 6,311; B, C: line 3 | 6,311 / 1,666 / 547 |
| 8995-A line 16, 27, 39 | 6,311 + 1,666 + 547 (20% of taxable income is 47,291) | 8,524 |
| 1040 line 13a | Form 8995-A line 39 | 8,524 |

Column B, line 11, is 38,400 × 21.694% = 8,330.496. The engine rounds a
product to cents first (8,330.50), then to the dollar: 8,331
(`federal/8995-a-schedule-a/QUESTIONS.md`, item 3).
