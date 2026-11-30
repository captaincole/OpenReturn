# annoura (synthetic, unverified)

Annoura Selwyn and Alliandre Tremaine are made-up taxpayers. Every name,
number and address is invented. No filed return, benchmark case or IRS test
package stands behind the values. A person checked each line below by hand
against the form and its instructions, then locked the engine's output.

## Who they are

- Registered domestic partners, full-year California residents (San Luis
  Obispo). Each files a federal return as single. Together they file one
  California return as married/RDP filing jointly
  (the fact `filing_status.california`).
- This filing is Annoura's. The engine computes her federal return: a W-2 of
  $95,000 (it includes $4,800 of imputed income for Alliandre's health
  coverage), $1,200 of interest and $500 tax-exempt, $2,400 of dividends
  ($1,800 qualified), a $4,500 short-term loss, $2,000 of unemployment, a
  $7,000 traditional IRA contribution (no workplace plan) and $2,000 of
  student loan interest.
- Alliandre's own federal return is prepared elsewhere and stated line by
  line (`ca_rdp.partner_federal_return`): $38,000 of wages, an IRA
  distribution, a $2,000 capital gain, a pottery studio, a rental house at a
  $12,000 loss, a raffle prize and $30,000 of social security. AGI $66,076.
  Alliandre is 67.
- Stated adjustments: line 1h ($4,800), line 5 $12,000 (a joint Form 8582
  allows none of the rental loss), line 20 $0.

## What it covers

- Schedule RDP columns A (Annoura's Form 1040 and Schedule 1), B (the stated
  return), C and D. Three column C lines are figured for the couple: the
  capital loss limit (7a), the taxable social security (6b) and the student
  loan interest deduction (21).
- Form 540 line 13 from line 27, column D; the header with both partners, the
  California status and the "different from federal" box; lines 7, 9, 11 and 32.
- Schedule CA (540) column A from column D.
- The other Form 540 lines and Schedule CA columns B and C are named gaps:
  they need Alliandre's California amounts (schedule-rdp/QUESTIONS.md).
- No documents: the forms and stated answers have no PDF.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1040 line 9 | 97,600 | 95,000 + 1,200 + 2,400 − 3,000 + 2,000 |
| Schedule 1 line 21 | 1,253 | 2,000 × (1 − (90,600 − 85,000) / 15,000); MAGI 97,600 − 7,000 |
| 1040 line 11b | 89,347 | 97,600 − 7,000 − 1,253 |
| RDP 1a D | 133,000 | 95,000 + 38,000 |
| RDP 1h C, D | (4,800) | stated |
| RDP 1z D | 128,200 | 133,000 − 4,800 |
| RDP 2a, 3a boxes | 500 / 300; 1,800 / 600 | each return's line 2a, 3a |
| RDP 2b, 3b D | 2,000; 3,400 | 1,200 + 800; 2,400 + 1,000 |
| RDP 4b D | 6,000 | Alliandre's IRA distribution |
| RDP 7a C, D | (1,500), (2,500) | D: line 16 (4,500) + 2,000 = (2,500), inside the $3,000 limit. C: (2,500) − ((3,000) + 2,000) = (1,500) |
| RDP b3, b8i, 9a D | 6,000; 500; 500 | Alliandre's studio and prize |
| RDP b5 C, D | 12,000; 0 | stated; (12,000) + 12,000 |
| RDP b7 D | 2,000 | Annoura's unemployment |
| RDP 6b C, D | 1,300; 25,500 | joint worksheet: other income 145,600, half of 30,000, tax-exempt 800, adjustments 7,424; line 7 153,976 over the $44,000 band, so 85% × 30,000 = 25,500; C = 25,500 − 24,200 |
| RDP 10 D | 171,100 | 128,200 + 2,000 + 3,400 + 6,000 + 25,500 − 2,500 + 6,000 + 0 + 2,000 + 500 |
| RDP 15, 20 D | 424; 7,000 | Alliandre's line 15; Annoura's line 20, stated C 0 |
| RDP 21 C, D | 747; 2,000 | MAGI 171,100 − 7,424 = 163,676, under $170,000: the full 2,000; C = 2,000 − 1,253 |
| RDP 26 A, B, C, D | 8,253; 424; 747; 9,424 | 7,000 + 1,253; 424; 747; 424 + 7,000 + 2,000 |
| RDP 27 A, B, D | 89,347; 66,076; 161,676 | 97,600 − 8,253; 66,500 − 424 (the stated AGI); 171,100 − 9,424 |
| 540 line 13 | 161,676 | RDP line 27, column D |
| 540 lines 7, 9, 11 | 2 ($306); 1 ($153); 459 | joint: two exemptions; Alliandre is 65 or older |
| 540 line 32 | 459 | line 13 under the $504,411 joint threshold: no limit |
| Schedule CA col A | 1a 133,000 … 27 161,676 | RDP column D; 2a = 500 + 300; 3a = 1,800 + 600 |
