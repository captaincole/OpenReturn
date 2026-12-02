# jarna (synthetic, unverified)

Jarna and Bryn Teskar are made-up taxpayers. No filed return, benchmark case
or IRS test package stands behind their values. A person checked each line
below by hand against the form and its instructions, then locked the engine's
output.

## Who they are

- Married filing jointly, full-year California residents. They rent a flat in
  San Francisco all year; no one claimed a homeowner's exemption.
- Jarna's W-2: $52,000 wages, $2,100 California tax withheld. Bryn's W-2:
  $38,000 wages, $1,300 withheld. $1,800 of savings interest, with $126 of
  California backup withholding on a Form 592-B.
- Their mail goes to a private mailbox (PMB 212) at a mail center; the flat is
  the principal residence. Jarna filed her 2024 return as Malari. Bryn is a
  junior (JR).
- Small online purchases, none over $1,000: they use the Estimated Use Tax
  Lookup Table.
- They apply $200 of the overpayment to 2026, give $25 (code 405), $195 for a
  parks pass (code 423) and $10 (code 439), and split the refund: $500 to
  checking, the rest to savings.
- A paid preparer, who is also their third party designee. They want voter
  and health care information, and both enroll as organ donors.

## Documents

None. The W-2s and the 1099-INT are facts only; Form 592-B withholding is a
stated answer (no product reads that form), and every other answer is stated.

## What it covers

Form 540 lines finished last: the spouse's suffix, the in-care-of line, the
PMB, the prior name, the principal residence block, line 6 (unchecked),
line 46 (renter's credit), line 73, line 91 from the table, line 98, the
contributions and line 110, lines 116 and 117, the voter, health care and
organ donor boxes, the preparer and the designee. The unit tests
(`tests/unit/state/ca/540/form.test.ts`) cover what one return cannot show:
line 94, line 111 above an overpayment, line 112, the FTB 5805 box, the
AMENDED box, line 6 checked, a foreign address and a qualifying surviving
spouse's child.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1040 line 11 (AGI) | 91,800 | 52,000 + 38,000 + 1,800 |
| 540 line 12 | 90,000 | W-2 box 16 |
| 540 line 17 | 91,800 | no California adjustments |
| 540 line 18, 19 | 11,412, 80,388 | joint standard deduction |
| 540 line 31 | 1,944 | 2025 tax table, joint |
| 540 line 32, 33 | 306, 1,638 | 2 × $153 |
| 540 line 46 | 120 | record: joint, $91,800 ≤ $107,988, rented all year |
| 540 line 47, 48, 64 | 120, 1,518, 1,518 | 1,638 − 120 |
| 540 line 71 | 3,400 | 2,100 + 1,300 |
| 540 line 73 | 126 | Form 592-B |
| 540 line 78 | 3,526 | 3,400 + 126 |
| 540 line 91 | 9 | lookup table, $90,000 to $99,999 |
| 540 line 93, 95 | 3,517 | 3,526 − 9; no ISR penalty |
| 540 line 97 | 1,999 | 3,517 − 1,518 |
| 540 line 98, 99 | 200, 1,799 | stated; 1,999 − 200 |
| 540 codes 405, 423, 439; line 110 | 25, 195, 10; 230 | stated; sum |
| 540 line 111 | blank | line 110 is less than line 99 |
| 540 line 115 | 1,569 | 1,799 − 230 |
| 540 line 116, 117 | 500, 1,069 | stated checking amount; the rest to savings |
