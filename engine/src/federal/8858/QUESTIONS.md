# Form 8858 — open questions

Form 8858 (Rev. December 2024) reports a foreign disregarded entity (FDE) or a foreign branch (FB). The filer is an individual. The instructions give two examples with numbers: the exchange rate example (`irs-8858-inst-2025::sec::other-reporting-requirements::b01`, `b02`) and the Schedule J example (`line-1-2::b01`, `line-2-2::b01`, `foreign-income-taxes-foreign-tax-credit-separate-categories::b01`). Both are unit tests.

## The effect on the return

The form sends no amount to another form. An FDE that an individual owns is disregarded: its income is the owner's own income. The owner's Schedule C, E or F states it from its own facts (in `asne`, the business fact). So nothing is counted twice, and a test checks that every line of every other form stays the same without the entity fact.

Two amounts on this form can change the return, and the engine does not figure either:

1. **Section 987 gain or loss (Schedule C-1 line 2).** The owner states it from their own computation. When it is taxable, the owner states it again as other income (Schedule 1 line 8z, `other_income.other_items`), as `asne` does. The form's line is right as stated, so it is not a gap.
2. **A dual consolidated loss (Schedule G lines 10 to 13).** Only a U.S. corporation tax owner answers these lines (`lines-10-through-13::b01`). An individual never does, so no line of this form needs it.

## Two texts conflict

1. **Which average exchange rate (decided, 8858-1).** Schedule H line 7 translates "at the average exchange rate determined under section 989(b) and the related regulations" (`irs-8858-face-2025::sec::face-page-4::b01`). The regulation defines it as "the simple average of the daily exchange rates" (`cfr-26-2025::sec::s1.989(b)-1::text`). The engine uses the IRS yearly average table, as for every other yearly average. In `asne` the difference is $45 on line 7 and nothing else. DECISION comment above `averageRate` in `translation.ts`.
2. **Who answers Schedule G line 14 (decided, 8858-2).** The form says "Answer the remaining questions in Schedule G only if the tax owner ... is a U.S. corporation" (`irs-8858-face-2025::sec::face-page-3::b02`), and the instructions name lines 10 through 13 (`lines-10-through-13::b01`). Line 14a's instruction names no filer (`line-14a::b01`). The engine asks line 14 of every filer of Schedule G. No dollars. DECISION comment above line 14 in `scheduleGBindings.ts`.

### The statute and the instructions

For docs/law-findings.md: 26 U.S.C. 989(b)(4) (`usc-26-2025::sec::s989::b`) says "the average exchange rate for the taxable year of such qualified business unit", and 26 CFR 1.989(b)-1 (`cfr-26-2025::sec::s1.989(b)-1::text`) makes it "the simple average of the daily exchange rates (determined by reference to a qualified source of exchange rates ...)". The instructions name no source. The engine follows rule-decisions rows 10 and 11 (the IRS table).

Schedule J column (d) is checked against the law and agrees: the instructions translate "at the average exchange rate for the tax year to which the tax relates" (`schedule-j-income-taxes-paid-or::b02`), and 26 CFR 1.986(a)-1(a)(1) (`cfr-26-2025::sec::s1.986(a)-1::a-1`) names "the section 901 taxpayer's U.S. taxable year ... to which such foreign income taxes relate". So a foreign tax year that ends within the U.S. year (March 31, June 30) takes the rate of the U.S. year, which is what the engine does. No conflict.

## Should we do this now

Each item is a default with no conflicting text, or a part the engine does not fill. Each says whether it is done.

1. **Schedule C line 14.** Done. The form prints no arithmetic for "Net income (loss) per books". Default: line 10 less lines 11 and 12, plus line 13 (other adjustments, below 0 for a decrease; `line-13::b01` names "extraordinary items or prior period adjustments"). Changes no dollars on the return.
2. **Schedule C's dollar column at the average rate.** Done. "Report each amount in U.S. dollars translated from functional currency" (`face-page-2::b01`). Default: each input line is translated, and lines 3, 10 and 14 add the translated lines, by the form's arithmetic. A total translated on its own can differ by a dollar or two (in `asne`, line 14 is $54,354 by the lines; 564,842 kroner translated alone is $54,353.54, the same whole dollar). No dollars on the return.
3. **Schedule F line 5.** Done. Default: owner's equity is total assets less liabilities, so line 6 equals line 3. The fact does not state equity. A balance sheet balances by definition.
4. **Schedule H line 8 for an entity whose functional currency is the dollar.** Done. No rate translates line 7. Default: line 7 is line 6 and line 8 is blank. Schedule J column (d) for a tax payable in dollars prints 1.0000, as the instructions' example prints for a currency at par (`line-1-2::b01`).
5. **A rate the tables print the other way.** Done. The H.10 release prints the euro, the pound, the Australian and the New Zealand dollar as dollars for one unit. The form wants "the units of foreign currency that equal 1 U.S. dollar, rounded to at least four places" (`other-reporting-requirements::b01`). Default: turned around and printed to six places. The IRS average prints three places, padded to four.
6. **Schedule G line 3.** Done. "Answer only if the FDE made its election ... during the tax year" (`face-page-2::b03`). Default: the line 1e date is in 2025. An election filed in 2025 that took effect in 2024 (up to 75 days back) is not caught.
7. **The filer on a joint return.** Done. The instructions do not say. Default: the spouse who owns the entity (`owner`), with that spouse's SSN.
8. **Several QBUs or owners for Schedule C-1.** Not now. "Complete a separate Schedule C-1 with respect to each QBU of the owner" (`schedule-c-1-section-987-gain-or::b01`). The fact holds one Schedule C-1, the common case of one entity with one owner. A second one is an attached sheet, which the engine does not write.
9. **Dormant FDEs.** Not now. The summary filing of Announcement 2004-4 (`dormant-fdes::b01`) is an option. Default: the full form, which is always allowed. The summary needs a label in the top margin, which the engine cannot print.
10. **Schedule J rows.** Not now. The form has three rows. A fourth tax makes all of Schedule J a named gap: the rest go on "additional sheets [that] conform with the IRS version" (`specific-instructions::b01`), which the engine does not write. One entity seldom pays tax to more than three countries.
11. **Translating to whole units.** Done. Each amount is rounded to the nearest whole unit of its currency before the totals, by the 1040 rule. Schedule H lines 2 and 3 are the totals of the attached schedule's items: the items keep their cents and each total is rounded once (4,500.40 and 1,999.70 give 6,500).
12. **Schedule I (transferred loss amount).** Not now, and never for this filer: "Schedule I should be completed if the FB or FDE is owned: Directly by a domestic corporation, or Indirectly by a domestic corporation" (`schedule-i-transferred-loss-amount::b01`). The fields are bound and stay blank.
13. **Schedule G lines 10 to 13.** Not now: a U.S. corporation tax owner only.
14. **Schedule G lines 7 to 9.** Done for a filer through a CFC or a CFP (categories 3 and 4); blank for an individual who owns the entity directly or through tiers (`lines-7-and-8::b01`, `line-9::b01`).
15. **Schedule M (Form 8858).** Not now: a separate form, written after this one. Its fact attaches to the same slug as `foreign_disregarded_entity.<slug>.schedule_m`; `foreignDisregardedEntitySlugOf` reads the slug of either key.
16. **Schedule C (Form 1040) line E for a business abroad.** Not now. Schedule C wants the business address (`irs-1040sc-inst-2025::sec::line-e::b01`), and in `asne` the business is in Bergen. The business fact's `address` holds a U.S. address only (state and ZIP code), so line E stays blank. A foreign address on the business fact changes another form's fact kind, so it is not part of this form.
17. **The Schedule H adjustment for foreign income taxes.** Done in `asne`. Schedule C line 12 holds the book income tax expense, and the instructions send the difference from the taxes that are "deductible in figuring U.S. taxable income" to Schedule H line 2 or 3 (`line-13::b01`). A U.S. owner who credits the taxes deducts none, so `asne` adds back all of line 12 (the Norwegian tax and the Brazilian tax withheld on license fees) on line 2. The engine does not derive this adjustment: the owner states it.

## Pattern change

1. **One fact for a foreign disregarded entity or branch.** Before: no fact described a foreign entity that the owner holds directly. After: `foreign_disregarded_entity.<slug>` (`makeForeignDisregardedEntityFactKey`, `getForeignDisregardedEntityFacts`, `foreignDisregardedEntitySlugOf` in `facts/kinds/foreignDisregardedEntity.ts`) holds its identity, owners and the answers of every schedule inside the PDF, and Schedule M will attach to the same slug.

### Proposals for a discussion

1. **The foreign branch category on Form 1116.** Schedule J reports the entity's taxes in the foreign branch column (f). An individual credits them on a Form 1116 for the foreign branch category, which the engine does not fill yet (`federal/1116/resolveInfo.ts` keeps passive and general only). So `asne` claims no credit for the Norwegian and Brazilian taxes. Proposal: a foreign branch category copy of Form 1116, read from a stated foreign tax fact of that category. It changes another form, so it is not part of this pull request.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 13 cases from the blank form and instructions only: Schedule C in kroner, euros and dollars (a negative gross profit among them), Schedule H with and without DASTM and a loss, Schedule F with negative equity, and Schedule J with the instructions' own example. Every field matched the engine: no dollar difference, no blank-against-0 difference. The preparer's doubts (line 14's arithmetic, the dollar column added from translated lines, the sign of a loss, equity below 0, a total of adjustments rounded once) are items 1 to 3 and 11 above, and none changes a dollar here.
- **PolicyEngine-US 2.155.1 (commit c44636b2b7).** It does not model Form 8858, a foreign disregarded entity, section 987 or exchange rates: no variable or parameter names them. Nothing to compare.
- **IRS Direct File.** The repository names no checkout of its tax logic, and Direct File does not cover foreign entities, so it was not compared.

## Confidence by field group

| Field group                                  | Confidence                                                              |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| Header and page 1 (lines 1 to 4)             | stated rule                                                             |
| Schedule C totals (lines 3, 10)              | stated rule (the form's arithmetic)                                     |
| Schedule C line 14                           | own reading                                                             |
| Schedule C dollar column at the average rate | published example with numbers (the rate example), with decision 8858-1 |
| Schedule C-1                                 | stated answers; the engine figures no section 987 amount                |
| Schedule F                                   | stated rule (line 3); own reading (line 5)                              |
| Schedule G lines 1 to 9, 14                  | stated rule; line 14 by decision 8858-2                                 |
| Schedule G lines 10 to 13, Schedule I        | stated rule: blank for an individual                                    |
| Schedule H lines 1 to 6                      | stated rule                                                             |
| Schedule H lines 7 and 8                     | published example with numbers, with decision 8858-1                    |
| Schedule J                                   | published example with numbers                                          |
