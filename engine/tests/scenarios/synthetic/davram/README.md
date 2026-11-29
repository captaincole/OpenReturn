# davram — a partnership's Schedule D on a partner's return (synthetic)

Davram Thornquist is single and lives in Spokane, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

His own return is simple: one W-2 and the standard deduction. It is federal only: Washington has no income tax.

**The odd part.** Davram manages a made-up partnership, Kestrel Ridge Partners LP. Its return (Form 1065) is not his return, and the engine never prepares it. Still, his return carries the partnership's stated totals and the decision `decisions.scope.must_file_1065_schedule_d`, so the engine prints the partnership's Schedule D (Form 1065). Those totals are the partnership's sales, not his. They reach none of his forms: no Form 8949, no Schedule D (Form 1040), no Schedule E. A partner's share would reach his return only through a Schedule K-1, and this scenario has none.

The totals fill every line of the schedule. Several keep cents, so the rounding shows. The published examples that check the rules are unit tests (`tests/unit/federal/1065-schedule-d/`).

Forms that file: Form 1040, Schedule D (Form 1065).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Inland Empire Fund Services | box 1 $96,000, box 2 $12,900 |
| Kestrel Ridge, short-term | 1a: $48,250.40 / $41,100.75; 1b (A/G): $22,400 / $25,150.60 / +$1,320; 2 (B/H): $9,800.49 / $6,200 / −$450; 3 (C/I): $5,000 / $7,250 / +$300; installment $2,412.50; like-kind −$830; other partnerships $1,275.55 |
| Kestrel Ridge, long-term | 8a: $120,500 / $84,300.25; 8b (D/J): $64,000 / $70,500 / +$2,100; 9 (E/K): $18,750.50 / $11,200 / −$600; 10 (F/L): $31,000 / $12,400 / −$2,500; installment $8,640; like-kind $15,300; other partnerships −$2,180; capital gain distributions $3,425.80 |
| QOF question | Yes |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Header | partnership name, EIN; QOF Yes | Kestrel Ridge Partners LP; 00-0001065; Yes |
| 1a (d), (e), (h) | rounded; 48,250 − 41,101 | 48,250; 41,101; 7,149 |
| 1b (d), (e), (g), (h) | 22,400 − 25,151 + 1,320 | 22,400; 25,151; 1,320; −1,431 |
| 2 (d), (e), (g), (h) | 9,800 − 6,200 − 450 | 9,800; 6,200; −450; 3,150 |
| 3 (d), (e), (g), (h) | 5,000 − 7,250 + 300 | 5,000; 7,250; 300; −1,950 |
| 4, 5, 6 | rounded | 2,413; −830; 1,276 |
| 7 | 7,149 − 1,431 + 3,150 − 1,950 + 2,413 − 830 + 1,276 | 9,777 |
| 8a (d), (e), (h) | 120,500 − 84,300 | 120,500; 84,300; 36,200 |
| 8b (d), (e), (g), (h) | 64,000 − 70,500 + 2,100 | 64,000; 70,500; 2,100; −4,400 |
| 9 (d), (e), (g), (h) | 18,751 − 11,200 − 600 | 18,751; 11,200; −600; 6,951 |
| 10 (d), (e), (g), (h) | 31,000 − 12,400 − 2,500 | 31,000; 12,400; −2,500; 16,100 |
| 11, 12, 13, 14 | rounded | 8,640; 15,300; −2,180; 3,426 |
| 15 | 36,200 − 4,400 + 6,951 + 16,100 + 8,640 + 15,300 − 2,180 + 3,426 | 80,037 |
| 1040 line 1a, 9, 11a | W-2 box 1 | 96,000 |
| 1040 line 12e | single standard deduction | 15,750 |
| 1040 line 15 | 96,000 − 15,750 | 80,250 |
| 1040 line 16 | tax table, 80,250–80,300, single | 12,575 |
| 1040 line 25a, 33 | W-2 box 2 | 12,900 |
| 1040 line 34, 35a | 12,900 − 12,575 | 325 |
