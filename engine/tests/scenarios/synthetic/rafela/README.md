# rafela — a fund's undistributed gains tax and a claim-of-right credit (synthetic)

Rafela Dunmarrow is single and lives in Henderson, Nevada. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

Rafela is a hydrologist for a water utility (a W-2). She is a limited partner in an investment partnership that holds mutual fund shares. A fund kept its long-term gains and paid tax on them, so the partnership got a Form 2439 and passed her share through: box 9a holds the gain and box 15 code H the tax the fund paid, 21% of the gain. "Report these taxes on Schedule 3 (Form 1040), Part II, line 13a" (`irs-1065k1-inst-2025::sec::box-15-credits::b04`).

In 2024 her employer paid her a $6,500 retention bonus. She left early in 2025 and repaid it. The bonus was in her 2024 wages, so the repayment is a claim-of-right repayment over $3,000 (Pub. 525). She takes the standard deduction, so the credit (Method 2) gives less tax than a deduction, and she states the method "credit". Her 2024 return showed $10,250 of tax; refigured without the bonus, $8,820. She also paid $1,200 with her extension request.

The return is federal only: Nevada has no income tax.

The scenario fills Schedule 3 Part II:

- Line 10: the extension payment.
- Line 13a: the K-1 code H tax.
- Line 13b: the section 1341 credit, Pub. 525 Method 2 step 3.
- Line 14 adds lines 13a to 13z; line 15 adds lines 9 to 12 and 14; Form 1040 line 31 takes line 15.

Lines 6e and 6z are blank by rule. Line 13c (Form 3800's elective payment), line 13d (a 2025 triggering event of Form 965-A) and the section 960(c) part of line 13z cannot appear on this return; unit tests cover them (`tests/unit/federal/schedule-3/lineThirteen.test.ts`).

Forms that file: Form 1040, Schedules 1, 3, D and E. Schedule E lists the partnership; it has no Part II income.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Mojave Basin Water Authority | box 1 $96,000; box 2 $11,800 |
| K-1, Sandstone Ridge Investors LP (00-0002439) | box 9a $8,400; box 15 H $1,764 |
| Holding | limited partner, does not materially participate; all at risk; basis at the start $60,000 |
| Claim of right | repaid $6,500; method: credit; 2024 tax $10,250; refigured $8,820 |
| Extension payment | $1,200 |

## Documents

The K-1 is a PDF in `docs/`, made by `generate-docs.ts` from the existing Schedule K-1 (Form 1065) generator. The W-2 is its boxes as stated; no PDF is made. The repayment, the two 2024 taxes and the extension payment are stated answers: no information return reports them.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Schedule D line 12, 15, 16; 1040 line 7a | K-1 box 9a | 8,400 |
| 1040 line 9, 11a | 96,000 + 8,400 | 104,400 |
| 1040 line 14, 15 | standard deduction 15,750; 104,400 − 15,750 | 15,750; 88,650 |
| 1040 line 16 | QDCG worksheet: table tax on 80,250 is 12,575 (5,578.50 + 22% × (80,275 − 48,475)); 8,400 × 15% = 1,260 | 13,835 |
| 1040 line 22, 24 | no credits, no other taxes | 13,835 |
| Schedule 3 line 10 | the extension payment | 1,200 |
| Schedule 3 line 13a | K-1 box 15 code H | 1,764 |
| Schedule 3 line 13b | repaid 6,500 > 3,000; 10,250 − 8,820 | 1,430 |
| Schedule 3 line 14 | 1,764 + 1,430 | 3,194 |
| Schedule 3 line 15; 1040 line 31, 32 | 1,200 + 3,194 | 4,394 |
| 1040 line 25a, 25d | W-2 box 2 | 11,800 |
| 1040 line 33 | 11,800 + 4,394 | 16,194 |
| 1040 line 34, 35a | 16,194 − 13,835 | 2,359 |
