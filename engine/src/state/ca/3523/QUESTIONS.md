# FTB 3523 — doubts and defaults

The engine fills FTB 3523 for a Form 540 individual: a sole proprietor's own California research (Section A or B), K-1 credits (line 32), the passive research credit FTB 3801-CR allows (line 36), carryovers and Part II. The instructions publish two examples with numbers, both for the 87.7% reduction (`ca-3523-inst-2025::sec::line-17b::b02`, `::b03`); they are unit tests. The scenarios are `ragan` (Section A, the 41(g) limit, a carryover, Schedule CA line 3, Form 540 line 43) and the updated `kiruna` and `leonin` (stated passive research credits, Schedule P (540) Section B2, Form 540 lines 43 to 45).

## Confidence by field group

| Field group                                                                                                                         | Confidence                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Header                                                                                                                              | Stated rule                                                                        |
| Lines 1 to 4, 18 to 21 (basic research)                                                                                             | Stated rule: corporations only, blank                                              |
| Lines 5 to 9, 22 to 26                                                                                                              | Stated rule                                                                        |
| Line 10                                                                                                                             | Stated rule (the federal fixed-base rules, 16% cap, the no-receipts start-up rule) |
| Lines 11 to 17a                                                                                                                     | Stated rule                                                                        |
| Lines 17b, 31b                                                                                                                      | Published example with numbers (the 87.7%)                                         |
| Lines 27 to 31a                                                                                                                     | Stated rule                                                                        |
| Line 32                                                                                                                             | Stated rule; the shared limit for a K-1's carryover is own reading (item 2)        |
| Lines 33 to 38                                                                                                                      | Stated rule; the own credit with no 41(g) step is decision A168                    |
| Line 36                                                                                                                             | Stated rule (FTB 3801-CR's research credit allowed)                                |
| Line 39                                                                                                                             | Stated rule (Schedule P (540) column (b), or the tax left)                         |
| Lines 40, 41                                                                                                                        | Stated rule: an individual assigns none; nothing elected under the limit           |
| Line 42                                                                                                                             | Stated rule; the 41(g) excess is decision A169                                     |
| Part III                                                                                                                            | Stated rule: combined report filers only, blank                                    |
| Schedule CA (540) line 3                                                                                                            | Stated rule; the entries are decision A167                                         |
| Above $5,000,000 of tax, Form 540NR, a controlled group, a passive own business, a disregarded SMLLC; a separate return that divides a current passive credit | Unsupported (named gaps)                                                           |

The form has no row an individual can run out of: line 32 is one total of every K-1 credit, and Part III's seven rows are for combined report filers only.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `docs/rule-decisions.md`.

- **A167** Schedule CA line 3 shows the two credits, not Pub 1001's two expense totals. `schedule-ca/answerLines.ts`. No dollars change.
- **A168** The own credit enters line 33 with no IRC section 41(g) step. `sectionC.ts`. The statute contradicts (41(g)(1) names an unincorporated trade or business): for `docs/law-findings.md`.
- **A169** Line 42 does not add the part of a K-1 credit or carryover over its 41(g) limit. `sectionC.ts`. The statute contradicts (the excess "may be carried"): for `docs/law-findings.md`.

## Should we do this now

Doubts with no conflicting text. Each says whether it is done, or why not now.

### 1. Stated passive research credits go on line 32

- Source: line 34 is "the amount of credit on line 33 that is from passive activities" (face); a passive credit is stated on a California passive credit fact (code 183), "as the credit form figures it".
- Default: the stated current-year passive credits are on line 32 and line 34. A credit from a passive activity the taxpayer owns directly (a rental) is then on line 32, not line 17. Lines 33 to 42 are the same either way.
- Changes dollars: no.
- Now? Done: no dollars move, so the simpler place stays.

### 2. A K-1's carryover and its current credit share one 41(g) limit

- Source: "If the non-passive research credit carryover was generated from a pass-through entity, apply the IRC Section 41(g) limitation to the credit carryover before entering the allowable carryover on line 37" (`::line-37::b01`).
- Default: the entity's current credit takes the limit first (line 32); its carryover gets what is left (line 37). The limit is the tax on one interest, so it is counted once.
- Changes dollars: yes, when both are above 0 and the limit binds (`ragan`: the $500 carryover gets $0).
- Now? Done: the one reading that does not count one interest's tax twice.

### 3. The part over the 41(g) limit is not carried on the form

- Default (A169): a person keeps the record. Next year's line 37 can add it back.
- Changes dollars: yes, next year.
- Now? Not now: carrying it needs a record across years that no fact holds; A169 records the choice.

### 4. Energy research at 100% is federal only

- Source: "California has not conformed to the federal changes made to the IRC by the 2005 Energy Tax Act" (`::federal-state-conformity::b02`); line 8: 65%, or 75% for a consortium (`::line-7::b01`).
- Default: with no California amounts stated, the federal fact's energy research payments count at 65%, and federal energy consortia payments (Form 6765 line 1) are left out.
- Changes dollars: yes, for a federal fact with energy research.
- Now? Done.

### 5. California wages and the work opportunity credit

- Source: federal Section F wages leave out "wages used for the work opportunity credit" (the federal fact); California has no work opportunity credit.
- Default: with no California amounts stated, line 5 is the federal wages. A taxpayer with work opportunity wages in research states California's wages.
- Changes dollars: rarely.
- Now? Done: the California fact's `wages` holds the other amount when it differs.

### 6. Line 17a and line 31a with the reduced credit election

- Source: line 17a: "If you do not elect the reduced credit ... enter the result here"; line 17b multiplies line 17a (the face).
- Default: line 17a is always filled; line 17b only with the election.
- Changes dollars: no.
- Now? Done.

### 7. The deduction the credit lowers is the own credit before the reduction

- Source: "deductions ... must be reduced by the amount of your current year's research credit" (`::line-17a::b01`); "the amount of the California credit" (Pub 1001 b05).
- Default: line 17a or 31a, the own credit; a K-1 credit lowers the entity's deduction. With the election, 0.
- Changes dollars: no for the returns the engine fills.
- Now? Done.

### 8. A K-1 that notes the reduction, next to an own credit without the election

- Source: "Make your election of the credit reduction consistent with that of the pass-through entity" (`::line-32::b01`).
- Default: the K-1 note is applied (87.7%) whatever the own election says; the engine does not check that the two are consistent.
- Changes dollars: no, when the facts are consistent.
- Now? Not now: a check of two consistent answers changes no amount on a correct return.

### 9. Short years, a credit that terminates, and annualized receipts

- Source: `::line-11::b01`, `::line-27::b01`.
- Default: the stated amounts are already annualized or prorated.
- Changes dollars: no for a full-year business.
- Now? Not now: the engine prepares calendar-year returns of a full-year business.

### 10. Pre-existing: a Schedule CA line 3 gap is 0 on Form 540

- Found while testing: with a federal research reduction and no California research fact, Schedule CA line 3 is the named gap, and Form 540 line 14 still adds it as 0. This is main's behavior, unchanged; the California research fact now fills the line.
- Now? Not now: it is how Form 540 reads every Schedule CA gap, not an FTB 3523 rule.

### 12. A passive K-1 research credit and the 41(g) limit

- Source: the 41(g) formula names "your interest in the sole proprietorship or pass-through entity" (`::line-32::b03`, `::b04`), R&TC § 17052.12(j) applies IRC § 41(g) separately per interest in each taxable year, and FTB 3801-CR applies other credit limitations once a credit becomes allowable under the passive loss rules (`ca-3801cr-inst-2025::sec::e-passive-activity-credit-carryovers::b01`).
- Default: each passive code 183 fact carries `attributableTaxableIncome` (required by FTB 3523 `missingInputs`), and `section41gLimit` applies per activity/entity on lines 32/34 and to the per-source FTB 3801-CR allowances on line 36 (grouping current and prior-year rows of the same activity under one limit).
- Changes dollars: yes, when a per-entity 41(g) limit cuts a passive credit below what FTB 3801-CR allows on line 36 (law audit `3523-F3`).
- Now? Done.

### 13. The 41(g) limit counts AMT; line 39 does not

- Source: net income tax in the 41(g) formula is "regular tax (from Form 540, line 35 ...) plus alternative minimum tax (from Form 540, line 61 ...)" (`::line-32::b03`); the credit "cannot reduce ... alternative minimum tax" (`::c-limitations`).
- Default: the 41(g) limit adds AMT as written; line 39 is at most the regular tax left on Schedule P (540).
- Changes dollars: yes, with AMT and a binding 41(g) limit. The blind fill read it the same way.
- Now? Done.

### 14. Lines 36 and 37 with nothing to enter

- Default: the engine prints 0; the face says "enter -0-" only on line 34. Changes dollars: no.
- Now? Done.

### 15. A California amount the California fact leaves out

- Source: the fact kind says "An amount left out is the federal fact's amount"; line 9 adds lines 5 to 8 (`ca-3523-face-2025::sec::face-part-i::b01`).
- Default: each QRE amount (wages, supplies, computer rental, consortium, other contract research) the California fact leaves out is the federal fact's amount; an amount of none in California is stated as 0. With no federal fact, a left-out amount is blank.
- Changes dollars: yes, for a fact that states only what differs (before the fix, the left-out amounts counted as 0).
- Now? Done (the tax review of 2026-11-28; `ragan` now states only its contract research, with the same values).

## Pattern change

### 11. A product with a fraction of a cent on lines 17b and 31b

- Source: line 31b: "Multiply line 31a by the applicable percentage below: 87.7% (.877) ... Enter the reduced credit amount" (face). The FTB 3523 instructions give no rounding rule; the IRS rule is "drop amounts under 50 cents and increase amounts from 50 to 99 cents" (`irs-1040-inst-2025::sec::rounding-off-to-whole::b01`). The published examples (`::line-17b::b02`, `::b03`) have no product with a fraction of a cent.
- Before: `roundDollars`, the engine's one rounding rule (`money.ts`), takes the product to cents first and then to dollars, so $1,248 × 0.877 = $1,094.496 is $1,094.50 and line 31b is $1,095. After (if a person chooses it): the raw product rounds to dollars, $1,094 (the blind fill), for every form that uses `roundDollars`.
- Changes dollars: yes, $1 when the product's third decimal place moves the cents to 50.

### Proposals for a discussion

- **A passive own business.** Before: a sole proprietorship the taxpayer does not materially participate in makes line 33 a named gap, because FTB 3801-CR reads only stated passive credit facts. After: the figured credit would be a source of FTB 3801-CR's Worksheet 4, which changes how that form reads its inputs.
- **The own credit's 41(g) limit and the carried excess (A168, A169).** Before: the own credit takes no 41(g) step, and line 42 leaves out a K-1 credit's excess. After (if a person decides the statute governs): the limit fits at line 39 (the credit claimed) with the excess left in line 42, and Schedule P (540) column (a) of the research row would be the limited amount.

## Second opinions

- **PolicyEngine-US** 2.154.3 (commit ee230218a6). Its California variables and parameters (`gov/states/ca`) have no research credit (R&TC 17052.12) and no FTB 3523 line. Nothing to compare.
- **IRS Direct File.** Federal only; no California research credit.
- **Blind fill (2026-11-28).** A second preparer filled 15 cases from the blank form and the instructions. All Section A, B and C lines agree except case 7 line 31b and the lines that add it ($1, item 11). Lines 36 and 37 differ only as blank against 0 (item 14).
- **Federal Form 6765 in the engine.** The fixed-base and averaging rules are its functions (`federal/6765/lines.ts`), with California's rates.
- **Pre-existing, not this form:** `kiruna` files Form 172 (its business-loss fallback) without Form 172 in its list of tested forms. It is on main before FTB 3523.
