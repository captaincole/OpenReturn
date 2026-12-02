# corele — a made-up holder of a REMIC residual interest (synthetic)

Corele Hadderly is single and lives in Waco, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She has one W-2 from part-time work. She also holds a residual interest in a REMIC (a real estate mortgage investment conduit). The REMIC sent her four Schedules Q (Form 1066), one for each quarter. She states the year's totals from them: no input document is read, and Cade does not read a Schedule Q.

The scenario fills Schedule E Part IV: line 38, columns (a) to (e), and line 39. Line 39 reaches line 41 and Schedule 1 line 5. The excess inclusion, column (c), is larger than her taxable income would otherwise be, so it sets Form 1040 line 15 (`DECISIONS.md` of `federal/schedule-e`, row schedule-e-1). She is under the earned income credit's no-child limit for earned income, so she answers its questions; her AGI is above the limit, so she gets no credit. The return is federal only: Texas has no income tax.

Forms that file: Form 1040, Schedule 1, Schedule E.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Brazos Bend Books | box 1 $13,000, box 2 $1,100 |
| Schedules Q, Heartland Residential REMIC Trust 2019-R (EIN 00-0003816), four quarters | line 1b $9,040.37, line 2c $8,812.60, line 3b $296.55 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch E line 38 (a), (b) | the REMIC's name and EIN | Heartland Residential REMIC Trust 2019-R; 00-0003816 |
| Sch E line 38 (c) | Schedules Q line 2c, 8,812.60 rounded | 8,813 |
| Sch E line 38 (d) | Schedules Q line 1b, 9,040.37 rounded | 9,040 |
| Sch E line 38 (e) | Schedules Q line 3b, 296.55 rounded | 297 |
| Sch E line 39 | columns (d) + (e) only | 9,337 |
| Sch E line 41 | lines 26, 32, 37, 40 blank; line 39 | 9,337 |
| Sch 1 line 5, line 10 | Schedule E line 41 | 9,337 |
| 1040 line 1a, 1z | W-2 box 1 | 13,000 |
| 1040 line 8 | Schedule 1 line 10 | 9,337 |
| 1040 line 9, 11a, 11b | 13,000 + 9,337 | 22,337 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 22,337 − 15,750 = 6,587, less than column (c) 8,813: column (c) | 8,813 |
| 1040 line 16 | tax table, 8,800–8,850, single | 883 |
| 1040 line 18, 22, 24 | line 16 | 883 |
| 1040 line 25a, 25d, 33 | W-2 box 2 | 1,100 |
| 1040 line 34, 35a | 1,100 − 883 | 217 |

Without the REMIC rule, line 15 would be 6,587 and the tax $659. The unit tests (`tests/unit/federal/schedule-e/partIV.test.ts`) cover the cases one return cannot show: two REMICs, a net loss, a floor that does not apply, Form 6251 line 4.
