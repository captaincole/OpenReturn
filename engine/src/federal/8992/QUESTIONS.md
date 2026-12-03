# Form 8992: open questions

Form: Form 8992 (Rev. December 2022), for 2025 returns. Instructions: Instructions for Form 8992 (Rev. December 2024), `irs-8992-inst-2025`. Both say "GILTI". The engine uses the 2025 names and rules only.

## What the engine does

- The filer is an individual, never a member of a U.S. consolidated group. Every line takes the face's "not a member" text, which reads Schedule A (Form 8992), line 1 (`specific-instructions::b01`). Schedule B is out of scope.
- One computation. Schedule A computes Form 8992's amounts once (`federal/8992-schedule-a/lines.ts`, `form8992Amounts`), because column (l) multiplies Part II line 5. Form 8992 reads those amounts (`lines.ts`), so its line 5 always equals the amount column (l) allocates.
- Who files: its decision `decisions.scope.must_file_8992`; else a stated CFC (`cfc_tested_item.<slug>`), or a Form 5471 corporation with Schedule I-1 answers whose filer is in Category 5a or 5b (a U.S. shareholder who owns section 958(a) stock: `who-must-file::b01`; `irs-5471-inst-2025::sec::category-5-filers::b01`, `::b04`, `::b06`); else Schedule A's own decision. Such a corporation without its `cfc_tested_item` fact waits for the shares (`federal/8992-schedule-a/QUESTIONS.md`, "Links to join"). Before this change, Schedule A waited for the Form 8992 decision. It no longer does.
- Form 8960's MAGI upper bound takes a CFC's own line 6 while its share is not stated: a share is never more than line 6.
- Line 5 goes to Schedule 1 line 8o (`part-ii::b01`; `irs-1040-inst-2025::sec::line-8o::b01`), then Form 1040 line 8. Schedule A sends nothing itself, so the inclusion counts once.
- California does not conform: Schedule CA (540) line 8o copies Schedule 1 line 8o in column A and subtracts it in column B (`ca-540-sched-ca-inst-2025::sec::line-8-other-income::b03`). Schedule CA (540NR) runs the same rule.
- Form 8960's must-file upper bound on MAGI now adds the CFCs' pro rata shares of tested income. The tax on Form 8960 does not change: GILTI is not in its investment income lines.

## Doubts, sorted (2026-11-29)

The numbers stay the same; other sections refer to them.

### Two texts conflict

None for Form 8992. Its `DECISIONS.md` has no row. Doubt 1 reads two texts, but they give the same result: Part II stays blank. Doubt 9 is a law-library note for `docs/law-findings.md`, not a conflict between two instructions for 2025.

### Should we do this now

- Doubts 1, 2, 3, 4, 5, 10 and 11: done. Each is a default with no conflicting text, and the engine applies it today.
- Doubt 7 (section 250 deduction): done for the returns the engine handles. It applies only with a section 962 election.
- Doubt 8 (foreign tax credit): not now. A direct foreign tax on GILTI is rare for an individual, and deemed-paid taxes need a section 962 election.
- Doubt 6 (section 962 election): not now. It is a new tax computation on Form 1040 line 16 (see "Pattern change").
- Doubt 9 (law library): not now. The law file is not installed in this worktree.
- Schedule CA (540NR) line 8o, columns A and B, use the Schedule CA (540) rule (`ca-540nr-sched-ca-inst-2025::sec::line-8-other-income::b03`). Done: no scenario files Schedule CA (540NR) with GILTI, so a unit test in `engine/tests/unit/federal/8992/form.test.ts` locks both columns and California AGI for a nonresident.

### Pattern change

- **One Form 8992 for each spouse.** Before: when both spouses own CFC stock, every line of Form 8992 is unsupported. After: each spouse files one copy of Form 8992 and Schedule A, and Schedule 1 line 8o adds both copies' line 5.
- **A section 962 election.** Before: with the election, line 8o and Form 1040 line 16 are named gaps. After: a decision key for the election moves the inclusion off line 8o, and the engine computes the corporate-rate tax with the section 250 deduction on line 16.

### The doubts

1. **Part I line 3 below 0.** The face: "Combine lines 1 and 2. If zero or less, stop here" (`irs-8992-face-2025::sec::face-part-i::b01`). The instructions: "If the amount on line 3 is zero or negative" (`part-i::b01`). Default: line 3 prints the negative result; Part II stays blank. No dollars change.
2. **A blank Schedule A total.** Lines 1, 2, Part II 2, 3a and 3b copy a Schedule A total. Default: blank when the column has no amount on any row (the printed-zero rule). Lines 3c, 4 and 5 say "If zero or less, enter -0-", so they print 0. Line 3 prints 0 with no CFC. No dollars change.
3. **Line 5 of 0.** Default: Schedule 1 line 8o stays blank and Schedule 1 does not file for it. No dollars change.
4. **Name change.** "If the name of the person filing the return changed within the past 3 years, include the prior name(s) in parentheses" (`name-change::b01`). No fact holds a prior name of an individual. Default: the current names only. No dollars change.
5. **Item B on a joint return.** The person filing is both spouses ("A & B"), so the shareholder's name always differs and item B holds the shareholder's SSN (`item-b-identifying-number::b01`). Same reading as Schedule A doubt 5. No dollars change.
6. **Section 962 election.** "If you made a section 962 election and have an income inclusion under section 951 or 951A, do not report that income on line 8n or 8o ... Instead, report the tax ... on Form 1040 or 1040-SR, line 16" (`irs-1040-inst-2025::sec::line-8o::b01`). The engine does not compute that tax. When Form 1118 or Form 8993 files (an individual files either only with the election), line 8o and Form 1040 line 16 are named gaps (`federal/section962.ts`). A person with the election needs a preparer. This changes dollars for that person only.
7. **Section 250 deduction (Form 8993).** An individual takes it only with a section 962 election (`irs-1040-inst-2025::sec::itemized-deductions::b01`). Form 8993 states its GILTI inclusion as a fact; it does not read line 5 here. No dollars change without the election.
8. **Foreign tax credit.** GILTI is a separate Form 1116 category. Deemed-paid taxes (section 960) need a corporation or a section 962 election. The engine does not route GILTI to Form 1116. A direct foreign tax on a GILTI amount is rare for an individual.
9. **Law library.** The federal law file is not installed in this worktree, so no statute was read. Schedule A doubt 10 notes that the library holds section 951A as amended for years after 2025 (no net DTIR). For `docs/law-findings.md`: same point.
10. **Two decisions that disagree.** Schedule A decided on and Form 8992 decided off: Schedule A's lines are unsupported (the inclusion would have no form). Form 8992 on and Schedule A off: Form 8992's lines are unsupported (no Schedule B).

11. **Rounding of the Schedule A totals that Form 8992 copies.** Line 1 and Part II line 2 take a total of stated amounts with cents. Default: the total keeps the cents and rounds once (AGENTS.md, whole-dollar rounding; Schedule A doubt 9). Two CFCs with 175,000.60 and 224,999.60 give line 1 $400,000; rounding each row first gives $400,001. Line 2 is 10% of the column (g) total, rounded half up: 10% of 1,234,565 is $123,457. The blind fill used the same reading. A few dollars per return.

## Blind fill (2026-11-29)

A preparer filled 13 cases from the blank form and the instructions only. No dollar difference. The 22 other differences are blank against 0: the blind fill wrote 0 on line 2 with no tested loss, on line 1 with only a tested loss, on lines 2, 3a and 3b with no amount in columns (g), (j) or (i), and on Schedule 1 line 8o for a line 5 of 0. The engine leaves those boxes blank (doubts 2 and 3). In the cases where line 3 is 0 or less, both left Part II blank (doubt 1). Both counted a tested loss CFC's interest in lines 3a and 3b: columns (i) and (j) are "for each CFC" (`irs-8992-inst-2025::sec::schedule-a::b05`).

## Second opinions

- **PolicyEngine-US 2.155.1** (commit c44636b2, 2026-11-29): no GILTI, tested income, QBAI, net deemed tangible income return or Form 8992 variable or parameter under `variables/gov/irs` or `parameters/gov/irs`. Its `niit_magi` says that the CFC adjustments of Regulations section 1.1411-10(e) are not modeled. Nothing to compare.
- **IRS Direct File** (issue #140): no checkout in this worktree, and Direct File does not cover CFC income. Not compared.

## Proposals for a discussion

- **One Form 8992 for each spouse** (the same as Schedule A's proposal). Today both spouses owning CFC stock makes every line unsupported.
- **A section 962 election.** A decision key and the line 16 tax computation with the section 250 deduction. It is a new tax computation on Form 1040 line 16.

## Confidence

| Field group                            | Confidence                                                                    |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| Header: names, items A and B           | stated rule; own reading for item B on a joint return (doubt 5)               |
| Part I lines 1 to 3                    | stated rule (the face); regulation examples with numbers (1.951A-5(b)(2)(ii)) |
| Part II lines 1, 2, 4, 5               | stated rule (the face)                                                        |
| Part II lines 3a to 3c                 | stated rule; regulation examples with numbers (1.951A-4(c))                   |
| Schedule 1 line 8o                     | stated rule (`part-ii::b01`, `line-8o::b01`)                                  |
| Schedule CA line 8o                    | stated rule (`line-8-other-income::b03`)                                      |
| Section 962 election, two shareholders | named gaps on line 8o and Form 1040 line 16 (doubt 6, proposals)              |
