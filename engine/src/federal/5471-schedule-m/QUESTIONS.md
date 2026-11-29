# Schedule M (Form 5471): open questions

Schedule M lists the year's transactions between a controlled foreign corporation and its related persons: the filer, the filer's own companies, and other U.S. shareholders. The engine prints one Schedule M for each Form 5471 copy of a Category 4 filer. The answers are one fact per corporation, `foreign_corporation.<slug>.schedule_m`, in the corporation's functional currency. The engine translates them to dollars, rounds each box and adds lines 15 and 30. The schedule sends no amount to another form.

## Two texts conflict

1. **5471-schedule-m-1: which average rate.** The instructions name the average rate for the corporation's tax year and no source (`irs-5471-inst-2025::sec::schedule-m::b01`). The regulation defines it as the simple average of the daily rates (`cfr-26-2025::sec::s1.989(b)-1::text`). The engine uses the IRS 2025 yearly average, its one source for a year's average. Dollars: about $700 on Canadian $1,860,000. Recorded in `DECISIONS.md`.

## Doubts with no conflicting text

1. **Category 4 only.** "Every U.S. person described in Category 4 must file Schedule M" (`::schedule-m::b01`), and the chart on page 8 checks Separate Schedule M for Category 4 only (`::schedule-a::b01`). A Category 5a filer alone files none. No dollars.
2. **A dormant corporation's summary filing has no Schedule M.** "Complete only page 1 of Form 5471" (`::dormant-foreign-corporations::b01`). No dollars.
3. **Lines 14 and 29 print the total; the statement is not written.** "If an amount is entered on line 14, you must attach a statement" with a totals line that "ties into the amounts reported in each column" (`::lines-14-and-29::b01`, `::b02`). The fact keeps one row per type of amount, with its description. The engine adds the rows in the functional currency, with the cents, then translates once. It writes no statement. Dollars: at most $1 against translating each row.
4. **A schedule with no amount prints 0 on lines 15 and 30, column (b).** "When a schedule is required but all amounts are zero, the schedule should still be filed with one or more zero amounts" (`::who-must-file::b01`). The text does not say which boxes; the engine uses the filer's column. No dollars.
5. **The rate prints with four places.** "Rounded to at least four places" (`::other-reporting-requirements::b01`). The IRS table prints three ("1.398"), so the engine prints "1.3980" and divides by the rate as the IRS prints it. No dollars.
6. **A U.S. dollar corporation prints "USD 1.0000".** The header asks for "the relevant functional currency and the exchange rate used". With the dollar as functional currency, nothing is translated: own reading. No dollars.
7. **Lines 31 to 34 are balances, translated at the same average rate.** The form says "All amounts must be stated in U.S. dollars translated from functional currency at the average exchange rate" (`irs-5471-schm-face-2025::sec::face-page-1::b01`), so the engine does not use a year-end rate for them. Stated rule.
8. **The columns are the filer's answers.** The engine does not check a column against the ownership on Form 5471 (for example, column (f) needs a corporation that controls the foreign corporation). No dollars.
9. **Accrued amounts are the filer's answer.** "A corporation that uses an accrual method of accounting must use accrued payments and accrued receipts" (`::lines-32-and-34::b01`). The fact holds the amounts the books give. No dollars.
10. **Income the filer received from the corporation is not taken from Schedule M.** Dividends (line 25, column (b)), interest (line 26), compensation, rents and the other payments to the filer are also income on the filer's own return. That income comes from the filer's own facts (and Form 5471 Schedule I), never a second time from this schedule. Schedule M sends nothing to Form 1040. No dollars on this form.
11. **Negative amounts print as stated.** The lines are gross transactions; the text gives no rule for a negative entry. No dollars.
12. **Lines 15 and 30 add the rounded lines.** Line 15 reads "Add lines 1 through 14", so the engine adds the whole dollars each line prints, not the cents before rounding (CLAUDE.md, whole-dollar rounding: arithmetic on other lines uses their rounded values). Dollars: at most $1 per row added. Example: $100.50 and $200.50 print 101 and 201, and line 15 prints 302, not 301. The blind fill made the same choice.
13. **The line of an amount is the filer's answer.** The fact names the row of each amount. A reimbursement of shared costs that are not intangible development costs is "other amounts received" (line 14) for the blind preparer, because lines 5 and 20 concern cost sharing transactions (`::lines-5-and-20::b01`). The engine prints the row the filer states and does not move an amount between lines. The line total is the same.

## Proposals for a discussion

1. **A tax year that is not the calendar year 2025.** Today every amount box of such a corporation (and its rate) is a gap. A design: the simple average of the H.10 daily rates over the corporation's own tax year, business days only, which the regulation names (`cfr-26-2025::sec::s1.989(b)-1::text`) and which the engine's H.10 table holds for every supported currency. It is a new kind of rate, so a person decides it. If it is accepted, the helper belongs in `currency/rates.ts`, because separate Schedules E, H and J also translate at an average rate.
2. **Attached statements.** Lines 14 and 29 need a statement, like other forms the engine prints (decision 13 of `docs/rule-decisions.md`). A shared way to print a statement page would serve all of them.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 14 cases from the blank form and the instructions only: who files (Category 4, Category 5a alone, a dormant summary filing), the rate, receipts and payments in every column, the hybrid dividend split, platform contributions, balances (line 32), rounding and the totals. No dollar amount differs. The 11 differences are blank against 0 only. With no amount at all (case 4), the engine prints 0 on lines 15 and 30 of column (b) and the blind fill prints 0 in every column (doubt 4). With a balance only (case 7) and with a column that has no amount (case 9, line 15(f)), the engine leaves the total blank and the blind fill prints 0: the zero rule is for a schedule whose amounts are all zero, so the engine keeps blank. Its other doubts are doubts 1, 2, 4, 5, 12 and 13 and decision 5471-schedule-m-1.
- **PolicyEngine-US 2.155.1 (commit c44636b).** It does not model Form 5471, its separate schedules, related-party transactions of a foreign corporation or a section 989(b) exchange rate. Its only foreign-corporation text is the note in `niit_magi` that the CFC adjustments of Treas. Reg. 1.1411-10(e) are not modeled. It checks no line of this schedule. No disagreement on a constant or a formula.
- **IRS Direct File.** Not compared: its scope is simple returns, with no Form 5471 logic.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header: filer name and identifying number (both pages), corporation name, EIN, reference ID | Stated rule (`::schedule-m::b01`; Form 5471 item A) |
| Header: functional currency and rate | Decision 5471-schedule-m-1; four places by stated rule |
| Lines 1 to 14 and 16 to 29, columns (b) to (f) | Stated answers, translated by stated rule; published divide-by example (277,931 dollars) |
| Lines 15 and 30 | Stated rule (the form's arithmetic) |
| Lines 31 to 34 | Stated answers, translated by stated rule |
| Who files and the copies | Stated rule (`::schedule-m::b01`, the chart) |
| A corporation whose tax year is not calendar 2025, or whose currency the engine lacks | Unsupported (proposal 1) |
