# leya (synthetic, unverified)

Leya Calderwick is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind her values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who she is

- Single, a full-year California resident (Eureka).
- She runs a music lesson studio (Schedule C) in a storefront built in 1962:
  $66,500 of receipts. In 2025 the studio built a ramp over its front step
  ($520, repairs) and paid a sign language interpreter for a deaf student
  ($220, contract labor). Its 2024 receipts were $49,000, so it is an
  eligible small business.
- She is a partner in Old Town Second Street Partners. Its Schedule K-1 (565)
  passes through a $40 California disabled access credit.
- Her 2024 FTB 3548 line 10 carried $400 to 2025.
- She paid $4,000 of federal estimated tax and no California estimated tax.

## Documents

None. The expenditures and the 2024 receipts come from the studio's books
and invoices, which no official form holds. The K-1 and her 2024 return are
not in the engine: their amounts are her answers. The K-1's income is left
out on purpose: the engine has no California K-1, so the scenario tests the
credit alone.

## What it covers

- FTB 3548 lines 1 to 10. Line 6 stops at $125, so the K-1 credit is lost.
  Line 9a is limited by the tax, and line 10 carries the rest. Lines 9b and
  9c print 0.
- Schedule P (540) Section A2 line 6 (code 205), which the credit attaches.
- Form 540 line 43 (name, code, amount).
- Schedule CA (540) line 3: column B gives back the $245 federal credit that
  came off Schedule C; column C takes off the $125 California credit.
- Federal Form 8826, Form 3800 line 1e and Schedule 3 line 6a, from the same
  expenditure facts.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 8826 lines 1, 3, 6 | 740; 490; 245 | 520 + 220; 740 − 250; × 50% |
| Sch C lines 11, 21 | 2,527; 1,728 | 2,600 − 73; 1,900 − 172 (line 6 split by expenditures) |
| Sch C line 31 | 40,145 | 66,500 − 26,355 |
| Sch SE lines 12, 13 | 5,672; 2,836 | 37,074 × 15.3%; half |
| 1040 line 11a | 37,309 | 40,145 − 2,836 |
| 3548 lines 1, 3, 4 | 740; 250; 125 | the 8826 line 1 total; smaller of 740 and 250; × 50% |
| 3548 lines 5, 6 | 40; 125 | the K-1; 125 + 40, but not more than 125 |
| 3548 lines 7, 8 | 400; 525 | 2024 line 10; 125 + 400 |
| Sch CA line 3 B, C | 245; 125 | federal line 6; FTB 3548 line 4 (decision A139) |
| 540 lines 14, 16, 17 | 245; 125; 37,189 | 37,309 − 245 + 125 |
| 540 lines 19, 31, 35 | 31,483; 624; 471 | 37,189 − 5,706; tax table; less 153 |
| Sch P lines 21, 24 | 37,189; 0 | AMTI; under the 92,749 exemption |
| Sch P Part III line 3 | 471 | 471 − 0 |
| Sch P line 6 (a), (b), (c), (d) | 525; 471; 0; 54 | line 8; smaller of 525 and 471; 471 − 471; 525 − 471 |
| 3548 lines 9a, 9b, 9c, 10 | 471; 0; 0; 54 | Sch P line 6 (b); not a corporation; tax under $5,000,000; 525 − 471 |
| 540 lines 43, 47, 48 | 471; 471; 0 | code 205; 471; 471 − 471 |
| 1040 lines 16, 20, 24, 37 | 1,829; 245; 7,256; 3,256 | tax table on 17,247; 8826 via 3800; 1,584 + 5,672; 7,256 − 4,000 |
