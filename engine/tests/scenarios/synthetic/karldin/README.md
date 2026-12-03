# karldin (synthetic, unverified)

Karldin Ostervald is a made-up taxpayer. No filed return, benchmark case or
FTB example stands behind her values. A person checked each line below by
hand against the form and its instructions, then locked the engine's output.

## Who she is

- Single, full-year California resident (San Jose), a sales executive.
- One W-2: $1,750,000. Salary $40,000 a month and three bonuses: $200,000 in
  March, $170,000 in May, $900,000 in December. California withheld $113,820,
  unevenly: $21,950 by April 15, $16,220 by June 15, $7,500 by September 15,
  $68,150 by January 15.
- She itemizes: $18,000 mortgage interest, $12,000 property tax, $30,000 gifts.
- New York taxed $80,000 of July wages: Schedule S gives a $5,200 credit.
- 2024: California tax $98,000, California AGI $940,000, California withholding $79,500.
- 2025 estimated tax: the $1,500 2024 overpayment and one $10,000 540-ES
  payment on June 20, 2025 (late: an evacuation order). She paid the balance
  on April 3, 2026 and asks to waive $150 of the penalty.

## Documents

None. The W-2, the Form 1098 and the New York return have no PDF. The
estimated tax answers (payment dates, withholding by period, the period
amounts of Part III, the waiver) have no official document.

## What it covers

- FTB 5805 Part I: questions 1 to 3 are Yes, with the two explanation rows and
  the four withholding amounts. Question 4 is for estates and trusts.
- Part II lines 1 to 6 with the $1,000,000 AGI rule (line 5 is line 2), and
  line 13 from Worksheet II after the waiver.
- Part III, every line of the four columns, with the itemized deduction limit
  (Federal Annualized Income Worksheet) and the behavioral health services tax.
- Form 540 line 113 and its FTB 5805 box.
- Not covered: the short method (lines 7 to 12), the 110% prior-year rule and
  the stops. jordan and the unit tests cover them.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch A line 5a, 5d | 146,320, 158,320 | 113,820 withheld + 21,000 SDI + 10,000 540-ES paid June 20 + 1,500 overpayment credited to 2025; + 12,000 property tax (line 5e stays 10,000) |
| 540 line 19, 31 | 1,738,000, 194,611 | 1,750,000 − 12,000 (Schedule CA line 29); rate schedule |
| 540 lines 47, 48, 62 | 5,200, 189,411, 7,380 | Schedule S; 194,611 − 5,200; 1% of 738,000 |
| 5805 line 1, 2 | 196,791, 177,112 | 189,411 + 7,380; 90% |
| 5805 line 3, 4 | 113,820, 82,971 | 540 line 71; 196,791 − 113,820 |
| 5805 line 5, 6 | 177,112, 177,112 | AGI 1,750,000 ≥ 1,000,000: line 2 (decision 5805-1) |
| III line 1 | 320,000 / 570,000 / 690,000 / 1,750,000 | stated periods; 540 line 17 |
| III line 3 | 1,280,000 / 1,368,000 / 1,035,000 / 1,750,000 | × 4, 2.4, 1.5, 1 |
| III line 4 | 9,500 / 18,500 / 28,000 / 60,000 | stated; Schedule CA line 28 |
| III line 6 | 7,600 / 8,880 / 8,400 / 12,000 | (a) 38,000 − min(30,400, 6% × 1,027,797); (d) Schedule CA line 29 |
| III line 7, 8 | 5,706; larger of 6 and 7 | single standard deduction |
| III line 9 | 1,272,400 / 1,359,120 / 1,026,600 / 1,738,000 | 3 − 8 |
| III line 10, 12 | 137,342 / 148,008 / 107,108 / 194,611 | rate schedule; line 11 is 0 (exemption credit phased out) |
| III line 13 | 0 / 0 / 5,200 / 5,200 | July credit (decision 5805-3); 540 line 47 |
| III line 14b | 2,724 / 3,591 / 266 / 7,380 | 1% of line 9 over 1,000,000; 540 lines 61 + 62 |
| III line 14c | 140,066 / 151,599 / 102,174 / 196,791 | 14a + 14b |
| III line 16 | 37,818 / 95,507 / 64,370 / 177,112 | × 27%, 63%, 63%, 90% |
| III line 17, 18 | — / 37,818 / 95,507 / 95,507; 37,818 / 57,689 / 0 / 81,605 | earlier line 23s; 16 − 17, not below 0 |
| III line 19 | 53,134 / 70,845 / 0 / 53,134 | 30%, 40%, 0, 30% of 177,112 |
| III line 20, 21, 22 | — / 15,316 / 28,472 / 28,472; 53,134 / 86,161 / 28,472 / 81,606; 15,316 / 28,472 / 28,472 / 1 | 22 of the column before; 19 + 20; 21 − 18 |
| III line 23 | 37,818 / 57,689 / 0 / 81,605 | smaller of 18 and 21; adds to 177,112 |
| Worksheet II line 8 | 14,368 / 55,837 / 0 / 51,792 | (a) 37,818 − 21,950 − 1,500; (b) 57,689 − (16,220 − 14,368); (d) 81,605 − (68,150 − 38,337) |
| Worksheet II penalty | 2,702 | (a) 14,368 × 61/365 × 8% = 192.10; (b) 10,000 to June 20 = 10.96, 7,500 to Sep 15 = 135.41, 38,337 to Jan 15 = 1,589.15; (d) 51,792 × 78/365 × 7% = 774.75 |
| 5805 line 13 | 2,552 | 2,702 − 150 waived |
| 540 line 113, 114 | 2,552, 74,023 | 5805 line 13, box checked; 71,471 + 2,552 |
