# tiana (synthetic, unverified)

Tiana Rosswell is a made-up taxpayer. No filed return, benchmark case or
IRS test package stands behind her values. The lines below were checked by
hand against the forms and their instructions, then the engine's output was
locked.

## Who she is

- Single, a full-year California resident (Sacramento). One W-2: $150,000.
- The Rosswell Family Trust passes her a $2,500 California low-income housing
  credit on a Schedule K-1 (541). She says it is not from a passive activity.
- Her 2024 FTB 3521 carried $3,000.

## Documents

None. The K-1 is not in the engine: its credit is her answer, and its income
is left out. The W-2 has no PDF.

## What it covers

- FTB 3521 with no passive credit, so FTB 3801-CR does not file: the
  Beneficiary row of line 3, lines 3 to 13, the header BIN of one building.
- One credit, so Form 540 line 43 takes it (name, code 172, amount).
- `gitara` covers the buildings, Part III and Schedule P (540).

## Hand check

| Line | Value | How |
| --- | --- | --- |
| FTB 3521 line 3 | 2,500 | the trust's K-1 |
| line 4 | 2,500 | no building of her own |
| lines 5, 7 | 0 | nothing passive |
| line 6 | 2,500 | 2,500 − 0 |
| line 8 | 3,000 | her 2024 line 13 |
| lines 9, 11 | 5,500 | 2,500 + 0 + 3,000; line 10 is 0 |
| Form 540 line 35 | 9,705 | tax 9,858 on 144,294, less the 153 exemption credit |
| line 12a | 5,500 | less than the tax |
| line 13 | 0 | 5,500 − 5,500 |
| Form 540 line 43 | Low-Income Housing, 172, 5,500 | one credit |
| Form 540 line 48 | 4,205 | 9,705 − 5,500 |
