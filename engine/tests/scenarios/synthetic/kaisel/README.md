# kaisel — a made-up filer whose earlier foreign taxes changed (synthetic)

Kaisel Tarrowmere is single and lives in Seattle, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the instructions, then locked (`verification: "unverified"`).

Kaisel worked in Germany in 2023 and 2024, held a share of a UK partnership, and was paid consulting fees from Japan. The 2023 return chose to credit foreign taxes when they accrue. In 2025 Kaisel works in Seattle (one W-2) and takes the standard deduction. The return is federal only: Washington has no income tax.

In 2025 several of the earlier foreign taxes changed:

- Germany, the UK partnership and Japan assessed more tax for 2024, and Germany and the partnership for 2023 (Part I). The Japanese tax was contested on Form 7204, and the contest ended with more tax paid.
- The partnership's UK tax for 2024 was partly refunded, and a German 2023 tax was still unpaid 24 months after the year: a deemed refund under the 2-year rule (Part II).
- Germany lowered its 2024 tax on U.S. dividends that the treaty treats as foreign income (box f, a second copy).
- Three contested taxes are reported in Part V: two resolved in 2025, one still open.

Forms that file: Form 1040, Schedule C (Form 1116) in two copies (general category; income re-sourced by treaty, Germany). Nothing reaches Form 1040: a redetermination changes the earlier year's return, which is amended separately. The golden PDF holds copy 1; the unit tests check copy 2 (`tests/unit/federal/1116-schedule-c/`).

Rates in column 9 are the ones the earlier returns used (stated): EUR 0.9243 (2024) and 0.9248 (2023), GBP 0.7827 and 0.8040, JPY 151.4.

## Gaps

Part III column 5 and Part IV columns 2 and 4 are unsupported: they are the earlier year's credit and tax figured again, an amended return the engine does not prepare.

## Hand check, copy 1 (general category)

| Line | Rule | Value |
| --- | --- | --- |
| Header | name, SSN, box d | Kaisel Tarrowmere, 400-00-1116, d |
| Part I A, column 1 | the most recent relation back year | 12/31/2024 |
| Part I A(1) Germany | 3,150 ÷ 0.9243 = 3,407.98; 3,408 + 27,860 | col 10 3,408; col 12 31,268; col 8 (dollar books) 3,408 |
| Part I A(2) UK partnership | 880 ÷ 0.7827 = 1,124.31; 1,124 + 6,210 | col 10 1,124; col 12 7,334; col 8 (pound books) 880 |
| Part I A(3) Japan | 270,000 ÷ 151.4 = 1,783.36; 1,783 + 3,950; contested ID | col 10 1,783; col 12 5,733; col 13 KT7204JA0001 |
| Part I A subtotal | columns 10, 11, 12 | 6,315; 38,020; 44,335 |
| Part I B(1) Germany | 1,640 ÷ 0.9248 = 1,773.36; 1,773 + 24,920 | 1,773; 26,693 |
| Part I B(2) UK partnership | 410 ÷ 0.8040 = 509.95; 510 + 5,480 | 510; 5,990 |
| Part I B subtotal | columns 10, 11, 12 | 2,283; 30,400; 32,683 |
| Part II A(1) UK refund | 300 ÷ 0.7827 = 383.29; 6,210 − 383 | 383; 5,827 |
| Part II B(1) Germany, 2-year rule | 520 ÷ 0.9248 = 562.28; 24,920 − 562; date 24 months after 12/31/2023; box checked | 562; 24,358; 12/31/2025 |
| Part III A | 38,020 + 6,315 − 383; earlier credit | 43,952; 38,020; 35,400 |
| Part III B | 30,400 + 2,283 − 562; earlier credit | 32,121; 30,400; 30,400 |
| Part IV A, B | earlier U.S. tax | 41,250; 36,780 |
| Part V (1) Japan | resolved 08/14/2025, more tax paid | 1,750; resolved; 1,783 |
| Part V (2) UK partnership | resolved 11/12/2025, refunded | 940; resolved; 383 |
| Part V (3) Germany | still open | 2,150; ongoing |

## Hand check, copy 2 (box f, line i GM)

| Line | Rule | Value |
| --- | --- | --- |
| Part II A(1) | 640 ÷ 0.9243 = 692.42; 2,310 − 692 | 692; 1,618 |
| Part III A | 2,310 − 692; earlier credit | 1,618; 2,310; 2,310 |
| Part IV A | earlier U.S. tax | 41,250 |

## Hand check, Form 1040

| Line | Rule | Value |
| --- | --- | --- |
| 1a, 1z, 9, 11a | W-2 box 1 | 182,000 |
| 12e | single standard deduction | 15,750 |
| 15 | 182,000 − 15,750 | 166,250 |
| 16 | 2025 single rates: 1,192.50 + 4,386 + 12,072.50 + 24% × 62,900 | 32,747 |
| 25a, 33 | withholding | 31,500 |
| 37 | 32,747 − 31,500 | 1,247 |
