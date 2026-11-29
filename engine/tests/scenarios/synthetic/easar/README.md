# easar — a made-up student who was a resident the year before (synthetic)

Easar T. Kandiyar is single and lives in Seattle, Washington. Every name, number and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Easar was an F-1 student from 2019 to 2022, then worked on an H-1B visa from January 1, 2023. On June 1, 2025, Easar changed status to F-1 for a graduate program. Easar's former employer filed a Form I-140 petition in 2024, still pending in 2025. The return is federal only: Washington has no income tax.

Easar files Form 8843 to leave the 214 student days of 2025 out of the substantial presence test. Without them the test is still met, and Easar was a U.S. resident in 2024, so Easar is a resident all year. The return is Form 1040, with Form 8843 attached (Parts I and III). The address boxes stay blank: the form files with the return.

Forms that file: Form 1040, Form 8843.

## Inputs

| Input | Answers |
| --- | --- |
| W-2, Cedarline Analytics Inc | box 1 $61,250, box 2 $7,480 |
| Form 8843 claim (stated) | student; H-1B, entered 03/16/2025; F-1 from 06/01/2025; days present 358, 352, 361; 214 days excluded; no other days left out in 2024 or 2023; a resident in 2024; exempt in 2019 to 2022; I-140 pending |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8843 name, TIN | identity facts | Easar T, Kandiyar, 400-00-8843 |
| 8843 addresses | filed with Form 1040: blank | blank |
| 8843 line 1a | visa type and most recent entry | H-1B, 03/16/2025 |
| 8843 line 1b | status on December 31, and the change | F-1, changed 06/01/2025 from H-1B |
| 8843 lines 2, 3a, 3b | stated | Republic of Korea; Republic of Korea; M00008843 |
| 8843 line 4a | days present 2025, 2024, 2023 | 358, 352, 361 |
| 8843 line 4b | the student days, June 1 to December 31 | 214 |
| Test (not printed) | 144 + 352/3 + 361/6 = 144 + 117.33 + 60.17 | 321.5 days: met |
| Residency | met, and a resident in 2024 | resident all year |
| Part II | not a teacher or trainee | blank |
| 8843 lines 9, 10 | stated | the institute; the program director |
| 8843 line 11 | F in 2019 to 2022; H in 2023, 2024 is not a class the line names | F, F, F, F, blank, blank |
| 8843 line 12 | 4 earlier years + 2025 = 5, not more than 5 | No |
| 8843 lines 13, 14 | the I-140 was pending | Yes; the explanation |
| Parts IV, V, line 18 | not an athlete or a medical case | blank |
| 1040 line 1a, 1z, 9, 11a, 11b | W-2 box 1 | 61,250 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 61,250 − 15,750 | 45,500 |
| 1040 line 16, 18, 22, 24 | tax table, 45,500–45,550, single | 5,225 |
| 1040 line 25a, 25d, 33 | W-2 box 2 | 7,480 |
| 1040 line 34, 35a | 7,480 − 5,225 | 2,255 |

The rules with published examples are unit tests (`tests/unit/federal/8843/`). The nonresident and dual-status cases, where the engine names a gap, are unit tests too.
