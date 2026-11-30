# Form 8960: open questions

Each item names the text, the block id, the default the engine applies and whether it changes dollars.

## Doubts

1. **Line 10, the early withdrawal penalty.** "Early withdrawal penalty (Schedule 1 (Form 1040), line 18) is reported on Form 8960, line 10" (`irs-8960-inst-2025::sec::line-7-other-modifications-to-investment-income::b04`). Line 10 holds only the taxpayer's stated modifications. Adding the penalty changes a locked value: in `galad`, line 10 would be 85 and line 12 would be 39,085, not 39,170. The tax stays $915 (line 15 is smaller). Changes dollars on line 12. Waits for a person.
2. **Line 13, a QEF without a section 1.1411-10(g) election.** "Decrease AGI by the amount of any section 951(a), 951A, or 1293(a) inclusions" (`::line-13-modified-adjusted-gross-income-magi::b02`). The engine takes out the CFC inclusions (Schedule 1 lines 8n and 8o), not a QEF's 1293(a) inclusion. Taking it out changes a locked value: in `leane`, line 13 would be 344,353 − 6,056 = 338,297 and line 15 138,297. The tax stays $1,301. Changes dollars on lines 13 and 15. Waits for a person.
3. **The CFC election is one answer.** The section 1.1411-10(g) election is made for each CFC (`::disposition-of-partnership-interest-or::b04`). The fact `foreign.niit_cfc_section_1411_10g_election` holds one answer for all CFC stock on the return. Mixed elections are not modeled. Changes dollars only for a mixed return.
4. **A CFC held in a section 1411 trade or business.** Lines 6 and 13 treat every Schedule 1 line 8n and 8o amount as a CFC held for investment (`::line-6-adjustments-to-investment-income-for::b01`). No fact marks a CFC held in a trade or business. Changes dollars only for such a CFC.
5. **Distributions of previously taxed earnings.** Without the election, distributions under section 959(d) are NII and raise MAGI (`::line-6-...::b04`, `::line-13-...::b02` item 2). The engine has no such amount: Form 5471 Schedule I line 5 dividends are a gap on Form 1040 line 3b already. No change today.
6. **Line 3 with box 2b checked.** When a code D 1099-R leaves box 2a blank, "you may need to calculate the taxable portion" (`::line-7-other-modifications-to-investment-income-later::b02`). Line 3 is a gap then. Changes dollars only for that 1099-R.
7. **Line 7, the stated part.** A section 1411 NOL, a deduction recovery (the Line 7 worksheet), self-charged interest, section 404(k) dividends and substitute payments are one signed stated number (`investment_income.niit_other_modifications`). The engine figures none of the worksheets. The NOL example of `::b09`, `::b10` is a unit test of that number. No change to existing returns.
8. **Line 7, a negative code H.** The trust "has indicated some (or all) of the adjustment also requires a MAGI adjustment" (`::b04`). One stated number holds the MAGI change for all trusts (`investment_income.niit_trust_magi_adjustment`); Form 8960 asks for it only while a code H amount is below 0. No change to existing returns.
9. **Line 5c is stated.** The worksheet line 3(d) needs the entity's deemed-sale figures under Proposed Regulations section 1.1411-7 (`::disposition-of-partnership-interest-or::b01`). No fact marks a sale of a partnership interest, so the line is optional: recorded only when stated. The required statement (`::b02`) is not written.
10. **Line 9c is stated.** "Miscellaneous investment expenses are generally no longer deductible" (`::line-9c-miscellaneous-investment-expenses::b01`). The taxpayer states the allowed part; optional.
11. **The 6013(g) and (h) facts.** The couple's election (`filing_status.nonresident_spouse_joint_election`) has no other effect on the return today. Form 8960 asks whether it applies for the NIIT only when it is stated. No change to existing returns.
12. **Who must file with the election not applied.** The MAGI upper bound of both spouses is tested against $125,000 (statedAnswers.ts). It can file a Form 8960 that owes $0; it does not miss one.
13. **A code D annuity is an investment income signal** for Who Must File, next to interest and dividends. No change to existing returns (none has code D).

## Gaps that stay inside a binding (cases, not fields)

- Lines 8, 12, 13: a couple with a section 6013(g) or (h) election who do not apply it for the NIIT (Proposals, item A).
- Line 3: a code D 1099-R with box 2a blank (item 6).
- Line 4b: a partner's guaranteed payments (passThrough QUESTIONS.md item 31).
- Line 5b: a rental sold while line 4b treats it as a nonpassive trade or business; a capital loss carried in (worksheet line 2(h)); a PFIC return with another worksheet item (pficLines.ts).
- Lines 6 and 13: a section 962 election (the Schedule 1 line 8n or 8o gap).

## Proposals for a discussion

A. **Split a joint return's items by spouse.** A U.S. spouse married to a nonresident alien who does not apply the joint election for the NIIT "figures his or her NII and MAGI separately" (`::election-to-file-jointly-with-nonresident::b04`). The engine would need each income fact's owner on every Form 8960 line and on AGI. Until then the case is a gap on lines 8, 12 and 13.

B. **Attached statements.** Line 5c needs a statement for the year of the disposition (`::disposition-of-partnership-interest-or::b02`), and the section 1.1411-10(g) election needs one (`::b06`, `::b07`). The engine writes no statements.

C. **Last year's worksheet line 2(i).** Line 5b's worksheet line 2(h) is last year's line 2(i) (`::line-5b-net-gain-or-loss-from-disposition-of::b06`). A prior-year fact would close the carryover gap.

D. **Items 1 and 2 above** change locked values in `galad` and `leane`. A person decides.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header name, SSN | stated rule |
| 6013(g), 6013(h) boxes and effect | stated rule |
| 1.1411-10(g) box | stated rule |
| Lines 1, 2, 4a–4c, 5a, 5b, 5d (existing) | stated rule |
| Line 3 | stated rule |
| Line 5c | stated answer |
| Line 6 (PFIC existing, CFC new) | stated rule |
| Line 7 (Form 8814, code H, stated) | published example with numbers (the NOL) |
| Lines 8, 9d, 11, 12, 15–17 | form arithmetic |
| Lines 9a, 9b, 10 (existing) | published example with numbers (9b allocation) |
| Line 9c | stated answer |
| Line 13 (2555, code H, CFC) | stated rule |
| Line 14 | stated rule |
| Lines 18a–21 | blank by rule (estates and trusts) |
