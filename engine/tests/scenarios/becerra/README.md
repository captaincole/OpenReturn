# becerra — 2025 Public Federal Return Disclosure (Xavier Becerra & Carolyn Reyes)

Source: California Secretary of State 2026 gubernatorial candidate public federal tax return disclosure (tax year 2025, 36 pages, prepared by Tax Specialty Plus). All sensitive PII (SSNs, EINs, street addresses, rental property street addresses, and employer/institution names) is replaced with placeholders. The public disclosure contains the federal return only, so California Form 540 is not checked.

A married couple filing jointly, both age 65 or older ($34,700 standard deduction), with two W-2s ($184,417 wages, $271,060 Medicare wages, box 12 code H $41 elective deferral deduction on Schedule 1 line 24f and box 12 code K $116 excess golden parachute tax on Schedule 2 line 17k), $23,866 interest, $7,518 ordinary dividends ($2,181 qualified, $26,047 capital gain distributions including $1,052 unrecaptured section 1250 gain), $77,723 pension ($74,988 taxable, $3,579 withheld), a $2,035,000 personal residence sale at a nondeductible loss (Form 8949 Part II Box F, code L +$260,477 -> $0 gain/loss), $29,854 nonqualified deferred compensation on Schedule 1 line 8t, two Schedule C / Schedule SE SSTB businesses ($152,107 and $15,384 net profit -> $6,248 combined SE tax), and **four separate Schedule E Part I rental properties** ($25,778, $63,925, $806, and $8,773 net -> $99,282 combined across two Schedule E copies and two Form 8995-A copies, producing a $6,959 QBI deduction). With $1,582 Additional Medicare Tax ($468 withheld), $5,955 NIIT, and $100,800 in estimated payments, the balance due is $7,110.

The answer key is every filed numeric line across all 13 attached forms (including Schedule 1-A, where the enhanced senior deduction phases out to $0 at $610,298 AGI). All checked lines match the filed return to the dollar.

## Inputs

| Input | Kind | File |
| --- | --- | --- |
| W-2, Public Sector Employer (box 1 $19,043, box 2 $4,521, box 12 H $41 & K $116) | document, made from the return (`generate-docs.ts`) | `docs/01-public-sector-employer-w2.pdf` |
| W-2, Medical Group Employer (box 1 $165,374, box 2 $30,000, box 3 $176,100, box 5 $252,017) | document, made from the return (`generate-docs.ts`) | `docs/02-medical-group-employer-w2.pdf` |
| Form 1099-INT, Sierra Savings Bank (box 1 $23,866) | document, made from the return (`generate-docs.ts`) | `docs/03-sierra-savings-1099-int.pdf` |
| Form 1099-DIV, Capitol Brokerage (box 1a $7,518, box 1b $2,181, box 2a $26,047, box 2b $1,052) | document, made from the return (`generate-docs.ts`) | `docs/04-capitol-brokerage-1099-div.pdf` |
| Form 1099-R, Public Employees Retirement System (box 1 $77,723, box 2a $74,988, box 4 $3,579, code 7) | document, made from the return (`generate-docs.ts`) | `docs/05-public-retirement-1099-r.pdf` |
| Form 1099-S, Capitol Title & Escrow (closing 06/01/2025, gross proceeds $2,035,000) | document, made from the return (`generate-docs.ts`) | `docs/06-capitol-escrow-1099-s.pdf` |
| Two Schedule C businesses, four Schedule E rental properties (with UBIA), Schedule 1 line 8t ($29,854), 4 quarterly estimated tax payments ($100,800) | answers | `facts.ts` |
| Filing status, standard deduction, Form 8949 Box F | decisions | `decisions.ts` |

## Where the facts go past the filed return

- The public disclosure does not attach the underlying W-2s, Forms 1099, or Form 1099-S. The two W-2s are reconstructed to match every reported return total (Form 1040 line 1a $184,417, line 25a $34,521, both Schedules SE line 8a $19,043 and $176,100, Form 8959 line 1 $271,060 and line 19 $4,398, Schedule 1 line 24f $41, and Schedule 2 line 17k $116).
- Both Schedule C businesses (Director Services, code 621399, and Legal Advisor, code 541990) are specified service trades or businesses (IRC § 199A(d)(2)(A)) above the MFJ QBI phase-out range, so only the four qualified rental properties appear on Form 8995-A across two copies.
