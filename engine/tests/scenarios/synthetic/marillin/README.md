# marillin — a made-up filer who traces his boycott taxes (synthetic)

Marillin Ostrava is single and lives in Henderson, Nevada. Every name, number, country item and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

He is a water treatment engineer. His employer sent him to Basra for four months, and Iraq taxed those wages: general category income, so Form 1116 files. He agreed to a boycott clause for his own engineering work in Iraq, and his controlled foreign corporation, Tigris Pump Services LLC, agreed to another. Tigris's pump sales in Iraq made no income, and he owns no IC-DISC stock. He takes the standard deduction. The return is federal only: Nevada has no income tax.

He can trace the taxes and income of the boycott operations, so he uses Schedule B (Form 5713): one schedule for the boycott of Israel, with his engineering work and Tigris's pump sales. Schedule C (Form 5713) fills lines 1b and 2b from its line o; lines 3b and 4b are blank. The engine cannot put an IC-DISC's boycott income on Form 1040 line 3b or a CFC's subpart F boycott income on Schedule 1 line 8n (Schedule C (Form 5713) lines 3b and 4b make those lines a gap), so the story has neither: Tigris's boycott operation made no income and he owns no IC-DISC stock (changed 2026-12-09; before, Tigris had $7,400 of boycott income and he had a $2,210 IC-DISC share). All his foreign tax is general category, so the whole column (4) total goes to the general category Form 1116. Line 2b goes to Form 1116 line 12, so the taxes available drop from $4,200 to $1,600, and so does the credit on Schedule 3 line 1. `falion` covers the factor method (Form 1116 line 34).

Forms that file: Form 1040, Schedule 3, Form 1116, Form 5713, Schedules B and C (Form 5713).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Silverpeak Water Systems | box 1 $138,000, box 2 $22,900 |
| Iraqi tax (stated) | wages $46,000, tax $4,200, general category |
| Boycott report (stated) | one CFC, 2 operations, 2 request items (1 request and 1 agreement each); no IC-DISC stock |
| Method (stated) | specifically attributable taxes and income |
| Amounts (stated) | engineering work: Iraqi tax $2,600; Tigris pump sales: no amounts |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 1040 line 15 | 138,000 − 15,750 | 122,250 |
| 1040 line 16 | single schedule: 1,192.50 + 4,386 + 12,072.50 + 24% of 18,900 | 22,187 |
| 1116 line 3g, 7 | 15,750 × 0.3333; 46,000 − 5,249 | 5,249; 40,751 |
| Schedule C line 1b | the attributable method | checked |
| Schedule B rows a, b | (4) 2,600; row b has no amount | 2,600; blank |
| Schedule B line o | the rows: (4); (5) and (6) | 2,600; blank |
| Schedule C line 2b; 1116 line 12 | Schedule B line o column (4), all general | 2,600 |
| 1116 line 14 | 4,200 − 2,600 | 1,600 |
| 1116 line 19, 21 | 40,751 / 122,250 = 0.3333; 22,187 × 0.3333 | 0.3333; 7,395 |
| 1116 line 24, 28, 32, 33, 35 | smaller of 1,600 and 7,395; line 34 blank | 1,600 |
| Schedule C lines 3b, 4b | line o, columns (5) and (6) | blank |
| Schedule C lines 2a, 3a, 4a, 5, 6 | the other method; not an FSC; no Form 8873 | blank |
| Schedule 3 lines 1, 8; 1040 lines 20, 21 | Form 1116 line 35 | 1,600 |
| 1040 line 22, 24 | 22,187 − 1,600 | 20,587 |
| 1040 line 34, 35a | 22,900 − 20,587 | 2,313 |
| 5713 line 6a | Form 1116 line 32 before the reduction: the smaller of 4,200 and 7,395 | 4,200 |
