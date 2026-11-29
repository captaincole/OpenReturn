# Schedule L (Form 1118): open points

Schedule L reports the 2025 changes to foreign taxes that an earlier Form 1118 took into account. It identifies and totals them. Nothing from it enters the 2025 Form 1118 or Form 1040: the effect on the earlier year is an amended return.

The schedule follows Schedule C (Form 1116), the same report for an individual, wherever the two instructions say the same thing: dates as "MM/DD/YYYY", the stated original rate in column 9, columns 10 and 12 from the rounded columns, Part III column 2, the 2-year rule's date for the filer's own tax, Part V. It has its own fact, `corporate_ftc.schedule_l` (`facts/kinds/corporateForeignTaxRedetermination.ts`), next to the Form 1118 filer's facts.

The items keep their numbers, so other notes can name them.

## Two texts conflict

- **1118-schedule-l-1: one copy.** The instructions ask for a "TOTAL" Schedule L and one for each category; the IRS e-file list allows 1 for each individual return. The engine prints one, for the fact's one category, with Part IV (`DECISIONS.md`, `spec.ts`).

No instruction conflicts with the statute or the regulations here (items 3 and 8 read § 1.905-3(a); it agrees). Nothing for `docs/law-findings.md`.

## Should we do this now

Items 1 to 8 are where Schedule L differs from Schedule C (Form 1116); items 9 to 18 are doubts with no conflicting text. Each is done as stated, or says why not.

1. **Columns 2c and 2d, the owner.** Done. Schedule L only. "If the payor entity is not a corporation, enter in columns 2c and 2d the name and the EIN or reference ID number of the domestic or foreign corporation that owns the payor entity" (`irs-1118-schl-inst-2025::sec::part-i::b01`). The fact states the owner; absent means the payor is a corporation. No dollars.
2. **Column 8.** Done. Schedule L: "the functional currency of the taxpayer's QBU ... or foreign corporation that accrued the additional tax" (`part-i::b03`). Schedule C (Form 1116) defaults to the dollar, an individual's functional currency. A foreign corporation's is often the local currency, so Schedule L has no default: the fact states the currency (dollar or local) or the amount. A row with neither is listed as missing. Own reading. No total changes.
3. **The 2-year rule's date for a foreign corporation's tax.** Done for the filer's own tax; stated for a foreign corporation's. "Enter in column 4 the date that is 24 months after the close of the tax year to which the foreign taxes relate" (`part-ii::b01`). The regulation counts from "the close of the taxable year of the section 901 taxpayer" (`cfr-26-2025::sec::s1.905-3::a-p3`). For the filer's own tax that is the relation back year, as Schedule C (Form 1116) reads it. For a foreign corporation's tax the section 901 taxpayer is the foreign corporation, whose year the engine does not have, so its deemed refund states its date, or the fact is listed as missing. The instructions and the regulation agree. No dollars.
4. **Column 9, four places.** Done. Schedule L only: "rounded to at least four places" (`reporting-exchange-rates-on-schedule-l::b01`). The engine prints the stated rate with zeros added to four places ("0.924" prints "0.9240") and keeps a longer one. No dollars.
5. **Part III.** Done. Schedule L's Part III has 17 columns, the inclusions and each kind of deemed paid tax, where Schedule C has 5. See items 6 and 7.
6. **Part III columns 4, 6, 8, 10, 12 and 14, the redetermined inclusions and deemed paid taxes.** Done in part: the rest needs the amended Forms 5471 and 1118, which the engine does not prepare (proposal below). "Enter in column 4 the redetermined amount of the taxpayer's section 951(a)(1) inclusion" and so on (`part-iii::b01`, `b02`). A change in a foreign corporation's tax changes its income and the taxes deemed paid, which the earlier year's amended Forms 5471 and 1118 figure again (`irs-1118-inst-2025::sec::foreign-tax-redeterminations::b02`). In a relation back year with no foreign corporation row, each redetermined column equals the earlier return's (the filer's own taxes do not change a foreign corporation's income); in a year with one, the columns are unsupported. Own reading. Changes those columns only.
7. **Part III column 2.** Done. "Enter in column 2 the redetermined direct section(s) 901 and/or 903 taxes paid or accrued" (`part-iii::b01`). As Schedule C (Form 1116): column 3 plus the year's Part I column 10 and less its Part II column 10, here for the rows of the filer's own tax only (`whoseTax: "filer"`). Own reading. Changes Part III column 2 only.
8. **A cash-basis filer's own additional tax.** Done (a named gap). Schedule C (Form 1116) says it "isn't a foreign tax redetermination". Schedule L's definitions say it by omission: an accrued tax that differs, or a refund (`who-must-file::b02`); the regulation says it in words: for a taxpayer "that claims the credit in the year the taxes are paid, a foreign tax redetermination occurs if any portion of the tax paid is subsequently refunded" (`cfr-26-2025::sec::s1.905-3::a-p2`). When the filer's method is "paid" and Part I has a row of its own tax, Part I and that year's Part III column 2 are unsupported with a reason. A foreign corporation's tax is accrued, so its rows print.
9. **Column 6 currency.** Done. "All amounts must be stated in U.S. dollars, unless otherwise specified" (`specific-instructions::b01`), and column 6 is the income "as reported on the foreign tax return" (`part-i::b03`). As Schedule C (Form 1116): as on the foreign return, in its currency. Changes column 6 only.
10. **Line a when no Form 1118 of that category files.** Not now: checking it needs the link to the 2025 categories (Links to join). "If Schedule L reports a foreign tax redetermination in a category of income for which a Form 1118 is not filed in the current tax year, file such Schedule L with the category of income that completes Schedule B, Part III" (`computer-generated-schedule-l::b01`). The engine prints the fact's code and does not check it against the 2025 categories. No dollars.
11. **Line d.** Done. "Check the box on line d if an election under Regulations section 1.905-5(e) has been made or is being made in the current tax year" (`specific-instructions::b02`). Stated. The relation back year of a pre-2018 change is then the last pooling year, and the fact states that year in column 1 (`part-i::b01`). No dollars.
12. **Part IV other affected years.** Not now: the engine does not have the earlier years' carryovers. Part IV also lists "other affected year(s) (for example, by reason of a change in allowable foreign tax credit carryovers)" (`general-instructions::b02`). The engine prints the relation back years only, as Schedule C (Form 1116) does.
13. **A refunded contested tax.** Not now: a check across Part V and Part II adds no dollars on a correct fact. "Any portion of a contested foreign income tax for which a provisional credit is claimed that is subsequently refunded results in a foreign tax redetermination that must be reported on Schedule L" (`part-v::b02`). The fact states both rows.
14. **A 2-year rule date after 2025.** Not now: no dollars on a correct fact. A deemed refund of a relation back year that ends after 12/31/2023 falls after 2025, so it is not a 2025 redetermination. The engine prints the stated row and does not check.
15. **Part V for an earlier contest.** Done. As Schedule C (Form 1116): reported "for each subsequent tax year up to and including the tax year in which the contest is resolved" (`irs-1118-inst-2025::sec::election-to-claim-a-provisional-credit-for::b01`, `b03`). A contest whose column 1 year is 2025 is this year's Form 7204, not Part V, and one resolved before 2025 is not reported. Columns 8 to 10 print for a resolved contest only; an amount of 0 is blank.
16. **Rounding.** Done. The schedule states no rounding rule. The engine rounds by the project's 1040 rule; a half dollar rounds up. Foreign amounts round to whole units.
17. **Part V column 9 for a contest still ongoing.** Done, as Schedule C (Form 1116). Found by the blind fill. The instructions group the columns: "Columns 8, 9, and 10. Enter in column 8 the date the contest was resolved. Enter in column 9 the amount of tax refunded, if any" (`part-v::b01`). They do not say whether a refund received while the contest goes on belongs in column 9. The next sentence says any refunded portion "results in a foreign tax redetermination that must be reported on Schedule L" (`part-v::b02`), so that refund is a Part II row either way. Columns 8 to 10 print for a resolved contest only, so an ongoing contest's refund prints in Part II, not in column 9. The blind fill printed it in column 9 too. Dollars: column 9 only (for example $1,000 printed or blank); no total and no U.S. tax changes.
18. **A row that does not say whose tax changed, or how.** Done (found by the tax review). Part III column 2 takes the filer's own rows, and columns 4 to 14 depend on whether a foreign corporation's tax changed (`part-iii::b01`). A row with no `whoseTax` or no `change` lists the fact as missing, and its year's Part III column 2 and redetermined columns stay blank until it is stated.

## Pattern change

Each is a larger change that waits for a discussion; the engine makes the case unsupported today.

### Proposals for a discussion

- **Amended-return amounts as stated answers.** Before: Part III column 17, the redetermined columns of item 6, and Part IV columns 2 and 4 are unsupported, because they are the earlier year's amended return. After: the amended return prepared elsewhere supplies them as stated answers on `earlierReturns`, so the schedule prints in full, but the engine prints a credit, inclusions and a tax it did not figure (Schedule C (Form 1116) makes the same proposal).
- **An expanded schedule for overflow rows.** Before: a part with more rows than it prints (2 relation back years, 3 payors a year, 5 contested taxes) has a named gap on its last row. After: a general way to print attached pages "following the format of Schedule L" (`computer-generated-schedule-l::b02`) serves this form and others (Form 1118 proposal 3; Schedule C (Form 1116)).
- **More than one category.** Before: the fact holds one category and the engine prints one Schedule L (1118-schedule-l-1). After: a list of category facts and a copies entry print one Schedule L for each category and the "TOTAL" copy with Part IV, which a corporation's own return allows.

## Gaps (unsupported)

| Fields | Why |
| --- | --- |
| Part III column 17 (rows 1, 2) | The earlier year's credit figured again: an amended return. |
| Part IV columns 2 and 4 (rows 1, 2) | The earlier year's U.S. tax figured again, and its difference: an amended return. |
| Part III columns 4, 6, 8, 10, 12, 14 in a year with a foreign corporation's change | Item 6: the amended Forms 5471 and 1118. |
| The last printed row of a part with more than 2 relation back years, 3 payors in a year (and that year's subtotal), or 5 contested taxes | The instructions ask to expand Schedule L "following the format of Schedule L" (`computer-generated-schedule-l::b02`); the engine prints no expanded schedule. |
| Part I, and Part III column 2 of the year, for a cash-basis filer's own additional tax | Item 8. |

## Links to join

These lines take amounts from other forms. Each is a stated answer now; join it when the other form can give it.

| Line | From | Stated as |
| --- | --- | --- |
| Line a, b, c | the code and country of a 2025 Form 1118 category (`corporate_ftc.category.<slug>`), or the summary copy that completes Schedule B, Part III (item 10) | `code`, `country` |
| Part I and II column 11 | the earlier year's Form 1118, Schedule B, Part I, for the payor | `taxReportedOnOriginalReturn` |
| Part III columns 3, 5, 7, 9, 11, 13, 15, 16 | the earlier year's Form 1118 (Schedule B, Parts I and II; Schedules C to E) and Forms 5471 and 8992 | `earlierReturns` |
| Part IV column 3 | the earlier year's Form 1120 (or Form 1040 for a section 962 elector) | `earlierReturns[].usTaxLiability` |
| Part V columns 1 to 5 | the earlier year's Form 7204 (lines 1, 6b, 6c, 6d) | `contests` |
| Schedule K (Form 1118), line 2b, "Adjustments for section 905(c) redeterminations" | the carryover change of an affected year (Part IV); Schedule K's agent decides | not joined: Schedule L does not figure it |

## Second opinions

- **PolicyEngine-US** (2.155.1, commit c44636b2b7, 2026-11-29): not modeled. A search of its IRS variables and parameters for redeterminations, section 905(c), Form 1118, section 962 and contested taxes finds nothing. Its foreign tax credit is Form 1116's, with no redetermination, no Form 1118 and no Schedule L. Nothing to compare (as for Schedule C (Form 1116)).
- **Blind fill** (2026-11-29): 14 cases from the blank form and the instructions. Every amount matches the engine but one: Part V column 9 for a contest still ongoing (item 17).
- **IRS Direct File**: not compared; its scope does not reach Form 1118.
- **Web search** (2026-11-29): no filled Schedule L example; the IRS pages give the form and its instructions only.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, lines a to d | stated rule (stated answers; name and EIN from the Form 1118 filer) |
| Parts I and II, columns 1 to 7, 9, 11, 13, 14 | stated rule (stated answers); column 9's four places a stated rule |
| Parts I and II, columns 10 and 12, subtotals | stated rule (the face's arithmetic); the who-must-file example as a unit test |
| Parts I and II, column 8 | own reading (item 2) |
| Part II column 4 under the 2-year rule | stated rule for the filer's own tax (the instructions and § 1.905-3(a)); stated for a foreign corporation's |
| Part III columns 1, 3, 5, 7, 9, 11, 13, 15, 16; Part IV columns 1, 3 | stated rule (stated answers) |
| Part III column 2 | own reading (item 7); the who-must-file example as a unit test |
| Part III columns 4, 6, 8, 10, 12, 14 | own reading (item 6); unsupported in a year with a foreign corporation's change |
| Part III column 17; Part IV columns 2, 4 | unsupported |
| Part V | stated rule (stated answers) |
