# Form 8883 — open doubts

Each item names the text, the default the engine applies, and whether it changes dollars. Form 8883 moves no amount to another line of an individual's return, so no item changes the tax.

## Two texts conflict

1. **The allocation when the buyer already held target stock.** Decided by the author: `DECISIONS.md` row 8883-1 and the `DECISION` comment in `lines.ts`. The instructions give only the residual method (`irs-8883-inst-2025::sec::part-v::b01`). The regulations scale Classes II to VII down when the purchaser holds nonrecently purchased stock with no gain recognition election and the hypothetical purchase price exceeds AGUB (`cfr-26-2025::sec::s1.338-6::c-3-i`, `::c-3-iii`). Default: the instructions. Changes the new target's line 9 column (b) in that case only. This is a law finding for `docs/law-findings.md`: the statute leaves the allocation to the regulations (`usc-26-2025::sec::s338::b-5`), and the regulations disagree with the form's instructions.

## Own readings

2. **Class VII's fair market value when nobody states one.** Line 9 asks for "the total FMV of Classes VI and VII combined" (`::line-9::b01`). Goodwill seldom has an appraised value. Default, the same as Form 8594 (its QUESTIONS.md item 2): a stated Class VII value, else the Class VII allocation. The blind fill (2026-11-29) read it the other way: with no stated goodwill value, the row holds Class VI's value only, or 0 when Class VI is empty. Blind cases 1, 4, 5 and 6 differ; for example case 1, ADSP $580,000 with a $40,000 customer list and a $40,000 residual to goodwill: engine row 80,000 and total 580,000, blind row 40,000 and total 540,000. Part V exempts Class VII from the value cap ("other than a Class VII asset", `::part-v::b01`), and no text gives goodwill a value of its own, so neither reading is stated; the engine keeps the reading Form 8594 uses. Changes only the printed column (a) row and total; column (b), line 5d and the tax do not change.
3. **Part IV on a supplemental statement.** "Complete Parts I through IV and VI" (`::supplemental-form-8883::b01`); no text says whether lines 5a to 5d hold the original or the redetermined amounts. Default: the fact states lines 5a to 5c as redetermined, line 5d is the redetermined AGUB or ADSP, and line 11 column (b) is line 5d less the line 11 column (a) total. So line 11 column (c)'s total equals line 5d. No dollars.
4. **The recently purchased percent.** The ADSP worksheet divides by "the percentage of target stock (by value, determined on the acquisition date) attributable to that recently purchased target stock" (`::line-5d::b02`). Line 4b asks what percent was purchased in the 12-month period and on the acquisition date, not by value and not what is still held. Default: a separate stated answer. No dollars when the two agree.
5. **The basis of nonrecently purchased stock.** AGUB adds "the purchasing corporation's basis in nonrecently purchased target stock" (`::line-5d::b02`). With a gain recognition election that basis is a computed amount (`cfr-26-2025::sec::s1.338-5::d-3-i`; `usc-26-2025::sec::s338::b-3`). Default: the basis is stated, after the election when one was made. No dollars on this return.
6. **Liabilities that include the deemed sale's tax.** Line 5c liabilities "may include tax consequences resulting from the deemed sale" (`::line-5c::b01`), which the regulations figure by trial and error (`cfr-26-2025::sec::s1.338-4::e`). Default: line 5c is stated with that tax in it; the engine does not figure the target's tax. No dollars on this return.
7. **Which year carries the statement.** The original goes with the return that reports the deemed sale (`::when-and-how-to-file::b01`): the old target's last day is the acquisition date, and the new target's first day is the day after. Default: the original files for 2025 when that day falls in 2025; Part VI files only for a deemed sale of an earlier year (`::supplemental-form-8883::b01`). An individual's copy goes with a Form 5471 (`::b02`), whose year is the foreign corporation's own; the engine uses the calendar year. No dollars.
8. **Line 1b for an individual.** "If the form is filed by an individual U.S. shareholder for a foreign target, enter the shareholder's social security number" (`::line-1b::b01`). Default: the taxpayer's SSN, or on a joint return the SSN of the spouse the fact names. The engine does not check that the target is foreign; Cade asks that before he records the fact. No dollars.
9. **Line 3a** prints the name, a comma, and the address on one line. **Line 4b** prints the percent as stated, before the form's own "%". **Line 11 column (b)** prints a decrease in parentheses, as its heading does. **Line 12** splits the reason between words into 2 rows of at most 90 characters; more makes row 2 unsupported ("Attach additional sheets if more space is needed"). No dollars.
10. **A statement with a gap still prints Parts I to IV.** Those lines are the fact's own answers; Part V or Part VI carries the gap. No dollars.

## Not now

11. **Line 5d below Class I.** Step 1 reduces the consideration by the Class I assets (`::part-v::b01`); the instructions give no rule for a remainder below 0. The regulations do for AGUB: "If the amount of Class I assets exceeds AGUB, new target will immediately realize ordinary income in an amount equal to such excess" (`cfr-26-2025::sec::s1.338-6::b-1`). Only a deemed price below the target's cash reaches it. Default: Part V is unsupported, as Form 8594 does.
12. **A decrease larger than Classes II to VII hold.** "You cannot decrease the amount allocated to an asset below zero" (`::part-vi::b02`); Class I is not in the order. Default: Part VI is unsupported, as Form 8594 does.

## Who files

13. "Both the old target and the new target must file Form 8883" (`::who-must-file::b01`). For an S corporation target of a section 338(h)(10) election the form goes with Form 1120S (`::when-and-how-to-file::b01`), not with the shareholders' returns: their gain comes on the Schedule K-1. An individual attaches a copy only as the seller, the purchaser or a U.S. shareholder for a foreign target, with Form 5471 (`::b02`, `::line-1b::b01`, `::part-iii::b01`). Default: only `decisions.scope.must_file_8883` files the form; one fact is one target and one copy (`::elections-for-multiple-targets::b01`). No dollars.

## Second opinions

- Blind fill (2026-11-29, 14 cases from the blank form and the instructions): line 5d, every line 9 column (b) and every line 11 column agree. The only difference is line 9 column (a) for Classes VI and VII when goodwill has no stated value (item 2); the text does not settle it, so the engine keeps its default.
- PolicyEngine-US 2.154.4 (commit 8769cc7): no Form 8883, no section 338 and no asset allocation. Nothing to compare.
- IRS Direct File (commit e365f9f): its fact dictionary has no Form 8883, Form 5471 or section 338 deemed sale. Nothing to compare.

## Field groups and confidence

| Group                       | Fields   | Confidence                                                                                                       |
| --------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------- |
| Part I (1a to 1d)           | 7        | stated rule; 1b on a joint return own reading (item 8)                                                           |
| Parts II and III (2a to 3c) | 7        | stated rule                                                                                                      |
| Line 4a, 4b                 | 3        | stated rule; print format own reading (item 9)                                                                   |
| Lines 5a to 5d              | 4        | published example with numbers (26 CFR 1.338-4(c)(2), (g) Ex. 1 and 3; 1.338-5(g) Ex. 1; 1.338-6(d) Ex. 1 and 2) |
| Lines 6 to 8g               | 19 boxes | stated rule                                                                                                      |
| Line 9                      | 14       | published example with numbers (1.338-4(g), 1.338-6(d), 1.338-7(e) Ex. 4); Class VII value own reading (item 2)  |
| Lines 10 to 12              | 23       | published example with numbers (1.338-7(e) Ex. 1, 2, 4); line 5d on Part VI own reading (item 3)                 |

## Proposals for a discussion

- **The regulations' allocation for nonrecently purchased stock (item 1).** Add a gain recognition election answer to the section 338 fact, and when it is no and the hypothetical purchase price exceeds AGUB, scale Classes II to VII as `cfr-26-2025::sec::s1.338-6::c-3-iii` says. It changes the method the form's instructions give, so a person decides.
- **Attached sheets.** Line 12 past 2 rows needs a sheet the engine does not write, as Form 8594's line 9 and line 6.
- **Form 5471.** An individual's Form 8883 goes with a Form 5471, which has no rules yet. When it has them, the must-file decision could follow from its facts.
