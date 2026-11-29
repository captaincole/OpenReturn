# Form 8992: open questions

Form: Form 8992 (Rev. December 2022), for 2025 returns. Instructions: Instructions for Form 8992 (Rev. December 2024), `irs-8992-inst-2025`. Both say "GILTI". The engine uses the 2025 names and rules only.

## What the engine does

- The filer is an individual, never a member of a U.S. consolidated group. Every line takes the face's "not a member" text, which reads Schedule A (Form 8992), line 1 (`specific-instructions::b01`). Schedule B is out of scope.
- One computation. Schedule A computes Form 8992's amounts once (`federal/8992-schedule-a/lines.ts`, `form8992Amounts`), because column (l) multiplies Part II line 5. Form 8992 reads those amounts (`lines.ts`), so its line 5 always equals the amount column (l) allocates.
- Who files: its decision `decisions.scope.must_file_8992`; else a stated CFC (`cfc_tested_item.<slug>`); else Schedule A's own decision. Before this change, Schedule A waited for the Form 8992 decision. It no longer does.
- Line 5 goes to Schedule 1 line 8o (`part-ii::b01`; `irs-1040-inst-2025::sec::line-8o::b01`), then Form 1040 line 8. Schedule A sends nothing itself, so the inclusion counts once.
- California does not conform: Schedule CA (540) line 8o copies Schedule 1 line 8o in column A and subtracts it in column B (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03`). Schedule CA (540NR) runs the same rule.
- Form 8960's must-file upper bound on MAGI now adds the CFCs' pro rata shares of tested income. The tax on Form 8960 does not change: GILTI is not in its investment income lines.

## Doubts (no conflicting text)

1. **Part I line 3 below 0.** The face: "Combine lines 1 and 2. If zero or less, stop here" (`irs-8992-face-2025::sec::face-part-i::b01`). The instructions: "If the amount on line 3 is zero or negative" (`part-i::b01`). Default: line 3 prints the negative result; Part II stays blank. No dollars change.
2. **A blank Schedule A total.** Lines 1, 2, Part II 2, 3a and 3b copy a Schedule A total. Default: blank when the column has no amount on any row (the printed-zero rule). Lines 3c, 4 and 5 say "If zero or less, enter -0-", so they print 0. Line 3 prints 0 with no CFC. No dollars change.
3. **Line 5 of 0.** Default: Schedule 1 line 8o stays blank and Schedule 1 does not file for it. No dollars change.
4. **Name change.** "If the name of the person filing the return changed within the past 3 years, include the prior name(s) in parentheses" (`name-change::b01`). No fact holds a prior name of an individual. Default: the current names only. No dollars change.
5. **Item B on a joint return.** The person filing is both spouses ("A & B"), so the shareholder's name always differs and item B holds the shareholder's SSN (`item-b-identifying-number::b01`). Same reading as Schedule A doubt 5. No dollars change.
6. **Section 962 election.** "If you made a section 962 election and have an income inclusion under section 951 or 951A, do not report that income on line 8n or 8o ... Instead, report the tax ... on Form 1040 or 1040-SR, line 16" (`irs-1040-inst-2025::sec::line-8o::b01`). The engine has no fact for the election and does not compute that tax. Line 8o always takes line 5. A person with the election needs a preparer. This changes dollars for that person only.
7. **Section 250 deduction (Form 8993).** An individual takes it only with a section 962 election (`irs-1040-inst-2025::sec::itemized-deductions::b01`). Form 8993 states its GILTI inclusion as a fact; it does not read line 5 here. No dollars change without the election.
8. **Foreign tax credit.** GILTI is a separate Form 1116 category. Deemed-paid taxes (section 960) need a corporation or a section 962 election. The engine does not route GILTI to Form 1116. A direct foreign tax on a GILTI amount is rare for an individual.
9. **Law library.** The federal law file is not installed in this worktree, so no statute was read. Schedule A doubt 10 notes that the library holds section 951A as amended for years after 2025 (no net DTIR). For `docs/law-findings.md`: same point.
10. **Two decisions that disagree.** Schedule A decided on and Form 8992 decided off: Schedule A's lines are unsupported (the inclusion would have no form). Form 8992 on and Schedule A off: Form 8992's lines are unsupported (no Schedule B).

## Proposals for a discussion

- **One Form 8992 for each spouse** (the same as Schedule A's proposal). Today both spouses owning CFC stock makes every line unsupported.
- **A section 962 election.** A decision key and the line 16 tax computation with the section 250 deduction. It is a new tax computation on Form 1040 line 16.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header: names, items A and B | stated rule; own reading for item B on a joint return (doubt 5) |
| Part I lines 1 to 3 | stated rule (the face); regulation examples with numbers (1.951A-5(b)(2)(ii)) |
| Part II lines 1, 2, 4, 5 | stated rule (the face) |
| Part II lines 3a to 3c | stated rule; regulation examples with numbers (1.951A-4(c)) |
| Schedule 1 line 8o | stated rule (`part-ii::b01`, `line-8o::b01`) |
| Schedule CA line 8o | stated rule (`line-8-other-income::b03`) |
| Section 962 election, two shareholders | not handled (doubt 6, proposals) |
