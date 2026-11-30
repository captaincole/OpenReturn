# zaida (synthetic, unverified)

Zaida Fenmarsh is a made-up taxpayer. No filed return, benchmark case or FTB
example stands behind her values. A person checked each line below by hand
against the form and its instructions, then locked the engine's output.

## Who she is

- Single, a full-year California resident (Sacramento). One W-2: $72,000
  wages, $3,900 of California tax withheld (box 17).
- She amends her 2025 Form 540. The original return entered $3,100 of
  withholding and a $60 renter's credit she did not qualify for: $625
  overpaid, a $525 refund and $100 applied to 2026 estimated tax.
- The FTB disallowed the renter's credit and billed $60, which she paid.
- She applies $200 of the new refund to 2026 estimated tax.

## What it covers

- Schedule X Part I on the refund side: lines 2 to 6, 9, 10 and 11. Line 4
  reads the corrected Form 540 line 115. Part II box g and the explanation.
- Not covered: the amount-owed side (lines 1, 7, 8a to 8c), Form 540 2EZ and
  Form 540NR. The unit tests cover them.
- The engine does not prepare an amended return: Form 540 prints without its
  AMENDED box (a gap on that form). Schedule X sends nothing back to it.
- No documents: the original return's results are stated answers.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 540 line 19 | 66,294 | 72,000 − 5,706 standard deduction |
| 540 line 64 | 2,535 | 2,688 tax − 153 exemption credit |
| 540 line 115 | 1,365 | 3,900 withheld − 2,535 |
| X line 1 | blank | Form 540 line 111 is blank: nothing owed |
| X line 2 | 625 | 525 refund + 100 applied (original return) |
| X line 3 | 625 | line 1 + line 2 |
| X line 4 | 1,365 | Form 540 line 115 |
| X line 5 | 60 | 0 with the return + 60 after it |
| X line 6 | 1,425 | 1,365 + 60 |
| X line 7, 8a–8c | blank | line 3 is not more than line 6 |
| X line 9 | 800 | 1,425 − 625 (the $800 withholding error) |
| X line 10 | 200 | stated, not more than line 9 |
| X line 11 | 600 | 800 − 200 |
| X Part II | box g | error on original return, with the explanation |
