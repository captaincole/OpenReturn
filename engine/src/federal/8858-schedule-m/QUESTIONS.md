# Schedule M (Form 8858) — open questions

Schedule M (Rev. September 2021) reports the year's transactions between a foreign disregarded entity (FDE) or foreign branch (FB) and the filer or related companies. The filer is an individual. The instructions give no example with numbers for Schedule M. The one translation example of Form 8858 (`irs-8858-inst-2025::sec::other-reporting-requirements::b01`, `b02`) is a unit test.

## The effect on the return

The schedule sends no amount to another form. It reports transactions of an entity whose income is already the filer's own (Form 8858's QUESTIONS.md). A test checks that every line of every other form stays the same without the answer.

## Two texts conflict

1. **A Schedule M with each Form 8858 of an entity (decided, 8858-schedule-m-1).** The instructions file Schedule M "with each Form 8858" (`schedule-m-form::b01`), and an entity formed and disposed of in one year has two (`initial-form-or-final-form-8858::b01`). The face says "a separate Schedule M for each FDE or FB" with the year's totals (`irs-8858-schm-face-2025::sec::face-page-1::b02`). The engine prints one with each Form 8858, the same answer on both. The first draft printed one; the blind fill read the instructions as two, and the reconcile changed the engine. No dollars on the return. DECISION comment above `candidatesOf` in `copies.ts`.

## Should we do this now

Each item is a reading the instructions do not settle, with no second text against it. None changes a dollar on the return. "Done" means the engine follows the reading today; "Not now" says why it waits.

**The amounts on the two copies (from the blind fill). Not now:** the text gives one period to both copies, so a split has no rule to follow. With two Forms 8858 for one entity, each one reports "information for the period that the tax owner owns the FDE" (`initial-form-or-final-form-8858::b01`): the same period on both, and no split. Both copies print the same totals from the one answer. A split would need two answers for one entity.

1. **Who completes it.** Categories 1 and 2, a category 4 filer of Form 5471, and category 1 and 2 filers of Form 8865 (`who-must-file::b01`, `b03`). Not a category 5 filer of Form 5471 (`b03`) or a category 5 filer (`b04`). Read from Form 8858's own category (`federal/8858/scope.ts`).
2. **No transactions.** The schedule files only "if the FDE or FB entered into any transaction with the filer ... or other related entities" (`schedule-m-form::b01`). Default: the answer `noTransactions` turns it off. With no answer, the schedule files with blank lines and its key is a missing input, so Cade asks. An FDE that deals only with its U.S. tax owner has nothing a column reports: column (b) is blank for the tax owner (`schedule-m-form::b04`), and column (c) leaves out "transactions between the FDE or FB with its direct U.S. tax owner that are treated as disregarded" (`b04`). Default: such an entity answers "no transactions" (the `asne` scenario).
3. **The tax owner's own transactions.** For a U.S. tax owner, "If the U.S. person filing this return is the tax owner ..., do not enter any amounts in column (b)" (`schedule-m-form::b04`). An individual with the U.S. set is always the tax owner, so column (b) stays blank, and an answer with a column (b) amount waits. Column (f) exists only in the CFC set; an answer with it in another set waits.
4. **Column (e) for a category 4 filer of Form 5471 or a category 1 filer of Form 8865.** "Do not report transactions between yourself and the FDE or FB under column (e). Report the transactions only under column (b)" (`schedule-m-form::b04`). This tells the filer where to put an amount. The engine cannot check it: the answer names the column.
5. **The rate for lines 20 and 21.** These are the year's largest balances, not transactions (`lines-20-and-21::b01`). The instructions name one rate "In translating the amounts" (`schedule-m-form::b01`), and the face says "All amounts" use it (`face-page-1::b02`). Default: lines 20 and 21 also use the average rate.
6. **Rounding.** Each stated amount is translated and rounded to the nearest dollar on its own. Lines 10 and 19 add the rounded lines, by the form's arithmetic. A total translated in one step can differ by a dollar (catalyn: 4,200 and 2,500 Canadian dollars give 3,004 and 1,788, a total of 4,792; 6,700 at once gives 4,793).
7. **A dollar entity.** The functional currency is the U.S. dollar (or the entity uses DASTM). Default: the header prints "USD 1.0000", as Form 8858 prints a currency at par in Schedule J (`line-1-2::b01`), and the amounts are as stated.
8. **The header's names.** "Name of FDE or FB" prints Form 8858 line 1a, which holds the name and the address on one line; the entity fact keeps them together. "Name of tax owner" prints the filer's name when the filer is the tax owner (Form 8858 line 3 is then blank, "if different from the filer"), and line 3a's name and address for a CFC or CFP. The identifying number is the SSN for the filer, line 3c(1) for a CFC or CFP.
9. **An accounting period that is not the calendar year.** A CFC or CFP tax owner can have one. The engine has only the IRS calendar-year average (decision 8858-1), so the amount cells and the rate are a gap.
10. **A Schedule M answer with no entity fact.** It is not read: no Form 8858 files for it, so no Schedule M can attach.
11. **Negative amounts.** Every line is a total of transactions or a balance. Default: an amount below 0 waits as an answer to correct.

Items 1 to 8, 10 and 11 are done: the engine follows each reading, and the unit tests check it. Item 9 is not now: an average rate for a period other than the calendar year needs a rate source that Form 8858 has not chosen (decision 8858-1), so the cells stay a named gap.

## Pattern change

None. The answer is one fact attached to the entity's own fact (`foreign_disregarded_entity.<slug>.schedule_m`), as Form 8858's other schedules attach. The copies use the existing `copies` entry of `spec.ts`.

### Proposals for a discussion

None.

## Blind fill

A blind preparer filled 14 cases by hand from the blank form and the instructions (2026-11-29). Every amount matched the engine, blanks included. The one difference was the number of copies for an entity formed and disposed of in the year (two, not one); the engine now follows the instructions (decision 8858-schedule-m-1). The preparer's rounding doubt (case 3: 100.50 and 200.50 dollars give 101 and 201, a total of 302, not 301) is item 6 above, read the same way.

## Second opinions

- **PolicyEngine-US** 2.155.1 (commit c44636b2b7, 2026-11-29): it does not model Form 8858, Schedule M, foreign disregarded entities, foreign branches or section 987. Nothing to compare.
- **IRS Direct File**: no checkout here, and its scope (simple individual returns) has no foreign entity forms. Nothing to compare.

## Confidence by field group

| Field group                                               | Confidence                                                                   |
| --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Header names and numbers                                  | stated rule (from the Form 8858 entity fact), with item 8                    |
| Functional currency and rate                              | published example with numbers (the divide-by example), with decision 8858-1 |
| Column-heading boxes                                      | stated rule                                                                  |
| Lines 1 to 9, 11 to 18, 20, 21 (all columns)              | stated rule: stated amounts translated at the average rate; items 3, 5, 6    |
| Lines 10 and 19                                           | stated rule (the form's arithmetic)                                          |
| Column (b) for a U.S. tax owner; column (f) outside a CFC | stated rule: blank                                                           |
| Must-file                                                 | stated rule, with item 2 and decision 8858-schedule-m-1                      |
