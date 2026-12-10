# porter — 2025 Public Federal Return Disclosure (Katherine Porter)

Source: California Secretary of State 2026 gubernatorial candidate public federal tax return disclosure (tax year 2025, 16 pages, prepared with Intuit TurboTax). All sensitive PII (SSNs, EINs, street addresses, and dependent names) is replaced with placeholders. The public disclosure contains the federal return only, so California Form 540 is not checked.

A Head of Household filer with two dependents, two W-2s totaling $297,168 in wages ($320,719 Medicare wages, $192,998 Social Security wages triggering $1,047 of excess Social Security tax withheld on Schedule 3 line 11), $215 of interest, and a $3,543 author Schedule C with a $699 SEP deduction. She itemizes on Schedule A ($46,925: $28,094 state income tax withheld + $7,074 real estate tax + $245 personal property tax = $35,413 under the 2025 $40,000 SALT cap, plus $11,512 mortgage interest), owes $1,115 Additional Medicare Tax (Form 8959, with $934 withheld) and $7 NIIT (Form 8960), files Form 8995-A ($2,796 QBI, $0 deduction with $0 W-2 wages and $0 UBIA above the HOH threshold), and receives a $4,950 federal refund.

The answer key is every filed numeric line across all 10 attached forms. All 111 checked lines match the filed return to the dollar.

## Inputs

| Input | Kind | File |
| --- | --- | --- |
| W-2, University Employer (box 1 $280,000, box 2 $57,000, box 3 $176,100, box 5 $303,551, box 17 $26,500) | document, made from the return (`generate-docs.ts`) | `docs/01-university-employer-w2.pdf` |
| W-2, Second Employer (box 1 $17,168, box 2 $3,634, box 3 $16,898, box 5 $17,168, box 17 $1,594) | document, made from the return (`generate-docs.ts`) | `docs/02-second-employer-w2.pdf` |
| Form 1099-INT, Pacific Savings Bank (box 1 $215) | document, made from the return (`generate-docs.ts`) | `docs/03-pacific-savings-1099-int.pdf` |
| Form 1098, Coastal Home Mortgage (box 1 $11,512, box 2 $300,000, box 3 01/15/2019) | document, made from the return (`generate-docs.ts`) | `docs/04-coastal-home-1098.pdf` |
| Dependents (2 children, placeholder names/SSNs), Schedule C author ($3,543), SEP deduction ($699) | answers | `facts.ts` |
| Real estate tax ($7,074), personal property tax ($245), Form 8960 line 9b ($20) | answers | `facts.ts` |
| Filing status, itemize choice, refund election | decisions | `decisions.ts` |

## Where the facts go past the filed return

- The public disclosure does not attach the underlying W-2s, Form 1099-INT, or Form 1098. The two W-2s are reconstructed to sum exactly to every reported return total (Form 1040 line 1a $297,168, line 25a $60,634, Schedule SE line 8a $192,998, Schedule 3 line 11 $1,047 excess Social Security tax, Form 8959 line 1 $320,719 and line 19 $5,584, and Schedule A line 5a $28,094).
- Form 1098 box 2 ($300,000) and box 3 (01/15/2019) are placeholder values below the $750,000 acquisition-indebtedness limit so the full $11,512 mortgage interest flows to Schedule A line 8a.

## Compared with real examples

- `documents/formW2.ts` adapts `marcus/generate-docs.ts` and follows the official 2025 IRS Form W-2 Copy B grid (`irs.gov/pub/irs-pdf/fw2.pdf`): boxes `a`–`f`, `1`–`14` (with four box 12 code/amount slots and box 13 checkboxes), and `15`–`20`.
- `documents/form1098.ts` follows the official continuous-use IRS Form 1098 Copy B (`irs.gov/pub/irs-pdf/f1098.pdf`, Rev. January 2022): left-column lender/borrower/TIN/account cells and right-column boxes `1`–`10` (interest, principal, origination date, refund, MIP, points, same-address checkbox, property address, other).
