# berisha — Form 8829 for a family daycare in an owned home

A made-up taxpayer. Every name and amount is invented. Synthetic and
**unverified**: no answer key stands behind the expected values. They are the
engine's output, checked by hand line by line (below), then locked.

## Who

Berisha Tolvane, single, a full-year Nevada resident (no state return). She has
a W-2 from an evening job (wages 18,400, withholding 950) and runs a licensed
family daycare in the house she owns (Schedule C, material participation).

The daycare uses a playroom and a nap room, 1,320 of the house's 2,400 square
feet, for 2,990 hours in 2025 (11 hours on 250 weekdays, 6 hours on 40
Saturdays). The family uses the rooms the rest of the time, so Form 8829 lines
4 to 6 apply. She takes the standard deduction.

## What it covers

- Lines 4 to 7: the share of time and line 7 as line 3 times that share
  (DECISIONS.md 8829-1).
- Lines 16 and 17: with the standard deduction, all the mortgage interest and
  real estate taxes go in column (b) of lines 16 and 17, and lines 9 to 14 are
  blank (irs-8829-inst-2025::sec::lines-9-10-and-11::b01).
- Part III: the home's depreciation, first used for business in March 2019
  (2.564%).
- Both carryovers from 2024 (lines 25 and 31), and the limit: the operating
  expenses are all allowed, the depreciation only in part, so line 44 carries
  472 to 2026.
- Schedule C line 30 takes line 36, which leaves Schedule C line 31 at 0.

The casualty loss lines (29 and 35), the itemizer's case, a home first used in
2025 and the daycare special computation are in the unit tests
(`tests/unit/federal/8829/`): line 35 and the itemizer's case are gaps, so they
do not fit a locked return.

## Documents

None. The W-2 fact is the boxes as the form would print them. Form 8829's
amounts are her answers from her books, the county tax bill, the mortgage
statement and her 2024 Form 8829.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch C 28 / 29 | 17,650 / 8,350 | 300 + 1,100 + 6,200 + 250 + 9,800; 26,000 − 17,650 |
| 8829 3 | 55.00% | 1,320 / 2,400 |
| 8829 4 / 5 / 6 | 2,990 / 8,760 / .3413 | 2,750 + 240; the whole year; 2,990 / 8,760 = 0.34132 |
| 8829 7 | 18.77% | 55% × 0.34132 = 18.773% |
| 8829 8 / 15 | 8,350 / 8,350 | Sch C 29; lines 9–14 blank |
| 8829 16b / 17b | 14,200 / 4,800 | the mortgage interest and the real estate taxes |
| 8829 23a / 23b | 205 / 26,700 | painting; 14,200 + 4,800 + 1,900 + 1,200 + 4,600 |
| 8829 24 | 5,012 | 26,700 × 18.77% = 5,011.59 |
| 8829 26 / 27 / 28 | 5,567 / 5,567 / 2,783 | 205 + 5,012 + 350; smaller of 8,350 and 5,567; 8,350 − 5,567 |
| 8829 37 / 38 / 39 / 40 | 310,000 / 70,000 / 240,000 / 45,048 | 240,000 × 18.77% |
| 8829 41 / 42 / 30 | 2.564% / 1,155 / 1,155 | 45,048 × 2.564% = 1,155.03 |
| 8829 31 / 32 / 33 | 2,100 / 3,255 / 2,783 | 1,155 + 2,100; smaller of 2,783 and 3,255 |
| 8829 34 / 36 | 8,350 / 8,350 | 5,567 + 2,783; no line 35 |
| 8829 43 / 44 | 0 / 472 | 5,567 − 5,567; 3,255 − 2,783 |
| Sch C 30 / 31 | 8,350 / 0 | Form 8829 line 36; 8,350 − 8,350 |
| 1040 9 / 11a | 18,400 | wages; Schedule 1 line 10 is 0 |
| 1040 12e / 15 / 16 | 15,750 / 2,650 / 266 | standard deduction, single; tax table row 2,650–2,675 |
| 1040 27a / 33 / 34 | 52 / 1,002 / 736 | EIC with no child at 18,400 (table); 950 + 52; 1,002 − 266 |
| Form 8995 11 / 14 | 2,650 / 530 | taxable income before the deduction; 20%; no QBI, so no deduction |
