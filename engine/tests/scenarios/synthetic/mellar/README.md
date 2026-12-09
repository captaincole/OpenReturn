# mellar — a made-up filer who specifically attributes boycott taxes and income (synthetic)

Mellar Ostrander is single and lives in Austin, Texas. Every name, number and amount here is made up, and so is each country item. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the instructions, then locked (`verification: "unverified"`).

He is a water systems engineer with one W-2 and takes the standard deduction. The return is federal only: Texas has no income tax.

His own work, Saltmarsh Fluid Controls Ltd (a foreign corporation he controls, a CFC) and Redcliff Water Projects LP (a partnership) have seven operations: Kuwait, Saudi Arabia, Qatar and Iraq (Form 5713 line 8), Oman (line 9), and two in Azerbaijan (line 10, a boycott of Armenia). He made one boycott agreement in Kuwait and owns IC-DISC stock. He figures the loss of tax benefits by specifically attributing taxes and income, so he files Schedule B (Form 5713). The Qatar operation is separate from the boycott: he rebuts the presumption, so it is not on Schedule B.

His answers are three stated facts: `international_boycott.report`, `international_boycott.loss_method` and `international_boycott.attributed_amounts`. The scenario isolates Form 5713 and Schedules B and C. It does not file Forms 1116, 5471 and 8865, or the income items such a person would also report. He claims no foreign tax credit, so Schedule C (Form 5713) fills lines 1b, 3b and 4b only, from both schedules' line o.

**His Form 1040 waits on purpose.** His boycott income is real income that the engine cannot put on Form 1040 yet: the IC-DISC deemed dividend makes line 3b a gap (5713-schedule-c-F4), and the CFC's boycott income makes Schedule 1 line 8n a gap (5713-schedule-c-F3). Every Form 1040 line from 3b down is blank behind them, and the Form 1040 rows of the hand check below show what the return would be without that income. He is the one made-up taxpayer who keeps this income, so that Schedule B columns (5) and (6) and Schedule C lines 3b and 4b stay checked by a scenario (2026-12-09; falion, laras and marillin lost theirs so that their returns compute).

Forms that file: Form 1040, Form 5713, Schedule B (Form 5713) in two copies, Schedule C (Form 5713). Schedule B's golden PDF holds the first copy; the unit tests check the second.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Brightwater Pump Systems | box 1 $186,000, box 2 $32,500 |
| Boycott report (stated) | 2 entities, 7 operations, 2 request items; CFC earnings share $61,250; IC-DISC deferral share $12,400; e-filed |
| Method (stated) | specifically attributable |
| Amounts (stated) | Kuwait taxes $4,200; Saudi Arabia CFC income $23,500; Iraq IC-DISC $48,000 less $6,400 at 25%; Oman taxes $1,275.40; Azerbaijan CFC income $6,820.55 and taxes $880; Qatar rebutted |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 11a | W-2 box 1 | 186,000 |
| 1040 line 15 | 186,000 − 15,750 | 170,250 |
| 1040 line 16 | 17,651 + 24% × (170,250 − 103,350) | 33,707 |
| 1040 line 37 | 33,707 − 32,500 | 1,207 |
| 5713 line 1 | 1040 line 11a | 186,000 |
| 5713 lines 6b, 6c | stated shares | 61,250; 12,400 |
| Sch B copy 1 header | the boycott of Israel | Israel checked |
| Sch B copy 1 row a | Kuwait, 541330, foreign taxes | 4,200 |
| Sch B copy 1 row b | Saudi Arabia, CFC income | 23,500 |
| Sch B copy 1 row c | Iraq: (48,000 − 6,400) × 0.25 | 10,400 |
| Sch B copy 1 row d | Oman: 1,275.40 rounded | 1,275 |
| Sch B copy 1 line o | (4) 4,200 + 1,275.40; (5); (6); (7) blank | 5,475; 23,500; 10,400; blank |
| Sch B copy 2 header | Other: Armenia | Other checked |
| Sch B copy 2 rows a, b | Azerbaijan: CFC income 6,820.55; taxes 880 | 6,821; 880 |
| Sch B copy 2 line o | (4) 880; (5) 6,821 | 880; 6,821 |
| Totals for Schedule C | lines 2b, 3b, 4b: both copies' line o | 6,355; 30,321; 10,400 |
| Sch C line 1b | the attributable method | checked |
| Sch C line 3b | line o, column (5), both schedules: 23,500 + 6,821 | 30,321 |
| Sch C line 4b | line o, column (6) | 10,400 |
| Sch C line 2b | no foreign tax credit (Form 5713 line 7d) | blank |
