# colavaere (synthetic, unverified)

Colavaere Ibarra is a made-up taxpayer. No filed return, benchmark case or IRS
test package stands behind her values. A person checked each line below by
hand against the forms and their instructions, then locked the engine's output.

## Who she is

- Single, a full-year California resident (Chula Vista). One W-2: $72,000
  wages, $7,400 federal and $2,650 California tax withheld.
- She supports her brother Joaquin (26) and her mother Rosa (67). Both live
  all year in Tijuana, Mexico. Neither has an SSN or an ITIN, and neither is
  eligible for one.
- Joaquin has a U.S. mailing box in San Ysidro and comes to San Diego to sell
  crafts to a company. He sends his passport, his Baja California driver's
  license and his voter card.
- Rosa's name at birth (on her birth certificate) is Rosa Elena Quintero
  Lopez. She sends her birth certificate and her voter card.

## Documents

None. The W-2 has no PDF. The identification documents FTB 3568 lists are
copies attached to the return; the engine never reads them, and they have no
official FTB form.

## What it covers

- FTB 3568, two copies: Joaquin (copy 1: lines 3, 5, 6, 7 with three document
  boxes, the foreign tax number and the company) and Rosa (copy 2: line 4, no
  line 5, the birth certificate first).
- Form 540 line 10: "no id" in both SSN cells, two dependents, $950.
- Not covered: a dependent the form cannot identify (line 2a "No" or 2b
  "Yes"), a Canadian resident, the USCIS box, and a child born and died in
  2025. The unit tests cover them (`tests/unit/state/ca/3568/`).
- Signature date: unsupported (no fact holds it).

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1040 line 11a | 72,000 | W-2 box 1 |
| 1040 line 15 | 56,250 | 72,000 − 15,750 standard deduction |
| 1040 line 16 | 7,295 | tax table row 56,250–56,300 (midpoint 56,275) |
| 1040 line 34 | 105 | 7,400 − 7,295 |
| 3568 header | 2025, Colavaere Ibarra, 400000611 | the year; the return's name and SSN |
| 3568 line 1, 2a, 2b | Brother, Yes, No | the dependent fact; the stated answers |
| 3568 line 3 | Joaquin Andres Ibarra Quintero JR, 04/22/1999, Male, Mexico, Tijuana, Baja California | the dependent fact and the answers |
| 3568 line 4 | blank | no other name at birth |
| 3568 line 5 | 4370 Camino de la Plaza, Ste 108, PMB 2214, San Ysidro, CA, 921733041 | ZIP as 9 digits |
| 3568 line 6 | Calle Ignacio Comonfort 2318, Int. 4, Tijuana, Mexico, Baja California, 22105 | stated |
| 3568 line 7 | Mexico; IAQJ990422KT7; boxes 1, 2, 5; Mexico, G48213976, 03/18/2030; Harbor Craft Imports, San Diego, CA | the first document is the passport |
| 3568 copy 2, line 4 | Rosa Elena Quintero Lopez | differs from line 3 (Rosa Elena Ibarra) |
| 3568 copy 2, line 7 | boxes 3 and 5; Registro Civil, Baja California, Mexico | the birth certificate is first; it has no number or date |
| 540 line 10 | 2 × $475 = 950 | Joaquin and Rosa, "no id" |
| 540 line 11 | 1,103 | 153 + 950 |
| 540 line 19 | 66,294 | 72,000 − 5,706 standard deduction |
| 540 line 31 | 2,688 | tax table |
| 540 line 33 | 1,585 | 2,688 − 1,103 |
| 540 line 97 | 1,065 | 2,650 − 1,585 |
