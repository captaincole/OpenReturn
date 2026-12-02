# breane — the sole owner of an English company, with her PTEP accounts (synthetic)

Breane Callowmere is single and lives in Bellevue, Washington. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form instructions, then locked (`verification: "unverified"`).

She works for a software company (one W-2). Since 2014 she has owned all the stock of Harrowgate Timber Products Ltd, an English wholesaler whose books are in pounds. It is a controlled foreign corporation and she is its only U.S. shareholder: Categories 4 and 5a. So she files Form 5471 and its separate Schedule P, her own account of the company's previously taxed earnings (PTEP).

Her PTEP is in two separate categories, general (GEN) and passive (PAS), so she files three Schedules P: GEN, PAS, and TOTAL, which adds the two (`irs-5471-inst-2025::sec::schedule-p::b05`). The golden PDF is the GEN copy; `tests/unit/federal/5471-schedule-p/form.test.ts` checks the other two.

In 2025:

- The company earned subpart F income: £50,000 of sales income (general) and £16,000 of passive income. At the IRS 2025 average of 0.759 that is $65,876 and $21,080: Schedule P Part II line 7, and Form 5471 Schedule I lines 1f and 1e.
- It paid her £30,000 on June 30 out of general PTEP (all of the section 959(c)(1) groups, then section 965(a) PTEP) and £2,000 on September 30 out of passive PTEP. That is line 8.
- It lent her money, covered by her section 965(a) PTEP: line 9 moves £8,000 from column (f) to column (a). No section 956 inclusion.
- Two small corrections: line 1b and line 11.

The section 986(c) gain on the two distributions is $1,260. Form 5471 Schedule I line 6 reads it from Schedule P ("enter the amount of foreign currency gain or (loss) recognized on the distribution, computed under section 986(c)", `irs-5471-inst-2025::sec::line-6::b01`; `federal/5471/scheduleILine6.ts`), so it is not stated. Schedule 1 line 8z carries it. She takes the standard deduction. The return is federal only: Washington has no income tax.

The rest of the company's income, about £34,000 after the income taxed now, is tested income. She owns the stock directly (Category 5a), so she attaches separate Schedule I-1 and figures her GILTI inclusion on Form 8992 and its Schedule A. Form 8992 Part II line 5 goes to Schedule 1 line 8o.

Forms that file: Form 1040, Schedule 1, Form 5471, Schedules E, H, I-1, J, M, P (three copies), Q and R (Form 5471), Form 8992 and Schedule A (Form 8992). The goldens hold Schedule P (GEN), Form 5471, Schedule I-1, Schedule A, Form 8992, Schedule 1 and Form 1040.

## Schedule I-1: what the answers rest on

The company's books give every line; where they state too little, the plainest consistent amount is used (`corporation.ts`).

- Line 1, "Enter the CFC's gross income" (`irs-5471-inst-2025::sec::line-1-4::b01`): Schedule C line 10, £276,000.
- Line 2b, "the CFC's gross income or loss taken into account in determining the CFC's subpart F income" (`::line-2b-2::b01`): the interest (£16,000, all passive income with no deduction, as Schedule I line 1e says) and the gross of the sales income. The sales income nets £50,000 (line 1f). The deductions and tax of Schedule C lines 11 to 21a fall on the gross profit by gross income, so its gross is £154,762.
- Line 5, "the deductions (including taxes) properly allocable to the amount on line 4" (`::line-5-4::b01`): the rest of those deductions and tax, £71,238. Line 7 is the tax by the same split.
- Line 8 (QBAI): the scenario states no quarter closes. They are the Schedule F depreciable property less its depreciation (lines 8a and 8b), on a straight line, at the 0.759 average. The property also makes the sales income, so only its dual use ratio counts (`::line-8-2::b02`): 105,238 / 260,000.
- No interest is in tested income. No high-tax election.

## What still waits

Schedules E, H, J, M, Q and R (Form 5471) wait for their answers. None sends an amount to Form 1040. Schedule P is her stated PTEP account and does not show the 2025 GILTI inclusion as section 951A PTEP. With it, Regulations section 1.959-3(b) takes the year's distributions from the current year's section 959(c)(2) earnings first, before the section 965(a) group; that changes the section 986(c) gain on Schedule 1 line 8z. A person decides how Schedule P changes.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Cedarline Analytics Inc | box 1 $88,000, box 2 $11,200 |
| Harrowgate: categories, stock | 4 and 5a; 100% of 50,000 ordinary shares |
| Harrowgate: Schedules C, F, G | `corporation.ts` |
| Harrowgate: Schedule I | 1e $21,080, 1f $65,876 (line 6 comes from Schedule P) |
| Harrowgate: Schedule P | two categories, `corporation.ts`; section 965(a) inclusion $60,000, section 965(c) deduction $33,420 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Sch P (GEN) Part I 1c (j) | 1a + 1b = 70,000 − 500 | 69,500 |
| Sch P (GEN) Part I 6, columns (a) to (j) | 1c + lines 2 through 5 (none) | as 1c |
| Sch P (GEN) Part I 8 | the distributions, negative | (a) −6,000, (b) −2,000, (c) −9,000, (d) −3,000, (f) −10,000; (k) −30,000 |
| Sch P (GEN) Part I 12 (a) | 6,000 − 6,000 + 8,000 | 8,000 |
| Sch P (GEN) Part I 12 (f) | 30,000 − 10,000 − 8,000 | 12,000 |
| Sch P (GEN) Part I 12 (h) | 25,000 − 300 | 24,700 |
| Sch P (GEN) Part I 12 (j) | 69,500 + 50,000 | 119,500 |
| Sch P (GEN) Part I 12 (k) | 8,000 + 12,000 + 12,000 + 24,700 + 119,500 | 176,200 |
| Sch P (GEN) Part I 1a (k) | 6,000 + 2,000 + 9,000 + 3,000 + 30,000 + 12,000 + 25,000 + 70,000 | 157,000 |
| Sch P (GEN) Part I 9 (k) | −8,000 + 8,000 | 0 |
| Sch P (GEN) Part II 8 (k) | −(8,110 + 2,703 + 11,700 + 3,780 + 13,517) | −39,810 |
| Sch P (GEN) Part II 12 (f) | 40,551 − 13,517 − 10,814 | 16,220 |
| Sch P (GEN) Part II 12 (j) | 89,600 − 640 + 65,876 | 154,836 |
| Sch P (GEN) Part II 12 (k) | 10,814 + 16,220 + 16,220 + 31,369 + 154,836 | 229,459 |
| Sch P (PAS) Part I 12 (j) | 15,000 + 16,000 | 31,000 |
| Sch P (TOTAL) Part I 12 (k) | 176,200 + 4,000 + 31,000 | 211,200 |
| Section 986(c) gain, GEN at $1.3722 (H.10, June 30) | (a) (8,233.20 − 8,110) × 0.443 = 54.58; (b) none (965(b)); (c) 12,349.80 − 11,700 = 649.80; (d) 4,116.60 − 3,780 = 336.60; (f) (13,722 − 13,517) × 0.443 = 90.82 | 1,131.79 |
| Section 986(c) gain, PAS at $1.3443 (H.10, September 30) | 2,688.60 − 2,560 | 128.60 |
| Form 5471 Schedule I line 6 | 1,131.79 + 128.60, rounded | 1,260 |
| Schedule 1 line 8n | Sch I 1e + 1f = 21,080 + 65,876 | 86,956 |
| Schedule 1 line 8z | Sch I line 6 | 1,260 |
| Sch I-1 line 1, 2b, 4 | 820,000 − 560,000 + 16,000; 16,000 + 154,762; 276,000 − 170,762 | 276,000; 170,762; 105,238 |
| Sch I-1 line 5 | 151,000 + 25,000 − 104,762 | 71,238 |
| Sch I-1 line 6 | 105,238 − 71,238; ÷ 0.759 (IRS 2025 average) = 44,795.78 | £34,000; $44,796 |
| Sch I-1 line 7 | 25,000 × 105,238 / 260,000; ÷ 0.759 | £10,119; $13,332 |
| Sch I-1 line 8 | (33,348 + 32,903 + 32,457 + 32,012) ÷ 4; ÷ 0.759 | £32,680; $43,057 |
| Sch A row 1 (c), (e), (g) | her 100% shares of lines 6 and 8 | 44,796; 44,796; 43,057 |
| 8992 Part I line 1, 3 | Sch A line 1 (e) | 44,796 |
| 8992 Part II line 2, 4 | 10% of 43,057; no interest | 4,306 |
| 8992 Part II line 5 | 44,796 − 4,306 | 40,490 |
| Sch A row 1 (k), (l) | 1.0000 × 40,490 | 40,490 |
| Schedule 1 line 8o | Form 8992 Part II line 5 | 40,490 |
| Schedule 1 lines 9, 10 | 8n + 8o + 8z = 86,956 + 40,490 + 1,260 | 128,706 |
| 1040 line 1a, 1z | W-2 box 1 | 88,000 |
| 1040 line 9, 11a | 88,000 + 128,706 | 216,706 |
| 1040 line 12e, 14 | single standard deduction | 15,750 |
| 1040 line 15 | 216,706 − 15,750 | 200,956 |
| 1040 line 16 | single rates: 40,199 + (200,956 − 197,300) × 32% = 41,368.92 | 41,369 |
| 1040 line 25a, 33 | W-2 box 2 | 11,200 |
| 1040 line 37 | 41,369 − 11,200 | 30,169 |

The rendered Schedule P was read page by page: every value sits in its box. So were Schedule I-1, Schedule A and Form 8992.
