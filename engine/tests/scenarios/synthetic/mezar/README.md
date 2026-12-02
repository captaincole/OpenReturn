# mezar (synthetic, unverified)

Mezar Tavreen JR and Jorin Tavreen III are made-up taxpayers. No filed
return, benchmark case or IRS test package stands behind their values. Each
Form 540 2EZ and Schedule X line below was checked by hand against the form
and its booklet, then the engine's output was locked.

## Who they are

- Married filing jointly, full-year California residents. They own their home
  in Carmichael. Their mail goes to a mail center in Sacramento: an in-care-of
  line and private mailbox 318.
- Both changed their last name when they married in 2025. Mezar filed his 2024
  return as Dahl-Tavreen, Jorin as Albar.
- Mezar has a W-2: $86,400 of California wages, $3,120 of California tax
  withheld. Jorin has a W-2: $44,250, $1,185 withheld. Bank interest $712.60.
- No dependents; no one can claim either of them. Use tax $31. Full-year
  health coverage. The refund goes to one checking account.
- A paid preparer prepared the return.
- This return is amended. The original return left out Jorin's withholding,
  showed $973 owed, and they paid it.

## Documents

No PDF. The W-2s and the 1099-INT are forms Cade already reads. The header
answers, the preparer and the original return's results are stated answers
(existing fact kinds).

## What it covers

- The Form 540 2EZ fields ruled on 2026-12-02: the AMENDED box, both
  suffixes, the additional information line, the PMB, both prior names, the
  residence block apart from the mailing address, the paid preparer block, and
  line 37 from Schedule X line 11. The date signed stays blank.
- The foreign address and the qualifying surviving spouse's child name cannot
  share this return; the unit tests cover them
  (`tests/unit/state/ca/540-2ez/headerAndSigning.test.ts`).

## Hand check

| Line | Value | How |
| --- | --- | --- |
| AMENDED | checked | Schedule X files |
| Suffix, spouse suffix | JR, III | stated |
| Prior names | Dahl-Tavreen, Albar | stated |
| Residence | 71 Willowcrest Way, Carmichael, CA 95608 | the box is unchecked |
| 9 | 130,650 | 86,400 + 44,250, W-2 box 16 |
| 10 | 713 | $712.60 rounded |
| 16 | 131,363 | 130,650 + 713 |
| 17 | 4,062 | joint table, 131,363–131,462, 0 dependents |
| 21 | 4,062 | no credits (no senior, no rent) |
| 22, 25 | 4,305 | 3,120 + 1,185 |
| 26 | 31 | stated use tax |
| 28, 30 | 4,274 | 4,305 − 31 |
| 32, 36 | 212 | 4,274 − 4,062 |
| Sch X 4, 5, 6 | 212, 973, 1,185 | line 36; paid with the original; 212 + 973 |
| Sch X 3, 9, 11 | 0, 1,185, 1,185 | no original refund; 1,185 − 0 |
| 37 | 1,185 | Schedule X line 11, all to checking |
| Preparer | Gareth Holloway, 9165550177, Holloway Tax Practice, P01234567, 123456803 | stated; phone and FEIN as digits |
| Form 1040 line 16 | 11,801 | MFJ table on 99,863 (131,363 − 31,500) |
