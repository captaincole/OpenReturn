# gitara (synthetic, unverified)

Gitara Moordale is a made-up taxpayer. No filed return, benchmark case or
IRS test package stands behind her values. The lines below were checked by
hand against the forms and their instructions, then the engine's output was
locked.

## Who she is

- Single, a full-year California resident (Fresno). One W-2: $420,000.
- She owns two low-income housing buildings outright. The eligible basis of
  each fell in 2025, so Part III recomputes both:
  - Elm View (BIN CA-23-04711), placed in service June 2023, not federally
    subsidized, credit year 3 at the 9% Treasury percentage. The CTCAC
    certificate designates $36,000.
  - Cedar Court (BIN CA-22-08152), placed in service March 2022, federally
    subsidized from the 2020 allocation, credit year 4 (3%). The certificate
    designates $15,000.
- She is not a real estate professional, so both buildings are passive.
- K-1 credits: Sierra Vista Homes Inc (100S, passive) $2,400.40; the Alder
  Family Trust (541, not passive, her answer) $1,150.60; Kings Canyon Housing
  Partners LP (565, passive) $5,300. Her 2024 FTB 3521 carried $4,000.
- Sierra Vista also passes her a $1,000 College Access credit (FTB 3592), and
  Kings Canyon an $800 natural heritage credit (FTB 3503). Three credits, so
  Schedule P (540) files.

## Documents

None. The CTCAC certificates and the K-1s are not in the engine: their
amounts are her answers. The rental and K-1 income is left out, so this
scenario tests the credits. The W-2 has no PDF.

## What it covers

- FTB 3521: header, line 1 (Yes), lines 2 to 13, the three K-1 rows of line 3,
  Part III columns (a) to (c). The header BIN is a gap (five buildings; the
  form asks for an attached list).
- FTB 3801-CR lines 3a, 3c, 5, 7 and 17 from FTB 3521 line 5.
- Schedule P (540) Section B2: 235 on line 16, 213 on line 17, 172 on line 18.
- Form 540 line 45.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| FTB 3521 line 17 (a) | 83.33% | smaller of 10/12 units and 8,000/9,200 sq ft |
| line 18 (a) | 374,985 | 450,000 × .8333 |
| line 19 (a) | 9% | years 1 to 3: the Treasury percentage |
| line 20 (a) | 33,749 | 374,985 × .09 = 33,748.65 |
| line 17 (b) | 90% | smaller of 18/20 units and 14,000/15,000 sq ft |
| line 18 (b) | 540,000 | 600,000 × .90 |
| line 19 (b) | 3% | year 4 of the 2020 allocation |
| line 20 (b) | 16,200 | 540,000 × .03 |
| lines 16 (c), 20 (c) | 1,050,000; 49,949 | totals |
| line 2 | 48,749 | smaller of 36,000 and 33,749, plus smaller of 15,000 and 16,200 |
| line 3 | 8,851 | 2,400 + 1,151 + 5,300, each K-1 rounded (A153) |
| line 4 | 57,600 | 48,749 + 8,851 |
| line 5 | 56,449 | buildings 48,749 + Sierra Vista 2,400 + Kings Canyon 5,300 |
| line 6 | 1,151 | the trust |
| line 7 | 56,449 | FTB 3801-CR line 17: no dollar limit on the housing credit (A56) |
| line 8 | 4,000 | her 2024 line 13 |
| lines 9, 11 | 61,600 | 1,151 + 56,449 + 4,000; line 10 is 0 |
| Form 540 line 35 | 35,396 | tax on 414,294; exemption credit phased out |
| Schedule P lines 16, 17 | 1,000; 800 | used in full; tax left 33,596 |
| line 12a | 33,596 | Schedule P line 18 column (b), the tax left |
| line 13 | 28,004 | 61,600 − 33,596 |
| Form 540 line 45 | 35,396 | 1,000 + 800 + 33,596; line 48 is 0 |
