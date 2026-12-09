# paitar — a gain recognition agreement on Form 8838 (synthetic)

Paitar and Liranne Corrimond are married and file jointly. They live in Seattle, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

Paitar founded a lidar company. On March 14, 2025 he gave all 4,000 of his shares to a made-up English company for 2,250,000 of its shares, in an exchange under section 351. He owns 18% of the English company afterwards. He enters a five-year gain recognition agreement, so he recognizes no gain in 2025. Form 8838 extends the time to assess tax on that gain. His W-2 is the only income. They take the standard deduction. The return is federal only: Washington has no income tax.

Forms that file: Form 1040, Form 8838, Form 926.

## What the scenario covers

- One agreement, one Form 8838: the header from the joint return, line 1's six date boxes, item 5a, item 5b over three rows and item 5c over two.
- No other line changes: the deferred gain is not on the return.
- Unit tests in `tests/unit/federal/8838/` cover the other branches: a separate return, a spouse's agreement, a later or an earlier stated expiration date, a transfer in another year, a missing answer, two copies, and text longer than its rows.
- Form 926 reports the same March 14, 2025 section 351 share exchange ($500,000 FMV, $40,000 basis, $0 gain recognized under the GRA, line 11 Yes).

## Inputs

| Input                       | Values                                                                                                                                          |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| W-2, Pugetline Software Inc | box 1 $164,000, box 2 $21,300                                                                                                                   |
| Gain recognition agreement  | transfer 2025-03-14; 4,000 shares of Cascadia Lidar Systems, Inc.; transferee Harrowmere Sensing plc, EIN 98-0008838; no stated expiration date |

## Hand check

| Line                                     | Rule                                              | Value                                              |
| ---------------------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| 8838 names                               | a joint return names both spouses                 | Paitar Corrimond & Liranne Corrimond               |
| 8838 identifying number, spouse's number | the SSNs (joint return)                           | 400-00-8838, 400-00-8839                           |
| 8838 address                             | street with the unit, then city, state, ZIP       | 2716 Alderwood Terrace Unit 4B / Seattle, WA 98115 |
| 8838 line 1, tax year ended              | the tax year of the transfer                      | December 31, 2025                                  |
| 8838 line 1, expiration date             | at least 8 tax years after 2025 (decision 8838-1) | December 31, 2033                                  |
| 8838 item 5a                             | stated                                            | 03/14/2025                                         |
| 8838 item 5b                             | stated; 75 characters on row 1, 115 on the others | rows 1 to 3; rows 4 and 5 blank                    |
| 8838 item 5c                             | name, then the number; 65 characters on row 1     | rows 1 and 2; row 3 blank                          |
| 1040 line 1a, 1z, 9, 11a, 11b            | W-2 box 1                                         | 164,000                                            |
| 1040 line 12e, 14                        | joint standard deduction                          | 31,500                                             |
| 1040 line 15                             | 164,000 − 31,500                                  | 132,500                                            |
| 1040 line 16                             | 2,385 + 8,772 + 22% × (132,500 − 96,950) = 18,978 | 18,978                                             |
| 1040 line 18, 22, 24                     | line 16                                           | 18,978                                             |
| 1040 line 25a, 25d, 33                   | W-2 box 2                                         | 21,300                                             |
| 1040 line 34, 35a                        | 21,300 − 18,978                                   | 2,322                                              |

The rendered Form 8838 was opened and each value sits in its box.
