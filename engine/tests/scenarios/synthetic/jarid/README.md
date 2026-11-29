# jarid (synthetic, unverified)

Jarid Vellacourt is a made-up taxpayer. No filed return, benchmark case or
answer key stands behind his values. The lines below were checked by hand
against the forms and their instructions, then the engine's output was locked.

## Who he is

- Single, a full-year California resident (Calexico).
- He owns a steel fabrication shop (Schedule C): $1,200,000 of receipts,
  $150,000 of profit. The receipts are not under $1,000,000, so he is not a
  qualified taxpayer for California's AMTI exclusion and Schedule P (540)
  line 17 is blank (a shop under $1,000,000 would exclude its income from
  AMTI, which the engine does not figure). One site is in Calexico, a former Manufacturing
  Enhancement Area (MEA); one is in El Centro, outside it.
- Seven tenths of the shop's property and four fifths of its payroll are in
  the former MEA (Worksheet I, Section A). Its SIC code is 3441.
- $15,000 of the profit came from jobs in New Mexico. New Mexico taxed it
  ($640), so the shop's California source income is $135,000.
- His 2024 FTB 3808 carried a $12,000 MEA hiring credit to 2025.
- He paid $38,000 of federal and $4,000 of California estimated tax.

## Documents

None. The worksheets of the FTB 3808 booklet stay with his records, and the
amounts come from his books, his asset ledger, his payroll register and his
2024 return. New Mexico's return is not in the engine: its amounts are his
answers.

## What it covers

- FTB 3808: the SIC code, items A to H, line 1a, line 2 and Schedule Z Parts
  I and II.
- The credit is limited twice. Schedule Z line 5 limits it to the tax on the
  MEA business income ($5,855). Schedule P (540) Section A2 line 6 limits it
  to the tax over TMT ($5,453).
- Form 540 line 43 takes code 211; line 44 the New Mexico credit. Schedule S
  line 2 leaves the MEA credit out of the tax.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Sch C line 31 | 150,000 | 1,200,000 − 1,050,000 of expenses |
| Sch SE lines 12, 13 | 21,194; 10,597 | 138,525 × 15.3%; half |
| 1040 line 11a | 139,403 | 150,000 − 10,597 |
| 540 lines 19, 31, 35 | 133,697; 8,872; 8,719 | 139,403 − 5,706; rate schedule; less 153 |
| Sch P lines 21, 23, 24 | 139,403; 46,654; 3,266 | AMTI; less 92,749; × 7% |
| Sch P Part III line 3 | 5,453 | 8,719 − 3,266 |
| 3808 line 2 | 0.7500 | (350,000 ÷ 500,000 + 144,000 ÷ 180,000) ÷ 2 |
| 3808 Sch Z lines 1, 3 | 101,250 | 135,000 × 0.7500 |
| 3808 Sch Z lines 4a, 4b, 5 | 5,855; 8,719; 5,855 | rate schedule on 101,250; 540 line 35; smaller |
| Sch P line 6 (a), (b), (c), (d) | 5,855; 5,453; 0; 402 | smaller of line 5 and 12,000; smaller of (a) and 5,453; 5,453 − 5,453; 5,855 − 5,453 |
| 3808 line 6A (e), (f) | 5,855; 5,453 | line 5; Schedule P column (b) |
| 3808 line 6B (b), (d), (e), (g) | 12,000; 12,000; 5,453; 6,547 | 2024 line 6B (g); no column (c); smaller of 6A (e) and (f); 12,000 − 5,453 |
| 3808 lines 1a, 1b | 5,453; blank | 6A (f); tax under $5,000,000, no election |
| Sch P line 11 | 3,266 | TMT 3,266 + 0 left in column (c) |
| Sch S lines 2, 5, 6 | 3,266; 0.1076; 351 | 8,719 − 5,453; 15,000 ÷ 139,403; 3,266 × 0.1076 |
| Sch S lines 11, 12 | 640; 351 | New Mexico tax; smaller |
| 540 lines 43, 44 | 5,453; 351 | code 211; code 187 |
| 540 lines 47, 48 | 5,804; 2,915 | 5,453 + 351; 8,719 − 5,804 |
| 540 lines 72, 97, 115 | 4,000; 1,085; 1,085 | estimated tax; 4,000 − 2,915 |
| 1040 lines 24, 26, 34 | 37,872; 38,000; 128 | 16,678 + 21,194; estimated tax; overpaid |
