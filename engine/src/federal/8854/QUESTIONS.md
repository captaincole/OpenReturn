# Form 8854: open questions

Blocks are in `irs-8854-inst-2025` unless named. Decision 8854-1 (the exclusion against the gain properties) is in `DECISIONS.md`.

## Doubts with no conflicting text

1. **Section A line 2 is Section B line 25.** "You can use the Part II, Section B, balance sheet to determine your net worth" (`line-2-2::b01`). The balance sheet is required for every initial filer (`section-b-balance-sheet::b01`), so line 2 always copies line 25. No dollars change.
2. **Column (e) of a loss row is blank.** Column (e) is "Gain after allocation of the exclusion amount"; the loss "is reported from column (d)" (`asset-a-1-800-000-801-000-999-000::b03`). A row with no gain or loss also has no column (e). Line 3 column (e) adds the gain rows. No dollars change.
3. **Rounding of the shares.** The instructions divide the exclusion by each gain's share and do not round. The engine rounds each share to whole dollars so the shares add to the exclusion exactly (`money.ts` `prorateDollars`). At most $1 on a row.
4. **The "(h)(2)" mark.** "Print '(h)(2)' after any entry for which you make this election" (`line-2-3::b02`). Column (c) holds a number, so the engine prints the mark after the description in column (a). No dollars change.
5. **Part I line 5 for a treaty resident.** The engine checks only the third box and prints the expatriation date (the date the treaty residence began, `who-must-file::b04`) beside it. The long-term resident box stays blank. No dollars change.
6. **Section D line 1 for a person who is not covered.** The engine leaves Sections C and D blank ("Complete Section C only if you are a covered expatriate", `section-c-property-owned-on-date-of::b01`). Section D has no such sentence; a person with no mark-to-market tax has nothing to defer. No dollars change.
7. **Section A line 5 after No on line 4.** Line 5 begins "If you answered 'Yes' to question 4": it is blank after No.
8. **Section A line 3 is a stated answer.** The instructions give one case of Yes (net worth of $2 million or more during the 5 years, less on the expatriation date, `line-3-2::b01`). The engine prints the answer as stated and does not test that case.
9. **Part III lines 2 and 3.** The face says to complete line 2 "If you have an item of eligible deferred compensation" and line 3 "If you are a beneficiary of a nongrantor trust". The engine answers No for such a person with no 2025 distribution, and leaves the line blank for anyone else.
10. **Amounts in U.S. dollars.** Section B asks for U.S. dollars. The facts take dollars; a foreign amount is not converted here.
11. **One expatriate per return.** The general fact names the taxpayer or the spouse. Two expatriates on one return would need two forms; the facts hold one.
12. **The calendar-year boxes and the paid preparer.** The fiscal-year boxes stay blank on a calendar-year return. The paid preparer section stays blank: "Someone who prepares Form 8854 but does not charge you a fee should not sign it" (`line-3-4::b02`).
13. **The return in the year of expatriation.** "The return to which you attach your form or schedule will depend on your status at the end of the year" (`asset-a-1-800-000-801-000-999-000::b03`). An expatriate is a dual-status taxpayer in that year, and an annual filer is usually a nonresident (Form 1040-NR). The engine prepares a resident Form 1040 only. The scenarios say so in their README.
14. **Column (g) when only some properties defer.** The denominator is every gain property, not only the ones that defer: "allocate the amount of tax eligible for deferral among all gain properties listed on Section C, line 2", by "the ratio of the gain for that property entered in Section C, line 2, column (e), over the total amount of gain of all gain properties" (`asset-a-1-800-000-801-000-999-000::b01`, `::b02`). A row that does not defer is blank, and line 5 adds the rows that defer. Another reading (only the deferring rows in the denominator) would put all of line 4 on those rows. The blind fill read it the same way.
15. **The column (c) floor.** "The cost or other basis in this column cannot be less than the FMV of the property on the date you first became a U.S. resident" (`line-2-3::b02`). The engine takes the larger of the cost basis and that FMV, so a cost basis above it stays. Another reading (that FMV replaces the cost basis) would turn a $260,000 basis with a $180,000 FMV at residency into $180,000 and change the loss. The blind fill read it the same way.
16. **A negative net worth.** Section B line 25 is line 20 column (a) less line 24, and the face has no floor, so a $1,480,000 total and $1,520,000 of liabilities print −$40,000. The covered-expatriate test asks only whether net worth is $2 million or more, so no tax changes.

## Second opinions

- **PolicyEngine-US 2.154.4** (commit `8769cc75bc`, sparse checkout of `policyengine_us/variables/gov/irs` and `parameters/gov/irs`): it has no variable or parameter for section 877A, a covered expatriate, the mark-to-market gain or Form 8854. Nothing to compare.
- **IRS Direct File**: the repo names no checkout, and Direct File does not handle expatriation or a dual-status return. Not compared.
- **Blind fill** (14 cases, 2026-11-28): every line matched the engine, including the Xavier method with a loss, an exclusion above the total gain, the column (c) floor and the (h)(2) election, the tax-liability test at $206,000 and $206,001, the two exceptions, the balance sheet and column (g) with partial deferral.

## The statute and the instructions

- **The exclusion (decision 8854-1).** 877A(a)(3)(A) (`usc-26-2025::sec::s877a::a-3`): "The amount which would (but for this paragraph) be includible in the gross income of any individual by reason of paragraph (1) shall be reduced (but not below zero) by $600,000" (adjusted for inflation). Read alone, that is the net gain. The column (e) method (`line-2-3::b03`) allocates the exclusion among the gain properties, and the losses stay whole. For `docs/law-findings.md`.
- **The minor exception.** 877A(g)(1)(B)(ii) (`usc-26-2025::sec::s877a::g-1-B`): "the individual's relinquishment of United States citizenship occurs before such individual attains age 18½". Form 8854 line 6 and `line-6-2::b01` do not limit the question to a former citizen. The engine takes the stated answer for a long-term resident too. For `docs/law-findings.md`.

## Proposals for a discussion

1. **Carry Section C into the return.** Today Form 1040 line 9 is unsupported while Section C holds a deemed-sale gain after the exclusion, a deemed-sale loss, an ineligible deferred compensation item or a specified tax deferred account (`federal/8854/gaps.ts`). The proposal: one property fact feeds Section C and a new source of rows for Form 8949 (box C or F, proceeds = column (b), basis = column (c), the allocated exclusion as an adjustment) and for Form 4797. The Form 8949 instructions name no adjustment code for the exclusion, so a person would pick one. The two included items would need their amounts on the facts and a named Form 1040 line.
2. **Section D, the tax deferred.** Lines 2 and 3 are line 24 of "two hypothetical individual income tax returns", with and without the section 877A(a) gain and loss (`section-d-deferral-of-tax::b01`, `::b02`). The engine evaluates one return. The proposal: evaluate the return a second time without the property facts, once item 1 carries the gain into the return. `lines.ts` already has the column (g) shares (`deferredTaxShares`) and line 4.
3. **A dual-status return.** Form 1040-NR, or the dual-status statement, for the part of the year after the expatriation date.

## Confidence by field group

| Fields                                            | Confidence                                                     |
| ------------------------------------------------- | -------------------------------------------------------------- |
| Part I, lines 1–8c and the header                 | stated rule                                                    |
| Section A line 1, lines 3–7                       | stated rule                                                    |
| Section A line 2                                  | own reading (question 1)                                       |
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
