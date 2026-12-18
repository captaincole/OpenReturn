# edelle — a homebuilder claims the energy efficient home credit (synthetic)

Edelle Marrowick is single and lives in New Braunfels, Texas. Every name, address and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Form 8908 and its instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

Edelle is a limited partner in Guadalupe Bend Builders LP, a homebuilder. She works in it full time, so she materially participates and is a real estate professional. Its Schedule K-1 (Form 1065) reports $240,000 of ordinary income (box 1) and a $7,500 energy efficient home credit (box 15 code AM).

In 2025 she had three rental buildings built on her own land, owned them during construction, and leased every unit for use as a residence:

- Property A, a house (Energy Star Residential New Construction), leased from March 1: line 1.
- Property B, a fourplex built with prevailing wages (Energy Star Multifamily): units 1 and 2 Energy Star (line 3), units 3 and 4 zero energy ready homes (line 4). Leased from May 1.
- Property C, a triplex built without prevailing wages: unit A Energy Star (line 5, its certificate was reissued once), units B and C zero energy ready homes (line 6). Leased from August 1.

Each home's credit lowers the cost of its building, the basis Form 4562 and Schedule E depreciate. She materially participates in the rentals, so they are not passive and neither is the credit.

Each fourplex unit on line 3 or 4 has its own Form 7220 (`pwa.facility.gruene-unit-1` to `-4`: a quarter of the framing crew's payroll, no corrections, no penalties), so the four units take the increased credit.

Forms that file: Form 1040, Schedules 1, 2, 3 and E, Forms 3800, 4562 (one for each property; the golden and `expected.ts` hold the first), 6251, 7220 (one for each fourplex unit; the golden and `expected.ts` hold unit 1's) and 8908.

Simplifications: the home facts are stated answers from the leases and the raters' certificates, which no official form holds. The K-1 has no QBI statement, so the return has no QBI deduction. Line 2 (a single-family zero energy ready home) stays blank: Schedule E holds three properties.

Documents: `docs/01-schedule-k1-guadalupe-bend-builders.pdf` (made by `generate-docs.ts` with the existing K-1 generator).

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8908 items A, B, C | every home answers Yes | Yes |
| 8908 item D | three certifiers | 3 |
| 8908 item E | Part II column (c): 3 + 4 + 1; equals 1a + 3a + 4a + 5a + 6a | 8 |
| 8908 lines 1a, 1b | 1 × $2,500 | 1; 2,500 |
| 8908 lines 3a, 3b | 2 × $2,500 | 2; 5,000 |
| 8908 lines 4a, 4b | 2 × $5,000 | 2; 10,000 |
| 8908 lines 5a, 5b | 1 × $500 | 1; 500 |
| 8908 lines 6a, 6b | 2 × $1,000 | 2; 2,000 |
| 8908 line 7 | K-1 box 15 code AM | 7,500 |
| 8908 line 8 | 2,500 + 5,000 + 10,000 + 500 + 2,000 + 7,500 | 27,500 |
| 8908 Part II | Hill Country (3 homes), Lone Star ZERH (4), Balcones (1, 1 modified) | as listed |
| 8908 Part III | the eight units, in the order recorded | as listed |
| 4562 (A) line 19i basis | 360,000 − 2,500 | 357,500 |
| Schedule E line 18 A | 357,500 ÷ 27.5 × 9.5 ÷ 12 (mid-month, March) | 10,292 |
| Schedule E line 18 B | (1,100,000 − 15,000) ÷ 27.5 × 7.5 ÷ 12 | 24,659 |
| Schedule E line 18 C | (780,000 − 2,500) ÷ 27.5 × 4.5 ÷ 12 | 10,602 |
| Schedule E line 21 A, B, C | rents less expenses and depreciation | 7,908; 14,741; 6,898 |
| Schedule E lines 26, 32, 41 | 29,547; 240,000; 269,547 | 269,547 |
| Form 1040 lines 11a, 15 | 269,547; less 15,750 | 253,797 |
| Form 1040 line 16 | 2025 single rate schedule on 253,797 | 58,376 |
| Form 6251 lines 4, 6, 7 | 253,797 + 15,750; less 88,100; × 26% | 269,547; 181,447; 47,176 |
| Form 3800 line 1p, column (e) | 20,000 own homes + 7,500 K-1 | 27,500 |
| Form 3800 line 13 | 25% × (58,376 − 25,000) | 8,344 |
| Form 3800 lines 16, 17, 38 | 58,376 − the greater of 8,344 and 47,176 | 11,200 |
| Schedule 3 line 6a; Form 1040 line 20 | Form 3800 line 38 | 11,200 |
| Form 1040 lines 22, 24, 37 | 58,376 − 11,200 | 47,176 |

The rest of the credit ($16,300) carries forward. Form 3800 Part V lists the K-1 row before the own homes' row, as for every form added after Form 8820 (`3800/sources.ts`): the K-1 uses $7,500 and the homes $3,700.

Depreciation is the straight-line formula the engine uses, not the IRS percentage table, which gives a few dollars more (Table A-6: $10,292, $24,662, $10,605).
