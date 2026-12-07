# Form 7204 — open questions

Each place where the form and its instructions do not settle a rule. Form 7204 computes no tax, so no choice here changes a dollar amount on the return. The items are sorted in three groups: two texts that conflict (decided, with a row in `DECISIONS.md`), work that could be done now, and changes to a pattern of the repository.

## Two texts conflict

### 1. One form for each tax, or for each contest (decision 7204-1)

- The form face says "complete a separate Form 7204 for each contest" (`irs-7204-face-2025::sec::face-page-1::b02`); the regulation lets one agreement describe "the foreign tax or taxes being contested" (`cfr-26-2025::sec::s1.905-1::d-4-ii-B`). The instructions say "a separate Form 7204 should be filed for each tax" (`irs-7204-inst-2025::sec::line-6c::b03`).
- Decided: one Form 7204 for each contested tax (`DECISIONS.md`, comment in `resolveInfo.ts`). No dollars change.

## Should we do this now

### 2. A contested tax with the election answered false — done (a gap)

- Text: "In general, you can’t claim a credit for a contested foreign income tax liability until the contest is resolved and the amount of the liability is finally determined" (`irs-1116-inst-2025::sec::foreign-tax-redeterminations::b05`, `b06`).
- Done: Form 1116 is a gap when a contested tax with election false names a stated foreign tax it claims (`federal/1116/resolveInfo.ts`, `contestedWithoutElectionGap`), so Schedule 3 line 1 is a gap too. Taking those taxes out of Part II is a pattern change (item 11).

### 3. Line 1 for a tax that relates to an earlier year — not now

- Text: "For taxpayers claiming credits on the accrual basis, enter on line 1 the U.S. tax year to which the contested foreign income tax relates. For taxpayers claiming the credit on the cash basis, enter the U.S. tax year in which the contested foreign income tax was remitted" (`irs-7204-inst-2025::sec::line-1::b01`). Form 7204 files "together with an original or amended return" (`how-to-file::b01`); the Form 1116 instructions say "typically an amended return" (`irs-1116-inst-2025::sec::foreign-tax-redeterminations::b08`).
- The engine prepares the original 2025 return. A tax on its Form 1116 relates to 2025 (accrual) or was remitted in 2025 (cash), so line 1 is 12/31/2025. A contested tax that relates to an earlier year belongs on that year's amended return, which the engine does not prepare. Not now: no amended returns.

### 4. The reason box — done

- Text: "Check the box to indicate whether the taxpayer claimed the foreign tax credit on the accrual basis or on the cash basis" (`irs-7204-inst-2025::sec::specific-instructions::b01`).
- The box follows Form 1116 Part II: box (k) "Accrued" (the fact `foreign_tax_credit.claim_accrued`) checks the accrual box; box (j) "Paid" checks the cash box. One answer fills both forms.

### 5. Line 6b, the payor — done (a stated answer)

- Text: "the payor is the taxpayer or a qualified business unit (QBU) or controlled foreign corporation (CFC) of the taxpayer ... that remits the contested foreign income tax" (`line-6b::b01`).
- The payor's name and number are stated answers of the contested tax fact. For tax an individual paid, Cade records the individual's name and SSN. The engine does not fill them from the header.

### 6. Line 6d, the country code — done (a stated answer)

- Text: "the code of the country or U.S. territory ... using the two-letter codes provided at IRS.gov/CountryCodes" (`line-6d::b01`).
- The code is a stated answer of the contested tax fact, its `country` (two capital letters, else the fact is listed as missing). Schedule C (Form 1116) Part V column 4 reads the same answer. The engine checks that the named stated foreign taxes have one country, but not that the code matches the name. A table of the codes is item 12.

### 7. Line 6e, the amount and the dates — done

- Text: "the amount of contested foreign income tax remitted, in local currency, and the date(s) of the remittance(s)" (`line-6e::b01`), dates as mm/dd/yyyy (`irs-7204-face-2025::sec::face-page-1::b06`).
- Each remittance is a stated foreign tax that Form 1116 reads, and the contested tax names them. The first box prints the total with the currency code ("EUR 10,000.00"). The one continuation row prints "Remitted" and each date, with each amount when there is more than one and they fit in 100 characters; else the dates alone; more than seven dates make the row a gap. Cents print. The currency code is a stated answer.
- A remittance whose date is not mm/dd/yyyy (Form 1116 column (l) allows "Various") makes the dates row a gap: each payment needs its own stated foreign tax.
- A later payment of tax on income already on line 1a states grossIncome 0, so Form 1116 counts the income once (the contested tax fact, `facts/kinds/foreignTaxRedetermination.ts`).

### 8. Line 6a, two rows — done

- Text: the description "should include the nature of the contest ..., the type of foreign tax at issue ..., and the venue" (`line-6a::b01`).
- The text fills two rows of 100 characters. A longer description makes both rows a gap: the engine writes no continuation statement.

### 9. The annual notice in later years — not a 2025 line

- Text: "Taxpayers that make the provisional credit election must, for each subsequent tax year up to and including the tax year in which the contest is resolved, file annually Schedule C (Form 1116)" (`how-to-file::b01`); item 2 of the form is the agreement to do so (`irs-7204-face-2025::sec::face-page-1::b03`).
- The notice goes on Schedule C (Form 1116) Part V of 2026 and later returns (`irs-1116-schc-inst-2025::sec::purpose-of-schedule::b03`; the regulation agrees, `cfr-26-2025::sec::s1.905-1::d-4-iv`). Line 6c's reference ID must stay the same on those returns (`line-6c::b02`).
- Done: one fact for both forms. Form 7204 and Schedule C read the same contested tax fact. Its column 1, `relationBackYearEnd`, is line 1: a contest of 2025 is this return's Form 7204, and a contest of an earlier year is in this return's Part V, never on a Form 7204 (`facts electedOnEarlierReturn`). Lines 6b, 6c and 6d are Part V columns 2, 3 and 4. Part V's own answers (the category, column 5 in dollars, columns 6 to 10) are optional for Form 7204, and its own answers (the named stated foreign taxes, the currency, line 6a, the payor's number) are optional for Schedule C. `tests/unit/federal/7204/withScheduleC.test.ts` checks that the 2026 Part V row of a 2025 contest repeats its Form 7204 lines.

### 9a. Line 6c when the fact states a reference ID — done

- Text: "The taxpayer must create and use a reference ID number that uniquely identifies each contested foreign income tax" (`line-6c::b01`); "The same reference ID number must be used consistently from tax year to tax year" (`line-6c::b02`).
- A stated `referenceId` prints on line 6c as stated, so Schedule C Part V of the later years prints the same ID. With none stated, the engine builds one, and the counter skips a number that a stated ID of the same year, month and country uses. A stated ID that is not 1 to 12 ASCII alphanumeric characters or that is shared by more than one contested tax makes line 6c a gap. No dollars change.

### 10. Signatures and attachments — not fields

- Text: both spouses sign on a joint return; an agent attaches Form 2848, a fiduciary Form 56 (`line-6e::b01`, `b02`).
- The engine prints no signature and attaches nothing.

## Pattern change

### Proposals for a discussion

- **11. Contested taxes with no election out of Form 1116.** Before: a stated foreign tax is always in Form 1116 Part II, and a contested tax with election false makes Form 1116 a gap (item 2). After: Form 1116's sources keep the income of those stated foreign taxes on line 1a and leave their tax out of Part II (`federal/1116/sources.ts`), so the credit computes.
- **12. The IRS country codes.** Before: line 6d's code is a second answer next to Form 1116's country name. After: a committed table of the codes at IRS.gov/CountryCodes fills lines 6c and 6d from the name; Schedule C (Form 1116) Part V and Form 8938 ask for the same codes.
- **13. A currency on the stated foreign tax.** Before: the stated foreign tax holds its amount in foreign currency but not the currency, so the contested tax states it. After: the stated foreign tax holds the currency code, which fills line 6e's unit and lets the engine check the dollar amount against its rate tables.

## Confidence

| Field group                  | Confidence                                                      |
| ---------------------------- | --------------------------------------------------------------- |
| Header: names, SSNs, address | stated rule (`specific-instructions::b01`)                      |
| Reason boxes                 | own reading (item 4)                                            |
| Line 1                       | stated rule, 2025 original return only (item 3)                 |
| Line 6a                      | stated answer; layout own reading (item 8)                      |
| Line 6b                      | stated answer (item 5)                                          |
| Line 6c                      | stated rule (`line-6c::b01`), no published example with numbers |
| Line 6d                      | stated answer (item 6)                                          |
| Line 6e                      | stated rule; layout own reading (item 7)                        |

## Blind fill

- A blind preparer filled 12 cases from the blank form and the instructions only (2026-11-28). All lines match the engine except the street line of the two cases with a unit: the blind fill wrote "900 Pike St, Unit 12", the engine "900 Pike St Unit 12".
- The face asks for "Number, street, and room or suite no." with no format. The engine joins the street and the unit with a space, as the other forms do (`state/ca/3504`, `federal/8886`). No dollars change.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75bc, 2026-11-28): it does not model Form 7204, a contested foreign tax or the provisional credit election. `foreign_tax_credit_potential` is a bare input ("Foreign tax credit from Form 1116") with no formula, so nothing compares.
- The repository names no other reference implementation that models Form 7204 or Form 1116. Not compared.
