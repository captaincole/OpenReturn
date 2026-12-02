# gabrelle — synthetic, unverified

Gabrelle Tamberlin is a made-up taxpayer. Every name, number and amount is
invented. No filed return, benchmark case or IRS test package stands behind it.
The expected values are engine output, checked by hand, then locked
(`verification: "unverified"`).

## The taxpayer

- Single, born 1985 (age 40, under 59½ all of 2025), no dependents.
- Lived in Austin, Texas all year. Texas has no income tax: federal only.
- One W-2: $180,000 of wages, $32,000 withheld, no retirement plan at work.
- Three 1099-Rs, all IRAs:
  - Bluebonnet, traditional IRA, code 1: $2,000 ($200 withheld). Exception 08
    (higher education) covers $500.
  - Live Oak, an IRA inherited from her father, code 4: $1,200 ($120 withheld).
  - Pecan Street, Roth IRA, code J: $600, within her $10,000 of Roth basis.
- $1,500 contributed to her traditional IRA and $2,000 to her Roth IRA for 2025.
- A self-only HDHP all year; $5,000 put in her HSA (limit $4,300).
- She is the beneficiary of an ABLE account ($21,000 contributed by family)
  and of a Coverdell ESA ($200 distributed for school, nothing contributed).
- Her 2024 Form 5329 left excesses: traditional IRA $8,000, Roth IRA $1,500,
  Coverdell ESA $500, Archer MSA $400, HSA $300.
- The inherited IRA required $1,200 from one account (she took the shortfall
  in the correction window) and $3,000 from another. She took $200 and
  $1,000, and asks the IRS to waive $500 for reasonable cause.

## What it covers

Form 5329 Parts I and III to IX, each with amounts. Part II stays blank: no
Coverdell, QTP or ABLE amount is in income. The total goes to Schedule 2 line
8. Line 10's room absorbs part of the traditional IRA excess, and that part
adds to the IRA deduction (Schedule 1 line 20). The Roth IRA limit is 0:
the modified AGI of $178,900 is past $165,000 (Pub. 590-A Worksheet 2-1).

Forms checked: Form 5329, Schedule 2, Schedule 1, Form 8606, Form 8889, Form 1040.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 5329 lines 1–4 | 2,000; 500 (08); 1,500; 150 | the code 1 IRA row; 10% of line 3 |
| 5329 line 9 | 8,000 | 2024 line 16 |
| 5329 line 10 | 3,500 | 7,000 − 1,500 traditional − 2,000 Roth |
| 5329 line 11 | 2,000 | the code 1 IRA row; the code 4 inherited IRA is not hers |
| 5329 lines 12–14 | 0; 5,500; 2,500 | 3,500 + 2,000 + 0; 8,000 − 5,500 |
| 5329 lines 15–17 | 0; 2,500; 150 | $1,500 is under $7,000; 6% of 2,500 |
| 5329 lines 18–21 | 1,500; 0; 600; 600 | Roth limit 0; Form 8606 line 19 is 600 |
| 5329 lines 22–25 | 900; 2,000; 2,900; 174 | 1,500 − 600; all $2,000 is excess; 6% of 2,900 |
| 5329 lines 26–33 | 500; 0; 200; 200; 300; 0; 300; 18 | limit 0, distributions 200; 6% of 300 |
| 5329 lines 34–41 | 400; 0; 0; 0; 400; 0; 400; 24 | no Form 8853 for 2025; 6% of 400 |
| 5329 lines 42–49 | 300; 0; 0; 0; 300; 700; 1,000; 60 | 5,000 − 4,300 (Form 8889 line 12); 6% of 1,000 |
| 5329 lines 50–51 | 2,000; 120 | 21,000 − 19,000; 6% of 2,000 |
| 5329 lines 52a–55 | 1,200; 3,000; 200; 1,000; 100; 375; 475 | 10% of 1,000; 25% of (2,000 − 500 waived) |
| 8606 lines 19, 21–23 | 600; 600; 10,000; 0 | the code J row; her stated Roth basis covers it |
| Schedule 2 line 8, 21 | 1,171 | 150 + 150 + 174 + 18 + 24 + 60 + 120 + 475 |
| Form 8889 lines 2, 3, 12, 13 | 5,000; 4,300; 4,300; 4,300 | self-only, 12 months |
| Schedule 1 line 13 | 4,300 | Form 8889 line 13 |
| Schedule 1 line 20 | 5,000 | 1,500 contributed + 3,500 absorbed (5329 line 10 rule) |
| Schedule 1 line 26, 1040 line 10 | 9,300 | 4,300 + 5,000 |
| 1040 lines 4a, 4b | 3,800; 3,200 | 2,000 + 1,200 + 600; the Roth 600 is basis |
| 1040 lines 9, 11a | 183,200; 173,900 | 180,000 + 3,200; less 9,300 |
| 1040 lines 12e, 15 | 15,750; 158,150 | single standard deduction |
| 1040 line 16 | 30,803 | 2025 single rates on 158,150 |
| 1040 lines 23, 24 | 1,171; 31,974 | Schedule 2 line 21 |
| 1040 lines 25a, 25b, 25d | 32,000; 320; 32,320 | W-2; 200 + 120 |
| 1040 lines 34, 35a | 346 | 32,320 − 31,974 |

Worksheet 2-1 for the Roth IRA limit: AGI 173,900 + the IRA deduction 5,000 =
178,900, past the $165,000 end of the single range, so the limit is 0.

The values in `expected.ts` are locked engine output. A failure means the
engine changed, not that it is wrong.
