# temaile — property contributed to a foreign partnership, Schedule O (Form 8865) (synthetic)

Temaile Corvanne is single and lives in Austin, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`).

Her own return has one W-2, one Form 4797 sale and the standard deduction. It is federal only: Texas has no income tax.

**The partnership.** In March 2025 she contributed cash, stock, inventory, two machines, a customer list, a patent and a lease deposit to Aldenmoor Optik GmbH & Co. KG, a made-up German partnership that keeps its books in euros. Her capital interest went from 15% to 25%. No U.S. person controls the partnership, so she is a Category 3 filer only. The partnership also sold two machines she had contributed in 2021 and 2022.

Her Schedule O prints Parts I, II and III. Part I amounts are U.S. dollars on the date of the transfer. Part II amounts are the partnership's, in euros, translated at the IRS 2025 yearly average, 0.886 euro for one dollar (decision 8865-1 of Form 8865).

**The gain on the grinder.** The grinder she contributed was used in her branch in Germany, and $40,000 of her overall foreign loss is not yet recaptured. Contributing it is a disposition, so section 904(f)(3) makes her recognize $40,000 of its $85,000 built-in gain, with the character it would have had on a sale (`usc-26-2025::sec::s904::f-3-B`). She reports it as a Form 4797 sale of the grinder on the date of the transfer (`facts.ts`), and Schedule O row 10 names that sale. The grinder cost $185,000 and had $90,000 of depreciation, so all of the gain is section 1245 recapture, ordinary income. Line 20 is her adjusted basis plus the gain deemed recognized ($95,000 + $40,000), so the form reports the $40,000 and no more. A local manager ran the branch and she did not work in it, so no business on her return used the grinder in 2025, and the gain is net investment income on Form 8960.

Part III asks for an attached statement that names the transfer and the gain; the engine does not write it, so Part III's "Yes" box is an engine gap (unsupported) that names row 10 and the $40,000. Her Form 8865 itself prints item A (Category 3) and the partnership's own answers.

Forms that file: Form 1040, Schedule 1, Schedule 2, Form 4797, Form 8960, Form 8865, Schedule O (Form 8865).

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Lumenfield Optics Inc. | box 1 $168,000, box 2 $27,900 |
| Her interest | capital 15% before, 25% after; profits 30% after |
| Part I | cash $50,000 and $25,000; stock $140,000 (basis $62,000); a note $30,000 ($30,000); inventory $48,000 ($52,000) and $9,500 ($9,500); grinder $180,000 ($95,000); test bench $12,000 ($15,000); customer list $60,000 ($0); patent $45,000 ($8,000); lease deposit $12,500 ($12,500) |
| Section 904(f) balance | $40,000 |
| Grinder, Form 4797 | acquired 04/12/2021; cost $185,000; depreciation $90,000 |
| Part II, in euros | profiler: gain 26,580, recapture 17,720, both allocated to her; racking: gain 8,860, recapture 4,430, allocated 6,202 and 4,430 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Who files | 25% after the contribution, at least 10% | Category 3 |
| 1a, 1b | item H6 "No"; 1b only after "Yes" | No; blank |
| 2 | no platform contribution | No |
| Row 1 | cash added, last date | 03/28/2025; $75,000 |
| Rows 2, 3 | stock appreciated (own row); the note not (aggregate) | $140,000 / $62,000 / gain 0; $30,000 / $30,000 / 0 |
| Row 6 | both inventory items not appreciated: one aggregate row | $57,500 / $61,500 / 0 |
| Row 10 | grinder: lesser of $85,000 and $40,000 (section 904(f)(3)) | $180,000 / $95,000 / gain $40,000 |
| Row 11 | test bench, a loss: aggregate | $12,000 / $15,000 / 0 |
| Rows 14, 18 | intangibles, own rows; section 721(a) applies | $60,000 / $0 / 0; $45,000 / $8,000 / 0 |
| Row 22 | lease deposit | $12,500 / $12,500 / 0 |
| Totals | sum of the rows | $612,000; $284,000; $40,000 |
| 3(a), 3(b) | capital interests | 15; 25 |
| Supplemental | profits differ; general descriptions | 3 lines |
| Part II row 1 | 26,580 ÷ 0.886; 17,720 ÷ 0.886 | $30,000; $20,000; $30,000; $20,000 |
| Part II row 2 | 8,860, 4,430, 6,202, 4,430 ÷ 0.886 | $10,000; $5,000; $7,000; $5,000 |
| Part III | a section 904(f) gain above 0 | Yes, a gap: its attached statement is not written |
| Form 4797 lines 20 to 25b | 95,000 + 40,000; 185,000 − 90,000; gain 40,000, all of it 1245 recapture | 135,000; 95,000; 40,000 |
| Form 4797 lines 13, 17, 18b; Schedule 1 line 4 | the recapture is ordinary | 40,000 |
| Form 1040 lines 9, 11a | 168,000 + 40,000 | 208,000 |
| Form 1040 line 15 | 208,000 − 15,750 | 192,250 |
| Form 1040 line 16 | 2025 single rates: 29,387 on 152,250, + 40,000 × 24% | 38,987 |
| Form 8960 lines 12 to 17 | the smaller of 40,000 and 208,000 − 200,000, × 3.8% | 8,000; 304 |
| Form 1040 line 24 | 38,987 + 304 | 39,291 |
| Form 1040 line 37 | 39,291 − 27,900 | 11,391 |
