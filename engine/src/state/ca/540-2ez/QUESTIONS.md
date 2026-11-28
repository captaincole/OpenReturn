# Form 540 2EZ: open questions

Block ids are in `ca-540-2ez-booklet-2025::sec::`. Each item gives the text, the default the engine applies, and whether it changes dollars. The two conflicts between texts are rows A139 and A140 of `docs/rule-decisions.md`.

## Who files

1. **The 2EZ is a choice.** "Determine if you qualify to use Form 540 2EZ" (`things-you-need-to-know-before-you-complete-form-540-2ez::b01`). No text says a filer must use it. Default: only `decisions.scope.must_file_540_2ez` files it; with it, Form 540 does not file, even when `decisions.scope.must_file_ca_540` is true. Form 540NR still wins over both. No dollars change: on the returns checked, the 2EZ gives the same tax as Form 540 (`tests/unit/state/ca/540-2ez/answerKeys.test.ts`).
2. **The forms that follow Form 540.** Schedule CA no longer files on its fallback when the 2EZ files ("No adjustments to total income", `check-the-table...::b02`). FTB 3514 and FTB 3532 file with the 2EZ too (lines 23a to 23c; `head-of-household::b02`). Every other California form still files on `must_file_ca_540`. Cade should record that decision false when it records the 2EZ. Default: a form only Form 540 carries that would file makes every 2EZ line a gap. No dollars change.

## Qualification

3. **Exempt-interest dividends.** Line 11 names "Exempt interest dividends from mutual funds" and other states' municipal obligations as possible federal/state differences (`line-11-total-dividend-income::b01`). A California fund's exempt dividends are no difference. The 1099-DIV facts do not say which state the bonds are from. Default: any 1099-DIV box 12 amount rules the form out (a gap, never a wrong amount). Changes no dollars: the filer files Form 540.
4. **Itemized deductions.** "Standard deduction only" (`check-the-table...::b02`). Default: the form is ruled out when Schedule A files (the federal return itemizes, or California itemizes by decision). A federal itemizer whose California itemized deductions are below $5,706 could use the 2EZ; the engine sends that filer to Form 540. No dollars change.
5. **Schedule 1 income.** "Types of Income" lists unemployment compensation and Paid Family Leave. A taxable state tax refund (Schedule 1 line 1) is not listed, and California does not tax it. Default: Schedule 1 lines 1 and 7 are allowed; any other Schedule 1 income rules the form out. No dollars change.
6. **Earned income beyond W-2 box 1.** Form 1040 lines 1b to 1h (tips not on a W-2, a scholarship not on a W-2, dependent care benefits) are not "Wages, salaries, and tips ... (only if reported on federal Form(s) W-2)". Default: line 1z must equal line 1a. No dollars change.
7. **W-2 box 1 and box 16.** "If they are different because you had income from a source outside California, you cannot file" (`line-9-total-wages::b01`). Default: a W-2 whose box 15 names another state rules the form out; a box 16 that differs from box 1 for another reason (an HSA, for example) is used as printed. Line 9 is box 16 either way.
8. **Withholding on other forms.** "Payments | Only withholding shown on federal Form(s) W-2 and 1099-R". Default: California withholding on a W-2G, 1099-INT, 1099-MISC, 1099-NEC or 1099-K rules the form out. No dollars change.

## Lines

9. **Line 12, the first box, "Total pension income".** The booklet gives no rule for it; it only says the taxable amount is generally the federal one (`line-12-total-pension-income::b01`). Default: the gross distributions in 1099-R box 1, IRA distributions included ("Taxable interest, dividends, and pensions"). The taxable amount is Form 1040 lines 4b plus 5b. A rollover's box 1 counts in the first box and not in the taxable amount. Changes no dollars: line 16 adds the taxable amount.
10. **Line 18 on a joint return where only one spouse can be claimed.** "You cannot claim this exemption credit if someone else can claim you as a dependent" (`line-18-senior-exemption::b01`). Default: with the line 6 box checked, line 18 is blank for both spouses. A senior spouse whom no one can claim might keep $153. Changes $153 in that rare case.
11. **The renter's credit for a head of household or qualifying surviving spouse who claimed the homeowner's exemption.** Question 7: "If your filing status is single, stop here ... If your filing status is married/RDP filing jointly, go to question 9" (`nonrefundable-renter-s-credit-qualification-record::b04`). The other statuses are not named. Default: the filer's own exemption stops the credit for any status but a joint return. A spouse's exemption does not stop a filer who is not married on the return. Changes $120 in that case.
12. **Lines 28 to 33 when the condition is false.** "If line 25 is more than line 26, subtract line 26 from line 25" says nothing for the other case. Default: the line stays blank (Form 540's lines 93 to 97 print 0 instead). A blank line counts as 0 where it is read. No dollars change.
13. **Line 36 with nothing owed and nothing overpaid.** "REFUND OR NO AMOUNT DUE" (the face). Default: 0 when lines 32 and 35 are both blank; blank when tax is due. No dollars change.
14. **Lines 37 and 38.** "All or the following amount of my refund (line 36)": default, the first account's stated amount, capped at the refund, or all of it with no amount; the second account takes the rest. With no refund no deposit line prints.
15. **Line 26, "Do not leave blank".** Default: the stated use tax; 0 with the zero box's reason when no amount is stated. The Estimated Use Tax Lookup Table is Cade's to apply; the engine takes the stated amount.
16. **Lines 35 and 36 when contributions are more than the overpayment.** The face says "Subtract line 34 from line 32", which would go below zero. The instructions settle it: line 35, "If you have an amount on line 32 and the amount on line 34 is more than line 32, subtract line 32 from line 34" (`line-35-amount-you-owe::b01`); line 36, "More than the amount on line 32, enter zero on line 36" (`line-36-refund-or-no-amount-due::b01`). The engine follows both; the blind fill agrees (a $2,000 contribution against a $317 overpayment: line 35 $1,683, line 36 0). With line 34 equal to line 32, neither sentence applies: line 36 is 0 and line 35 is blank. Changes $1,683 in the example if read the other way.
17. **The renter's credit income limit is inclusive.** "$53,994 or less if single" (`nonrefundable-renter-s-credit-qualification-record::b03`). Line 16 of exactly $53,994 gets $60; $53,995 gets none. The blind fill agrees. Changes $60 at the limit.
18. **A joint return where one spouse can be claimed.** Line 6 allows it only when "you file the joint return only to claim a refund of withheld income tax or estimated tax paid" (`line-6-can-you-be-claimed-as-a-dependent::b01`). The engine takes the stated answer and adds the Dependent Tax Worksheet's "$153" for one spouse, "$306" for both (`dependent-tax-worksheet::b01`). The blind fill agrees ($44 from the table plus $153 = $197 on $40,000). Changes $153 against a filer who would ignore the worksheet.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 17, the 2EZ Tables | Published numbers: the FTB's three table PDFs, spot-checked row by row (builder `ingest-ca-2ez-tax-table`) |
| Lines 16, 21, 23a, 35, 36 on simple returns | Published example with numbers: TaxCalcBench ty25-ca-001, -006, -010 and alex's Form 540 keys give the same tax and refund (`answerKeys.test.ts`) |
| Dependent Tax Worksheet, lines 18, 19, 20 | Stated rule (the worksheet's and the record's amounts) |
| Lines 9 to 13, 22, 25, 26 | Stated rule |
| Lines 23a to 23c | Stated rule: FTB 3514 lines 20, 28 and 39, as Form 540 lines 75 to 77 |
| Lines 27 to 36 | Stated rule (the face); blank-versus-0 is own reading (item 12) |
| Line 12 first box, line 37 and 38 amounts | Own reading (items 9 and 14) |
| Qualification tests | Stated rule; items 3 to 8 are own readings |
| Header, line 6, lines 7 and 8, Dependents table | Stated rule, as Form 540 |
| Contributions, voter, health care information, organ donor, designee | Stated answers (new fact kinds) |
| Line 27 penalty without full-year coverage | Unsupported: FTB 3853 reads Form 540 line 17 |
| Amended box, suffixes, additional information, PMB, foreign address, prior names, residence apart from the mailing address, the QSS child who is not a dependent, date signed, paid preparer | Unsupported: no fact on any return, as on Form 540 |

## Blind fill (2026-11-28)

A preparer filled 15 made-up cases by hand from the booklet and the 2EZ Tables only. The engine and the blind fill agree on every line of every case, qualification included (three cases do not qualify: income above $100,000, a dependent with income of $18,956 or less, a dependent with wages below $5,256). The preparer's doubts that change dollars are items 10, 16, 17 and 18 above and row A139.

## Second opinions

Compared with PolicyEngine-US 2.154.2 (commit `c1fea42a`, `gov/states/ca/tax/income`). It does not model Form 540 2EZ or its tables; it computes the Form 540 path. It is a lead, never the rule.

- **Constants agree.** Standard deduction $5,706 and $11,412, personal and senior credit $153, dependent credit $475, renter's credit $60 single and $120 for joint, head of household and qualifying surviving spouse, renter's AGI limits $53,994 and $107,988.
- **The tables agree with the rate schedule.** For the ten blind cases that use the table without the Dependent Tax Worksheet, PolicyEngine's 2025 brackets less the standard deduction and the exemption credits give line 17 within $1 (the tables use each $100 row's midpoint). So the table and Form 540's method give the same tax on these returns, as item 1 says.
- **The renter's credit for a dependent: a source difference.** PolicyEngine stops the credit only for a filer actually claimed by someone they lived with for more than half the year, citing RTC 17053.5(d)(2). The booklet's question 5 asks whether someone "can claim you" and whether you lived in that person's home (`nonrefundable-renter-s-credit-qualification-record::b03`). The engine follows the booklet. The California law library is not installed here, so the statute was not read; this is a lead for `docs/law-findings.md`.
- **Line 18 on a joint return where only one spouse can be claimed.** PolicyEngine removes only the claimable spouse's senior credit. The engine leaves line 18 blank for both (item 10). The booklet says "You cannot claim this exemption credit if someone else can claim you" (`line-18-senior-exemption::b01`) and does not say which spouse; the Dependent Tax Worksheet does treat the spouses one by one for the personal credit. The text does not settle it, so the default stays. Changes $153 in a rare case (a joint return filed only for a refund).
- **IRS Direct File** prepared no California return, so it has no 2EZ logic to compare.

## Proposals for a discussion

- **FTB 3853 for a 2EZ filer.** The penalty reads Form 540 line 17 for the household income (`state/ca/3853/penalty.ts`). The change: let FTB 3853 read Form 540 2EZ line 16 when the 2EZ files, and file it with the 2EZ. That changes another form's structure, so line 27 is a gap without full-year coverage until it is decided.
- **The forms that file with Form 540 only.** Each reads `decisions.scope.must_file_ca_540` directly. The change: one helper, "a California resident return files", that each such form reads, so Cade records one decision. Today the 2EZ needs Cade to record `must_file_ca_540` false, or a form that should not file with the 2EZ files beside it (and the 2EZ's lines are gaps then).
- **Identity facts the header asks for.** Suffix, prior name, a foreign address, a private mailbox, an in-care-of line and a principal residence apart from the mailing address have no fact on any return (Form 1040, Form 540, Form 540NR, Form 540 2EZ). A shared identity family for them would fill all four returns at once.
- **Paid preparer and date signed.** OpenReturn's returns are self-prepared; a CPA reviews but signs nothing on the form. A preparer fact family is a product decision.
- **Form 540 and Form 540NR read the new answer facts too.** The contributions, the refund accounts, the renter's credit record and the yes/no choices are new fact kinds that only the 2EZ reads. Form 540 lines 46, 110, 116 and 117 and the same lines of Form 540NR could read them, a change to the central forms.
