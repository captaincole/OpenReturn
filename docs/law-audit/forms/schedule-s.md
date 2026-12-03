# Schedule S (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-s`
- **Audit date:** 2026-11-27
- **Kept findings:** 3 Class 1 / 0 Class 2 / 4 Class 3 / 2 Class 4 (9 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-s-F1** (medium confidence). Line 7 is not prorated when the spouses file separate California returns and a joint return in the other state.

- Text, `ca-540-sched-s-inst-2025::sec::b-application-of-the-credit::b01`: "When a joint tax return is filed in the other state and separate California tax returns are filed, the credit is allowed in proportion to the income reported on each California tax return."
- Engine: Takes the stated tax paid as line 7 with no proration and no guard. The fact's comment does not tell the taxpayer to state only a share, and no field holds the spouse's income. QUESTIONS.md item 7 records this as a default.
- Effect: Married filing separately in California, joint New York return with $6,000 of tax, the spouses report 60% and 40% of the income in California. The 60% spouse states $6,000: line 11 can be $6,000 where the rule gives $3,600, so the credit is up to $2,400 too high (when line 6 does not limit it). If each spouse states $6,000 the credit is claimed twice.
- Who meets this: Rare: a married person who files separately in California and jointly in a listed state.
- Code: `engine/src/state/ca/schedule-s/lines.ts:129`

**schedule-s-F2** (low confidence). DC, New Hampshire and Tennessee are allowed for any stated tax; the kind of tax is not asked.

- Text, `ca-540-sched-s-inst-2025::sec::c-california-residents::b01`: "District of Columbia (DC) (unincorporated business tax and income tax, the latter for dual residents only)"
- Text, `ca-540-sched-s-inst-2025::sec::c-california-residents::b01`: "New Hampshire (NH) (business profits tax)"
- Text, `ca-540-sched-s-inst-2025::sec::c-california-residents::b01`: "Tennessee (TN) (excise tax only)"
- Engine: DC, NH and TN are in RESIDENT_CREDIT_STATES with no condition. The fact has no field for the kind of tax, and the dualResident answer is read for Virginia only, not for DC. No guard. QUESTIONS.md item 5 records it.
- Effect: A resident who is not a dual resident states $3,000 of DC income tax: the engine can give a credit of up to $3,000 where the rule gives $0.
- Who meets this: Only when a California resident pays a DC, NH or TN tax of a kind the list leaves out.
- Code: `engine/src/state/ca/schedule-s/lines.ts:26`

**schedule-s-F9** (high confidence). Stale comment: line 2's comment lists three other credits, the code subtracts nine.

- Text, `ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`: "Residents – Form 540, line 48 (without other state tax credit and PTE elective tax credit)."
- Engine: The comment at returnAmounts.ts:30-33 (and QUESTIONS.md item 4) says the engine's other credits are this credit, the credit for prior year AMT and the PTE credit. The code below also subtracts the passive, prison labor, film, enterprise zone, LAMBRA and TTA credits, as the rule requires. The code is right; the comment is old.
- Effect: no dollars
- Who meets this: Readers of the code only.
- Code: `engine/src/state/ca/schedule-s/returnAmounts.ts:30`

## Class 3: a text is unclear, in error, or not in the library

**schedule-s-F4** (high confidence). Library limit: California regulation 18001-1 (title 18) is not in the library.

- Text, `ca-540-sched-s-inst-2025::sec::general-information::b01`: "See Cal. Code Regs., tit.18 section 18001-1, for more information."
- Text, `ca-rtc-2025::sec::s18001::a`: "net income taxes imposed by and paid to another state"
- Engine: Takes line 7 as stated and follows the instructions. Points that rest on the regulation and cannot be checked: what a net income tax is (R02); the line 7 exclusions for local, federal, foreign and non-net-income taxes (R41); whether another state's PTE elective tax counts (R23); the joint return rules, the proration included (R09, R10); the regulations under Chapter 11 behind the source list (R26).
- Effect: no dollars known: the engine and the instructions agree; the regulation was not read.
- Who meets this: Every Schedule S.
- Code: `engine/src/state/ca/schedule-s/lines.ts:129`

**schedule-s-F5** (low confidence). The state list and the group return exception rest on other states' laws that the library does not hold.

- Text, `ca-rtc-2025::sec::s18001::a-2`: "The credit shall not be allowed if the other state allows residents of this state a credit"
- Text, `ca-540-sched-s-inst-2025::sec::c-california-residents::b02`: "unless any of these states allow a credit for taxes paid to California on the group nonresident tax return"
- Engine: Uses the instruction's list as printed (it matches state by state). A stated group nonresident return allows the credit, AZ, OR and VA included; the 'unless' clause has no code and no guard (QUESTIONS.md item 6).
- Effect: A resident in an Arizona group return with a $2,000 share of tax: the engine can give $2,000; if Arizona allows a credit for California tax on that return the rule gives $0.
- Who meets this: Rare: a group (composite) nonresident return.
- Code: `engine/src/state/ca/schedule-s/lines.ts:47`

**schedule-s-F6** (medium confidence). Line 4: the instructions name no Schedule G-1 line for the lump-sum distribution.

- Text, `ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`: "Residents – Form 540, line 17, and any lump-sum distribution from Schedule G-1"
- Text, `ca-rtc-2025::sec::s18001::a-3`: "the taxpayer's entire income upon which the "net tax" (as defined by Section 17039) is imposed by this part"
- Engine: Adds Schedule G-1 line 6 (capital gain) and line 10 (total taxable amount) to Form 540 line 17. QUESTIONS.md item 3 records it as the engine's own reading.
- Effect: Only with Schedule G-1. Another reading (the whole distribution before the death benefit exclusion on line 9) makes line 4 larger by that exclusion, at most $5,000 of income in the denominator, a few dollars of credit.
- Who meets this: Rare: a lump-sum distribution return that also has another state's tax.
- Code: `engine/src/state/ca/schedule-s/returnAmounts.ts:109`

**schedule-s-F7** (high confidence). Lines 5 and 10: half-up rounding and the zero or negative cases are rules the engine made with no text.

- Text, `ca-540-sched-s-face-2025::sec::face-part-ii::b01`: "5 Divide line 3 by line 4. Do not enter more than 1.0000."
- Text, `ca-540-sched-s-face-2025::sec::face-part-ii::b01`: "10 Divide line 8 by line 9. Do not enter more than 1.0000"
- Engine: Rounds the ratio half up to four places. A numerator of 0 or less gives 0. A denominator of 0 or less, or not above the numerator, gives 1.0000. QUESTIONS.md items 1 and 2.
- Effect: Line 2 of $50,000 and a true ratio of 0.20645: 0.2065 gives $10,325; dropping the fifth place gives $10,320. $5.
- Who meets this: Every Schedule S, a few dollars at most.
- Code: `engine/src/state/ca/schedule-s/lines.ts:59`

## Class 4: a possible loophole

**schedule-s-F3** (medium confidence). The source rule and the line 7 exclusions are stated answers that nothing checks.

- Text, `ca-540-sched-s-inst-2025::sec::part-i-double-taxed-income::b01`: "the income that is taxed by the other state must also have a source in the other state"
- Text, `ca-540-sched-s-inst-2025::sec::h-income-from-sources-within-the-other-state::b01`: "California's nonresident sourcing principles apply even though the results may be contrary to the other states' principles."
- Text, `ca-rtc-2025::sec::s18001::c`: "shall be determined by applying the nonresident sourcing rules for determining income from sources within this state"
- Text, `ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b02`: "Taxes paid to any local government, such as a city or county."
- Engine: Part I items and tax paid are taken as stated (resolveInfo.ts:10-29). The rules are comments on the fact kind only (facts/kinds/otherStateTax.ts:13-39). No item carries a kind of income or a place of work, so the engine cannot test the source. No file under cade/src/mastra names the fact, so no question states these rules to the taxpayer today.
- Effect: A resident does all work in California for an employer in a listed state that taxes the $200,000 of wages and $11,000 of tax. Under California's rule the wages have a California source, so the credit is $0. With the item stated, the engine gives up to $11,000 (the smaller of lines 6 and 11).
- Who meets this: Common once the fact is collected: wages taxed by the employer's state for work done in California, and interest or dividends taxed by another state.
- Code: `engine/src/state/ca/schedule-s/bindings.ts:44`

**schedule-s-F8** (low confidence). The same income stated for two states gets a credit from each copy.

- Text, `ca-540-sched-s-inst-2025::sec::specific-line-instructions::b01`: "figure the credit separately by completing a separate Schedule S for each state"
- Text, `ca-rtc-2025::sec::s18001::a-3`: "The credit shall not exceed the proportion of the "net tax""
- Engine: Each copy uses the whole line 2 and its own Part I; the copies' line 12 amounts are added with no test that an income item is in one copy only.
- Effect: California tax $20,000 on $200,000 of AGI; $100,000 of partnership income stated in the copies of two states, each state's tax on it $12,000. Each copy's line 6 is $10,000, total credit $20,000: twice the California tax on that income.
- Who meets this: Rare: one item taxed by two listed states.
- Code: `engine/src/state/ca/schedule-s/returnAmounts.ts:148`

## Candidates the check rejected

None.
