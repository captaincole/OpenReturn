# merise — RSUs sold with a broker basis of $0 (synthetic)

Merise Haldane is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key (`verification: "unverified"`). The expected values were worked out by hand from the forms and instructions before the engine ran, and the engine matched each one. The return is federal only: Texas has no income tax.

Her employer pays part of her salary in restricted stock units (RSUs). Two lots vested in 2025, and she sold both in 2025. Their value at vesting, $20,000, is in box 1 of her W-2. The broker may not add it to the basis (`irs-1099b-inst-2025::sec::box-1e-cost-or-other-basis::b09`), so the Form 1099-B prints $0. Form 8949 keeps the $0, with code B and the correction in column (g) (`irs-8949-inst-2025::sec::part-ii::b23`, b31).

With no correction, the $20,000 is taxed twice: the gain is $21,000 and the total tax is $64,441. The correct gain is $1,000 and the correct total tax is $56,779, which is $7,662 less.

Forms that file: Form 1040, Schedules 2 and D, Forms 8949, 8959 and 8960.

## Input documents

`generate-docs.ts` makes the three PDFs from the objects that `facts.ts` holds.

| Document | Amounts |
| --- | --- |
| `01-w2-tremalking.pdf` | box 1 $262,000, box 2 $55,000, box 5 $262,000, box 6 $4,357, box 14 RSU $20,000 |
| `02-1099-b-windfinder.pdf` | 100 shares sold for $8,700 and 120 shares sold for $12,300, each with box 1e $0; short-term, covered |
| `03-stock-plan-supplement.pdf` | income that was in wages: $8,000 (100 × $80) and $12,000 (120 × $100) |

### Compared with real examples

- [IRS Form 1099-B (2025)](https://www.irs.gov/pub/irs-pdf/f1099b.pdf): the box numbers and names, and the Copy B notice. The broker's table replaces the official grid, as brokers' substitute statements do.
- [E*TRADE from Morgan Stanley, US tax guide](https://www.onelineage.com/sites/default/files/2025-12/ETRADE%20-%20US%20taxguide.pdf): its sample Form 1099-B has the same columns. The supplement has the 13 columns of its sample "Stock Plan Transactions Supplement", and its line that says the information is not on the Form 1099-B. Its table states a Form 1099-B basis of $0 for RSUs.
- [Computershare participant tax guide](https://content-assets.computershare.com/eh96rkuu9740/2eHyjVrjXczBoxiRpZSWps/c1c35b95f6271a14f57d5dcd50d9fc9d/Computershare-Participant-Tax-Guide.pdf): its sample Form 1099-B has one row for each lot and the same boxes. It says that an insert with the Form 1099-B explains the cost basis.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8949 Part I, box A, row 1 | 8,700 − 0 − 8,000 (B) | 700 |
| 8949 Part I, box A, row 2 | 12,300 − 0 − 12,000 (B) | 300 |
| 8949 line 2 | (d), (e), (g), (h) | 21,000; 0; −20,000; 1,000 |
| Schedule D lines 1b, 7, 16 | 8949 line 2 | 1,000 |
| 8959 lines 4 to 7 | (262,000 − 200,000) × 0.9% | 558 |
| 8959 lines 19 to 24 | 4,357 − 262,000 × 1.45% | 558 |
| 8960 lines 5a, 12 | Schedule D gain | 1,000 |
| 8960 lines 13 to 17 | smaller of 1,000 and 263,000 − 200,000, × 3.8% | 38 |
| Schedule 2 line 21 | 558 + 38 | 596 |
| 1040 lines 1a, 7a, 11a | 262,000 + 1,000 | 263,000 |
| 1040 line 15 | 263,000 − 15,750 | 247,250 |
| 1040 line 16 | Tax Computation Worksheet, Section A: 247,250 × 32% − 22,937 | 56,183 |
| 1040 line 24 | 56,183 + 596 | 56,779 |
| 1040 lines 25a, 25c, 25d | 55,000 + 558 | 55,558 |
| 1040 line 37 | 56,779 − 55,558 | 1,221 |
