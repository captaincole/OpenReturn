# Form 7204 — open questions

Each place where the form and its instructions do not settle a rule. The engine applies the default named. "Dollars" says whether the choice can change an amount. Form 7204 computes no tax, so no choice here changes a dollar amount on the return. Decision 7204-1 (one form for each tax) is in `DECISIONS.md`.

## 1. Line 1 for an accrual-basis taxpayer

- Text: "For taxpayers claiming credits on the accrual basis, enter on line 1 the U.S. tax year to which the contested foreign income tax relates" (`irs-7204-inst-2025::sec::line-1::b01`). Form 7204 files "together with an original or amended return, for the tax year to which the contested foreign income tax relates" (`how-to-file::b01`).
- The Form 1116 instructions say "typically an amended return" (`irs-1116-inst-2025::sec::foreign-tax-redeterminations::b08`). The regulation says "a taxpayer must file an amended return for the taxable year to which the contested tax relates" (`cfr-26-2025::sec::s1.905-1::d-4-i-p2`). The Form 7204 instructions also allow an original return.
- Default: the engine prepares the original 2025 return. A tax on its Form 1116 relates to 2025 (accrual) or was remitted in 2025 (cash), so line 1 is 12/31/2025. A contested tax that relates to an earlier year belongs on that year's amended return, which the engine does not prepare.
- Dollars: no.

## 2. The reason box

- Text: "Check the box to indicate whether the taxpayer claimed the foreign tax credit on the accrual basis or on the cash basis" (`irs-7204-inst-2025::sec::specific-instructions::b01`).
- Default: the box follows Form 1116 Part II: box (k) "Accrued" (the fact `foreign_tax_credit.claim_accrued`) checks the accrual box; box (j) "Paid" checks the cash box. One answer fills both forms.
- Dollars: no.

## 3. Line 6b, the payor

- Text: "the payor is the taxpayer or a qualified business unit (QBU) or controlled foreign corporation (CFC) of the taxpayer ... that remits the contested foreign income tax" (`line-6b::b01`).
- Default: none. The payor's name and number are stated answers of the contested tax fact. For tax an individual paid, Cade records the individual's name and SSN. The engine does not fill them from the header.
- Dollars: no.

## 4. Line 6d, the country code

- Text: "the code of the country or U.S. territory ... using the two-letter codes provided at IRS.gov/CountryCodes" (`line-6d::b01`).
- The engine has no table of the IRS codes, and Form 1116 line i holds the country's name. Default: the code is a stated answer of the contested tax fact (two capital letters, else the fact is listed as missing). The engine checks that the named stated foreign taxes have one country, but not that the code matches the name.
- Dollars: no.

## 5. Line 6e, the amount and the dates

- Text: "the amount of contested foreign income tax remitted, in local currency, and the date(s) of the remittance(s)" (`line-6e::b01`), dates as mm/dd/yyyy (`irs-7204-face-2025::sec::face-page-1::b06`).
- Default: each remittance is a stated foreign tax that Form 1116 reads, and the contested tax names them. The first box prints the total with the currency code ("EUR 10,000.00"); the continuation row prints "Remitted" and each date, with each amount when there is more than one. Cents print. The currency code is a stated answer: the stated foreign tax holds an amount in foreign currency, not its currency.
- A remittance whose date is not mm/dd/yyyy (Form 1116 column (l) allows "Various") makes the dates row a gap: each payment needs its own stated foreign tax.
- A later payment of tax on income already on line 1a states grossIncome 0, so Form 1116 counts the income once (facts/kinds/contestedForeignTax.ts).
- Dollars: no.

## 6. Line 6a, two rows

- Text: the description "should include the nature of the contest ..., the type of foreign tax at issue ..., and the venue" (`line-6a::b01`).
- Default: the text fills two rows of 100 characters. A longer description makes both rows a gap: the engine writes no continuation statement.
- Dollars: no.

## 7. The annual notice in later years

- Text: "Taxpayers that make the provisional credit election must, for each subsequent tax year up to and including the tax year in which the contest is resolved, file annually Schedule C (Form 1116)" (`how-to-file::b01`); item 2 of the form is the agreement to do so (`irs-7204-face-2025::sec::face-page-1::b03`).
- This is not a 2025 line: the notice goes on Schedule C (Form 1116) Part V of 2026 and later returns (`irs-1116-schc-inst-2025::sec::purpose-of-schedule::b03`). The engine records nothing for it. Line 6c's reference ID must stay the same on those returns (`line-6c::b02`).
- Dollars: no.

## 8. Signatures and attachments

- Text: both spouses sign on a joint return; an agent attaches Form 2848, a fiduciary Form 56 (`line-6e::b01`, `b02`).
- These are not fields. The engine prints no signature and attaches nothing.
- Dollars: no.

## Confidence

| Field group                  | Confidence                                                      |
| ---------------------------- | --------------------------------------------------------------- |
| Header: names, SSNs, address | stated rule (`specific-instructions::b01`)                      |
| Reason boxes                 | own reading (item 2)                                            |
| Line 1                       | stated rule, 2025 original return only (item 1)                 |
| Line 6a                      | stated answer; layout own reading (item 6)                      |
| Line 6b                      | stated answer (item 3)                                          |
| Line 6c                      | stated rule (`line-6c::b01`), no published example with numbers |
| Line 6d                      | stated answer (item 4)                                          |
| Line 6e                      | stated rule; layout own reading (item 5)                        |

## Blind fill

- A blind preparer filled 12 cases from the blank form and the instructions only (2026-11-28). All lines match the engine except the street line of the two cases with a unit: the blind fill wrote "900 Pike St, Unit 12", the engine "900 Pike St Unit 12".
- The face asks for "Number, street, and room or suite no." with no format. The engine joins the street and the unit with a space, as the other forms do (`state/ca/3504`, `federal/8886`). No dollars change.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75bc, 2026-11-28): it does not model Form 7204, a contested foreign tax or the provisional credit election. `foreign_tax_credit_potential` is a bare input ("Foreign tax credit from Form 1116") with no formula, so nothing compares.
- The repository names no other reference implementation that models Form 7204 or Form 1116. Not compared.

## Proposals for a discussion

- **A contested tax with no election.** Form 1116's instructions say "you can't claim a credit for a contested foreign income tax liability ... until the contest is resolved" (`irs-1116-inst-2025::sec::foreign-tax-redeterminations::b05`, `b06`). Today a stated foreign tax is always on Form 1116. When a contested tax's election is false, Form 1116 still claims its stated foreign taxes. Proposal: Form 1116's sources leave out the stated foreign taxes that a contested tax with election false names (`federal/1116/sources.ts`). That changes another form, so it waits for a discussion. Cade should not record a contested payment as a stated foreign tax until then.
- **The IRS country codes.** A committed table of the codes at IRS.gov/CountryCodes would let line 6d and line 6c come from Form 1116's country name, with no second answer. Form 1116 Schedule C Part V, Form 8938 and others ask for the same codes.
- **A currency on the stated foreign tax.** The stated foreign tax holds its amount in foreign currency but not the currency. A currency code there would fill line 6e's unit and let the engine check the dollar amount against its rate tables.
