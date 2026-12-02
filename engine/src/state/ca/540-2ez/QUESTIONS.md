# Form 540 2EZ: open questions

Block ids are in `ca-540-2ez-booklet-2025::sec::` unless named. Each item gives the text, what the engine does, and whether it changes dollars. The items are sorted under three headings: two texts that conflict, work that could be done now, and the patterns this form changes or would change.

## Two texts conflict

1. **The wage minimum (row A159 of `docs/rule-decisions.md`).** Line 6 and FAQ 1 say a filer with wages below $5,256 (single) cannot use the form (`line-6-can-you-be-claimed-as-a-dependent::b01`, `frequently-asked-questions::b01`). The qualifying table limits the rule to a filer someone can claim (`check-the-table-below-to-make-sure-you-qualify-to-use-form-540-2ez::b03`). Decided: the table; the test applies only with line 6 checked (`qualificationLines.ts`). No dollars change; only which form files.
2. **Tier 2 railroad retirement (row A160).** The table allows "Tier 1 and Tier 2 railroad retirement payments" (`check-the-table...::b01`); line 12 names Tier 2 benefits as a federal/state difference that rules the form out (`line-12-total-pension-income::b01`). Decided: line 12, the line's own rule (`qualification.ts`). The engine reads no RRB-1099-R, so no return reaches it today.
3. **The renter's credit for a filer someone can claim: the booklet and the statute differ (for `docs/law-findings.md`).** Booklet questions 4 and 5: "Can you be claimed as a dependent by ... any other person" and "did you live in the home of the person who can claim you as a dependent?" (`nonrefundable-renter-s-credit-qualification-record::b03`). The statute: a qualified renter does not include "An individual whose principal place of residence for more than 50 percent of the taxable year is with another person who claimed that individual as a dependent" (`ca-rtc-2025::sec::s17053.5::d`). "Can claim" is wider than "claimed". The engine follows the booklet, the form's own instructions. Changes $60 or $120 for a filer who could be claimed and was not. PolicyEngine follows the statute.

## Should we do this now

4. **The 2EZ is a choice.** "Determine if you qualify to use Form 540 2EZ" (`things-you-need-to-know-before-you-complete-form-540-2ez::b01`); no text says a filer must use it. Done: only `decisions.scope.must_file_540_2ez` files it. No dollars change: on the returns checked, the 2EZ gives the same tax as Form 540 (`tests/unit/state/ca/540-2ez/answerKeys.test.ts`).
5. **Exempt-interest dividends (1099-DIV box 12).** Line 11 names them and other states' municipal obligations as possible differences (`line-11-total-dividend-income::b01`). A California fund's exempt dividends are no difference, but the facts do not say which state the bonds are from. Done: any box 12 amount rules the form out (a gap, never a wrong amount). A fact for the issuer's state is not done now: it changes the 1099-DIV fact kind that every form reads.
6. **Tax-exempt interest (1099-INT box 8).** Line 10 takes box 1 only (`line-10-total-interest-income::b01`). Interest from non-California bonds is taxed by California and goes on Schedule CA line 2 column C (`ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03`); the 2EZ has no line for it ("income from a source not listed on this form", `things-you-need-to-know...::b01`). Done (2026-11-28, tax review): any box 8 amount rules the form out, as box 12 does. Before the fix, $3,000 of Oregon bond interest on a joint return with two dependents left out $120 of tax. A California bond holder is also sent to Form 540; the issuer's state is not a fact, for the reason in item 5.
7. **Itemized deductions.** "Standard deduction only" (`check-the-table...::b02`). Done: the form is ruled out when Schedule A files. A federal itemizer whose California itemized deductions are below $5,706 could use the 2EZ; the engine sends that filer to Form 540. No dollars change.
8. **Schedule 1 income.** "Types of Income" lists unemployment compensation and Paid Family Leave; a taxable state tax refund (Schedule 1 line 1) is not listed, and California does not tax it. Done: Schedule 1 lines 1 and 7 are allowed; any other Schedule 1 income rules the form out. No dollars change.
9. **Earned income beyond W-2 box 1.** Form 1040 lines 1b to 1h are not "Wages ... (only if reported on federal Form(s) W-2)". Done: line 1z must equal line 1a. No dollars change.
10. **W-2 box 1 and box 16.** "If they are different because you had income from a source outside California, you cannot file" (`line-9-total-wages::b01`). Done: a W-2 whose box 15 names another state rules the form out; another box 1/box 16 difference is used as printed. Line 9 is box 16 either way.
11. **Withholding on other forms.** "Payments | Only withholding shown on federal Form(s) W-2 and 1099-R". Done: California withholding on any other form rules the form out. No dollars change.
12. **Line 12, the first box.** The booklet gives no rule for it (`line-12-total-pension-income::b01`). Done: the gross distributions in 1099-R box 1, IRA distributions included. The taxable amount is Form 1040 lines 4b plus 5b. No dollars change: line 16 adds the taxable amount.
13. **Line 18 on a joint return where only one spouse can be claimed (decision 540-2ez-1).** "You cannot claim this exemption credit if someone else can claim you as a dependent" (`line-18-senior-exemption::b01`) does not say which spouse. Done: with line 6 checked, line 18 is blank for both. PolicyEngine removes only the claimable spouse's credit. Changes $153 in a rare case (a joint return filed only for a refund). **Form 540 reads it the other way (decision 540-1), each form on its own text.** Form 540's line 7 counts each spouse ("only one spouse/RDP can be claimed as a dependent, enter 1", `ca-540-inst-2025::sec::line-7-personal-exemptions::b01`), and 540-1 reads its lines 8 and 9 the same way. The 2EZ's line 7 counts seniors with no word on line 6, and its line 18 has only the sentence above. The 2EZ's own per-spouse text is the Dependent Tax Worksheet's line 2, which is for the personal credit on line 17, not line 18. A person may want one reading for both forms: the same senior couple gets $153 more on Form 540 than on the 2EZ. **The statute reads it per person** (for `docs/law-findings.md`): "In the case of an individual with respect to whom a credit under this section is allowable to another taxpayer ..., the credit amount applicable to that individual for that individual's taxable year is zero" (`ca-rtc-2025::sec::s17054::h`); the senior credit is subdivision (c) of the same section (`ca-rtc-2025::sec::s17054::c`). The second blind fill (2026-12-02, case 11: both spouses 68, a relative can claim one) entered $153; the engine leaves line 18 blank. Kept: line 18's sentence does not name the spouse, and the booklet's own "you" covers the couple elsewhere ("If you are married ... and file a joint return, you can be claimed as a dependent", `line-6-can-you-be-claimed-as-a-dependent::b01`).
14. **The renter's credit question 7 for a head of household or qualifying surviving spouse.** Question 7 names only single and joint filers (`nonrefundable-renter-s-credit-qualification-record::b04`). Done: the filer's own homeowner's exemption stops the credit for any status but a joint return. The statute agrees: a qualified renter does not include "An individual who has been granted or whose spouse has been granted the homeowners' property tax exemption" (`ca-rtc-2025::sec::s17053.5::d`). Changes $120 in that case.
15. **Lines 28 to 33 when the condition is false.** Done: the line stays blank (Form 540 prints 0); a blank line counts as 0 where it is read. No dollars change.
16. **Line 36 with nothing owed and nothing overpaid.** Done: 0 when lines 32 and 35 are both blank; blank when tax is due. No dollars change.
17. **Lines 37 and 38.** Done: the first account's stated amount, capped at the refund, or all of it with no amount; the second account takes the rest. With no refund no deposit line prints. The form allows "one or two accounts", and the facts hold only two.
18. **Line 26, "Do not leave blank".** Done: the stated use tax; 0 with the zero box's reason when no amount is stated. The Estimated Use Tax Lookup Table is Cade's to apply.
19. **Lines 35 and 36 when contributions are more than the overpayment.** The instructions settle it: line 35 subtracts line 32 from line 34, line 36 is zero (`line-35-amount-you-owe::b01`, `line-36-refund-or-no-amount-due::b01`). Done; the blind fill agrees (a $2,000 contribution against a $317 overpayment: line 35 $1,683, line 36 0).
20. **The renter's credit income limit is inclusive.** "$53,994 or less if single" (`nonrefundable-renter-s-credit-qualification-record::b03`). Done: $53,994 gets $60; $53,995 gets none.
21. **A joint return where one spouse can be claimed.** Done: the stated line 6 answer, and the Dependent Tax Worksheet's "$153" for one spouse, "$306" for both (`dependent-tax-worksheet::b01`). The blind fill agrees ($44 from the table plus $153 = $197 on $40,000).
22. **Dependents past three.** The table has columns for 0 to 3 dependents ("0 – 3 allowed"). Done: a fourth dependent rules the form out (a gap); the filer files Form 540, which repeats dependents.
23. **FTB 3853 for a 2EZ filer.** Line 27's penalty is a gap without full-year coverage, because FTB 3853 reads Form 540 line 17. Not done now: it changes another form's structure (see the proposals).
26. **The header answers and the paid preparer (2026-12-02).** Done: the suffixes, the additional information line, the PMB, the foreign address, the prior names, the residence block and the line 5 child's name read Form 540's facts (`facts/kinds/returnHeader.ts`); the preparer block reads `facts/kinds/returnPreparer.ts`, printed as on Form 540 (phone and FEIN as digits; the preparer's own name on the firm line with no firm). The spouse's suffix and prior name print on a joint return only. The residence and the child's name are asked when the return reaches them. No dollars change.
27. **The residence block's age rule.** "If you are under 18 years old or have not filed a California resident income tax return in the prior year, then leave the county and principal/physical address fields blank" (`principal-residence::b01`). Done: not applied, as on Form 540; the block prints the stated answers. No fact holds "filed a California resident return last year". No dollars change.
28. **The date signed.** Blank by rule: "Sign your tax return on Side 5" (`sign-your-tax-return::b01`); the taxpayer writes the date with the signature.
29. **The AMENDED box and lines 37 and 38 (2026-12-02).** Done: the box is checked exactly when Schedule X files, as on Form 540. Then lines 37 and 38 split Schedule X line 11, not line 36: "The amount from Schedule X, line 11 is your additional refund amount ... entered on line 37 and line 38" (`important-information::b02`). Example (`mezar`): line 36 $212, Schedule X line 11 $1,185, line 37 $1,185. With no additional refund no deposit prints. Changes only where the refund goes on an amended return.

## Pattern change

24. **How a California resident return is chosen.** Before: Form 540 filed on `decisions.scope.must_file_ca_540`, and every California form followed it. After: `decisions.scope.must_file_540_2ez` files the 2EZ in place of Form 540, Schedule CA no longer files on its fallback, and FTB 3514 and FTB 3532 file with the 2EZ too; a return that does not qualify makes every 2EZ amount line a gap.
25. **Forms that file with Form 540 only.** Before: each read `decisions.scope.must_file_ca_540`. After: they still do, and the 2EZ is a gap when one of them would file, so Cade should record that decision false when it records the 2EZ.

### Proposals for a discussion

- **FTB 3853 for a 2EZ filer.** Let FTB 3853 read Form 540 2EZ line 16 when the 2EZ files, and file it with the 2EZ. That changes another form's structure, so line 27 is a gap without full-year coverage until it is decided.
- **One "California resident return files" helper.** Each form that files with Form 540 only would read it, so Cade records one decision. Today the 2EZ needs `must_file_ca_540` false, or a form that should not file with the 2EZ files beside it (and the 2EZ's lines are gaps then).
- **One reader for the header answers.** `headerAnswers.ts` reads the same facts as Form 540's `answers.ts`, because Form 540's slot is empty when the 2EZ files. Exporting one reader from a shared place (the fact kind's file) would remove the copy; it touches Form 540's folder, so it is left for a small follow-up.
- **Form 540 and Form 540NR read the new answer facts too.** The contributions, the refund accounts, the renter's credit record and the yes/no choices are new fact kinds that only the 2EZ reads. Form 540 lines 46, 110, 116 and 117 and the same lines of Form 540NR could read them, a change to the central forms.
- **The issuing state of exempt interest.** A field on the 1099-INT and 1099-DIV facts for the state of the bonds would let a California bond holder use the 2EZ (items 5 and 6) and fill Schedule CA line 2 column C on Form 540.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 17, the 2EZ Tables | Published numbers: the FTB's three table PDFs, spot-checked row by row (builder `ingest-ca-2ez-tax-table`) |
| Lines 16, 21, 23a, 35, 36 on simple returns | Published example with numbers: TaxCalcBench ty25-ca-001, -006, -010 and alex's Form 540 keys give the same tax and refund (`answerKeys.test.ts`) |
| Dependent Tax Worksheet, lines 18, 19, 20 | Stated rule (the worksheet's and the record's amounts) |
| Lines 9 to 13, 22, 25, 26 | Stated rule |
| Lines 23a to 23c | Stated rule: FTB 3514 lines 20, 28 and 39, as Form 540 lines 75 to 77 |
| Lines 27 to 36 | Stated rule (the face); blank-versus-0 is own reading (item 15) |
| Line 12 first box, line 37 and 38 amounts | Own reading (items 12 and 17) |
| Qualification tests | Stated rule; items 5 to 11 are own readings |
| Header, line 6, lines 7 and 8, Dependents table | Stated rule, as Form 540 |
| Contributions, voter, health care information, organ donor, designee | Stated answers (new fact kinds) |
| Line 27 penalty without full-year coverage | Unsupported: FTB 3853 reads Form 540 line 17 |
| Suffixes, additional information, PMB, foreign address, prior names, residence block, the QSS child's name, paid preparer | Stated answers (Form 540's fact kinds), stated rule |
| Amended box; lines 37 and 38 on an amended return | Stated rule (`purpose::b01`, `important-information::b02`) |
| Date signed | Stated rule: blank, written when signing |

## Blind fill (2026-11-28)

A preparer filled 15 made-up cases by hand from the booklet and the 2EZ Tables only. The engine and the blind fill agree on every line of every case, qualification included (three cases do not qualify: income above $100,000, a dependent with income of $18,956 or less, a dependent with wages below $5,256). The preparer's doubts that change dollars are items 13, 19, 20 and 21 and row A159.

## Blind fill (2026-12-02)

A second preparer filled 13 cases for the newly ruled lines (the AMENDED box, line 18, lines 37 and 38) from the booklet and the Schedule X instructions only. The engine and the blind fill agree on 51 of 52 values: the box on every amended case, lines 37 and 38 on an original return (all of the refund, a split, a request above the refund capped at it) and on an amended one (Schedule X line 11, not line 36; none with no additional refund), and line 18 with one or two seniors. The one difference is item 13 (case 11, $153). The preparer's other doubts match items 17 and 29.

## Second opinions

Compared with PolicyEngine-US 2.154.2 (commit `c1fea42a`, `gov/states/ca/tax/income`). It does not model Form 540 2EZ or its tables; it computes the Form 540 path. It is a lead, never the rule.

- **Constants agree.** Standard deduction $5,706 and $11,412, personal and senior credit $153, dependent credit $475, renter's credit $60 single and $120 for joint, head of household and qualifying surviving spouse, renter's AGI limits $53,994 and $107,988.
- **The tables agree with the rate schedule.** For the ten blind cases that use the table without the Dependent Tax Worksheet, PolicyEngine's 2025 brackets less the standard deduction and the exemption credits give line 17 within $1 (the tables use each $100 row's midpoint).
- **The renter's credit for a dependent** and **line 18 on a joint return** differ from PolicyEngine: items 3 and 13.
- **IRS Direct File** prepared no California return, so it has no 2EZ logic to compare.
- **2026-12-02, PolicyEngine-US 2.162.1 (commit `50af7fba69`).** The exemption credit is still $153 for 2025 (`parameters/gov/states/ca/tax/income/exemptions/amount.yaml`). Its `ca_exemptions.py` now removes the blind and senior credits of each claimable spouse only, as Form 540 decision 540-1 does; the 2EZ's line 18 differs (item 13). The AMENDED box, the direct deposit lines, the header answers and the preparer block are not tax amounts, and PolicyEngine does not model them.
