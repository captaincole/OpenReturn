# bodewhin (synthetic, unverified)

Bodewhin Arvanel is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (Fresno).
- She runs a machine shop (Schedule C, PBA code 332700) inside a designated
  geographic area: $1,480,000 of receipts, $1,310,000 of expenses, $790,000
  of them wages.
- Her first qualified hire was in 2023, so her base year is 2022. In 2025 she
  had three qualified full-time employees, each with a Tentative Credit
  Reservation: two hourly hires (one from 2025 with a raise, one from 2024)
  and one salaried 2025 hire at $70,000 a year.
- She owns part of Sycamore Tool Partners LP. Its K-1 passes through an
  $812.40 New Employment Credit.
- Her 2024 FTB 3554 line 26 carried $1,500 to 2025.
- She let a 2023 qualified hire go in 2025 for lack of work, which is no
  exception, so $640 of that employee's credit is recaptured.
- She paid $40,000 of federal and $7,000 of California estimated tax.

## Documents

None. The TCR confirmations and payroll stay with her (Worksheet 1: "Keep for
your records"). The K-1 and her 2024 return are not in the engine: their
amounts are her answers. The K-1 income is left out on purpose: the engine
has no California K-1, so this scenario tests the credit alone.

## What it covers

- FTB 3554 items A to C, every Part I line (part-year hourly employees, one
  over the 2,000-hour cap, and part-year salaried employees), a net increase
  smaller than the qualified employees (line 19 is 0.7244), Worksheet 1 with a
  raise and a salary, line 22 (K-1), line 23 (carryover), line 26 and line 27.
- Schedule P (540) Section A2 line 6, code 234 (a Section A2 credit attaches
  the schedule). The tax over TMT limits the credit, so line 26 carries the rest.
- Form 540 line 43 (code 234) and line 63 (the recapture). Lines 44 and 45 stay
  blank.

## Hand check

| Line                            | Value                                | How                                                                                                                               |
| ------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Sch C line 31                   | 170,000                              | 1,480,000 − 1,310,000                                                                                                             |
| 1040 line 11a                   | 157,990                              | 170,000 − 12,010 (half of the 24,020 SE tax)                                                                                      |
| 3554 lines 1 to 4               | 10; 2; 3,200; 1.6000                 | 1,200 + 2,100 capped at 2,000; ÷ 2,000                                                                                            |
| 3554 lines 5 to 8               | 1; 30; 0.5769; 12.1769               | 30 ÷ 52; 10 + 1.6000 + 0.5769                                                                                                     |
| 3554 lines 9 to 12              | 12; 3; 3,700; 1.8500                 | 12 full-year (Corlan among them); 1,000 + 1,800 (Tamsin, hired in March) + 900; ÷ 2,000                                           |
| 3554 lines 13 to 16             | 1; 26; 0.5000; 14.3500               | Iselle's 26 weeks ÷ 52; 12 + 1.8500 + 0.5000                                                                                      |
| 3554 lines 17, 18, 19           | 2.1731; 3; 0.7244                    | 14.3500 − 12.1769; three employees; 2.1731 ÷ 3                                                                                    |
| Worksheet 1                     | 1,181.25; 393.75; 3,675.00; 3,731.00 | (27.00 − 24.75) × 1,500 × 35%; (28.50 − 24.75) × 300 × 35%; (30.00 − 24.75) × 2,000 × 35%; (70,000 ÷ 2,000 − 24.75) × 1,040 × 35% |
| 3554 lines 20, 21               | 8,981; 6,506                         | sum; 8,981 × 0.7244 = 6,505.84                                                                                                    |
| 3554 lines 22, 23, 24           | 812; 1,500; 8,818                    | 812.40 rounded; 2024 line 26; 6,506 + 812 + 1,500                                                                                 |
| 540 lines 17, 19, 31, 35        | 157,990; 152,284; 10,601; 10,448     | less 5,706; rate schedule; less 153                                                                                               |
| Sch P lines 21, 23, 24          | 157,990; 65,241; 4,567               | AMTI; less 92,749; × 7%                                                                                                           |
| Sch P Part III line 3           | 5,881                                | 10,448 − 4,567                                                                                                                    |
| Sch P line 6 (a), (b), (c), (d) | 8,818; 5,881; 0; 2,937               | 3554 line 24; smaller of 8,818 and 5,881; 5,881 − 5,881; 8,818 − 5,881                                                            |
| 3554 lines 25a, 25b, 25c, 26    | 5,881; 0; 0; 2,937                   | Sch P line 6 (b); not a corporation; line 35 under $5,000,000; 8,818 − 5,881                                                      |
| 3554 line 27, 540 line 63       | 640                                  | stated recapture                                                                                                                  |
| 540 lines 43, 47, 48            | 5,881; 5,881; 4,567                  | code 234; 10,448 − 5,881                                                                                                          |
| 540 lines 64, 72, 97            | 5,207; 7,000; 1,793                  | 4,567 + 640; estimated tax; 7,000 − 5,207                                                                                         |
