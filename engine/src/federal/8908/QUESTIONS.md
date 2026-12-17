# Form 8908: open questions

Block ids are in `irs-8908-inst-2025` unless they name another document. The two decisions (rows A145 and A146 in `docs/rule-decisions.md`) are in `resolveInfo.ts`.

## Two texts conflict

1. **A home that fails an item** (row A146). The items ask "For each home for which you are claiming the credit" (`specific-instructions::b01`); the form says "If you answered 'No' to question A, B, or C, STOP, you cannot claim the credit" (`irs-8908-face-2025::sec::face-page-1::b02`). Decided: the home that answers No is not claimed, and the items show Yes for the homes that are. **Changes dollars**: the credit of the other homes.
2. **Line 7 rounding** (row A145). The Form 1040 instructions round only the total (`irs-1040-inst-2025::sec::rounding-off-to-whole::b01`); Form 3800 Part V lists each pass-through entity's amount in whole dollars (`irs-3800-inst-2025::sec::part-v-3::b01`). Decided: each K-1 rounds first, so line 8 equals Form 3800 line 1p. At most $1 a K-1.
3. **Eligible contractor: the statute and the instructions.** The statute: "the person who constructed the qualified new energy efficient home" (`usc-26-2025::sec::s45l::b`). The instructions: the person that "constructed the qualified new energy efficient home and owned and had a basis in the home during its construction"; a hired "third-party contractor isn't an eligible contractor" (`eligible-contractor::b01`, from Notice 2023-65). The instructions decide, as for every form; the home fact's item A and B answers carry it. A reading of "constructed", not a conflict of amounts. For `docs/law-findings.md`.

## Should we do this now

4. **Items A and B hold two date tests and one place test.** A home outside the 50 states and DC, or acquired after June 30, 2026, answers No to item A (`qualified-new-energy-efficient-home::b01`, `what-s-new::b01`). A home acquired outside 2025 answers No to item B ("during the tax year", `specific-instructions::b01`). Done; no dollars against a correct fact.
5. **Item D counts names.** "Enter the total number of different certifiers shown in Part II ... column (a)" (`specific-instructions::b01`). Part II has one row for each name and state, so one certifier in two states is two rows and one certifier. Done; no dollars.
6. **Part II column (d) prints 0** on a certifier's row with no modified certification; the column asks for a number on each row (`part-ii-certifier-information::b01`). Done; no dollars.
7. **A line "a" with no homes is blank**, and so is its line "b": the engine's printed-zero rule. Done; no dollars.
8. **Part III lists the first 20 homes** ("Fill out Part III for the first 20 qualified new energy efficient homes", `part-iii-qualified-homes-addresses::b01`), in the order recorded. The ZIP code prints as stated; Cade records the nine digits. Done; no dollars.
9. **More than 38 certifiers.** Not now: the instructions give no continuation, and a second copy of the form would repeat items A to E and Part I. Every Part II field is unsupported with the reason; items D and E still count them. No dollars.
10. **Line 7 after a STOP.** When no home is claimed, lines 7 and 8 stay blank, and Form 3800 takes the K-1 credit directly, as for a taxpayer whose only source is a K-1 (`line-7::b01`). Done; no dollars.
11. **A K-1 alone does not file the form** (`purpose-of-form::b01`: "aren't required to complete or file this form"). The decision `decisions.scope.must_file_8908` true files it with line 7 only. Done.
12. **The passive answer is stated on each home**, as for the other credit facts (nuclear facility, clean fuel facility). Not derived now: a leased home is a rental activity, passive unless the taxpayer is a real estate professional who materially participates, and Cade asks it with the home. **Changes dollars** when the answer is wrong: Form 8582-CR limits a passive credit.
13. **Substantially completed after August 8, 2005** (`qualified-new-energy-efficient-home::b01`): Done (`substantiallyCompletedOn > "2005-08-08"` checked in `itemAnswersOf` on Item A).
14. **Section 45L(f), coordination with the investment credit** (`part-i-information-about-your::b01`): Done (`investmentCreditOverlapGap` emits a gap on Form 8908 line 8 and Form 3800 line 1p when a Form 3468 `rehabilitation` or `energy` property links via `depreciationAsset` to the same `(activityKey, asset)` as a claimed home).
15. **Form 7220** for lines 3b and 4b (`part-iii::b01`, `line-3::b01`, `line-4::b01`). Done (`form7220.ts`): a claimed multifamily home with the prevailing wage answer Yes needs a Form 7220 that covers it, one for each home ("for each home", and a facility "also includes ... residence", `irs-7220-inst-2025::sec::purpose-of-form::b01`). Without one, lines 1 to 6 and 8 wait and the form lists `pwa.facility.<the home's slug>`, as for a missing prevailing wage answer; the credit then lowers no basis. A Form 7220 that does not file (`decisions.scope.must_file_7220` = false) or checks another form on line 6 makes the home's line 3b or 4b, line 8 and Form 3800 line 1p a gap; the other lines stay. No exception: section 45L(g) has no beginning-of-construction or One Megawatt rule (`usc-26-2025::sec::s45l::g-1`), and the credit is claimed once, so no yearly Form 7220. As on Form 3468, the facts layer reads no decision, so the basis reduction still counts a credit that is a gap; the gap stops the return. **Changes dollars** only by stopping a return that would take $2,500 or $5,000 a home with no Form 7220.
16. **Where the credit lowers the basis.** "You must reduce the expenses incurred in the construction of each new home by the amount of the credit when figuring your basis in the property" (`part-i-information-about-your::b01`; `usc-26-2025::sec::s45l::e`). Done for a leased home: the 2025 asset of its Schedule E property or Schedule C business (`facts/kinds/activitiesOnReturn.ts`). Not now for a sold home: its cost is in the cost of goods sold of Schedule C Part III, which is not modeled, so Form 3800 line 1p is a gap with the reason (see the pattern change below). An asset that is not on the return, or whose cost is less than its homes' credits, is a gap on line 1p too. **Changes dollars**: the depreciation, or the gross profit of a sold home.
17. **The section 42 exception** ("do not reduce the expenses ... for purposes of the low-income housing credit"). Nothing to do: Form 8609-A reads the building's eligible basis from its own fact, so the reduction does not reach it.
18. **California** has no section 45L credit. Done as for Form 8882 (`federal/8882/QUESTIONS.md`): the engine lowers the asset's cost for both, and an asset's `californiaBasis` states the California basis when it differs. **Changes dollars** on a California return.

## Pattern change

19. **Schedule C Part III (cost of goods sold).** Before: Schedule C has no Part III, so a sold home's credit makes Form 3800 line 1p a gap. After: Part III holds inventory at the start and end, purchases, labor, materials and other costs, and the credit lowers line 4 of the business that sold the home.

### Proposals for a discussion

- Item 19 is a change to Schedule C and to the business fact, so it is not made here.

## Second opinions

- **Blind fill (2026-11-28).** A preparer filled 15 cases from the blank form and the instructions only. Every item and line matched the engine. Its doubts are items 1, 4, 5, 10 and 11 above, and item 2.
- **PolicyEngine-US 2.154.2 (commit c1fea42a38, 2026-11-27).** It does not model section 45L or Form 8908: nothing to compare.
- **IRS Direct File.** It covers no business credit. Not compared.
- **The statute, as a check of the constants.** `usc-26-2025::sec::s45l::a-2` gives $2,500 and $5,000 for a single-family or manufactured home and $500 and $1,000 for a multifamily unit. `usc-26-2025::sec::s45l::g-1` gives $2,500 and $5,000 for a multifamily unit that meets the prevailing wage requirements. `usc-26-2025::sec::s45l::h` ends the credit for a home acquired after June 30, 2026. The engine's amounts and end date are the same.
- **Page check (2026-11-28).** Every page of the `edelle` return was read and each printed value worked out again by hand: no difference.

## Confidence

| Field group                                      | Confidence                                                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Lines 1a–6b (count times the printed amount)     | stated rule (form face and instructions; no published example with numbers)                  |
| Line 7 (K-1 code AM)                             | stated rule; rounding decided (A145)                                                         |
| Line 8 and Form 3800 line 1p                     | stated rule                                                                                  |
| Items A–C                                        | stated rule; a failing home decided (A146)                                                   |
| Items D and E                                    | stated rule; D by name is own reading                                                        |
| Part II columns (a)–(d)                          | stated rule; column (d) 0 is own reading                                                     |
| Part III                                         | stated rule                                                                                  |
| Part II beyond 38 certifiers                     | unsupported (no continuation in the instructions)                                            |
| The basis reduction (rental and business assets) | stated rule; the cost of goods sold of a sold home is unsupported (gap on Form 3800 line 1p) |
