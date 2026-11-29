# jahar — a made-up U.S. shareholder of two foreign corporations (synthetic)

Jahar Velkaran is single and lives in Houston, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Jahar is a process engineer with one W-2. He is also a U.S. shareholder of two foreign corporations, and each was a party to a section 338(g) deemed sale. An individual files Form 8883 only in this role: a copy goes with his Form 5471 for the foreign target (Form 8883 instructions, When and How To File, and line 1b). He takes the standard deduction. The return is federal only: Texas has no income tax.

- **Brenmoor, the old target (copy 1, the golden).** Velkaran Holdings Ltd sold 85% of Brenmoor Instruments GmbH to Halvard Technologies Inc on June 30, 2025. Halvard made the election. Line 5d is the ADSP from the instructions' worksheet. The residual method fills each class to its value and gives goodwill the rest.
- **Kestrel, a new target's supplemental statement (copy 2).** Orsolan Holdings BV bought 90% of Kestrel Optics Ltd in 2023, already holding 10%, with a gain recognition election. A 2025 earn-out raised the price. Line 5d is the redetermined AGUB, and Part VI allocates the increase.

The form moves no amount to another line: Form 1040 is the same without it. The deemed sale's effect on Jahar's own income (through Form 5471) is not part of this scenario; the engine has no rules for Form 5471 yet. The published examples that check the rules are unit tests (`tests/unit/federal/8883/`).

Forms that file: Form 1040, Form 8883 (two copies). The golden PDF holds copy 1; `tests/unit/federal/8883/form.test.ts` checks copy 2.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Gulfline Process Engineering | box 1 $190,000, box 2 $36,000 |
| Brenmoor (old target) | stock price $6,800,000 for 85% by value; selling costs $120,000; liabilities $1,450,000; class values I $410,000, II $260,000, III $1,140,000, IV $1,720,000, V $3,950,000, VI $980,000 |
| Kestrel (new target, 2025 change) | stock price $2,700,000 for 90%; acquisition costs $45,000; liabilities $600,000; 10% held earlier, basis $300,000 after the election; class values I $95,000, II $50,000, III $430,000, IV $610,000, V $1,500,000, VI $700,000; 2023 allocation I $95,000, II $50,000, III $430,000, IV $610,000, V $1,500,000, VI $626,667 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Copy 1, 5a, 5b, 5c | stated | 6,800,000; 120,000; 1,450,000 |
| Copy 1, 5d | ADSP worksheet: 6,800,000 ÷ 85% = 8,000,000; − 120,000 = 7,880,000; + 1,450,000 | 9,330,000 |
| Copy 1, line 9 Classes I to V | 5d covers every class: each takes its value | 410,000; 260,000; 1,140,000; 1,720,000; 3,950,000 |
| Copy 1, line 9 Class VI and VII (b) | VI 980,000 + VII (9,330,000 − 8,460,000 = 870,000) | 1,850,000 |
| Copy 1, line 9 Class VI and VII (a) | VI 980,000 + VII's allocation, no appraised goodwill (QUESTIONS.md item 2) | 1,850,000 |
| Copy 1, line 9 totals | sum of rows | 9,330,000; 9,330,000 |
| Copy 2, 5d | AGUB: 2,700,000 × (100 − 10) ÷ 90 = 2,700,000; + 45,000 + 300,000 + 600,000 | 3,645,000 |
| Copy 2, line 11 (a) total | 2023 allocation | 3,311,667 |
| Copy 2, line 11 (b) Class VI and VII | 3,645,000 − 3,311,667 = 333,333: VI up to 700,000 (+73,333), the rest to VII (+260,000) | 333,333 |
| Copy 2, line 11 (c) Class VI and VII, total | 626,667 + 333,333; total | 960,000; 3,645,000 |
| 1040 line 1a, 9, 11a | W-2 box 1 | 190,000 |
| 1040 line 12e | single standard deduction | 15,750 |
| 1040 line 15 | 190,000 − 15,750 | 174,250 |
| 1040 line 16 | Tax Computation Worksheet, single: 174,250 × 24% − 7,153 | 34,667 |
| 1040 line 24 | line 16 | 34,667 |
| 1040 line 25a, 33 | W-2 box 2 | 36,000 |
| 1040 line 34, 35a | 36,000 − 34,667 | 1,333 |
