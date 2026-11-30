# aginor — a 40% owner of a Norwegian company (synthetic)

Aginor Brannholt is single and lives in Spokane, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He works for a Spokane engineering firm (one W-2). He owns 40% of Fjellvik Survey Instruments AS, a Norwegian company whose books are in kroner. A U.S. corporation owns the other 60%, so the company is a controlled foreign corporation. He is a U.S. shareholder without control: Category 5a. So he files Form 5471 with Schedule B Part II, Schedule G and Schedule I, and separate Schedule J (the chart, `irs-5471-inst-2025::sec::schedule-a::b01`).

The company has E&P in two separate categories: general (GEN) and passive (PAS). So three Schedules J print: GEN, PAS and the TOTAL one that adds them (`::schedule-j::b03`). The golden PDF and the expected values hold the first copy, GEN; the unit tests (`tests/unit/federal/5471-schedule-j/form.test.ts`) check the PAS and TOTAL copies. The other owner told him its section 951A inclusion, but not all the information behind the other column (e) balances, so the box at the top of Part I is checked (`::part-i-accumulated-e-p-of-controlled-foreign::b01`).

The Schedule J lines are his stated answers from the company's E&P schedules (`scheduleJ.ts`), except two that other schedules of the company hold (`scheduleH.ts`). Line 3 of each copy is separate Schedule H line 5c of its category: "Enter the current-year E&P ... from the applicable line 5c of Schedule H" (`::line-3-4::b01`). Line 9 column (f) of the TOTAL copy must equal separate Schedule R's column (d) total, as a negative number (`::line-9-3::b01`): one distribution of NOK 170,000, 90,000 out of PTEP and 80,000 out of section 959(c)(3) E&P. His Schedule I line 1e, $6,800, is his share of the passive subpart F income. It reaches Schedule 1 line 8n through Form 5471's own rules. Schedule J sends nothing to Form 1040. The section 951A PTEP on line 8 of the GEN copy is that inclusion; his own GILTI is zero (his share of the tested income is less than his return on the company's plant and equipment). Form 8992 has no rules yet, so it does not print (`federal/5471/QUESTIONS.md`, item 18). The return is federal only: Washington has no income tax.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedule J (Form 5471).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Inland Range Engineering LLC | box 1 $138,000, box 2 $21,400 |
| Fjellvik: category, stock | 5a; 40% of 100,000 ordinary shares |
| Fjellvik: Schedule I | 1e $6,800 |
| Fjellvik: Schedule J, GEN | 14 columns of line 1a and 28 more stated cells; Part II 30,000, 5,000, −12,000 (NOK) |
| Fjellvik: Schedule J, PAS | 26 stated cells; Part II 60,000, 10,000, −25,000 (NOK) |
| Fjellvik: Schedule H | line 1 612,000 (foreign books), 2b 28,000, 2g −5,000; 5c(ii) 225,000 (NOK) |
| Fjellvik: Schedule R | 06-30-2025, 170,000: PTEP 90,000, section 301(c)(1) dividend 80,000 (NOK) |

## Hand check (GEN copy, NOK)

| Line | Rule | Value |
| --- | --- | --- |
| 1c (a); (b) | 1a + 1b | 1,200,000; 300,000 − 10,000 = 290,000 |
| 3 (a) | Schedule H 5c(i): 612,000 + 28,000 − 5,000 − 225,000 | 410,000 |
| 2a (d) | minus 2a (b) | 1,500 |
| 5b (d) | minus 5b (c) | −2,000 |
| 13 (d) | minus 13 (b) | 3,000 |
| 7 (a) | 1,200,000 + 410,000 + 4,000 − 2,000 | 1,612,000 |
| 7 (b) | 290,000 − 1,500 + 1,000 | 289,500 |
| 7 (d) | −9,000 + 1,500 − 1,000 − 2,000 | −10,500 |
| 14 (a) | 1,612,000 − 120,000 − 60,000 | 1,432,000 |
| 14 (b) | 289,500 − 12,000 − 3,000 | 274,500 |
| 14 (c) | 50,000 − 2,000 + 2,000 − 500 | 49,500 |
| 14 (d) | −10,500 + 3,000 | −7,500 |
| 14 (e)(i); (e)(ii) | 10,000 + 5,000; 5,000 + 1,000 | 15,000; 6,000 |
| 14 (e)(iii) | 15,000 + 12,000 | 27,000 |
| 14 (e)(vi) | 40,000 − 10,000 − 5,000 | 25,000 |
| 14 (e)(viii) | 60,000 + 9,000 + 120,000 − 30,000 − 4,000 | 155,000 |
| 14 (e)(x) | 25,000 + 3,000 − 300 | 27,700 |
| 1a (f) | (a) + (b) + (c) + every (e), not (d) | 1,743,000 |
| 7 (f) | 1c (f) 1,733,000 − 1,500 + 1,000 + 410,000 + 12,000 + 2,000 + 2,000 − 2,300 | 2,156,200 |
| 8 (f), 10 (f), 11 (f) | reclassifications net to zero | 0 |
| 9 (f) | −60,000 − 10,000 − 30,000 | −100,000 |
| 14 (f) | 2,156,200 − 100,000 − 500 − 3,000; also the sum of line 14's columns | 2,052,700 |
| Part II 4 | 30,000 + 5,000 − 12,000 | 23,000 |
| Schedule 1 line 8n, 10 | Schedule I 1e | 6,800 |
| 1040 line 9, 11a | 138,000 + 6,800 | 144,800 |
| 1040 line 15 | 144,800 − 15,750 | 129,050 |
| 1040 line 16 | 1,192.50 + 4,386 + 12,072.50 + (129,050 − 103,350) × 24% = 23,819 | 23,819 |
| 1040 line 37 | 23,819 − 21,400 | 2,419 |

The rendered Schedule J was read page by page: every value sits in its box.
