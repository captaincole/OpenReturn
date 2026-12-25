# Form 540: open questions

Block ids are in `ca-540-inst-2025::sec::` unless named. This file covers the lines finished last (2026-12-01): the header answers, line 6, line 46, line 73, lines 91 to 117 and Sides 5 and 6. Each item gives the text, what the engine does, and whether it changes dollars.

## Two texts conflict

1. **Lines 8 and 9 on a joint return where one spouse can be claimed (row 540-1 of `DECISIONS.md`).** "Do not claim this credit if someone else can claim you as a dependent" (`line-8-blind-exemptions::b01`, `line-9-senior-exemptions::b01`). Line 7 counts each spouse on their own (`line-7-personal-exemptions::b01`). The engine's 2EZ reads the same sentence as no credit for either spouse. Decided: per spouse on Form 540. Changes $153 for each blind or senior spouse whom no one can claim.

2. **The renter's credit for a filer someone can claim (for docs/law-findings.md: the statute against the instructions, no DECISION row).** The record asks "Can you be claimed as a dependent ... ?" and "did you live in the home of the person who can claim you" (`ca-540-2ez-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b03`). The statute excludes "An individual whose principal place of residence for more than 50 percent of the taxable year is with another person who claimed that individual as a dependent" (`ca-rtc-2025::sec::s17053.5::d`). "Can claim" is wider than "claimed". The engine follows the record, as the 2EZ does (its QUESTIONS.md, item 3). Changes $60 or $120.

## Should we do this now

Items 3 to 19 are done: each is a default or a reading with no conflicting text, and the engine applies it as written. Items 20 to 22 are not done, each with its reason.

3. **Form 540's own renter's credit record is not in the corpus.** The engine uses the 2EZ record (`ca-540-2ez-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b02` to `b05`) and, for married/RDP filing separately, the 540NR record: "$53,994 or less if single or married/RDP filing separately" and "If your filing status is single or married/RDP filing separately, stop here" (`ca-540nr-booklet-2025::sec::franchise-tax-board::b05`, `::b06`), and $60 for 12 months (`ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b01`). A separate filer whose spouse claimed the exemption for a separate home all year gets $60. Changes $60 for a separate filer.
4. **The renter's credit: the engine does not ask about rent, Cade does.** The resolver cannot know line 17 before the return is figured, so it cannot ask only filers under the limit. The line's text makes the record depend on the taxpayer's own fact: "If you paid rent for at least six months in 2025 ... Complete the Nonrefundable Renter's Credit Qualification Record" (`line-46-nonrefundable-renter-s-credit::b01`). So with no record stated the engine gives no credit and lists nothing to ask (`optionalInputs/ca-540.ts`), on this line and on Schedule P (540) Section B1 line 15 column (b), which line 46 takes when that schedule files: a person decided it (row `schedule-p-2` of `schedule-p/DECISIONS.md`). Cade asks once, from the figured return: `get-case-state` returns `askAboutRent` when nothing else is pending, no record is stated, line 17 is within the limit, and line 48 has tax left (`cade/src/mastra/tools/core/caseState.ts`). A no is the whole record. A yes starts it, and a record that is started is asked until each question it reaches is answered; lines 46 to 48 wait until then. The rent question does not hold the return back: $60 or $120 stays unclaimed when a renter does not answer it.
5. **Line 6 when no answer is stated (decision claimable-1, 2026-12-10).** Line 6 reads the answer every form shares (`claimable/claimableAsDependent.ts`; before, it read only its own key and Form 8615's). It is asked only when a person on the return was under 24 at the end of 2025, is retired on permanent and total disability, or the return's income bound is under $5,200; then lines 7 to 9 and 18 wait for it. With no sign and no answer, line 6 is blank and lines 7 to 9 and 18 take the full amounts, as before. Changes dollars only for a filer someone can claim and the sign misses: up to $306 of credits and the standard deduction above the worksheet's. The limits of the sign are in `federal/1040/QUESTIONS.md`, item 12.
6. **Line 7 for a qualifying surviving spouse with line 6 checked.** The list names single, separate, head of household and joint (`line-7-personal-exemptions::b01`). Default: the form's 2 stands. A person someone can claim cannot claim a dependent, so the case should not occur. No dollars on any real return.
7. **Line 18 for a filer someone can claim.** The worksheet's line 1 is the federal worksheet's line 2: earned income plus $450, or $1,350 with earned income of $900 or less (`irs-1040-inst-2025::sec::line-16::b03`). Earned income is Form 1040 line 1z plus Schedule 1 lines 3, 6, 8r, 8t and 8u less line 15 (`::b04`). With Schedule CA Part II figured, line 18 is the larger of Schedule CA line 29 and the worksheet's amount ("you may claim the greater", `line-18-california-itemized-deductions-or-california-standard-deduction::b02`). Changes dollars as the text says.
8. **Line 91 with the Estimated Use Tax Lookup Table.** The fact `use_tax.estimate_with_lookup_table` says the taxpayer uses the table for the items under $1,000. Line 91 is then `use_tax.owed_amount` (the worksheet's use tax on the other purchases; 0 when absent) plus the table's amount for line 17. The worksheet's line 7 floors line 5 less line 6 at zero over all purchases; the engine floors only the stated part. Changes dollars only when the tax paid to another state is more than the worksheet's line 3.
9. **More than $199,999 on the table.** "Multiply AGI by 0.010%". Default: to the nearest dollar with `roundDollars` (which snaps to cents first: $254,950 gives $26).
10. **Line 98 on an amended return.** Form 540's instructions in the corpus say nothing. The 540NR booklet: "Enter zero on amended Form 540NR, line 102 and get the instructions for Schedule X" (`ca-540nr-booklet-2025::sec::amount-you-want-applied-to-your-2026-estimated-tax::b01`). Default: blank on Form 540 when Schedule X files ("leave it blank unless the instructions for a line specifically tell you to enter -0-", `filling-in-your-tax-return::b01`); Schedule X line 10 holds the amount. No dollars change.
11. **Line 98 above line 97.** "Apply all or part of the amount on line 97" (`line-98-amount-you-want-applied-to-your-2026-estimated-tax::b01`). Default: capped at line 97. Changes dollars only for a stated amount above the overpayment.
12. **Line 112.** The engine knows no filing or payment date and figures no interest or penalty. Default: the stated amount the taxpayer pays with the return; none stated, blank (the FTB bills). No dollars change on a timely return.
13. **Line 111 with an overpayment.** Before this change line 111 added lines 94, 96, 100 and 110 always. Now, with an amount on line 99, it is the part of line 110 above line 99 (`line-111-amount-you-owe::b01`). No locked value changed: no scenario had contributions.
14. **Lines 116 and 117.** The first account's stated amount, capped at the refund, or all of it with none; the second takes the rest. A first amount below the refund with no second account prints as stated, and the FTB then issues a paper check (`line-116-and-line-117-direct-deposit-of-refund::b02`). On an amended return the accounts split Schedule X line 11.
15. **The PBA code with more than one Schedule C.** The box holds one code. Default: the first Schedule C's line B. No dollars change.
16. **The paid preparer's firm.** "Firm's name (or yours, if self-employed)" (the face). Default: the preparer's own name when no firm is stated. No dollars change.
17. **The spouse's suffix, prior name and organ donor box.** They print on a joint return only, as the spouse's name does. The spouse's date of birth prints on a separate return too: "If your filing status is married/RDP filing jointly or married/RDP filing separately, enter the DOBs in the same order as the names" (`date-of-birth-dob::b01`; law audit 540-F1). No dollars change.
18. **Blank by rule.** The fiscal year month (the engine figures calendar-year returns), the date signed (it goes with the signature), and the line 5 entry space unless a qualifying surviving spouse has no dependent on line 10.
19. **Excess SDI.** The 2025 Form 540 has no excess SDI or VPDI line: line 74 is the film credit. The W-2 SDI sum (`w2CaSdiTotal`) has no line to go to. No dollars.
20. **Lines 43 to 45 with no credit form, and line 74 with no FTB 3541.** They keep main's reasons: a gap on every return that files none of those forms. The 3541 tests lock line 74's reason, and lines 43 to 45 are the other credit forms'. Line 74 could be blank (FTB 3541 is the credit's only source). Schedule P (540)'s rules figure three of the worksheet credits on lines 43 to 45: joint custody head of household (code 170), dependent parent (173) and senior head of household (163) (`schedule-p/sectionB1.ts`); the child adoption credit (197) is not figured. Not done now: no dollars change, and each touches another form's tests.
21. **Line 115 when line 110 is more than line 99, and on a balance-due return.** "More than line 99, subtract line 99 from the sum of line 110, line 112, and line 113 and enter the result on line 114" (`line-115-refund-or-no-amount-due::b01`): the text gives line 115 nothing, and "leave it blank unless the instructions for a line specifically tell you to enter -0-" (`filling-in-your-tax-return::b01`). The engine prints 0 on line 115 whenever line 99 has a number, as before this change; the blind fill left it blank. The `alex` scenario locks line 115 as "0", so the change waits. No dollars change.
22. **More than three dependents on line 10.** "If you are claiming more than three dependents, attach a statement with the required dependent information" (`line-10-dependent-exemptions::b01`). The engine prints the first three rows and counts every dependent in the line 10 box and amount, so no dollars are lost; it writes no statement, as Form 1040 writes none for a fifth dependent (`federal/1040/header.ts`). Not done now: the engine writes no attached statements (see the pattern change below).

## Pattern change

Proposals for a discussion. Each says what happens now, then what would change.

- **Missing inputs found while the return is figured.** Now a binding can only wait, and only a resolver lists what to ask; a resolver cannot read a figured line, so FTB 5805's prior-year tax is not asked of every filer. After: a field result that names its missing answer would let Cade ask exactly the filers who need it.
- **Attached statements.** Now the engine prints three dependents on line 10 and writes no statement for the fourth and later ones (item 22). After: a shared way to write an attached statement would serve this line and Form 1040's fifth dependent alike.

## Second opinions

Compared with PolicyEngine-US 2.162.1 (commit 50af7fba69), `variables/gov/states/ca` and `parameters/gov/states/ca`, on 2026-12-01. It is a lead, never the rule.

- **Use tax lookup table** (`ca_use_tax`, `use_tax/main.yaml`, `additional.yaml`): the 2025 bands ($1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 14, 16, 19) and 0.0001 above $199,999 match `USE_TAX_TABLE`. PolicyEngine does not round the amount above the table; the engine rounds to the dollar (item 9).
- **Renter's credit** (`ca_renter_credit`, `renter/amount.yaml`, `income_cap.yaml`): $60 single or separate, $120 otherwise; limits $53,994 and $107,988 for 2025. Same as the engine. PolicyEngine follows the statute's "claimed" and lived-with test, not the record's "can be claimed" (item 2: a source conflict, not a bug). It does not model the homeowner's exemption or the exempt-property questions.
- **Lines 7 to 9 with line 6** (`ca_exemptions`): one personal credit for each spouse no one can claim, and blind and senior credits only for a spouse no one can claim. Same as row 540-1.
- **Line 18 for a dependent** (`ca_standard_deduction`): the smaller of the California amount and the larger of $1,350 or earned income plus $450. Same as item 7.

Not compared: lines 91 to 117 other than the table (PolicyEngine has no balance lines), the header, the preparer and the designee. IRS Direct File has no California return.

The blind fill of 15 cases (2026-12-01) agreed on every dollar; the one difference was line 115 blank against 0 (item 21).

## Confidence

| Field group | Confidence |
| --- | --- |
| Use tax lookup table (line 91) | Stated rule: the table's 15 bands, each edge tested |
| Renter's credit (line 46) | Stated rule: the record's questions; separate filers from the 540NR record (item 3) |
| Line 6, line 7 with line 6 | Stated rule (the line 7 table) |
| Lines 8 and 9 with line 6 | Own reading (row 540-1) |
| Line 18 dependent worksheet | Stated rule (both worksheets) |
| Lines 73, 94, 98, 110, 111, 112 and the contributions | Stated rule (the face and the instructions) |
| Line 113's FTB 5805 box | Stated rule |
| Lines 116 and 117 | Stated rule; the split of a stated first amount is own reading (item 14) |
| AMENDED box | Stated rule |
| Header answers, preparer, designee, voter, health care and organ donor boxes | Stated answers |
| Fiscal year month, date signed | Blank by rule |
| PBA code | Stated rule; more than one Schedule C is own reading (item 15) |

No line finished here has a published example with numbers in the corpus.

## Law audit fixes (2026-12-03)

Defaults taken while fixing the law audit's findings (`docs/law-audit/fixes/540.md`). Each is a reading with no conflicting text.

23. **The county and principal residence section (540-F2).** "Only complete this section if you are age 18 or older and you have filed a California resident income tax return in the prior year" (`principal-residence::b01`). The engine counts the age on December 31, 2025, as FTB 3514 does (born on or before January 1, 2008): it knows no filing date. The 2024 return is the answer `identity.filed_prior_year_ca_resident_return`, recorded false when the taxpayer filed none; no answer counts as filed, so a plain return gets no new question. The county is blank abroad ("If you reside in a foreign country at the time of filing, leave the county field blank"). No dollars change.
24. **A separate return whose spouse does not itemize (540-F6).** "You and your spouse/RDP must either both itemize your deductions ... or both take the standard deduction" (`line-18-california-itemized-deductions-or-california-standard-deduction::b01`). The engine applies the rule when the spouse itemizes (`ca_return.spouse_itemizes` true): line 18 is Schedule CA line 29, 0 with none. When the spouse takes the standard deduction, line 18 stays the larger amount, as the statute limits only the standard deduction (`ca-rtc-2025::sec::s17073.5::c`, IRC section 63(c)(6)(A)); a taxpayer who itemizes then makes the spouse itemize too, which is the spouse's return. Changes dollars: up to $5,706 of deduction when the spouse itemizes.
25. **The section 409A interest (540-F15).** California's 5% tax adds "interest" (`line-63-other-taxes-and-credit-recapture::b01`), figured on the California tax of the years the compensation was first deferred (`usc-26-2025::sec::s409a::a-1-B`). The engine holds no earlier years, so the taxpayer states it (`ca_return.section_409a_interest`), as the federal return does (`additional_taxes.section_409a_interest`). Changes dollars by the interest.
26. **IRC Section 453A interest (540-F16).** "The amount of interest determined in the manner provided under Section 453A(c)(2)" (`ca-rtc-2025::sec::s17560::e`). The engine reads the federal answer `additional_taxes.section_453a_obligations` (the unrecognized gain and the year-of-sale face amount), uses 12.3% as the maximum rate of section 17041 for both kinds of gain, and uses the section 6621(a)(2) underpayment rate for December 2025 (7%), which section 453A(c)(2) names. A California unrecognized gain that differs from the federal one (a basis difference) is not figured. Changes dollars only on an obligation over $5,000,000.
