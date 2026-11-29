# Form 5471: open questions

Form 5471 reports one foreign corporation of which the filer is an officer, director or shareholder. The engine prints one copy per `foreign_corporation.<slug>` fact. Every amount is the filer's stated answer from the corporation's books; the engine adds the form's totals and sends Schedule I to the return. The law library was not installed, so no statute was read.

## Doubts (no conflicting text)

1. **Filing exceptions are the filer's answer.** Each category has exceptions (constructive owners, `irs-5471-inst-2025::sec::category-4-filers-exceptions-from-filing::b01`, and others). The fact lists the categories after them; a corporation with no category files no copy. No dollars.
2. **Items D, E and F default to "no".** An absent answer leaves the box blank. No dollars.
3. **Line 2c, the statutory agent, is not required.** The form asks for it; the engine prints it when stated and never waits for it. No dollars.
4. **Schedule I lines 5a to 5d for an individual.** They are section 245A amounts of a domestic corporation (`::line-5a::b01`, `::line-5d::b01`). The engine prints what the filer states, and every dividend makes Form 1040 line 3b a gap anyway. No dollars.
5. **Schedule G line 6a is "No" for an individual.** "If no deduction is being claimed, check the 'No' box on line 6a" (`::question-6::b02`). The section 250 FDII deduction is a domestic corporation's, so an individual claims none; 6b to 6d stay blank. Own reading. No dollars.
6. **Schedule G lines 4a and 5a for an individual.** The base erosion questions are corporate in substance, but the text does not limit them; they stay stated answers. No dollars.
7. **Schedule F does not have to balance.** The engine prints line 14 and line 24 as their own sums and does not force them equal. A difference means a stated amount is wrong. No dollars.
8. **Percentages print as stated.** Item C and Schedule B Part I column (e) have no rounding rule; the engine prints the number ("100", "62.5"). No dollars.
9. **The filer's tax year is the 2025 calendar year.** An individual's return year (`::who-must-file::b03`). No dollars.
10. **Item H persons.** The engine prints up to four persons. Their own Schedule I ("A separate Schedule I must be filed for each person described in Category 4, 5a, or 5b", `::item-h-person-s-on-whose-behalf-this::b01`) is not printed. Only the case that changes this return is a gap: the other spouse named in item H as a shareholder on a joint return makes Schedule 1 line 8n unsupported. A spouse's own interest should be its own fact (`owner: "spouse"`).
11. **Share counts print as whole numbers.** Fractional shares round. No dollars.
12. **A required schedule with no amounts prints its totals as 0** ("When a schedule is required but all amounts are zero, the schedule should still be filed with one or more zero amounts", `::who-must-file::b01`). Schedule 1 line 8n stays blank when its total is 0.
13. **A table longer than the form** (more than 4 stock classes, 5 shareholders, 4 classes per shareholder, 4 item H persons) needs an attached sheet (`::specific-instructions::b01`). The engine names the gap on the last printed row.

## Links to join

Each line below is a stated answer in `foreign_corporation.<slug>` today. When the named schedule or worksheet has rules, a join can replace the answer.

| Form 5471 line (this form) | Comes from |
| --- | --- |
| Schedule I line 1e | Worksheet A line 53 (instructions; uses the CFC's income by category, separate Schedule Q) |
| Schedule I line 1f | Worksheet A line 57 |
| Schedule I line 1g | Worksheet A line 61 |
| Schedule I line 1h | Worksheet A line 67, plus any E&P recapture (`::line-1d::b02`) |
| Schedule I line 2 | Worksheet B line 19 (`::line-2::b01`) |
| Schedule I line 6 | Separate Schedule P (the distribution of previously taxed E&P; section 986(c) gain) |
| Schedule I lines 8b and 8c | The extraordinary disposition account statement (`::line-8b::b01`) |
| Schedule C line 22 (functional currency) | Goes to separate Schedule H line 1 (H reads C) |
| Schedule C line 21a, 21b | Differences with E&P taxes go to separate Schedule H line 2g (`::line-23c::b01`) |
| Schedule C and F, all lines | Include the amounts of each attached Form 8858's Schedules C and F (`::question-3a::b01`) |
| Schedule G line 7 | One separate Schedule G-1 per cost sharing arrangement |
| Schedule G line 9b | The same amount goes to separate Schedule H line 2i (`::question-9a::b01`) |
| Schedule G line 16 amount | The prior-year Form 8990 line 31 (`::question-16::b01`) |
| Schedule G line 3b count | The number of Forms 8964-TRA attached |
| Form 8960 line 7 | A distribution of previously taxed E&P (separate Schedule P) can be net investment income; Form 8960 line 7 is unsupported today |

## Proposals for a discussion

1. **Dividends from a foreign corporation.** Schedule I lines 5a to 5e make Form 1040 line 3b a gap today, because the same dividend can also be on a Form 1099-DIV fact. A design could send Schedule I line 5e to Schedule B line 5 as a payer row and to line 3b, with a stated answer for the qualified part (a qualified foreign corporation), and a rule that the dividend is never also stated as a 1099-DIV fact.
2. **A section 962 election.** An individual can elect to be taxed at corporate rates on the section 951(a) inclusion. The fact has no answer for it, and the engine assumes no election. A design would add the answer and a separate tax computation.
3. **Net investment income of previously taxed E&P.** Without the election of Regulations section 1.1411-10(g), a distribution of previously taxed E&P can be net investment income. The amount is on separate Schedule P, not on this form.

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
