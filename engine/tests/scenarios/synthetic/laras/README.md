# laras — a made-up filer who reports boycott operations (synthetic)

Laras Corrigan is single and lives in Tampa, Florida. Every name, number and amount here is made up, and so is each country item. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She is an export sales director with one W-2. A mutual fund paid her $1,420 of dividends with $42.30 of foreign tax, so the election applies and the credit goes on Schedule 3 line 1 with no Form 1116. She takes the standard deduction. The return is federal only: Florida has no income tax.

She reports for three entities: Harborlight Trading Ltd, a foreign corporation she owns 20% of (not a CFC: United States shareholders own no more than half of it); Dunmore Logistics Partners LP, a partnership she is a partner in; and her grantor trust. They have operations in Saudi Arabia, Qatar and Kuwait (line 8), Oman (line 9) and Azerbaijan (line 10). Harborlight and Dunmore got boycott requests, and Harborlight made two agreements. She owns no IC-DISC stock, and she controls another corporation that cooperated with a boycott. Her answers are one stated fact, `international_boycott.report`. The scenario does not file the Forms 5471 and 8865 that such a person would also file.

The scenario covers every line of Form 5713 that an individual fills: the header, line 1, line 6a, line 7, all three Part I tables, lines 11 and 12, and Part II. Lines 6b and 6c are blank: while her method waits, a CFC or IC-DISC stock makes Form 1040 line 3b and Schedule 1 line 8n a gap (the engine cannot add their boycott income), so the story has neither (changed 2026-12-09; before, Harborlight was a CFC with an $18,412.60 earnings share and she had a $2,750.40 IC-DISC share). Form 5713 sends no amount to another form; Schedules A, B and C (Form 5713) figure the loss of tax benefits. Her agreements reduce the $42 credit (`irs-1116-inst-2025::sec::line-12-2::b04`), but she states no method (`international_boycott.loss_method`, the factor of Schedule A or the amounts of Schedule B). So Schedules B and C file with every line blank, the method is her one missing answer, and Schedule 3 line 1 is a named gap until she states it. Schedule 3 lines 1 and 8 and Form 1040 lines 20 and 21 print blank, and lines 22 to 37 are not locked.

Forms that file: Form 1040, Schedule 3, Form 5713, Schedules B and C (Form 5713) with only their header while the method waits, Schedule 2 and Form 6251. The scenario tests all but Schedules B and C.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Gulfline Marine Supply | box 1 $148,000, box 2 $24,600 |
| 1099-DIV, Tidewater International Equity Fund | box 1a $1,420, box 1b $1,100, box 7 $42.30 |
| Boycott report (stated) | 3 entities (no CFC), 6 operations, 5 request items; no IC-DISC stock; e-filed |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 9, 11a | 148,000 + 1,420 | 149,420 |
| 1040 line 15 | 149,420 − 15,750 | 133,670 |
| 1040 line 16 | QDCG: 24% schedule on 132,570 is 24,663.80; 15% of 1,100 is 165 | 24,829 |
| Schedule 3 line 1, 8; 1040 line 20 | the election's 42, less the boycott reduction (Schedule C, waiting for the method) | gap |
| 5713 header | calendar year 2025; name, SSN, address; "e-file" | January 1, 25, December 31, 25 |
| 5713 line 1 | 1040 line 11a | 149,420 |
| 5713 line 6a | the election's credit (no Form 1116) | 42 |
| 5713 lines 6b, 6c | no CFC (line 7b); no IC-DISC stock (line 7c) | blank |
| 5713 lines 7a, 7g, 7h | a foreign corporation, a trust and a partnership with operations | Yes |
| 5713 lines 7d, 7e and its second question | stated; the credit is claimed | Yes |
| 5713 lines 7b, 7c | no CFC; no IC-DISC stock | No (gap: the PDF has no reachable No box) |
| 5713 lines 7f, 7i, 7j | an individual; no Form 8873 | No (gap: the PDF has no reachable No box) |
| 5713 line 8 rows a, b, c | Saudi Arabia (two operations, one row), Qatar, Kuwait | 3 rows |
| 5713 line 9 row a, line 10 row a | Oman; Azerbaijan | 1 row each |
| 5713 column (2) | "400-00-5713 (Harborlight Trading Ltd, 98-0005713)" | as stated |
| 5713 lines 11, 12 | requests and agreements in line 13b | Yes, Yes |
| 5713 line 13b row a | Saudi Arabia, code 01: 3 requests, 1 agreement | 3, 01, 1, 01 |
| 5713 line 13b row b | Saudi Arabia, code 05: 2 requests | 2, 05, 0 |
| 5713 line 13b row c | Kuwait, code 02: 1 request | 1, 02, 0 |
| 5713 line 13b row d | Qatar, code 01: a request and an agreement recorded apart | 1, 01, 1, 01 |
| 5713 line 13a | Yes for 1(a) requests and agreements, 1(b) requests, 2 requests | 4 Yes; the other 6 are No (gap) |

## Form 6251 (added 2026-12-02)

Form 6251 files: line 7 is $15,822 (through Part III), and line 10 has the gap of the foreign tax credit, which waits for the boycott reduction. The engine cannot tell whether line 7 is more than line 10, so the form files and shows the gap on lines 10 and 11. Schedule 2 files; its lines 2 and 3 and Form 1040 line 17 show the gap, and Form 1040 line 18 is blank (before: $24,829). The scenario lists Form 6251 and Schedule 2 so its test covers this. Line 8, the AMT foreign tax credit, is blank only when line 10 is at least line 7, so line 9 reads line 10's gap and is blank behind it; the table's $15,822 is line 9 with line 8 blank, and the scenario lists it as a known mismatch.
