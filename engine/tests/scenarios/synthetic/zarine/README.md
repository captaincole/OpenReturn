# zarine (synthetic, unverified)

Zarine Ashgrove is a made-up taxpayer. Her tribe, its rancheria, the
employers and every amount are invented. No filed return, benchmark case or
IRS test package stands behind her values. A person checked each line below
by hand against the forms and their instructions, then locked the engine's
output.

## Who she is

- Single, a full-year California resident (Lake County).
- An enrolled member of the Cedar Hollow Band of Indians, a made-up federally
  recognized California tribe. She lived in her own house in Lakeport until
  February 14, then on her tribe's rancheria (to August 31) and on its upper
  tract (from September 1).
- W-2s: $41,800 from the tribe's casino on the rancheria (from March 1) and
  $9,600 from the tribal council (from September). Both are exempt.
- W-2: $4,350 from a school district off the rancheria (January and February).
  California taxes it.
- 1099-MISC box 3: $16,000 of per capita payments from her tribe, paid each
  quarter from March. Exempt: she lives in her own tribe's Indian country.
- She owns her old house in Lakeport (her brother lives there) and a cabin in
  Cobb. Both are outside Indian country.

## Documents

None made. The W-2s and the 1099-MISC are document kinds the product reads
already; this scenario has no PDF for them. The certification (FTB 3504) is
the member's answers.

## What it covers

- FTB 3504: the header, line 1, both rows of line 2, the designee's name and
  title, all three rows of line 4, both properties of line 5, the print name.
  The two signature dates are gaps (written by hand).
- Schedule CA (540): line 1a and line 1z column B (the exempt wages), line 8z
  column B (the per capita income) with "FTB 3504" on line 8z, line 9a, line
  10 and line 27 column B.
- Form 540 line 14, and California AGI from the one taxable W-2.
- Not covered here: military pay, other earned income, a spouse who is a
  member. The unit tests cover them.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1040 line 1a | 55,750 | 41,800 + 9,600 + 4,350 |
| Schedule 1 line 8z | 16,000 | 1099-MISC box 3 |
| 1040 line 11 (AGI) | 71,750 | 55,750 + 16,000 |
| 1040 line 15, 16 | 56,000, 7,240 | 71,750 − 15,750; tax table |
| 1040 line 25d, 37 | 6,420, 820 | 3,900 + 700 + 220 + 1,600 withheld; 7,240 − 6,420 |
| 3504 line 4 (d) | 41,800 / 9,600 / 16,000 | the stated qualifying amounts |
| Schedule CA line 1a, 1z column B | 51,400 | 41,800 + 9,600 |
| Schedule CA line 8z, 9a column B | 16,000 | per capita, all of line 8z column A |
| Schedule CA line 10, 27 column B | 67,400 | 51,400 + 16,000 |
| 540 line 14 | 67,400 | Schedule CA line 27 column B |
| 540 line 15, 17 | 4,350 | 71,750 − 67,400: the school district wages |
| 540 line 18, 19 | 5,706, 0 | standard deduction; 4,350 − 5,706 is below 0 |
| 540 line 32, 35 | 153, 0 | one personal exemption credit; no tax |
| 540 line 71, 115 | 48 | W-2 box 17, all refunded |
