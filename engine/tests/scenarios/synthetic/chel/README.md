# chel — a spirits wholesaler claims the distilled spirits credit (synthetic)

Chel Marrowby is single and lives in Austin, Texas, all year. She runs a wholesale distributor of distilled spirits (Schedule C) with a federal wholesaler's permit, and she materially participates in it. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Form 8906 and its instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

In 2025 the business bought three lots of spirits bottled in the United States, directly from the bottlers: 18,000 standard cases, 1,200 one-liter bottles of 100-proof bourbon, and ninety 500-milliliter bottles of 150-proof rum (the lot of the instructions' example). Chel is also a general partner in a wholesale partnership. Its Schedule K-1 (Form 1065) reports only a distilled spirits credit (box 15, code AL). She takes the standard deduction and paid $46,000 of estimated tax.

The scenario fills every line of Form 8906:

- Line 1: the cases of the three lots. Line 3: the credit of her own business.
- Line 4: the K-1 credit. Line 5 goes to Form 3800 Part III line 1n.

Other lines that change: Form 3800 Part III line 1n with two items, and Schedule 3 line 6a. Form 6251 files because line 1n is a credit that tentative minimum tax limits. The credit is neither income nor a lower deduction, so Schedule C is as stated.

Simplifications:

- The business is a small business taxpayer that keeps no inventory: it treats the spirits it buys as nonincidental supplies (line 22), as the Schedule C instructions allow (`irs-1040sc-inst-2025::sec::part-iii::b01`). So Part III (cost of goods sold) is empty.
- The lots are stated answers from the bottlers' invoices, which no official form holds. The K-1 has no income boxes.

Forms that file: Form 1040, Schedules 1, 2, 3, C, E and SE, Forms 3800, 6251, 8906 and 8995.

## Inputs

| Lot | Bottles | Cases (line 1 rule) |
| --- | --- | --- |
| Vodka and gin | 18,000 standard cases | 18,000 |
| Bourbon | 1,200 × 1 liter, 100 proof | 1,200 / 9 × 100/80 = 166.667 |
| Rum | 90 × 500 ml, 150 proof | 45 / 9 × 150/80 = 9.375 |
| Pecos Spirits Wholesale LLC, K-1 box 15 code AL | Partnership credit | $840 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8906 line 1 | 18,000 + 166.6667 + 9.375, to three places | 18,176.042 |
| 8906 line 3 | 18,176.042 × 0.29717 = 5,401.37 | 5,401 |
| 8906 line 4 | the K-1 | 840 |
| 8906 line 5 | 5,401 + 840 | 6,241 |
| Schedule C line 31 | 2,350,000 − 2,157,000 | 193,000 |
| Schedule SE line 12 | 193,000 × 92.35% = 178,236; 21,836 + 5,169 | 27,005 |
| Form 1040 line 11 | 193,000 − 13,503 | 179,497 |
| Form 1040 line 15 | 179,497 − 15,750 − 32,749 (QBI: 20% of 163,747) | 130,998 |
| Form 1040 line 16 | 2025 rates, single: 17,651 + 27,648 × 24% | 24,287 |
| Form 6251 line 9 | (146,748 − 88,100) × 26% | 15,248 |
| Form 3800 line 1n columns (e) and (g); Schedule 3 line 6a | 8906 line 5; the limit is 24,287 − 15,248 = 9,039 | 6,241 |
| Form 1040 line 34 | 46,000 − (24,287 − 6,241 + 27,005) | 949 |

## Documents

- `docs/01-schedule-k1-pecos-spirits-wholesale.pdf`: the Schedule K-1 (Form 1065), made by `generate-docs.ts` from the K-1 fact with the committed generator (`tests/scenarios/documents/scheduleK1Form1065.ts`).
