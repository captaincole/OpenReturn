# hattori — a REIT/PTP loss carried from the prior year (synthetic)

Hattori Senmarel is single and lives in Tacoma, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the forms and their instructions, then locked (`verification: "unverified"`). The return is federal only: Washington has no income tax.

She has a part-time job (W-2) and runs a landscape design business (Schedule C). A REIT fund paid her dividends; $6,000 of them are section 199A dividends (1099-DIV box 5). Her 2024 Form 8995 line 17 carried a REIT/PTP loss of $2,500 to 2025. She states it from her 2024 return (`qbi.reit_ptp_loss_carryforward`); no document reports it.

The scenario locks Form 8995 line 7. The carried loss comes off line 6, so line 8 is $3,500 and the REIT/PTP component is $700. The dividends absorb the whole loss, so line 17 is 0. The other case, a loss larger than the dividends (line 8 is 0, line 17 carries the rest), is in the unit tests (`tests/unit/federal/8995/`).

Forms that file: Form 1040, Schedules 1, 2, B, C and SE, Form 8995.

No input document was made: the W-2 and the 1099-DIV facts are the boxes as they would print them.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Puget Greenhouse Supply Inc. | box 1 $50,000; box 2 $6,000; boxes 3 and 5 $50,000 |
| Business, Senmarel Garden Design | receipts $120,000; supplies $18,000, insurance $4,000, utilities $3,000 |
| 1099-DIV, Kandor Realty Income Fund | box 1a $8,000; box 1b $1,500; box 5 $6,000 |
| REIT/PTP loss carried from 2024 | $2,500 (her 2024 Form 8995 line 17) |

## Hand check

Block ids are in `irs-8995-inst-2025` or on the form face `irs-8995-face-2025` unless another document is named.

| Line | Rule | Value |
| --- | --- | --- |
| Sch C lines 1, 28, 31 | receipts; 18,000 + 4,000 + 3,000; 120,000 − 25,000 | 120,000; 25,000; 95,000 |
| Sch SE lines 4a, 10, 11, 12, 13 | 95,000 × 92.35%; 12.4% of 87,733 (line 9 is 176,100 − 50,000 = 126,100); 2.9%; sum; half | 87,733; 10,879; 2,544; 13,423; 6,712 |
| Sch B lines 5, 6 | box 1a | 8,000 |
| 1040 lines 1a, 3a, 3b, 8, 9 | W-2; box 1b; box 1a; Schedule 1 line 10; 50,000 + 8,000 + 95,000 | 50,000; 1,500; 8,000; 95,000; 153,000 |
| 1040 lines 10, 11a, 12e | half the SE tax; 153,000 − 6,712; single standard deduction | 6,712; 146,288; 15,750 |
| 8995 line 1i(c), 2, 4 | Schedule C line 31 less the deductible part of SE tax (determining-your-qualified-business::b01): 95,000 − 6,712 | 88,288 |
| 8995 line 5 | 20% of 88,288 = 17,657.60 | 17,658 |
| 8995 line 6 | 1099-DIV box 5 (determining-your-qualified-reit::b01) | 6,000 |
| 8995 line 7 | last year's line 17 (line-17::b01, line-7::b01), in parentheses | 2,500 |
| 8995 line 8 | combine lines 6 and 7: 6,000 − 2,500 (face-page-1::b02) | 3,500 |
| 8995 lines 9, 10 | 20% of 3,500; 17,658 + 700 | 700; 18,358 |
| 8995 line 11 | 146,288 − 15,750 | 130,538 |
| 8995 lines 12, 13, 14 | qualified dividends, no capital gain (line-12::b01); 130,538 − 1,500; 20% of 129,038 = 25,807.60 | 1,500; 129,038; 25,808 |
| 8995 line 15 | smaller of 18,358 and 25,808 | 18,358 |
| 8995 lines 16, 17 | no business loss; 2,500 − 6,000 is not a loss (face-page-1::b03) | 0; 0 |
| 1040 lines 13a, 14, 15 | line 15 of Form 8995; 15,750 + 18,358; 146,288 − 34,108 | 18,358; 34,108; 112,180 |
| 1040 line 16 | Qualified Dividends and Capital Gain Tax Worksheet, single: 110,680 by the Tax Computation Worksheet is 24% × 110,680 − 7,153 = 19,410.20; 15% × 1,500 = 225 | 19,635 |
| 1040 lines 23, 24 | Schedule 2 line 21 (SE tax); 19,635 + 13,423 | 13,423; 33,058 |
| 1040 lines 25a, 33, 37 | withholding; 33,058 − 6,000 | 6,000; 6,000; 27,058 |

Without the carried loss, line 8 would be $6,000, line 9 $1,200, and Form 1040 line 13a $18,858: the carryforward lowers her QBI deduction by $500.

Taxable income before the QBI deduction is under the $197,300 single threshold, so Form 8995 (not 8995-A) files. Modified AGI is under $200,000, so Form 8960 does not file.
