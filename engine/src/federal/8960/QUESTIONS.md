# Form 8960: open questions

Each item names the text, the block id, the default the engine applies and whether it changes dollars.

## Sorted (second pass, 2026-12-01)

The numbered items below keep their numbers. Each one sits under one of three headings here.

### Two texts conflict

- **8960-1** (DECISIONS.md, `modifications.ts`): a code D Form 1099-R goes on line 3, not line 7. Decided by the author, with the DECISION comment and the row.
- **Item 14**: the Line 13 worksheet against section 1411(d). The instructions decide, so the engine follows the worksheet; no row, as the rule for a statute that disagrees says. For docs/law-findings.md.

### Should we do this now

- **Item 1**: not now. It changes a locked value of an existing scenario (`galad` line 12).
- **Item 2**: done in the law audit fixes (2026-12-03), with the changed scenario values listed there (`docs/law-audit/fixes/8960.md`).
- **Items 3, 4 and 5**: not now. Each needs a fact the engine does not hold (an election by CFC, a CFC held in a business, a distribution of previously taxed earnings), and no scenario has one.
- **Item 6**: not now. The taxable part of an annuity under Pub. 939 is a computation of its own; the case stays a gap on line 3.
- **Items 7, 9 and 10**: not now. The worksheets need figures no document prints; the taxpayer states each number.
- **Items 8, 11, 12, 13 and 15**: done. Item 11 now also checks the Form 1040 box for treating a nonresident spouse as a resident (below, item 16).
- **Item 16, the name in the Form 1040 box.** "Enter the name of the nonresident spouse or dual-status spouse(s)" (`irs-1040-inst-2025::sec::married-filing-jointly::b03`). No fact says which spouse was the nonresident, so the engine enters the spouse's name. Done for the common case; no dollars. The statement the election needs is not written (Proposals, item B).

### Pattern change

- **Item A** (Proposals): today a joint return's items have no owner on Form 8960. After, each income fact names its spouse, so the U.S. spouse's NII and MAGI can be figured alone.
- **Item B** (Proposals): today the engine writes no attached statement. After, a statement for the line 5c disposition and for each election would print with the return.
- **Item C** (Proposals): today no fact holds last year's worksheet. After, a prior-year fact gives line 5b's worksheet line 2(h).

## Doubts

1. **Line 10, the early withdrawal penalty.** "Early withdrawal penalty (Schedule 1 (Form 1040), line 18) is reported on Form 8960, line 10" (`irs-8960-inst-2025::sec::line-7-other-modifications-to-investment-income::b04`). Line 10 holds only the taxpayer's stated modifications. Adding the penalty changes a locked value: in `galad`, line 10 would be 85 and line 12 would be 39,085, not 39,170. The tax stays $915 (line 15 is smaller). Changes dollars on line 12. Waits for a person.
2. **Line 13, the PFIC adjustments.** Done (law audit 8960-F3, F4; `pficMagi.ts`): without a section 1.1411-10(g) election a QEF's lines 6c and 7c come out of MAGI, a section 1291 fund's lines 15e(2) and 15f beyond line 16b go in, and a QEF's distribution of earnings included after 2012 is a dividend on line 6 and goes in too. The part out of the year's own inclusions is figured; the part out of earlier inclusions is asked (`investment_income.niit_qef_earlier_inclusion_distributions`) while the distributions are larger. `leane` line 13 is 352,330 and her tax $1,609; `sheriam` line 13 is 288,800 (tax unchanged).
3. **The CFC election is one answer.** The section 1.1411-10(g) election is made for each CFC (`::disposition-of-partnership-interest-or::b04`). The fact `foreign.niit_cfc_section_1411_10g_election` holds one answer for all CFC stock on the return. Mixed elections are not modeled. Changes dollars only for a mixed return.
4. **A CFC held in a section 1411 trade or business.** Lines 6 and 13 treat every Schedule 1 line 8n and 8o amount as a CFC held for investment (`::line-6-adjustments-to-investment-income-for::b01`). No fact marks a CFC held in a trade or business. Changes dollars only for such a CFC.
5. **Distributions of previously taxed earnings.** Without the election, distributions under section 959(d) are NII and raise MAGI (`::line-6-...::b04`, `::line-13-...::b02` item 2). The engine has no such amount: Form 5471 Schedule I line 5 dividends are a gap on Form 1040 line 3b already. No change today.
6. **Line 3 with box 2b checked.** When a code D 1099-R leaves box 2a blank, "you may need to calculate the taxable portion" (`::line-7-other-modifications-to-investment-income-later::b02`). Line 3 is a gap then. Changes dollars only for that 1099-R.
7. **Line 7, the stated part.** A section 1411 NOL, a deduction recovery (the Line 7 worksheet), self-charged interest, section 404(k) dividends and substitute payments are one signed stated number (`investment_income.niit_other_modifications`). The engine figures none of the worksheets. The NOL example of `::b09`, `::b10` is a unit test of that number. No change to existing returns.
8. **Line 7, a negative code H.** The trust "has indicated some (or all) of the adjustment also requires a MAGI adjustment" (`::b04`). One stated number holds the MAGI change for all trusts (`investment_income.niit_trust_magi_adjustment`); Form 8960 asks for it only while a code H amount is below 0. No change to existing returns.
9. **Line 5c is stated.** The worksheet line 3(d) needs the entity's deemed-sale figures under Proposed Regulations section 1.1411-7 (`::disposition-of-partnership-interest-or::b01`). No fact marks a sale of a partnership interest, so the line is optional: recorded only when stated. The required statement (`::b02`) is not written.
10. **Line 9c is stated.** "Miscellaneous investment expenses are generally no longer deductible" (`::line-9c-miscellaneous-investment-expenses::b01`). The taxpayer states the allowed part; optional.
11. **The 6013(g) and (h) facts.** The couple's election (`filing_status.nonresident_spouse_joint_election`) also checks the Form 1040 box for treating a nonresident spouse as a resident, with the spouse's name (`federal/1040/header.ts`); it has no other effect on the return. Form 8960 asks whether it applies for the NIIT only when it is stated. No change to existing returns.
12. **Who must file with the election not applied.** The MAGI upper bound of both spouses is tested against $125,000 (statedAnswers.ts). It can file a Form 8960 that owes $0; it does not miss one.
13. **A code D annuity is an investment income signal** for Who Must File, next to interest and dividends. No change to existing returns (none has code D).
14. **Line 13 worksheet line 2(c) below 0.** The worksheet says "Combine lines 2(a) and 2(b)" (`::line-13-magi-worksheet::b01`); the statute adds "the excess of" the section 911(a)(1) exclusion over the disallowed deductions (`usc-26-2025::sec::s1411::d`). The engine follows the worksheet with no floor. They differ only when the Form 2555 line 44 part allocable to the exclusion is larger than line 42, which needs line 44 above line 43. For docs/law-findings.md. No change to existing returns.
15. **Line 16 and line 17 at 0.** When line 12 or line 15 is 0, the form gives no rule to leave lines 16 and 17 blank. The engine writes 0 (the smaller of the two lines, times 3.8%); the blind fill did the same. No dollars.

## Gaps that stay inside a binding (cases, not fields)

- Lines 8, 12, 13: a couple with a section 6013(g) or (h) election who do not apply it for the NIIT (Proposals, item A).
- Line 3: a code D 1099-R with box 2a blank (item 6).
- Line 4b: a partner's guaranteed payments (passThrough QUESTIONS.md item 31).
- Line 5b: a rental sold while line 4b treats it as a nonpassive trade or business; a capital loss carried in (worksheet line 2(h)); a PFIC return with another worksheet item (pficLines.ts).
- Line 6: a section 962 election with the section 1.1411-10(g) election. With the 962 election alone, lines 8n and 8o are blank, so line 13 takes nothing off for the inclusions.

## Proposals for a discussion

A. **Split a joint return's items by spouse.** A U.S. spouse married to a nonresident alien who does not apply the joint election for the NIIT "figures his or her NII and MAGI separately" (`::election-to-file-jointly-with-nonresident::b04`). The engine would need each income fact's owner on every Form 8960 line and on AGI. Until then the case is a gap on lines 8, 12 and 13.

B. **Attached statements.** Line 5c needs a statement for the year of the disposition (`::disposition-of-partnership-interest-or::b02`), and the section 1.1411-10(g) election needs one (`::b06`, `::b07`). The engine writes no statements.

C. **Last year's worksheet line 2(i).** Line 5b's worksheet line 2(h) is last year's line 2(i) (`::line-5b-net-gain-or-loss-from-disposition-of::b06`). A prior-year fact would close the carryover gap.


## Second opinions

**Blind fill (2026-12-01).** A preparer filled 13 cases from the blank form and the instructions only (both 6013 boxes, the 1.1411-10(g) box with and without the election, line 3 with cents, a negative code H with its MAGI change, the section 1411 NOL, line 9b, lines 5c, 9c and 10, every filing status threshold). All 195 values match the engine: no dollar difference and no blank-against-0 difference. The preparer's doubts are items 7, 8, 10 and 15 above.

**PolicyEngine-US 2.162.1** (commit 50af7fba69; `net_investment_income_tax`, `net_investment_income`, `niit_magi`, `niit_magi_section_911_addition`, `net_investment_income_excess_business_loss`, parameters `investment/net_investment_income_tax`).

| What | PolicyEngine | Engine | IRS text | Result |
| --- | --- | --- | --- | --- |
| Rate | 0.038 | 0.038 | line 17 | same |
| Thresholds | MFJ, QSS 250,000; MFS 125,000; single, HoH 200,000 | same | line 14 instructions | same |
| Lines 15 to 17 | rate × min(max(0, NII), max(0, MAGI − threshold)) | same | form arithmetic | same |
| Line 3, annuities | not a source | box 2a of code D 1099-R | `::line-7-other-modifications-to-investment-income-later::b02` | their gap |
| Lines 9a to 11, deductions | none | Schedule A lines, stated 9b, 9c, 10 | lines 9a to 10 | their gap |
| Line 13, CFC and PFIC | "not modeled" | CFC inclusions out without the election | `::line-13-modified-adjusted-gross-income-magi::b02` | their gap |
| Line 13, code H | one stated MAGI change per person | positive code H automatic, stated change for a negative one | `::line-7-other-modifications-to-investment-income::b04` | same in substance (item 8) |
| Line 13, Form 2555 | line 42 less allocable line 44, floored at 0 | same, no floor | worksheet line 2(c) | item 14 |
| Excess business loss (section 461(l)) | adds back the part that falls on rental, trust and passive losses | none; line 7 is the stated number | the instructions do not name it | no change; a taxpayer states it on line 7 |

No constant or formula of the engine changed.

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
