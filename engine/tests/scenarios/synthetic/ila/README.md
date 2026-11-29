# ila — a made-up alien who claims a closer connection (synthetic)

Ila R. Brannagh is a citizen of Canada. She spends winters in Sarasota, Florida. Every name, number and place here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She was in the United States 150 days in 2025, 120 in 2024 and 90 in 2023. That is 150 + 40 + 15 = 205 weighted days, so she meets the substantial presence test. 150 is fewer than 183, so she can claim the closer connection exception. Her tax home was in Kingston, Canada on January 1 and moved to San Miguel de Allende, Mexico on June 1, so she completes Part III, not Part II. Her only U.S. income is dividends, taxed in full by withholding, so she files no U.S. return (Cade's decision `must_file_federal` = false) and mails Form 8840 by itself.

Forms that file: Form 8840 only. No Form 1040 files. The return is federal only.

The rules are tested in `tests/unit/federal/8840/`: the Pub. 519 example of the test, the limits, Part II, the gaps.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Header name | first name and initial; last name | Ila R; Brannagh |
| Header number | identity number, "if any" | 900-78-8840 |
| Header addresses | sent by itself: both print | Mexico address; Sarasota address |
| Header tax year | calendar year | blank |
| Line 1 | visa, then entry date | B-2, 10/27/2025 |
| Lines 2 to 4 | stated | Canada; Canada; AX401882 |
| Line 5 | days the test counts | 150; 120; 90 |
| Line 6 | no green card application | No |
| Lines 7, 8 | Part II: the tax home changed | blank |
| Lines 9, 10 | Part III tax homes | Kingston; San Miguel de Allende |
| Line 11 | closer connection to each | Yes |
| Line 12 | subject to resident tax | Yes |
| Line 13 | returns filed or will be filed | Yes: both 2025 returns will be filed; the explanation is blank |
| Lines 14 to 19 | stated | as in `facts.ts` |
| Line 20 a to d | four banks; a, b left, c, d right | Kingston; Toronto; San Miguel; Sarasota |
| Line 21 | Yes, with where | Ottawa |
| Line 22a, 22b | two licenses | Ontario; Guanajuato |
| Lines 23, 24 | stated | Kingston and the Islands; Mexico |
| Line 25a, b, c | W-8 Yes, W-9 No, other Yes | Form 8840 for 2024 |
| Lines 26, 27 | stated | Canada and Mexico; Canada |
| Line 28 | Yes, with the type | Dividends from U.S. stocks |
| Line 29 | stated | Canada and the United States |
| Line 30 | Yes, with the country; the No explanation blank | Ontario Health Insurance Plan |
