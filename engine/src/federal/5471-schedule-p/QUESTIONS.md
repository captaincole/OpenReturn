# Schedule P (Form 5471): open questions

Schedule P is the U.S. shareholder's own account of a foreign corporation's previously taxed earnings (PTEP): the balance at the start of the year, this year's movements, and the balance at the end, by PTEP group. Part I is in the corporation's functional currency; Part II is the shareholder's dollar basis. The filer states every movement (`foreign_corporation.<slug>.schedule_p`). The engine figures lines 1c, 6 and 12, column (k), line 8 from the distributions, and the section 986(c) gain that Form 5471 Schedule I line 6 reports. Three decisions are in `DECISIONS.md`.

## Two texts conflict

Each is decided by the author, with its row in `DECISIONS.md` and a `DECISION` comment above the code.

- **5471-schedule-p-1, line 8 and Schedule R.** Schedule R's note puts every distribution on line 8; the face names line 8 "Actual distributions of previously taxed E&P". The engine follows the face (`lines.ts`, `distributionsRow`).
- **5471-schedule-p-2, line b and the RBT codes.** Schedule P fills line b for code 901j only; Form 1118 also fills it for an RBT code. The engine follows Schedule P (`bindings.ts`).
- **5471-schedule-p-3, the dollar basis of a distribution.** The instructions name no method; the IRS Practice Unit INT-T-221 names two. The basis is the filer's stated answer (`lines.ts`, `distributionExchangeGain`).

## Should we do this now

Doubts with no conflicting text. Each is done, or one sentence says why not.

1. **Signs.** Done. Each stated amount carries the sign the form prints, as the Schedule J line instructions give it (`irs-5471-inst-2025::sec::line-2a-3::b01` to `::line-12-3::b01`): line 2 negative, line 9 negative in (f) to (j) and positive in (a) to (e). The engine adds as stated. No dollars.
2. **Schedule J's line instructions, on Schedule P's lines.** Done. "See Schedule J, earlier, for specific line instructions" (`::part-ii-3::b01`) names columns, not lines. The engine reads P line 2 as J line 2a, 3 as 4, 4 as 5a, 5 as 6, 6 as 7, 7 as 8, 8 as 9, 9 as 10, 10 as 11, 11 as 12, and 12 as 14, by their labels. Own reading. No dollars.
3. **Blank or 0.** Done. A figured cell is blank when nothing it adds is stated. Line 12, column (k), always prints a number: "When a schedule is required but all amounts are zero, the schedule should still be filed with one or more zero amounts" (`::who-must-file::b01`). No dollars.
4. **"Attach statement" lines (1b, 5, 11).** Not now: the engine prints the amount and writes no statement, because the explanation is the filer's own attachment (`::line-1b-5::b01`). No dollars.
5. **RBT 951A and RBT FB codes.** Done. "A separate Schedule P should not be completed for the section 951A category", and foreign branch category income has no PTEP group (`::schedule-p::b05`). The engine reads the resourced-by-treaty versions the same way: any code but PAS, GEN, 901j, RBT PAS and RBT GEN is a gap on line a. No dollars.
6. **The TOTAL copy.** Done. It prints after the category copies of the same corporation, with line b blank. No dollars.
7. **One gain per corporation.** Done. Schedule I line 6 adds the gain of every distribution on every category's Schedule P (never the TOTAL copy), with cents, and rounds once. Less than $1.
8. **The spot rate.** Done. IRC 989(b)(1) names "the spot rate on the date such distribution is included in income" (`usc-26-2025::sec::s989::b`). The engine takes the Federal Reserve H.10 rate of the day, and the last earlier day for a weekend or holiday (the repository's decision 9, `currency/rates.ts`). A currency with no table is a gap on the gain.
9. **The section 965(a) share.** Done. Regs. 1.986(c)-1(b) reduces the gain "in the same proportion as the reduction by a section 965(c) deduction amount ... of the section 965(a) inclusion amount" (`cfr-26-2025::sec::s1.986(c)-1::b`). The filer states both amounts; the share is 1 − deduction ÷ inclusion, on groups (a) and (f), the two the Form 5471 text names (`::line-6::b01`). Changes dollars: the share of the gain.
10. **A U.S. dollar corporation.** Done. Part II is stated, not copied from Part I. Its gain is the distribution less the basis, normally 0. No dollars.
11. **Line 7 and line 10 against Schedule I.** Not now: the instructions say "generally", Schedule I does not split by category, and Part I is in another currency, so a copy from Schedule I could be wrong. The dollars on Part II line 7, column (j), are "generally" this year's section 951(a)(1)(A) inclusions (`::part-ii-3::b01`), and line 10 is the section 956 inclusion. Stated answers; a link below. No dollars.
12. **The order of a distribution.** Not now: a check needs the order of the regulations inside each 959(c) class, which the instructions do not give. IRC 959(c) takes a distribution first out of section 959(c)(1) PTEP, then (c)(2) (`usc-26-2025::sec::s959::c`). The filer states which group each distribution draws on. Changes dollars only when a stated group is wrong.
13. **The joint filers exception.** Not now: it waits for Form 5471's proposal 4, which adds the answer that another person files. "Any person that qualifies as a Category 1a, 1b, 4, 5a, or 5b filer, but who is not filing Form 5471 pursuant to the joint filers exception, must complete Schedule P and attach it to the statement" (`::schedule-p::b01`). Today a corporation with no category files no Form 5471 copy, so no Schedule P prints for it. No dollars on this form.
14. **Line 1a against last year's line 12.** Not now: the engine has no prior-year return. "These balances should equal the amounts reported as the ending balances" of last year (`::line-1a-4::b01`, for Schedule J). Line 1a is stated.
15. **A gain of 0 or a blank when only section 965(b) PTEP is distributed.** Done. "If previously taxed E&P (PTEP) were distributed, enter the amount of foreign currency gain or (loss) ... Do not include any foreign currency gain or loss with respect to PTEP within ... the section 965(b) PTEP group" (`::line-6::b01`). PTEP was distributed, so the engine exports a gain of 0; the blind fill left it blank. No dollars.
16. **Line 8 with several distributions of one group.** Done. The engine adds the distributions with their cents and rounds the group's total once (two of 10.40 euros print as -21), by the document-sum rule of the 1040 instructions. Rounding each distribution first prints -20. The blind fill agrees with the engine. Changes $1 a line.
17. **The links below.** Not now: each joins a form this agent does not edit (Form 5471, Schedules R and J, Form 8992, Form 8960); the lead joins them after the batch.

## Pattern change

- **One list of distributions for Schedules P and R** (proposal 1 below). Before: Schedule P's fact lists each distribution of PTEP, and separate Schedule R lists the corporation's distributions in its own fact. After: one list on the corporation, which Schedule R prints by row and Schedule P adds by group.

## Links to join

Joined (2026-11-29): the section 986(c) gain (`schedulePTotals`, each corporation's `exchangeGain`) is Form 5471 Schedule I line 6, which goes to Schedule 1 line 8z (`federal/5471/scheduleILine6.ts`).

| This form | Joins |
| --- | --- |
| Part II line 7, column (j) | Form 5471 Schedule I lines 1c to 1h and 4, by category (column (i) takes line 1b, hybrid dividends) |
| Part II line 7, column (h) | The section 951A inclusion allocated to the corporation (Form 8992, no rules yet) |
| Part II line 10, column (c) | Form 5471 Schedule I line 2, the section 956 amount |
| Line 8 and the distributions | Separate Schedule R columns (b) (date) and (d) (amount): "Amounts entered in Schedule R ... column (d), are also included on ... Part I, line 8, of Schedule P" (`::name-of-person-filing-form-5471::b04`). Not joined (2026-11-29): "also included" gives no equality. Schedule R lists every shareholder's distributions with no PTEP group (decision 5471-schedule-r-1), and line 8 is the filer's own share by group, with the dollar basis the gain needs. Proposal 1 below is the way to one list |
| Every line, columns (a) to (j) | Separate Schedule J, Part I, columns (e)(i) to (e)(x): "If a U.S. shareholder wholly owns the CFC, Schedule P should include the same information" (`::schedule-p::b01`) |
| Line 8, Part II | Form 8960 line 7 (Form 5471's link): a distribution of PTEP can be net investment income |

## Proposals for a discussion

1. **One list of distributions for Schedules P and R.** Today Schedule P's fact lists each distribution of PTEP (day, group, amount, basis), and separate Schedule R lists the corporation's distributions in its own fact. A design could keep one list of distributions on the corporation, which Schedule R prints by row and Schedule P adds by group, so the two never disagree.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 15 cases from the blank form and the instructions only. Every amount matches the engine, the section 965(a) share of case 9 too (44). The one difference is blank against 0 (doubt 15).
- **PolicyEngine-US 2.155.1 (commit c44636b2b7).** It does not model Form 5471, PTEP, subpart F or section 986(c): no variable or parameter names them. Nothing to compare.
- **IRS Direct File.** Its scope has no foreign corporations; not compared.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header: names, identifying numbers, corporation, reference ID | Stated rule (`::schedule-p::b03`, `b04`) |
| Line a, line b | Stated rule; decision 5471-schedule-p-2 |
| Who files, copies by category, TOTAL copy | Stated rule (`::schedule-p::b01`, `b04`, `b05`) |
| Stated lines 1a, 1b, 2, 3, 4, 5, 7, 9, 10, 11 | Stated answers, signs by stated rule |
| Lines 1c, 6, 12 and column (k) | Stated rule (the face's arithmetic); published examples with numbers (`::schedule-p::b02`, the Schedule J line 6 example, Practice Unit INT-T-221) |
| Line 8 | Stated rule; decision 5471-schedule-p-1 |
| The section 986(c) gain (export) | Published example with numbers (Practice Unit INT-T-221); decision 5471-schedule-p-3; the 965(a) share by stated rule (Regs. 1.986(c)-1) |
| Unsupported | None: every field has a rule. A wrong category code is a gap on line a; a currency with no rate table is a gap on the gain. |
