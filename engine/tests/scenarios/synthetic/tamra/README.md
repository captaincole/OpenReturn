# tamra — the section 250 deduction on Form 8993 (synthetic)

Tamra Quillfeather is single and lives in Galveston, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

She is a trade consultant with a W-2. She is a U.S. shareholder of a controlled foreign corporation (CFC) and makes a section 962 election. "All domestic corporations (and U.S. individual shareholders of controlled foreign corporations (CFCs) making a section 962 election (962 electing individual)) must use Form 8993" (`irs-8993-inst-2025::sec::who-must-file::b01`). The decision `decisions.scope.must_file_8993` files the form. She states every amount of the form: no official document prints them. The return is federal only: Texas has no income tax.

## What it covers and what it does not

- Part III figures her GILTI deduction with its section 78 amount. A 962 electing individual takes only the GILTI part of the deduction, "but no other deductions or amounts" (26 CFR 1.962-1(b)(1)(i)(B)(3), `cfr-26-2025::sec::s1.962-1::b-1-i-B`), so Parts I and II are blank and line 21 is 0 (decision 8993-3 in the form's `DECISIONS.md`). The unit tests check the arithmetic of Parts I and II and of the limitation (lines 25 to 27).
- Her section 962 taxable income (line 24) is her inclusions and their section 78 amounts: $120,000 under section 951(a)(1), $250,000 of GILTI and $50,000 of section 78 amount (`cfr-26-2025::sec::s1.962-1::b-1-i-A`). It is more than line 23, so the limitation does not apply.
- Form 8993 gives the section 962 tax on Form 1040 line 16. With the election, the CFC income does not go on Schedule 1 lines 8n or 8o; "report the tax with respect to the section 962 election on Form 1040 or 1040-SR, line 16" (`irs-1040-inst-2025::sec::line-8o::b01`). She has no Form 5471 or 8992, so the income taxed at 21% is line 24 less line 29, the section 250 deduction (`cfr-26-2025::sec::s1.962-1::b-1-i`; row 1040-2 of `federal/1040/DECISIONS.md`): (420,000 − 150,000) × 21% = 56,700. She files no Form 1118, so no credit reduces it. Line 16 adds it with box 3 and "962 56,700" (`irs-1040-inst-2025::sec::line-16::b01`). A real return also has Forms 8992, 1118 and 5471, and the statement line 16 asks for, which the engine does not write.

Forms that file: Form 1040, Form 8993.

## Hand check

| Line                 | Rule                                                   | Value   |
| -------------------- | ------------------------------------------------------ | ------- |
| 8993 lines 1 to 19   | a 962 electing individual has no DEI or FDDEI (8993-3) | blank   |
| 8993 line 20         | no line 6 to divide by                                 | blank   |
| 8993 line 21         | no FDII                                                | 0       |
| 8993 line 22         | stated, Form 8992 Part II line 5                       | 250,000 |
| 8993 line 23         | 0 + 250,000                                            | 250,000 |
| 8993 line 24         | stated 962 taxable income: 120,000 + 250,000 + 50,000  | 420,000 |
| 8993 line 25         | 250,000 − 420,000 is below zero: enter -0-             | 0       |
| 8993 lines 26, 27    | -0- with line 25                                       | 0; 0    |
| 8993 line 28         | (0 − 0) × 37.5%                                        | 0       |
| 8993 line 29         | (250,000 − 0 + 50,000 section 78) × 50%                | 150,000 |
| 962 tax              | (line 24 420,000 − line 29 150,000) × 21%              | 56,700  |
| 1040 line 1a, 9, 11a | W-2 box 1                                              | 185,000 |
| 1040 line 12e, 14    | single standard deduction                              | 15,750  |
| 1040 line 15         | 185,000 − 15,750                                       | 169,250 |
| 1040 line 16         | Tax Computation Worksheet, single: 169,250 × 24% − 7,153 = 33,467; plus the section 962 tax 56,700 | 90,167 |
| 1040 lines 18, 22, 24 | no line 17 and no credits | 90,167 |
| 1040 line 25a, 33    | W-2 box 2                                              | 34,000  |
| 1040 line 37 | 90,167 − 34,000 | 56,167 |
