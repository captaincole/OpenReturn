# Form 8959 — open doubts

Each doubt below has no conflicting text. The engine applies the default and goes on.

## Railroad (RRTA) lines 14 to 17 and 23

1. **Box 14 is free text.** The W-2 instructions name the labels: "Label them “RRTA compensation,” “Tier 1 tax,” “Tier 2 tax,” “Medicare tax,” and “Additional Medicare Tax.”" (`irs-w2w3-inst-2025::sec::the-tax-cuts-and-jobs-act-of-2017-public-law::b13`). Employers shorten them. Default: a W-2 is a railroad W-2 when a box 14 label holds "RRTA", "TIER 1" or "TIER 2". Line 14 reads a label that holds "RRTA COMP". Line 23 reads a label that holds "ADDITIONAL MEDICARE" or "ADDL MEDICARE" (punctuation dropped). A railroad W-2 with no compensation label is a gap on Part III, line 18, line 23 and line 24. A railroad W-2 with compensation over $200,000 and no Additional Medicare Tax label is a gap on lines 23 and 24, because the employer must withhold on that amount (`irs-8959-inst-2025::sec::amounts-subject-to-additional::b01`). Dollars: none for a W-2 with the printed labels.
2. **Line 17 with line 16 of 0.** The instruction says "Multiply line 16 by 0.9% (0.009) ... Enter the result on this line" (`irs-8959-inst-2025::sec::line-17::b01`). Default: enter 0, as line 7 already does. The earlier rule left it blank; no scenario had RRTA compensation. Dollars: none.
3. **Line 23 with RRTA compensation and nothing withheld.** The instruction says "Enter the amount of Additional Medicare Tax withheld, if any" (`irs-8959-inst-2025::sec::line-23::b01`). Default: 0 when line 14 has an amount, blank when it does not, as Part V is blank with no wages and no RRTA compensation (`::part-v-withholding-reconciliation::b01`). Dollars: none.
4. **Line 16 with no filing status.** Default: blank until line 15 has its threshold. The earlier rule took all of line 14. Dollars: none once the filing status is known.
5. **Form CT-2 of an employee representative.** Lines 14 and 23 add line 2 and line 3 of every Form CT-2 filed for 2025 (`::line-14::b01`, `::line-23::b01`). Form CT-2 is a return the representative files, not a statement he receives. Default: a stated answer, the fact `railroad.employee_representative_ct2` (`engine/src/facts/kinds/railroadEmployeeRepresentative.ts`) with the two totals of both spouses. It is optional: Cade asks only a railroad union representative. Dollars: none without the fact.

## Outside this form (follow-ups)

6. **Line 19 and box 12 codes B and N.** Line 19 adds "any uncollected Medicare tax on tips from Form W-2, box 12, code B, and ... code N", but not "amounts reported on Form W-2, box 12, codes B and N, for uncollected RRTA Medicare tax" (`irs-8959-inst-2025::sec::line-19::b01`). The current rule adds box 6 only. No scenario has code B or N. Not changed here.
7. **Other forms do not read RRTA yet.** Schedule 8812 (the Additional Medicare Tax and RRTA Tax Worksheet) has no input for tier 1 RRTA tax. Schedule 3 line 11 makes a railroad W-2 a gap when one person has two employers. Forms 4137 and 8919 add no RRTA compensation to their line 8. A railroad W-2 now has its box 14 amounts on this form; those forms can read them from `railroad.ts` in their own pull requests.
8. **The name line on a joint return.** The header prints the taxpayer's name only. The form asks for the "Name(s) shown on return". Not changed here.

## Confidence

| Field group | Confidence |
| --- | --- |
| Lines 1–7 (Part I) | published examples with numbers (Examples 3–6) |
| Lines 8–13 (Part II) | published examples with numbers (Examples 1–4, 7; the line 13 example) |
| Lines 14–17 (Part III) | stated rule; Examples 6 and 7 with numbers (no tax); box 14 labels are own reading (doubt 1) |
| Line 18 | stated rule |
| Lines 19–22 | stated rule |
| Line 23 | stated rule; box 14 labels are own reading (doubt 1) |
| Line 24 | stated rule |
| Header | stated rule |
