# Form 8873 questions

## The form is obsolete for new transactions

The exclusion was repealed "generally for transactions after 2004, subject to transition rules"
(`irs-8873-inst-2025::sec::eti-repeal::b01`). The binding contract exception was repealed "for tax years
beginning after May 17, 2006" (`binding-contract-exception::b01`). So a 2025 return can claim the exclusion
only for transactions after September 30, 2000 (`eligible-transactions::b01`) and before 2005 (`transition-rule::b01`) whose receipts fall in 2025. No new
transaction qualifies. The engine cannot test a transaction's date: the fact certifies both cutoffs
(`transactionsAfterSept302000` and `transactionsBefore2005`). A fact that does not certify both files no form and places nothing; with the
decision true, lines 4a/4b and every amount line are a gap. The instructions are Rev. September 2017 for the December 2010
form, and give no 2025 amount; the form uses no yearly amount.

## Two texts conflict

Each is decided by the author, with a row in `DECISIONS.md` and a `DECISION` comment in `lines.ts`.

1. **Decimals of lines 28 and 46 (8873-1).** "Carry the result to at least three decimal places"
   (`irs-8873-face-2025::sec::face-part-iii::b01`, `face-part-iv::b01`), while lines 29 and 48 multiply
   by the line as entered. The engine keeps exactly 3 places and multiplies by the printed value.
2. **Line 14 under the $5 million exception (8873-2).** The exception says "the foreign economic process
   requirements do not apply" (`foreign-economic::b03`), but line 14, column (b) still takes "only ... the
   amounts ... that are attributable to foreign economic processes" (`lines-6-through-14::b01`). The
   engine prints line 14 only from the stated amount, and never copies all of lines 6, 9, 12 and 13 to
   it. The blind fill read it the same way. Dollars: yes, line 44 is 30% of column (b).

## Should we do this now

1. **Line 4a counts the whole return.** Done. "The foreign economic process requirements do not apply to
   taxpayers whose foreign trading gross receipts for the tax year are $5 million or less ... all related
   persons are treated as one taxpayer" (`foreign-economic::b03`). The engine adds line 15 of every
   certified form, plus the largest `relatedPersonsReceipts` any fact states: one total for the year.
   Dollars: yes, it decides whether line 4b is needed.
2. **Line 4a cannot check No.** Not now. The blank PDF has one checkbox field (`c1_04`) with two
   widgets, `/Yes` and `/No`, and the fill checks the first on-value only (see "Proposals for a
   discussion"). For receipts over $5 million the engine leaves both boxes blank and checks the stated
   line 4b box. Dollars: no.
3. **The managerial test reads the year.** Done. Line 13 counts only when "at least 50% of its foreign
   trading gross receipts ... for such tax year are derived from" sales, leases and their services
   (`foreign-trading::b02`). The engine tests the return's totals over all forms. When the test fails,
   every amount line of a form with line 13 is a gap: the costs that belong to the managerial receipts
   are not known apart. Dollars: yes, the exclusion of those receipts.
4. **Tabular schedules are not written.** Not now: the engine writes no attached schedule for any form,
   and any taxpayer can use line 5c(1)(a), one Form 8873 per product line and method. Line 5c (1)(b),
   (1)(c) and (2) above $5 million attach a tabular schedule (`line-5c::b02`–`b04`). The fact offers only
   (1)(a), and (2) with a separate form per group. Dollars: no.
5. **Grouping and column (b).** Done. "You may not report foreign sale and leasing income in column (b)
   ... on the basis of groups" (`reporting-of-transactions::b01`). A grouped form with a column (b)
   amount is a gap. Dollars: no.
6. **Line 3 never applies.** Done. It is for "an 'applicable foreign corporation'" (`line-3::b01`). A
   Form 1040 filer is not one, so the box is blank. Dollars: no.
7. **A line 52 below 0.** Done as the form reads. Line 52 is line 51 less line 48, so it equals line 45
   less line 50, and it can be below 0 when line 50 is more than line 45 but less than line 49. The form
   prints the difference; the engine puts only an amount above 0 on the schedule. No text says what a
   negative exclusion does. Dollars: yes, in that case only.
8. **Statements are not written.** Not now: the engine writes no attached statement for any form. Lines
   1, 2, 17d, 17e and 19 say to attach a schedule or statement (`line-1::b01`, `line-2::b01`,
   `line-19::b01`). The engine prints the lines only. Dollars: no.
9. **Schedule F and pass-through income.** Not now. The line 52 instructions name Schedule C Part V,
   Schedule E line 19 and Form 1120 (`line-52::b01`), and no other line. The fact names a Schedule C
   business or a Schedule E property only, so a farm or a K-1 has no route (see "Proposals for a
   discussion"). Dollars: no for the covered cases.
10. **California.** Not now: no FTB text in the corpus names the exclusion. California starts from the
    federal Schedule C and Schedule E amounts, the way Forms 8881 and 8882 do. California conformity is
    not checked. Dollars: yes, for a California resident with the exclusion.
11. **The decision false with a fact.** Done. The facts layer places line 52 from the facts alone
    (`facts/kinds/activitiesOnReturn.ts` reads no decision). The decision false with a fact that places
    an exclusion leaves the decision open (pending), so Cade records it again. Dollars: no.

## Pattern change

None. Before: Schedule C and Schedule E took the deductions of other forms (Forms 8820, 8826, 7205) in
`activitiesOnReturn.ts`. After: Form 8873 line 52 joins them there the same way, with a new fact kind of
its own (`facts/kinds/extraterritorialIncome.ts`).

## Proposals for a discussion

1. **Checking No on a two-widget checkbox.** The fill (`render/fillFromCatalog.ts`) checks a box by its
   first on-value. Line 4a needs the `/No` widget of the same field; a catalog row that names the on-value
   would let any form check No. It changes shared render code, so it is not done here.
2. **Line 52 from a K-1 or a farm.** A partner's or shareholder's exclusion would need a route in the
   pass-through layer (`federal/passThrough/`), and a farm a Schedule F route. The instructions name
   neither, so the engine has none.

## Confidence by field group

| Field group                                         | Confidence                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| Header, lines 1, 2, 5a, 5b, 5c                      | stated rule                                                        |
| Line 3                                              | stated rule (never for Form 1040)                                  |
| Lines 4a, 4b                                        | stated rule; the yearly total is my own reading (item 1 above)     |
| Lines 6–16                                          | stated rule; line 14 decision 8873-2                               |
| Lines 17a–21                                        | stated rule (form arithmetic)                                      |
| Lines 22–36 (Part III)                              | stated rule (form arithmetic)                                      |
| Lines 28, 46 (decimals)                             | decision 8873-1                                                    |
| Lines 37–45                                         | stated rule; the alternative computation is stated by the taxpayer |
| Lines 46–52                                         | stated rule; a line 52 below 0 is my own reading (item 7 above)    |
| Line 52 on Schedule C Part V and Schedule E line 19 | stated rule                                                        |

No published example with numbers exists for this form (corpus and irs.gov searched, 2026-11-28).

## Blind fill

A preparer filled 13 cases by hand from the blank form and the instructions only (2026-11-29): every
method of line 45, Part III used and stopped at line 27, lines 20 and 51 at or below 0, a line 50
reduction on each branch of line 46, and cents. All 25 lines of all 13 cases match the engine, with no
dollar difference and no blank-against-0 difference. The preparer's doubts that change dollars are
decisions 8873-1 and 8873-2.

## Second opinions

- **PolicyEngine-US** 2.154.4 (commit `8769cc75bc`, 2026-11-28): it does not model the exclusion. A
  search of its IRS variables and parameters for "extraterritorial", "8873", "foreign trade income" and
  section 114 finds nothing, so there is no constant or formula to compare.
- **IRS Direct File** (`IRS-Public/direct-file`): no Form 8873 and no extraterritorial income. Its fact
  graph marks Schedule C income out of scope (`backend/src/main/resources/tax/income.xml`), and the
  exclusion reaches the return only through a business schedule.
- The form has no yearly constant: its rates (1.2%, 15%, 30%, the factor 2.0 on line 41, the
  $5 million limit) are printed on the form or stated in the instructions and are the same in the
  engine.
