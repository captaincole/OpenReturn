# Form 5471: open questions

Form 5471 reports one foreign corporation of which the filer is an officer, director or shareholder. The engine prints one copy per `foreign_corporation.<slug>` fact. Every amount is the filer's stated answer from the corporation's books; the engine adds the form's totals and sends Schedule I to the return. The law library was not installed, so no statute was read.

## Two texts conflict

Both are decided and recorded in `DECISIONS.md`, with a `DECISION` comment above the code.

1. **5471-1: who translates Schedules C and F to dollars.** The form asks for a GAAP translation; the engine's rate tables do not give the corporation's own transaction or balance sheet rates. The filer states the dollars (`statementBindings.ts`).
2. **5471-2: is Schedule I line 4 (factoring income) on Schedule 1 line 8n?** The Form 1040 instructions name lines 1a to 1h and 2; the Form 5471 instructions name lines 1 through 4. The engine follows the form's own instructions: lines 1 through 4 (`lines.ts`).

## Should we do this now

1. **Filing exceptions are the filer's answer.** Each category has exceptions (constructive owners, `irs-5471-inst-2025::sec::category-4-filers-exceptions-from-filing::b01`, and others). The fact lists the categories after them; a corporation with no category files no copy. Done, with one guard (2026-11-29): another person can file the form for the filer ("All persons identified in item H must attach a statement to their income tax return", `::additional-filing-exceptions::b02`), and the filer's own section 951(a) inclusion stays on the filer's return. A fact with no category but with Schedule I amounts makes Schedule 1 line 8n a gap, and Schedule 1 files to show it. Proposal 4 is the full design.
2. **Items D, E and F default to "no".** An absent answer leaves the box blank. No dollars. Done.
3. **Line 2c, the statutory agent, is not required.** The form asks for it; the engine prints it when stated and never waits for it. No dollars. Done.
4. **Schedule I lines 5a to 5d for an individual.** They are section 245A amounts of a domestic corporation (`::line-5a::b01`, `::line-5d::b01`). The engine prints what the filer states, and every dividend makes Form 1040 line 3b a gap anyway. No dollars. Done.
5. **Schedule G line 6a is "No" for an individual.** "If no deduction is being claimed, check the 'No' box on line 6a" (`::question-6::b02`). The section 250 FDII deduction is a domestic corporation's, so an individual claims none; 6b to 6d stay blank. Own reading. No dollars. Done.
6. **Schedule G lines 4a and 5a for an individual.** The base erosion questions are corporate in substance, but the text does not limit them; they stay stated answers. No dollars. Done.
7. **Schedule F does not have to balance.** The engine prints line 14 and line 24 as their own sums and does not force them equal. A difference means a stated amount is wrong. No dollars. Done.
8. **Percentages print as stated.** Item C and Schedule B Part I column (e) have no rounding rule; the engine prints the number ("100", "62.5"). No dollars. Done.
9. **The filer's tax year is the 2025 calendar year.** An individual's return year (`::who-must-file::b03`). No dollars. Done.
10. **Item H persons.** The engine prints up to four persons. Their own Schedule I ("A separate Schedule I must be filed for each person described in Category 4, 5a, or 5b", `::item-h-person-s-on-whose-behalf-this::b01`) is not printed. Only the case that changes this return is a gap: the other spouse named in item H as a shareholder on a joint return makes Schedule 1 line 8n unsupported. A spouse's own interest should be its own fact (`owner: "spouse"`). Done.
11. **Share counts print as whole numbers.** Fractional shares round. No dollars. Done.
12. **A required schedule with no amounts prints its totals as 0** ("When a schedule is required but all amounts are zero, the schedule should still be filed with one or more zero amounts", `::who-must-file::b01`). Schedule 1 line 8n stays blank when its total is 0. Done.
13. **A table longer than the form** (more than 4 stock classes, 5 shareholders, 4 classes per shareholder, 4 item H persons) needs an attached sheet (`::specific-instructions::b01`). The engine names the gap on the last printed row. Not the copies mechanism: one corporation is one Form 5471, and the extra rows go on a statement, not a second form.
14. **Only Categories 4, 5a and 5b send Schedule I to the return.** "A separate Schedule I must be filed by or for each Category 4, 5a, or 5b U.S. shareholder" (`::schedule-i::b01`). A copy for a Category 3 filer alone, or a Category 5c filer alone (a related constructive owner), adds nothing to Schedule 1 line 8n or line 8z, even when the filer states Schedule I amounts. The blind fill read it the same way (its cases 11 and 13). Dollars: a 5c-only copy with $6,000 on line 1e adds $0, not $6,000. Done.
15. **Schedule I line 5e dividends reach neither line 8n nor line 8z.** The line 8n text lists lines 1 through 4 only (`::reporting-amounts-on-lines-1-through-4-on-your::b01`), and the line 5e text names only Form 1120 (`::line-5e::b01`). The engine makes Form 1040 line 3b a gap instead (proposal 1). The blind fill also left the dividend off both lines (its case 10). Dollars: an $8,000 dividend is not on Schedule 1. Not now: proposal 1.
16. **Schedule 1 line 8z adds each copy's line 6 in whole dollars.** Each copy prints line 6 rounded, and line 8z adds the printed amounts, as line 8n does. Line 6 is separate Schedule P's gain, which Schedule P rounds once; a stated `ptepExchangeGainOrLoss` is read only when Schedule P is decided off. Dollars: a stated $640.60 gain prints $641 on both. Done (2026-11-29).
17. **California takes line 8n back out.** "California law does not conform. If you included the amount as income for federal purposes on line 8n, column A, enter the amount on line 8n, column B" (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03`). Schedule CA line 8n column A copies Schedule 1 line 8n and column B subtracts it (`state/ca/schedule-ca/sectionInclusion.ts`); Schedule CA (540NR) runs the same rule. Done (2026-11-29).
18. **Form 8992 does not file for a U.S. shareholder of a CFC.** Its instructions require one from "A person who was a U.S. shareholder ... of at least one foreign corporation" that was a CFC (`irs-8992-inst-2025::sec::who-must-file::b01`), so aeldra should file one. Not now: Form 8992 has no rules yet, and Schedule 1 line 8o (GILTI) is a named gap on every return, so no GILTI is dropped silently.

## Pattern change

1. **One fact per foreign corporation, with part facts for the separate schedules.** Before: each form's fact stood alone. After: `foreign_corporation.<slug>` holds the corporation and the schedules printed inside Form 5471, and each separate schedule (E, G-1, H, I-1, J, M, O, P, Q, R) attaches its own fact as `foreign_corporation.<slug>.<part>` (`makeForeignCorporationPartFactKey`, `getForeignCorporationPartFacts`), never changing the main fact.

## Links to join

Each line below is a stated answer in `foreign_corporation.<slug>` today. When the named schedule or worksheet has rules, a join can replace the answer. Joined (2026-11-29): Schedule I line 6 is separate Schedule P's section 986(c) gain (`scheduleILine6.ts`), and Form 8992 Schedule A reads separate Schedule I-1 (`federal/8992-schedule-a/sources.ts`). Worksheet A has no rules in the engine, so Schedule I lines 1e to 1h stay stated, and separate Schedule Q's group totals have no line to replace (`federal/5471-schedule-q/QUESTIONS.md`).

| Form 5471 line (this form) | Comes from |
| --- | --- |
| Schedule I line 1e | Worksheet A line 53 (instructions; uses the CFC's income by category, separate Schedule Q) |
| Schedule I line 1f | Worksheet A line 57 |
| Schedule I line 1g | Worksheet A line 61 |
| Schedule I line 1h | Worksheet A line 67, plus any E&P recapture (`::line-1d::b02`) |
| Schedule I line 2 | Worksheet B line 19 (`::line-2::b01`) |
| Schedule I lines 8b and 8c | The extraordinary disposition account statement (`::line-8b::b01`) |
| Schedule C line 21a, 21b | Differences with E&P taxes go to separate Schedule H line 2g (`::line-23c::b01`) |
| Schedule C and F, all lines | Include the amounts of each attached Form 8858's Schedules C and F (`::question-3a::b01`) |
| Schedule G line 9b | The same amount goes to separate Schedule H line 2i (`::question-9a::b01`) |
| Schedule G line 16 amount | The prior-year Form 8990 line 31 (`::question-16::b01`) |
| Schedule G line 3b count | The number of Forms 8964-TRA attached |
| Form 8960 line 7 | A distribution of previously taxed E&P (separate Schedule P) can be net investment income; Form 8960 line 7 is unsupported today |

## Proposals for a discussion

1. **Dividends from a foreign corporation.** Schedule I lines 5a to 5e make Form 1040 line 3b a gap today, because the same dividend can also be on a Form 1099-DIV fact. A design could send Schedule I line 5e to Schedule B line 5 as a payer row and to line 3b, with a stated answer for the qualified part (a qualified foreign corporation), and a rule that the dividend is never also stated as a 1099-DIV fact.
2. **A section 962 election.** An individual can elect to be taxed at corporate rates on the section 951(a) inclusion. The fact has no answer for it. When Form 1118 or Form 8993 files (an individual files either only with the election), line 8n and Form 1040 line 16 are named gaps (`federal/section962.ts`); the tax is not computed. A design would add the answer and a separate tax computation.
3. **Net investment income of previously taxed E&P.** Without the election of Regulations section 1.1411-10(g), a distribution of previously taxed E&P can be net investment income. The amount is on separate Schedule P, not on this form.
4. **A Form 5471 filed by another person.** Today a fact with no category but with Schedule I amounts makes line 8n a gap. A design would add an answer that another person files the form (keeping the filer's categories), print no copy, send Schedule I to lines 8n and 8z, and print the item H statement and the separate Schedule P that the filer attaches (`::additional-filing-exceptions::b02`).

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 15 cases from the blank form and the instructions only: Schedule C totals (5 cases, both columns), Schedule F totals (2 cases), and Schedule 1 lines 8n and 8z (8 cases). Every line matched the engine, with no blank-against-zero differences. Its doubts are items 12, 14 and 15 above and decision 5471-2.
- **PolicyEngine-US 2.155.1 (commit c44636b2b7).** It does not model Form 5471, subpart F income, the section 956 amount or Schedule 1 line 8n, so it checks no line of this form. Its `niit_magi` says "The CFC and PFIC adjustments of Treas. Reg. 1.1411-10(e) are not modeled", which agrees with the Form 8960 line 7 link above and proposal 3. No disagreement on a constant or a formula.
- **IRS Direct File.** Not compared: Direct File's scope is simple returns, and it has no Form 5471 or line 8n logic.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header, items A to H, lines 1a to 2d | Stated rule (`::name-of-person-filing-this-return::b01` to `::item-h-person-s-on-whose-behalf-this::b08`) |
| Item B boxes (4 and 5a) | Stated rule, sole-owner example (`::who-must-file::b01`) |
| Which schedules print, by category | Stated rule (the chart on page 8; `::part-i::b01`, `::part-ii::b01`, `::schedule-g::b01`) |
| Schedules A and B | Stated rule |
| Schedule C totals (both columns) | Stated rule (the form's arithmetic; `::line-21::b01`) |
| Schedule C and F dollar amounts | Decision 5471-1 (stated by the filer) |
| Schedule F totals | Stated rule (the form's arithmetic) |
| Schedule G answers and amounts | Stated rule; line 6a and lines 19a, 19b own reading of stated rules |
| Schedule I lines | Stated answers (Worksheets A and B); lines 1a and 9 blank by stated rule |
| Schedule 1 line 8n | Decision 5471-2 |
| Schedule 1 line 8z, Form 1040 line 3b gap | Stated rule (`::line-6::b01`); the gap is own reading |
| Schedule CA line 8n | Stated rule (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03`) |
