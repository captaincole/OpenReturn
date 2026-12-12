# mellar — a made-up filer who specifically attributes boycott taxes and income (synthetic)

Mellar Ostrander is single and lives in Austin, Texas. Every name, number and amount here is made up, and so is each country item. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the instructions, then locked (`verification: "unverified"`).

He is a water systems engineer with one W-2 and takes the standard deduction. The return is federal only: Texas has no income tax.

His own work, Saltmarsh Fluid Controls Ltd (a foreign corporation he controls, a CFC) and Redcliff Water Projects LP (a partnership) have seven operations: Kuwait, Saudi Arabia, Qatar and Iraq (Form 5713 line 8), Oman (line 9), and two in Azerbaijan (line 10, a boycott of Armenia). He made one boycott agreement in Kuwait and owns IC-DISC stock. He figures the loss of tax benefits by specifically attributing taxes and income, so he files Schedule B (Form 5713). The Qatar operation is separate from the boycott: he rebuts the presumption, so it is not on Schedule B.

His answers are four stated facts: `international_boycott.report`, `international_boycott.loss_method`, `international_boycott.attributed_amounts` and `international_boycott.tax_effect`. The last says the IC-DISC does not include the boycott income in its deemed distribution to him: its tax year differs from its group's and it does not amend (irs-5713-schc-form-2025::sec::other-requirements::b01). The scenario isolates Form 5713 and Schedules B and C. It does not file Forms 1116, 5471 and 8865, or the income items such a person would also report. He claims no foreign tax credit, so Schedule C (Form 5713) fills lines 1b, 3b and 4b only, from both schedules' line o. He has no foreign account and no foreign trust (Schedule B (Form 1040), Part III).

**His boycott income reaches Form 1040** (re-locked 2026-12-11). The CFC's boycott income, Schedule C line 3b, $30,321, is Schedule 1 line 8n: he files no Form 5471, so no Schedule I line 1h carries it (5713-schedule-c-F3, decision 5471-3). The IC-DISC's, line 4b, $10,400, is a dividend he reports himself: Schedule B (Form 1040) line 5 and Form 1040 line 3b (5713-schedule-c-F4, decision 5713-schedule-c-3). Before, both lines were gaps and every Form 1040 line from 3b down was blank. He is the one made-up taxpayer who keeps this income, so that Schedule B columns (5) and (6), Schedule C lines 3b and 4b and their place on Form 1040 stay checked by a scenario (falion, laras and marillin lost theirs on 2026-12-09 so that their returns compute).

No Form 8960: the MAGI worksheet takes the section 951(a) inclusion out of AGI, so his modified AGI is $196,400, under $200,000.

Forms that file: Form 1040, Schedule 1, Schedule B (Form 1040), Form 5713, Schedule B (Form 5713) in two copies, Schedule C (Form 5713). Schedule B (Form 5713)'s golden PDF holds the first copy; the unit tests check the second.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Brightwater Pump Systems | box 1 $186,000, box 2 $32,500 |
| Boycott report (stated) | 2 entities, 7 operations, 2 request items; CFC earnings share $61,250; IC-DISC deferral share $12,400; e-filed |
| Tax effect (stated) | the IC-DISC does not report the boycott income |
| Method (stated) | specifically attributable |
| Amounts (stated) | Kuwait taxes $4,200; Saudi Arabia CFC income $23,500; Iraq IC-DISC $48,000 less $6,400 at 25%; Oman taxes $1,275.40; Azerbaijan CFC income $6,820.55 and taxes $880; Qatar rebutted |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 1z | W-2 box 1 | 186,000 |
| Sch B (1040) lines 5, 6 | the IC-DISC's boycott income, Sch C (5713) line 4b | 10,400 |
| 1040 line 3b | Sch B (1040) line 6 | 10,400 |
| Sch 1 lines 8n, 10 | the CFC's boycott income, Sch C (5713) line 3b | 30,321 |
| 1040 line 9 | 186,000 + 10,400 + 30,321 | 226,721 |
| 1040 line 11a | line 9 | 226,721 |
| 1040 line 15 | 226,721 − 15,750 | 210,971 |
| 1040 line 16 | 40,199 + 32% × (210,971 − 197,300) = 44,573.72 | 44,574 |
| 1040 line 37 | 44,574 − 32,500 | 12,074 |
| 5713 line 1 | 1040 line 11a | 226,721 |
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
