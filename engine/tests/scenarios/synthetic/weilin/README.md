# weilin — two Forms 7204 next to Form 1116 (synthetic)

Weilin and Odalys Tamsworth are married and file jointly. They live in Seattle, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Weilin worked three months in Munich in 2025, and Germany withheld wage tax. Germany also audited his 2024 Munich wages and assessed more income tax. He paid it in two parts in 2025 (EUR 6,000 and EUR 4,000) and objected. Odalys worked two months in Tokyo; Japan withheld tax, then reassessed it, and she paid JPY 500,000 more and asked for a reinvestigation. They claim the credit when the tax is paid (the cash basis). They elect the provisional credit for both contested taxes, so each one files a Form 7204, and Form 1116 claims every payment. The return is federal only: Washington has no income tax.

## What it covers

- Two Forms 7204, one for each contested tax, in the order recorded. The golden PDF is the German copy; the Japanese copy is checked in `tests/unit/federal/7204/form.test.ts`.
- A contested tax paid in two remittances: line 6e adds them and prints each date.
- The amounts are stated once: each payment is a stated foreign tax that Form 1116 reads, and the contested tax names its payments. The later payments state no income, so line 1a counts the wages once.
- One general category Form 1116 with two country columns.

## Documents

No input document: every foreign tax payment and both contests are stated answers. The W-2s are their boxes as printed.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 7204 header | both names; Weilin's SSN; Odalys's SSN; street with the unit | as printed |
| 7204 reason box | Form 1116 box (j), paid: the cash box | checked |
| 7204 line 1 | the 2025 year end | 12 / 31 / 2025 |
| 7204 line 6c | 2025, 12, GM, 0001 | 202512GM0001 |
| 7204 line 6e | EUR 6,000 + 4,000 | EUR 10,000.00 |
| Japanese copy 6c, 6e | 2025, 12, JA, 0001; one payment | 202512JA0001; JPY 500,000.00 |
| 1116 line 1a | 65,000 + 28,000 | 93,000 |
| 1116 line 3f, 3g | 65,000 / 403,000 = 0.1613, × 31,500; 28,000 / 403,000 = 0.0695, × 31,500 | 5,081; 2,189 |
| 1116 line 7 | 93,000 − 7,270 | 85,730 |
| 1116 Part II | Germany 15,820 + 6,540 + 4,680; Japan 8,100 + 3,380 | 27,040; 11,480 |
| 1116 line 8, 14 | 27,040 + 11,480 | 38,520 |
| 1040 line 15 | 403,000 − 31,500 | 371,500 |
| 1040 line 16 | 2025 joint rates on 371,500 | 74,854 |
| 1116 line 19, 21, 24 | 85,730 / 371,500 = 0.2308; × 74,854; smaller of 38,520 | 0.2308, 17,276, 17,276 |
| Schedule 3 lines 1, 8; 1040 line 20 | Form 1116 line 35 | 17,276 |
| Schedule 2 line 11 | 0.9% of 403,000 − 250,000 | 1,377 |
| 1040 line 25c | Form 8959: Weilin's withheld Medicare tax over 1.45% | 558 |
| 1040 line 34 | 70,858 − 58,955 | 11,903 |

The 21,244 of foreign tax over the limit is a carryover; the engine prints no Schedule B (Form 1116).

## Form 6251 (added 2026-12-02)

Form 6251 files by its own lines: line 7 ($69,698) is more than line 10 ($57,578), statement 1 of who must file. Line 8, the foreign tax credit under the minimum tax, needs a second set of Forms 1116 with AMT amounts, which the engine does not figure, so lines 8, 9 and 11 are a gap. Schedule 2 lines 2 and 3 and Form 1040 line 17 show the gap, and Form 1040 lines 18, 22, 24, 34 and 35a are blank (before: $74,854, $57,578, $58,955, $11,903 and $11,903). The scenario lists Form 6251 so its test covers this.
