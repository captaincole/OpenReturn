# fager — a made-up owner of a tree farm held as an investment (synthetic)

Fager Thornbury is single and lives in Olympia, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Fager has one W-2. She holds the Thornbury Tree Farm as an investment, not a business. In 2025 she bought an adjoining tract, sold 400 MBF of standing timber outright to a mill (a section 631(b) sale; she sells most years, so it is not an occasional sale), lost 40 MBF to a fire, and replanted two qualified timber properties. The return is federal only: Washington has no income tax.

The scenario fills every part of Form T. Part I's timber rows join the home block's Part II line 5. The Part III timber rows come from the home block: line 11 adds them, and their basis is the line 8 unit rate. Part I's land rows feed Part V line 3. Both reforestation properties are under the $10,000 limit, so Part IV line 4a deducts all of line 3 and line 4b is 0. The deduction reaches Schedule 1 line 24d. She states the timber sale on Form 4797 too, from the Part III figures: Form T does not feed Form 4797 (`federal/t-timber/QUESTIONS.md`).

No timber is cut, so Part II lines 9, 10 and 17 are blank; the unit tests cover them. The fire's loss is not deducted: on investment property it is an itemized deduction (Form 4684, Schedule A line 16), and her itemized deductions are below the standard deduction.

Forms that file: Form 1040, Schedule 1, Schedule D, Form 4797, Form T (Timber).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Budd Inlet Port Services | box 1 $82,000, box 2 $9,800 |
| Acquisition, Skookum Creek tract | cash $150,000, interest-bearing note $60,000, non-interest-bearing note $10,000, tractor $12,000, legal $2,400, cruising $3,600; allocation below |
| Timber account, home block | end of 2024: 2,430 MBF, $261,000; correction +60 MBF; growth 90 MBF (3 years); transfers 50 MBF $2,500 and 20 MBF $3,000; addition to capital $1,500; lost 40 MBF, FMV decrease $6,500; no 631(a) election |
| Sale, Cascade Plywood | cash $140,000, interest-bearing note $20,000; 300 MBF and 100 MBF from the home block; sale expenses $4,800 |
| Stands THF-QTP-2025-01 and -02 | reforestation $2,700 + $5,400 and $1,500; thinning $3,300; both elect 194(b) and 194(a) |
| Land account, tree farm | start 320 acres $256,000; other change −2 acres −$1,600 |
| Form 4797 sale | price $160,000, basis $46,000, expense $4,800, acquired 2011-06-01; no 1231 losses in 2020–2024 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| T Part I line 8 | 150,000 + 60,000 + 10,000 + 12,000 + 2,400 + 3,600 | 238,000 |
| T Part I lines 9a-9g | 84,000 + 6,400 + 9,600 + 108,000 + 15,000 + 5,000 + 6,000 + 4,000 | 9h 238,000 |
| T Part I per unit | 84,000 ÷ 70; 108,000 ÷ 600; 6,000 ÷ 1.2 | 1,200.00; 180.00; 5,000.00 |
| T Part II line 5 | Part I rows: 600 + 150 MBF; 108,000 + 15,000 | 750; 123,000 |
| T Part II line 7 | 2,430 + 60 + 90 + 50 + 20 + 750; 261,000 + 2,500 + 3,000 + 123,000 + 1,500 | 3,400; 391,000 |
| T Part II line 8 | 391,000 ÷ 3,400 | 115.0000 |
| T Part II lines 11, 12 | Part III rows 300 + 100; 400 × 115 | 400; 46,000 |
| T Part II lines 13, 14 | the FMV decrease, under the block's basis left (t-timber-4); the basis of the timber lost, 40 × 115 = 4,600, does not limit it | 40; 6,500 |
| T Part II line 15 | 0 + 400 + 40; 0 + 46,000 + 6,500 | 440; 52,500 |
| T Part II line 16 | 3,400 − 440; 391,000 − 52,500 | 2,960; 338,500 |
| T Part II lines 18a, 18b | no election, none to revoke | No; No |
| T Part III line 6 | 140,000 + 20,000 | 160,000 |
| T Part III line 7d, 7h | 300 × 115; 100 × 115 | 34,500; 11,500; 46,000 |
| T Part III line 8 | 160,000 − 46,000 − 4,800 | 109,200 |
| T Part IV line 2 | 18 + 18 + 6 + 22 acres; 2,700 + 5,400 + 1,500 + 3,300 | 64; 12,900 |
| T Part IV line 3 | 18 + 18 + 6 acres; 2,700 + 5,400 + 1,500 | 42; 9,600 |
| T Part IV lines 4a, 4b | 8,100 and 1,500, each under $10,000 | 9,600; 0 |
| T Part V line 3 | Part I land rows: 70 + 8 + 2 acres; 84,000 + 6,400 + 9,600 | 80; 100,000; 1,250.00 |
| T Part V line 6 | 320 + 80 − 2; 256,000 + 100,000 − 1,600 | 398; 354,400; 890.45 |
| Schedule 1 line 24d, 25, 26 | Part IV line 4a, investment properties | 9,600 |
| 4797 line 2 (f), (g), line 7 | 46,000 + 4,800; 160,000 − 50,800 | 50,800; 109,200 |
| Schedule D lines 11, 15, 16 | Form 4797 line 7 | 109,200 |
| 1040 line 7a, 9 | 82,000 + 109,200 | 109,200; 191,200 |
| 1040 line 10, 11a | Schedule 1 line 26; 191,200 − 9,600 | 9,600; 181,600 |
| 1040 line 15 | 181,600 − 15,750 | 165,850 |
| 1040 line 16 | ordinary 56,650 by the tax table (7,383) + 109,200 × 15% (16,380) | 23,763 |
| 1040 line 37 | 23,763 − 9,800 | 13,963 |
