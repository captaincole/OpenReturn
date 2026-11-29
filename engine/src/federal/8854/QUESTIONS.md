# Form 8854: open questions

Blocks are in `irs-8854-inst-2025` unless named. Decision 8854-1 is in `DECISIONS.md`.

## Two texts conflict

- **The exclusion against the gain properties (decided, 8854-1, `lines.ts`).** "For 2025, the net gain that you must otherwise include in your income is reduced (but not below zero) by $890,000" (`taxation-under-section-877a::b01`, `::b02`). The column (e) method allocates the exclusion among the gain properties only, and Xavier's loss stays whole (`line-2-3::b03`, `::b04`, `asset-a-1-800-000-801-000-999-000::b01`). The engine follows the column's own method and its example.
- **The statute on the exclusion (for `docs/law-findings.md`).** 877A(a)(3)(A) (`usc-26-2025::sec::s877a::a-3`): "The amount which would (but for this paragraph) be includible in the gross income of any individual by reason of paragraph (1) shall be reduced (but not below zero) by $600,000" (adjusted for inflation). Read alone, that is the net gain, as the first text. The instructions decide (decision 8854-1).
- **The statute on the minor exception (for `docs/law-findings.md`).** 877A(g)(1)(B)(ii) (`usc-26-2025::sec::s877a::g-1-B`): "the individual's relinquishment of United States citizenship occurs before such individual attains age 18½". Form 8854 line 6 and `line-6-2::b01` do not limit the question to a former citizen. The engine takes the stated answer for a long-term resident too.

## Should we do this now

1. **Section A line 2 is Section B line 25.** "You can use the Part II, Section B, balance sheet to determine your net worth" (`line-2-2::b01`). The balance sheet is required for every initial filer (`section-b-balance-sheet::b01`). Done: line 2 copies line 25. No dollars change.
2. **Column (e) of a loss row is blank.** Column (e) is "Gain after allocation of the exclusion amount"; the loss "is reported from column (d)" (`asset-a-1-800-000-801-000-999-000::b03`). Done: a row with no gain has no column (e); line 3 column (e) adds the gain rows.
3. **Rounding of the shares.** The instructions divide the exclusion by each gain's share and do not round. Done: each share rounds to whole dollars so the shares add to the exclusion exactly (`money.ts` `prorateDollars`). At most $1 on a row (garen row 4 prints 108,100, not 108,101).
4. **The "(h)(2)" mark.** "Print '(h)(2)' after any entry for which you make this election" (`line-2-3::b02`). Done: column (c) holds a number, so the mark follows the description in column (a).
5. **Part I line 5 for a treaty resident.** Done: only the third box, with the date the treaty residence began (`who-must-file::b04`).
6. **Section D line 1 for a person who is not covered.** Done: Sections C and D stay blank ("Complete Section C only if you are a covered expatriate", `section-c-property-owned-on-date-of::b01`). A person with no mark-to-market tax has nothing to defer.
7. **Section A line 5 after No on line 4.** Done: blank. Line 5 begins "If you answered 'Yes' to question 4".
8. **Section A line 3 is a stated answer.** Done: printed as stated. The engine does not test the one case of Yes that the instructions give (`line-3-2::b01`).
9. **Part III lines 2 and 3.** Done: No for an item holder or a beneficiary with no 2025 distribution; blank for anyone else.
10. **Amounts in U.S. dollars.** Done: Section B asks for U.S. dollars, and the facts take dollars. Not now: a foreign amount converted from the committed tables; no made-up taxpayer needs it.
11. **One expatriate per return.** Not now: two expatriates on one joint return need two forms, and the facts hold one. Rare.
12. **The calendar-year boxes and the paid preparer.** Done: blank. "Someone who prepares Form 8854 but does not charge you a fee should not sign it" (`line-3-4::b02`).
13. **The return in the year of expatriation.** "The return to which you attach your form or schedule will depend on your status at the end of the year" (`asset-a-1-800-000-801-000-999-000::b03`). Not now: the engine prepares a resident Form 1040 only (proposal 3). The scenarios say so in their README.
14. **Column (g) when only some properties defer.** "allocate the amount of tax eligible for deferral among all gain properties listed on Section C, line 2", by "the ratio of the gain for that property ... over the total amount of gain of all gain properties" (`asset-a-1-800-000-801-000-999-000::b01`, `::b02`). Done in `lines.ts` (`deferredTaxShares`): every gain property in the denominator. Column (g) itself stays unsupported until proposal 2.
15. **The column (c) floor.** "The cost or other basis in this column cannot be less than the FMV of the property on the date you first became a U.S. resident" (`line-2-3::b02`). Done: the larger of the cost basis and that FMV. The blind fill read it the same way.
16. **A negative net worth.** Done: line 25 prints below zero (the face has no floor). The covered test asks only whether net worth is $2 million or more.
17. **A covered expatriate with no Section C line 2 row.** The mark-to-market tax "applies to most types of property interests you held on the date of your expatriation" (`taxation-under-section-877a::b01`), and "an interest in property includes money or other property" (`line-2-3::b01`). Done: while the balance sheet lists property on a line other than 6 (pensions), 7 (deferred compensation) or 10 (beneficial interests in trusts), Section C line 2, line 3 and Form 1040 line 9 are unsupported. Those three lines can hold only the items line 2 leaves out, so they alone do not ask for a row. A trust interest on line 10 that is not a nongrantor trust is deemed sold too; the engine does not tell them apart.
18. **The section 877A(f)(4)(B) trust election.** With the box checked, the person is "treated as having received the value of my entire interest in the trust" and certifies "that you have paid all tax due as a result of your election" (`line-1d::b02`, `::b03`). Done: Form 1040 line 9 is unsupported. Not now: the instructions name no line for that value.
19. **Garen's balance sheet lists more property than his seven rows.** His cash, nonmarketable stock, trust assets, loans and business property are on Section B but not on Section C line 2. A real filer lists them on an attached statement, and more than seven rows is unsupported. Not now: the seven rows show every method of column (c) and (e), and his Form 1040 line 9 is unsupported, so no missing gain reaches a dollar on the return.

## Pattern change

### Proposals for a discussion

1. **Carry Section C into the return.** Before: Form 1040 line 9 is unsupported while Section C holds a deemed-sale gain after the exclusion, a deemed-sale loss, an ineligible deferred compensation item, a specified tax deferred account or the trust-value election (`federal/8854/gaps.ts`). After: one property fact feeds Section C and a new source of rows for Form 8949 (box C or F, proceeds = column (b), basis = column (c), the allocated exclusion as an adjustment) and for Form 4797; the Form 8949 instructions name no adjustment code for the exclusion, so a person picks one, and the included items need their amounts on the facts and a named Form 1040 line.
2. **Section D, the tax deferred.** Before: Section D lines 2 to 5 and column (g) are unsupported, because lines 2 and 3 are line 24 of "two hypothetical individual income tax returns", with and without the section 877A(a) gain and loss (`section-d-deferral-of-tax::b01`, `::b02`). After: the engine evaluates the return a second time without the property facts, once proposal 1 carries the gain into the return; `lines.ts` already has the column (g) shares and line 4.
3. **A dual-status return.** Before: the engine prepares a resident Form 1040 for the year of expatriation and for an annual filer. After: Form 1040-NR, or the dual-status statement, for the part of the year after the expatriation date.

### Rows past the form's limit

Section C line 2 has 7 rows and Part III has 7, 3 and 3. Past the limit the instructions say "attach a statement" (`section-c-property-owned-on-date-of::b01`), not a second Form 8854, so the copies mechanism does not fit. The engine makes those rows unsupported with the reason.

## Second opinions

- **PolicyEngine-US 2.154.4** (commit `8769cc75bc`, sparse checkout of `policyengine_us/variables/gov/irs` and `parameters/gov/irs`): no variable or parameter for section 877A, a covered expatriate, the mark-to-market gain or Form 8854. Nothing to compare.
- **IRS Direct File**: the repo names no checkout, and Direct File does not handle expatriation or a dual-status return. Not compared.
- **Blind fill** (14 cases, 2026-11-28): every line matched the engine, including the Xavier method with a loss, an exclusion above the total gain, the column (c) floor and the (h)(2) election, the tax-liability test at $206,000 and $206,001, the two exceptions, the balance sheet and column (g) with partial deferral.

## Confidence by field group

| Fields                                            | Confidence                                                     |
| ------------------------------------------------- | -------------------------------------------------------------- |
| Part I, lines 1–8c and the header                 | stated rule                                                    |
| Section A line 1, lines 3–7                       | stated rule                                                    |
| Section A line 2                                  | own reading (item 1)                                           |
| Section B lines 1–25                              | stated rule (the face's arithmetic)                            |
| Covered-expatriate tests (which sections print)   | stated rule                                                    |
| Section C line 1                                  | stated rule                                                    |
| Section C line 2 columns (a)–(d), (f)             | stated rule                                                    |
| Section C line 2 column (e), line 3               | published example with numbers (Xavier)                        |
| Section C column (g), line 4; Section D lines 2–5 | unsupported when tax is deferred (proposal 2); blank otherwise |
| Section D line 1                                  | stated rule                                                    |
| Part III lines 1–3                                | stated rule                                                    |
| Paid preparer                                     | stated rule (blank)                                            |
| Form 1040 line 9 with Section C income            | unsupported (proposal 1)                                       |
