# barmellin — a made-up filer of every part of Form 5695 (synthetic)

Barmellin Quillfeather is single and lives in Reno, Nevada. Every name, address, QMID and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the 2025 form instructions, then locked (`verification: "unverified"`).

She has one W-2. In 2025 she put residential clean energy property in her home (Form 5695 Part I): solar panels, a solar water heater, a geothermal heat pump, a 13.5 kWh battery and a fuel cell. A wind turbine and a 2.5 kWh battery went in at her cabin. Her housemate paid part of the fuel cell. She has a credit carried from her 2024 Form 5695. She also made home improvements (Part II) at her main home and at three other homes she uses: doors, windows, insulation, air conditioners, water heaters, furnaces, heat pumps, biomass stoves, two pieces of enabling property and an energy audit. The housemate also paid half of one heat pump. The return is federal only: Nevada has no income tax.

The scenario fills every line of Form 5695 that her facts reach, Schedule 3 lines 5a and 5b, and Form 1040 line 20. The tax limits Part I, so line 16 carries $7,243 to 2026. The branches she does not take are unit tests (`tests/unit/federal/5695/`).

Forms that file: Form 1040, Schedule 3, Form 5695.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Sierra Basin Water Authority | box 1 $95,000, box 2 $11,200 |
| Part I, her answers | solar $18,000, solar water $4,200, wind $6,500 (cabin), geothermal $9,000, batteries $11,000 (13.5 kWh) and $1,800 (2.5 kWh, cabin), fuel cell $6,000 of $9,000, 1.7 kW |
| 2024 Form 5695 line 16 | $1,250 |
| Part II invoices (six) | listed in `facts.ts`; Section B at four homes |
| Her answers | main home in the U.S., original user, lasts 5 years, not new construction, enabling property installed in 2025 |

None of the inputs has a PDF: the invoices are stated as the invoices print them, and Part I has no official document.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 5695 lines 1 to 4 | stated costs | 18,000; 4,200; 6,500; 9,000 |
| 5695 line 5a, 5b | one battery of 3 kWh or more: Yes; only that battery | Yes; 11,000 |
| 5695 lines 6a, 6b | 48,700 × 30% | 48,700; 14,610 |
| 5695 line 8 | $1,667 × 3 half kW = 5,001 × 6,000 / 9,000 | 3,334 |
| 5695 lines 9, 10, 11 | 3,334 × 30% = 1,000; 1.7 kW claims 1.5 kW × $1,000; the smaller | 1,000; 1,500; 1,000 |
| 5695 lines 12, 13 | carryforward; 14,610 + 1,000 + 1,250 | 1,250; 16,860 |
| 1040 lines 15, 16, 18 | 95,000 − 15,750; tax table 79,250–79,300, single | 79,250; 12,355; 12,355 |
| 5695 line 14 | 12,355 − 5695 line 32 (2,738); no other listed credit | 9,617 |
| 5695 lines 15, 16 | smaller of 16,860 and 9,617; 16,860 − 9,617 | 9,617; 7,243 |
| 5695 line 18b | 2,000 × 30% | 600 |
| 5695 lines 19a to 19h | 1,150 → 345, at most 250; 900 + 640; 520; 2,060 × 30% = 618; 868, at most 500 | 250; 1,540; 520; 618; 500 |
| 5695 lines 20a to 20d | 780 + 610 + 455 + 430; 325; 2,600 × 30% = 780, at most 600 | 2,275; 325; 600 |
| 5695 lines 22d, 23d, 24d | 5,000, 3,850 and 5,000 × 30%, each at most 600 | 600; 600; 600 |
| 5695 line 25b, 25c, 25e | codes E and F; 1,700 + 450; 645, at most 600 | E, F; 2,150; 600 |
| 5695 line 26c | 400 × 30% | 120 |
| 5695 lines 27, 28 | 600 + 500 + 600 + 600 + 600 + 600 + 600 + 120; at most 1,200 | 4,220; 1,200 |
| 5695 line 29g | 6,000 + 2,500 + 3,800 + 2,200 + 4,000 + 1,500 | 20,000 |
| 5695 line 29h | 6,000, at most 2,000; joint occupants: 2,000 × 20,000 / 26,000 | 1,538 |
| 5695 lines 30, 31, 32 | 1,200 + 1,538; 12,355 − 0; the smaller | 2,738; 12,355; 2,738 |
| Schedule 3 lines 5a, 5b, 8 | 5695 lines 15 and 32 | 9,617; 2,738; 12,355 |
| 1040 lines 20, 22, 35a | Schedule 3 line 8; 12,355 − 12,355; all withholding refunded | 12,355; 0; 11,200 |
