# FTB 3521 — open questions

FTB 3521 figures California's low-income housing credit (code 172). Line 2 is the credit of the buildings the taxpayer owns, line 3 adds the K-1 credits, line 5 is the passive part that FTB 3801-CR limits, line 8 is last year's carryover, line 11 is the credit available, and line 12a is what the tax lets the return use. Sources: `ca-3521-face-2025` and `ca-3521-inst-2025`. They publish no example with numbers. The scenarios are `gitara` (two buildings, three K-1s, Schedule P (540)) and `tiana` (a trust K-1 and a carryover, Form 540 line 43). Tests: `engine/tests/unit/state/ca/3521/`.

## One source for the credit

Before this form, a 2025 code 172 credit was stated as an FTB 3801-CR fact (`ca_passive_credit.*`, column "current"). Now FTB 3521 figures it and sends line 5 to FTB 3801-CR as its rows (`passive.ts`). The old fact still works when FTB 3521 does not file (`kiruna`, `leonin`). When FTB 3521 files, such a fact makes line 5 and line 12a a gap: the engine cannot tell whether it is the same credit. A column (b) fact (last year's unallowed credit) stays an FTB 3801-CR fact, because it is not an FTB 3521 line. It reaches line 7 through FTB 3801-CR.

## Two texts conflict

1. **Each K-1 rounds before line 3 adds it** (row A166, `resolveInfo.ts`). The Form 1040 rule keeps the cents and rounds only the total (`irs-1040-inst-2025::sec::rounding-off-to-whole::b01`). Line 5 and FTB 3801-CR list each passive credit as a whole dollar amount (`ca-3801cr-inst-2025::sec::specific-line-instructions::b01`). The engine rounds each K-1. At most $1 for each K-1. The blind fill read it the other way inside one row: two partnership K-1s of $600.40 share the partner row, so it kept the cents and wrote $1,201 where the engine writes $1,200. FTB 3521's own text ("add the amounts and enter the total on line 3", `part-i-available-credit::b01`) does not say when to round, so the decision stands, as rows A96 and A142 decide for federal K-1 credits.

## Should we do this now

Each item below is a doubt with no conflicting text. Items 2 to 10 and 14 to 16 are done: the engine applies the default the item names. Items 11 to 13 and 17, and the gaps at the end, are not done now; each says why.

2. **Line 1 with only K-1 credits.** Source: "Has the eligible basis of any project or building decreased since you received form CTCAC 3521A" (`ca-3521-face-2025::sec::face-part-i::b01`). A K-1 holder receives no certificate. Default: blank when the taxpayer owns no building. No dollars.
3. **Line 2 building by building.** Source: "The available credit is the smaller of" the certificate, Part III line 20 and the taxpayer certification (`part-i-available-credit::b01`), and "figure the credit separately for each building" (`c-basis::b01`). Default: the smaller amount of each building, then the sum. Changes dollars only against a comparison of totals.
4. **Part III only for a building whose basis decreased.** Source: "Use Part III only if the eligible basis decreased on a project or building" (`part-iii-basis-recomputations::b01`). Default: a building with no decrease has no column, and line 20 does not limit its credit. No dollars.
5. **Decimal places on lines 17 and 19.** The form gives no rule. Default: 4 places (83.33%), and lines 18 and 20 multiply by the printed value, as rows A1 and A28 decide for other forms. Under $1 for each $10,000 of basis.
6. **Line 19 from the allocation.** Source: General Information B, item 2 (`b-ca-and-federal-differences::b04` to `::b06`). Default: the fact names the allocation, the credit year (1 to 4) and, where the rule uses it, the Treasury percentage; the engine figures the percentage. A credit year outside 1 to 4 is not complete, so the form asks again. No dollars.
7. **A building the taxpayer owns is passive.** Source: "California did not conform to this provision. For California purposes, all rental activities are treated as passive activities" (`ca-3801cr-inst-2025::sec::material-participation-in-real-property-business-irc-section-469-c-7::b01`; `ca-rtc-2025::sec::s17561::a`). Done: a real estate professional's building is passive too, so the form does not ask `rental.real_estate_professional` (law audit 3801-cr-F2). Changes dollars for that owner: the credit goes through FTB 3801-CR instead of being a gap.
8. **Each building is its own FTB 3801-CR activity, named "Low-income housing building <BIN>"** (as Form 8586). A column (b) fact for the same building must use that name. Dollars only through FTB 3801-CR's pro rata shares.
9. **The taxpayer's share of a building.** The fact states the amounts for the taxpayer's own building; a share of a building held with others (not through an entity) is not asked. Default: the whole building. Changes dollars for a co-owner.
10. **A K-1's passive answer is the taxpayer's.** The K-1 rows state `passive`. For a trust's credit the federal rules for estates and trusts "haven't yet been issued" (`irs-8582cr-inst-2025::sec::material-participation::b06`). Default: the answer decides line 5. Changes dollars.
11. **Header BIN with more than one building.** "If more than one building, attach a list of all BINs" (`face-header::b01`). The engine writes no list: the header is a gap with more than one BIN. No dollars. Not now: the engine writes no attached statement for any form, and a statement is a new output, not a rule.
12. **Two K-1s of one kind.** Column (d) holds their total; "Attach a schedule showing the names and identification numbers" (`part-i-available-credit::b01`). Columns (a) to (c) are a gap. No dollars. Not now: the same attached schedule as item 11. A second copy of the form (the copies mechanism) does not fit, because line 3 is one total on one form.
13. **More than two buildings with a decrease.** "Use additional sheets if necessary" (`face-part-iii::b01`). Columns (a) and (b) print the first two; the column (c) totals are a gap. Line 2 still counts every building. No dollars. Not now: the form asks for "additional sheets", not a second FTB 3521, so the copies mechanism does not fit; the sheets are the attached output of item 11.
14. **One Treasury percentage for the first three years.** Source: the 4th year is "the difference between 30% [or 13%] and the sum of the applicable percentages for the first three years" (`b-ca-and-federal-differences::b04`). Default: the fact states one Treasury percentage, used for each of the first three years (9% gives 3% in year 4). Changes dollars if a building's percentage differed by year. Found by the blind fill.
15. **Line 7 above line 5.** Source: complete FTB 3801-CR "to determine your allowable credit" (`part-i-available-credit::b02`). Default: line 7 is the amount FTB 3801-CR allows, not capped at line 5, because FTB 3801-CR also allows last year's unallowed credit. Changes dollars when such a credit is allowed. The blind fill agrees.
16. **Passive credit FTB 3801-CR does not allow.** Default: it is not on line 13; it carries on FTB 3801-CR. Line 13 counts only line 11. The blind fill agrees.
17. **Only last year's unallowed credit.** Done (law audit 3521-F4): a taxpayer with a positive prior-year unallowed code 172 passive credit on FTB 3801-CR column (b) and no legacy column (a) code 172 credit files FTB 3521 so lines 7, 12a and 13 compute the carryover when Schedule P (540) does not file (`ca-3801cr-inst-2025::sec::line-17::b01`). Legacy `kiruna` and `leonin` still state a column (a) code 172 credit and remain off FTB 3521 until the pattern change below retires that path.

### Gaps on purpose (not now)

- Line 12a on Form 540NR, or with no Form 540: the credit limits of Form 540NR and Schedule P (540NR) are not filled for this credit. Not now: the engine figures FTB 3801-CR's credits for Form 540 only, and Form 540NR lines 58 to 60 are a gap for every credit (`540nr/credits.ts`).
- Line 12a with a credit through a disregarded single member LLC: done 2026-12-10, the LLC's part is limited to the stated tax on the LLC's income, `ca_disregarded_entity.tax_on_income` (decisions facts-5 and facts-6, `state/ca/disregardedEntityCredit.ts`) (`d-limitations::b02`). Still a gap: credits through more than one LLC, and passive credits of which only some came through the LLC (FTB 3801-CR allows them together on line 7).
- Lines 10 and 12b and the Corporation row of line 3 are for corporations: an individual prints 0 on lines 10 and 12b and leaves the rows blank. Not now: the entity's own return stays out of the engine.
- A credit from a publicly traded partnership: FTB 3801-CR's gap reaches line 7. Not now: FTB 3801-CR does not figure the PTP steps for any credit.

## Pattern change

### Proposals for a discussion

- **Retire the stated column (a) credit of code 172.** Before: a 2025 code 172 credit can be an FTB 3801-CR fact or FTB 3521 facts (both at once is a gap). After: Cade records only FTB 3521 facts, `kiruna` and `leonin` move to them, the column (a) code 172 fact is refused, and a column (b) code 172 fact files FTB 3521 too (item 17). A person decides, because it changes how two existing scenarios state their facts.

## Second opinions

- **Blind fill (2026-11-28).** A preparer filled 14 cases from the blank form and the instructions only. Every dollar matched but one: case 11, two partnership K-1s of $600.40 (item 1). The other differences are blank against 0: the engine prints 0 on line 8 with a stated carryover of 0, and on line 7 when no credit is passive.
- **PolicyEngine-US 2.154.3** (commit fa8c98f4): it does not model the California low-income housing credit (no FTB 3521, code 172 or low-income housing variable under `gov/states/ca`), so nothing was compared.
- **IRS Direct File**: federal only; it has no California credit.

## For docs/law-findings.md

None: the statute was not read. No instruction conflicts with another on a rule of law.

## Confidence

| Field group                        | Confidence                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| Header (name, SSN, type)           | stated rule                                                                  |
| Header BIN                         | stated rule; a gap with more than one (item 11)                              |
| Line 1                             | stated rule; own reading with no building (item 2)                           |
| Line 2                             | stated rule (item 3)                                                         |
| Line 3 rows and total              | stated rule; rounding decided (item 1); a gap for two of a kind (item 12)    |
| Lines 4, 6, 9, 11, 13              | stated rule (form arithmetic)                                                |
| Line 5                             | own reading for buildings (item 7) and trusts (item 10)                      |
| Line 7                             | stated rule (FTB 3801-CR)                                                    |
| Line 8                             | stated rule                                                                  |
| Lines 10, 12b, the Corporation row | stated rule (corporations only)                                              |
| Line 12a                           | stated rule (Schedule P (540) column (b), or the tax left)                   |
| Part III lines 14 to 20            | stated rule; own reading for decimals (item 5) and line 19's inputs (item 6) |
