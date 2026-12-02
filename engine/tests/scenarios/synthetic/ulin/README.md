# ulin — a made-up filer with many AMT adjustments (synthetic)

Ulin Marrowfield is single and lives in Seattle, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Ulin is a geothermal engineer with one W-2. A brokerage 1099-INT reports taxable interest and tax-exempt interest, part of it from private activity bonds. A family trust sends a Schedule K-1 (Form 1041) with interest and box 12 AMT items. A 2016 business loss still carries forward (a pre-2018 NOL). Ulin's only home loan is on a houseboat, a second home, reported on Form 1098. Ulin itemizes. The return is federal only: Washington has no income tax.

The scenario locks the Part I lines of Form 6251 that came with this change: lines 2b, 2d, 2e, 2f, 2j to 2r, 2t and 3. It checks that line 11 reaches Schedule 2 line 2 and Form 1040 line 17.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Cascade Geoworks Engineering | box 1 $195,000, box 2 $38,000 |
| 1099-INT, Elliott Bay Securities | box 1 $3,400, box 8 $9,000, box 9 $6,000 |
| Schedule K-1 (Form 1041), Marrowfield Heritage Trust | box 1 $2,500, box 12 code A $4,200, code J $900 |
| Form 1098, Salmon Bay Marine Credit (the houseboat) | box 1 $18,000, box 2 $380,000, box 3 05/12/2020 |
| Schedule A answers | watercraft excise tax $1,400 (personal property tax), cash gifts $9,000 |
| Schedule 1 line 8z | refund of 2024 watercraft excise tax $600 |
| NOL carryover | 2016 loss, $9,000 carried to 2025 |

The Form 6251 adjustments are Ulin's own AMT figures (`AMT_ADJUSTMENT_KEYS`). No official document reports them, so there is no PDF. The activities that produce them (royalties, drilling programs, a contracting business) stay out of the scenario: the engine reads each adjustment as stated and does not check it against those activities' forms.

| Answer | Amount |
| --- | --- |
| Line 2b: refunds of the listed taxes on line 8z | $600 |
| Line 2d: depletion | $2,100 |
| Line 2f: ATNOL carryover (2016) | $7,500 |
| Lines 2k to 2r | 2,800; 15,400; −1,700; 1,200; 3,300; 16,000; 2,500; 4,000 |
| Line 2t: oil and gas wells (independent producer) | excess IDCs $20,000, gross income $40,000, deductions $30,000 |
| Line 2t: geothermal wells | excess IDCs $30,000, gross income $50,000, deductions $45,000 |
| Line 3: houseboat interest (not a qualified dwelling for the AMT) | $18,000 |
| Line 3: other (related) adjustments | $1,100 |

The scenario has no Part III (no qualified dividends, no capital gains). A line 2k amount with Part III is a gap (the AMT Schedule D is not modeled); the unit tests cover it.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 9 | 195,000 + 5,900 interest + (600 − 9,000) Schedule 1 | 192,500 |
| 1040 line 15 | 192,500 − 28,400 itemized | 164,100 |
| 1040 line 16 | 164,100 × 24% − 7,153 | 32,231 |
| 6251 line 1a, 1b | 1040 line 14; 192,500 − 28,400 | 28,400; 164,100 |
| 6251 line 2a | Schedule A line 7 | 1,400 |
| 6251 line 2b | −600 (refund on line 8z) | −600 |
| 6251 line 2e | Schedule 1 line 8a, positive | 9,000 |
| 6251 line 2f | smaller of 7,500 and 90% of 256,050 | −7,500 |
| 6251 line 2g | 1099-INT box 9 | 6,000 |
| 6251 line 2j | K-1 box 12 code A (code J has no 2025 line) | 4,200 |
| 6251 line 2t | geothermal: 30,000 − 65% × (50,000 − 15,000) = 7,250; oil and gas: 20,000 − 65% × 30,000 = 500, under 40% of 256,550, so 0 | 7,250 |
| 6251 line 3 | 18,000 houseboat interest + 1,100 | 19,100 |
| 6251 line 4 | 164,100 + 1,400 − 600 + 2,100 + 9,000 − 7,500 + 6,000 + 4,200 + 2,800 + 15,400 − 1,700 + 1,200 + 3,300 + 16,000 + 2,500 + 4,000 + 7,250 + 19,100 | 248,550 |
| 6251 line 5 | single, line 4 under 626,350 | 88,100 |
| 6251 line 6 | 248,550 − 88,100 | 160,450 |
| 6251 line 7 | 160,450 × 26% | 41,717 |
| 6251 line 10 | 1040 line 16 | 32,231 |
| 6251 line 11 | 41,717 − 32,231 | 9,486 |
| Schedule 2 line 2, 1040 line 17 | Form 6251 line 11 | 9,486 |
| 1040 line 24 | 32,231 + 9,486 | 41,717 |
