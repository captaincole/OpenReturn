# Schedule R (Form 5471): open questions

Schedule R lists the distributions a foreign corporation made in its annual accounting period, one row per part of a distribution. The engine prints one Schedule R for each Form 5471 copy of a Category 4 or 5a filer. Its answers are one fact, `foreign_corporation.<slug>.schedule_r` (`facts/kinds/foreignCorporationDistributions.ts`). Every amount is in the corporation's functional currency, from its books. The schedule sends no amount to Form 1040.

## Two texts conflict

1. **5471-schedule-r-1: every distribution of the corporation, or only the filer's part.** Decided in `DECISIONS.md`: every distribution, to all shareholders. The comment is above the line rules in `bindings.ts`.

## Should we do this now

Each item is a doubt with no conflicting text. Each is done, or says why not.

1. **Schedule R files with no distribution. Done.** The chart checks Schedule R for Categories 4 and 5a (instructions page 8, `irs-5471-inst-2025::sec::schedule-a::b01`; the check marks are only in the PDF image, read there on 2026-11-29: Categories 4 and 5a, not 1a, 1b, 1c, 2, 3, 5b or 5c). "When a schedule is required but all amounts are zero, the schedule should still be filed with one or more zero amounts" (`::who-must-file::b01`). With an empty list, line 1 shows 0 in columns (c) and (d), and columns (a) and (b) stay blank. No dollars.
2. **Column (d) of a part not out of E&P shows 0. Done.** "Do not report any part of a distribution that is not from E&P in column (d)" (`::name-of-person-filing-form-5471::b03`). The engine prints 0, not blank, so the column adds to the Schedule J total. No dollars.
3. **The words of column (a). Done.** The engine writes each code section's row in the words of the instructions' examples (`::b01`, `::b02`): "Nontaxable cash distribution of PTEP under section 959(a)", and so on. A part under another section ("other") takes the books' own words. No dollars.
4. **The five code sections. Done.** The closed list is the five parts of the example (`::b02`). Section 959(b), a section 1248 dividend or any other part is an "other" part, with its words and its E&P answer stated. No dollars.
5. **Parts that do not add up. Done.** The parts of a distribution must add to its column (c) amount: money plus FMV, less liabilities, not below zero (`::b02`, `::b03`). When they do not, columns (c) and (d) of its rows are gaps that name both totals. The amounts are compared in whole units. The Schedule J link (`scheduleREarningsAndProfitsDistributed`) is a gap too, because column (d) is not known.
6. **A distribution stated with no parts. Done.** A distribution with an amount above 0 and no parts by code section prints one row with its date. Columns (a), (c) and (d) are gaps that say the split is missing, and the Schedule J link is a gap. Before this, the row was dropped, and a lone distribution printed as the zero row. A distribution of 0 with no parts prints nothing.
7. **More than 24 rows. Done.** "Complete all entry spaces in the section and attach the remaining information on additional sheets. The additional sheets must conform with the IRS version of that section" (`::specific-instructions::b01`). The engine prints a second Schedule R page with the same header (`spec.ts` copies, `lines.ts` scheduleRPages). Own reading. No dollars.
8. **Noncash distributions. Not now.** "If noncash distributions were made, attach a statement and show both the tax bases and FMVs" (`::b02`). The engine writes no attached statements today, so column (a) of each row of a noncash distribution is a gap; the amounts still print. The fact keeps each property's description, FMV and tax basis for the statement (see "Pattern change").
9. **The reference ID prints as stated. Done.** "If applicable, use the reference ID number shown on Form 5471, page 1, item 1b(2)" (`::b01`). The header prints the corporation fact's `referenceId` and `ein`, as Form 5471 does. No dollars.
10. **The filer's dividend is not read here. Not now: it has a source already.** A dividend the filer received is Schedule I line 5 of Form 5471 (`foreign_corporation.<slug>`), which makes Form 1040 line 3b a named gap. It may also be on a Form 1099-DIV fact. Schedule R adds no second source: it prints the corporation's rows and sends nothing to the return.
11. **The 986(c) gain. Not now: it needs Schedule P.** "If PTEP were distributed, include on Form 5471, Schedule I, line 6, any foreign currency gain or loss" (`::b03`). That is the parent's stated `ptepExchangeGainOrLoss`, sent to Schedule 1 line 8z by Form 5471. Schedule R does not compute it: the gain needs the dollar basis of the PTEP (separate Schedule P, Part II).
12. **The split by code section is stated, not checked against E&P. Not now.** Section 316(a) and column (d) treat a distribution as out of current E&P, measured at year end, then accumulated E&P, before any part is a return of basis (`::b03`; `usc-26-2025::sec::s316::a`). The engine prints the stated split and does not check it against the corporation's E&P, because E&P is separate Schedule H and J, another form. The pelivar scenario's facts follow the rule: its E&P covers every distribution, so no part is a return of basis.

## Pattern change

1. **The noncash statement.** Before: the engine writes no attached statements, so a noncash distribution's column (a) is a gap. After: a statement page that lists each distributed property with its tax basis and FMV would close item 8; it is a new output kind, so it waits.

### Proposals for a discussion

1. The noncash statement above: a new kind of output (an attached statement) that more forms need.

## Links to join

| This form                                                                                                                     | Goes to                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Column (d) total (`distributions.ts` scheduleREarningsAndProfitsDistributed; a gap when a distribution's parts do not settle) | Separate Schedule J, line 9, column (f), as a negative number, on the Schedule J with code "TOTAL" (`irs-5471-inst-2025::sec::line-9-3::b01`) |
| Column (d) of the PTEP rows (`lines.ts` ptepDistributed)                                                                      | Separate Schedule P, Part I, line 8, by PTEP group (`::name-of-person-filing-form-5471::b04`); the filer's own part only                      |
| PTEP rows                                                                                                                     | Form 5471, Schedule I, line 6: the section 986(c) gain or loss (stated today)                                                                 |

## Second opinions

- **PolicyEngine-US.** Version 2.155.1 (commit c44636b2b7) has no variable or parameter for Form 5471, its schedules, PTEP or section 959 distributions. Not compared.
- **IRS Direct File.** It does not support Form 5471. Not compared.
- **Blind fill (2026-11-29).** A preparer filled 15 cases from the blank form and the instructions only. Fourteen cases match the engine on every line, blank and 0 included: the code-section rows, the liability reduction to 0, cents rounded per row, 0 in column (d) for the 301(c)(2) and 301(c)(3) rows, one zero row with no distribution, and lines 25 and 26 on a second page. Case 8 differs: a Category 5b filer alone, a €9,000 dividend. The blind fill printed €9,000 in columns (c) and (d); the engine files no Schedule R. The engine is right. The corpus text of the chart (`irs-5471-inst-2025::sec::schedule-a::b01`) loses the check marks, so the blind preparer guessed. The printed chart on page 8 of the instructions PDF checks "Separate Schedule R" under Categories 4 and 5a only, not 5b. Item 1 above rests on that printed chart.

## Confidence by field group

| Field group                     | Confidence                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------------- |
| Header                          | Stated rule (`::name-of-person-filing-form-5471::b01`)                                    |
| Who files (Categories 4 and 5a) | Stated rule (the chart, `::schedule-a::b01`)                                              |
| Column (a)                      | Published example with numbers (`::b02`); own reading of the words                        |
| Column (b)                      | Published example (`::b02`: "06-30-2025")                                                 |
| Column (c)                      | Published example with numbers (`::b02`); the liabilities rule is a stated rule (`::b03`) |
| Column (d)                      | Published example with numbers, read with the column (d) rule (`::b03`)                   |
| More than 24 rows               | Own reading of a stated rule (`::specific-instructions::b01`)                             |
| Noncash rows, column (a)        | Unsupported: the attached statement                                                       |
| A distribution with no parts    | Unsupported: the split is missing                                                         |
| The rows of every shareholder   | Decision 5471-schedule-r-1                                                                |
