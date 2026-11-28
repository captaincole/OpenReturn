# padan (synthetic, unverified)

Padan Vellacourt is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (Fresno).
- She runs a fresh produce distribution business (Schedule C): $260,000 of
  receipts and $123,000 of expenses. Her $31,000 of car and truck expenses
  include $14,800 of actual costs for hauling donated produce to two food
  banks. Each food bank gave her a certificate.
- She owns part of Kings River Packing LP. Its K-1 passes through a $1,150.40
  donated agricultural products transportation credit.
- Her 2024 FTB 3547 line 8 carried $2,300 to 2025.
- She paid $28,000 of federal and $5,000 of California estimated tax.

## Documents

None. The food banks' certificates stay with her (the instructions say to
keep them), and the costs come from her trip log. The K-1 and her 2024 return
are not in the engine: their amounts are her answers. The K-1 income is left
out on purpose: the engine has no California K-1, so this scenario tests the
credit alone (as `javindhra` does).

## What it covers

- FTB 3547 lines 1 to 8 by the actual method: her own credit, the K-1 credit
  and the carryover. The tax over TMT limits the credit, so line 8 carries the
  rest.
- Schedule P (540) Section A2 line 6, code 204 (a Section A2 credit attaches
  the schedule).
- Schedule CA (540) line 3 column C (the Schedule C deduction for the same
  costs, less line 2) and line 5 column C (the K-1 credit).
- Form 540 line 43: code 204. Lines 44 and 45 stay blank.
- The sister scenario `jori` covers the mileage method, Schedule F, Schedule
  CA line 6 and a credit used in full.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch C line 31 | 137,000 | 260,000 − 123,000 |
| Sch SE lines 4a, 12, 13 | 126,520; 19,357; 9,679 | 137,000 × 92.35%; × 15.3%; half |
| 1040 line 11a | 127,321 | 137,000 − 9,679 |
| 3547 line 1, 2 | 14,800; 7,400 | actual costs; × 50% |
| 3547 lines 3, 4, 5, 6 | 1,150; 8,550; 2,300; 10,850 | 1,150.40 rounded; 7,400 + 1,150; 2024 line 8; 8,550 + 2,300 |
| Sch CA line 3 col C, line 5 col C | 7,400; 1,150 | 3547 line 2; 3547 line 3 |
| 540 lines 16, 17, 19 | 8,550; 135,871; 130,165 | 7,400 + 1,150; 127,321 + 8,550; less 5,706 |
| 540 lines 31, 33, 35 | 8,544; 8,391; 8,391 | rate schedule; less 153 |
| Sch P lines 21, 23, 24 | 135,871; 43,122; 3,019 | AMTI; less 92,749; × 7% |
| Sch P Part III line 3 | 5,372 | 8,391 − 3,019 |
| Sch P line 6 (a), (b), (c), (d) | 10,850; 5,372; 0; 5,478 | 3547 line 6; smaller of 10,850 and 5,372; 5,372 − 5,372; 10,850 − 5,372 |
| 3547 lines 7a, 7b, 7c, 8 | 5,372; 0; 0; 5,478 | Sch P line 6 (b); not a corporation; line 35 under $5,000,000; 10,850 − 5,372 |
| Sch P line 11 | 3,019 | 3,019 + 0 |
| 540 lines 43, 47, 48 | 5,372; 5,372; 3,019 | code 204; 8,391 − 5,372 |
| 540 lines 72, 97, 115 | 5,000; 1,981; 1,981 | estimated tax; 5,000 − 3,019 |
