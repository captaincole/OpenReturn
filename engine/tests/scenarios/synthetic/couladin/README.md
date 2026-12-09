# couladin — a made-up engineer who contributes property to a German company (synthetic)

Couladin Varrowmere is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

On March 18, 2025 he gives Brightwater Optik GmbH, a made-up Hamburg company, property in an exchange under section 351. He gets 8% of its shares. A U.S. corporation owns 30% of it, so it is a specified 10%-owned foreign corporation and not a controlled foreign corporation. He gives:

- $150,000 cash (more than $100,000, so the cash is reported);
- 2,000 shares of an English company, under a gain recognition agreement (Form 8838);
- two machines from his old workshop, whose gain section 367(a)(1) recognizes (Form 4797);
- a spectrometer worth less than its basis (no loss is allowed);
- coating know-how (25-year life) and a trade name (indefinite life), section 367(d) intangibles, with the 20-year inclusion period chosen.

He has one W-2. The section 367(d) inclusions are on Schedule 1 line 8z. The return is federal only: Texas has no income tax. No input documents: every answer is stated.

Forms checked: Form 926, Form 8838, Form 4797, Schedule 1, Form 8959, Form 8960, Schedule 2, Form 1040.

## Hand check

| Line                              | Rule                                                                                                                | Value                              |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 926 Part I, line 1                | a domestic corporation is a U.S. shareholder; not a CFC                                                             | Yes                                |
| 926 line 9                        | not a CFC                                                                                                           | No                                 |
| 926 Section A (a), (c)            | the cash                                                                                                            | 03/18/2025; 150,000                |
| 926 line 10                       | other property too                                                                                                  | No                                 |
| 926 Section B row 1 (c), (d), (e) | shares; gain deferred by the agreement (stated 0)                                                                   | 400,000; 90,000; 0                 |
| 926 Section B row 4               | test bench: 85,000 − 25,000                                                                                         | 85,000; 25,000; 60,000             |
| 926 Section B row 5               | lathe: 30,000 − 18,000                                                                                              | 30,000; 18,000; 12,000             |
| 926 Section B row 10              | spectrometer, basis over value: built-in loss row, no column (e)                                                    | 20,000; 32,000                     |
| 926 Section B totals              | 400,000 + 85,000 + 30,000 + 20,000; 90,000 + 25,000 + 18,000 + 32,000; 0 + 60,000 + 12,000                          | 535,000; 165,000; 72,000           |
| 926 line 11                       | Form 8838's agreement names Brightwater and 03/18/2025                                                              | Yes                                |
| 926 line 12a; 12b                 | no foreign branch; 12b blank                                                                                        | No                                 |
| 926 line 13                       | two intangibles                                                                                                     | Yes                                |
| 926 Section C row 1               | know-how: life 25, price, basis, stated inclusion                                                                   | 25; 500,000; 15,000; 26,000        |
| 926 Section C row 2               | trade name                                                                                                          | indefinite; 120,000; 0; 6,000      |
| 926 Section C totals              | 620,000; 15,000; 26,000 + 6,000                                                                                     | 620,000; 15,000; 32,000            |
| 926 lines 14a, 14b, 14c           | 25 > 20; indefinite; chosen (14c Yes is unsupported pending the separate § 1.367(d)-1(c)(3)(ii) election statement) | Yes; Yes; unsupported (No = false) |
| 926 line 14d                      | stated                                                                                                              | 180,000                            |
| 926 line 15                       | stated                                                                                                              | No                                 |
| 926 Supplemental rows 1–9         | transfer, consideration, line 11 issuer, columns (d) and (f) of each intangible, lines 14c and 14d                  | 9 rows                             |
| 926 line 16                       | before; after                                                                                                       | 0; 8                               |
| 926 line 17                       | stated                                                                                                              | Section 351                        |
| 926 lines 18a–21                  | stated No; 18c, 20a, 21 No for an individual                                                                        | No                                 |
| 8838 line 1, item 5               | the agreement                                                                                                       | December 31, 2033; 03/18/2025      |
| 4797 line 24, 25b                 | each machine's gain, all of it depreciation recapture                                                               | 60,000; 12,000                     |
| 4797 line 31, 13, 18b             | 60,000 + 12,000                                                                                                     | 72,000                             |
| Schedule 1 line 4                 | Form 4797 line 18b                                                                                                  | 72,000                             |
| Schedule 1 line 8z, 9             | section 367(d) inclusions, Form 926 Section C column (f) total                                                      | 32,000                             |
| Schedule 1 line 10                | 72,000 + 32,000                                                                                                     | 104,000                            |
| 1040 line 1a, 1z                  | W-2 box 1                                                                                                           | 310,000                            |
| 1040 line 8, 9, 11a               | 310,000 + 104,000                                                                                                   | 414,000                            |
| 1040 line 12e                     | single standard deduction                                                                                           | 15,750                             |
| 1040 line 15                      | 414,000 − 15,750                                                                                                    | 398,250                            |
| 1040 line 16                      | 2025 single rate schedule: 57,231 + 35% × (398,250 − 250,525)                                                       | 108,935                            |
| Form 8959 line 7, 18              | 0.9% × (310,000 − 200,000)                                                                                          | 990                                |
| Form 8960 line 17                 | 3.8% × the smaller of 72,000 (the machines) and 414,000 − 200,000                                                   | 2,736                              |
| Schedule 2 line 21; 1040 line 23  | 990 + 2,736                                                                                                         | 3,726                              |
| 1040 line 24                      | 108,935 + 3,726                                                                                                     | 112,661                            |
| 1040 line 25a, 25c, 25d           | W-2 box 2; Medicare withheld over the regular 1.45% (5,485 − 4,495)                                                 | 68,000; 990; 68,990                |
| 1040 line 37                      | 112,661 − 68,990                                                                                                    | 43,671                             |

The consideration's fair market value, $1,305,000, is the cash, Section B column (c) and Section C column (d): 150,000 + 535,000 + 620,000.
