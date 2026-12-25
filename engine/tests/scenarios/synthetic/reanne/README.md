# reanne (synthetic, unverified)

Reanne Corly and Kirstian Dalewyn are made-up taxpayers. Every name, number
and address is invented. No filed return, benchmark case or IRS test package
stands behind the values. A person checked each line below by hand against
the form and its instructions, then locked the engine's output.

## Who they are

- Registered domestic partners, full-year California residents (Davis). Each
  files a federal return as single and takes the federal standard deduction.
  Together they file one California return as married/RDP filing jointly
  (the fact `filing_status.california`), and itemize there. A written
  agreement keeps each partner's earnings separate, so neither reports half
  of the other's.
- This filing is Reanne's: a W-2 of $118,000 (box 16 the same, $4,200 of
  California tax withheld, $1,416 of SDI), $600 of interest, a home loan of
  $150,000 with $6,000 of interest, $2,400 of property tax and $800 of gifts.
  Her own Schedule A is $14,816, under the $15,750 federal standard deduction.
- Kirstian's federal return is stated (`ca_rdp.partner_federal_return`):
  $72,000 of wages, $2,400 of interest ($800 from Treasury notes) and $1,500
  of Oregon bond interest. AGI $74,400.
- Kirstian's California amounts are stated
  (`ca_rdp.partner_california_amounts`): W-2 box 16 $75,000 (California taxes
  the employer's $3,000 HSA contribution), $1,900 withheld, a $1,000
  estimated payment, Schedule CA column B line 2 $800 (Treasury interest),
  column C line 1a $3,000 (the HSA contribution) and line 2 $1,500 (the
  Oregon bonds), and a Schedule A: California tax and SDI $2,764, property
  tax $2,400 and mortgage interest $6,000 on a Truckee cabin (a loan of
  $160,000), gifts $2,000. The couple's debt is under $750,000.
- Stated adjustments: line 1h $0, line 20 $0.

## What it covers

- Form 540 lines 12, 71 and 72 add the partner's stated amounts.
- Schedule CA columns B and C add the partner's part of lines 1a and 2.
- Schedule CA Part II column A combines both partners' Schedules A, with the
  couple's AGI on lines 2 and 23 (FTB Pub. 737, decision schedule-rdp-6).
- The couple itemizes for California while Reanne's federal return takes the
  standard deduction: the Part II box is checked.
- The couple owes tax; the deductions comparison shows the California side.
- No documents: the forms and stated answers have no PDF.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1040 lines 9, 11b | 118,600 | 118,000 + 600 |
| Schedule A lines 5a, 5d, 7 | 5,616; 8,016; 8,016 | 4,200 + 1,416; + 2,400; under the $40,000 cap |
| Schedule A line 17 | 14,816 | 8,016 + 6,000 + 800 |
| RDP line 27 A, B, D | 118,600; 74,400; 193,000 | no adjustment: the two AGIs |
| 540 line 12 | 193,000 | 118,000 + 75,000 |
| 540 line 13 | 193,000 | RDP line 27, column D |
| Schedule CA 1a, 1z col C | 3,000 | Kirstian's HSA contribution |
| Schedule CA 2b col B, C | 800; 1,500 | Kirstian's Treasury interest; Oregon bond interest |
| Schedule CA 27 col B, C | 800; 4,500 | line 10: 800; 3,000 + 1,500 |
| 540 lines 14, 15, 16, 17 | 800; 192,200; 4,500; 196,700 | 193,000 − 800; + 4,500 |
| Part II 2, 3 | 193,000; 14,475 | the couple's AGI; 7.5% (no medical expenses) |
| Part II 5a A, B | 8,380; 8,380 | 5,616 + 2,764; California allows none |
| Part II 5b, 5d, 5e, 7 A | 4,800; 13,180; 13,180; 13,180 | 2,400 + 2,400; the cap for the couple is $40,000 |
| Part II 8a, 8e, 10 A | 12,000 | 6,000 + 6,000 |
| Part II 11, 14 A | 2,800 | 800 + 2,000 |
| Part II 17 A, B | 27,980; 8,380 | 13,180 + 12,000 + 2,800; line 7 column B |
| Part II 18, 26, 28, 29, 30 | 19,600 | 27,980 − 8,380; line 13 is under $504,411; more than $11,412 |
| Part II 23, 24 | 193,000; 3,860 | the couple's AGI; 2% (nothing on line 22) |
| 540 lines 18, 19 | 19,600; 177,100 | Schedule CA line 30; 196,700 − 19,600 |
| 540 line 31 | 9,348 | Schedule Y: 6,403.94 + 9.3% × (177,100 − 145,448) = 9,347.58 |
| 540 lines 7, 11, 32 | 2; 306; 306 | two personal exemptions; AGI under $504,411 |
| 540 lines 33, 35, 48, 64 | 9,042 | 9,348 − 306 |
| 540 lines 71, 72, 78 | 6,100; 1,000; 7,100 | 4,200 + 1,900; Kirstian's 1,000 |
| 540 lines 93, 95 | 7,100 | no use tax, no ISR penalty |
| 540 lines 100, 111, 114 | 1,942 | 9,042 − 7,100 |
