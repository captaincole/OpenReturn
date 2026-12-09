# mahan — 2025 Public Federal Return Disclosure (Matthew Mahan & Silviawedad Scandar)

Source: California Secretary of State 2026 gubernatorial candidate public federal tax return disclosure (tax year 2025, 55 pages, prepared by Wheeler Accountants LLP). All sensitive PII (SSNs, EINs, street addresses, dependent names, childcare provider identities, and household employee identity) is replaced with placeholders. The public disclosure contains the federal return only, so California Form 540 is not checked.

A married couple filing jointly with two children under 13 and $493,350 in combined W-2 wages ($225,912 non-Social-Security government wages + $267,438 private wages, $525,255 Medicare wages). They also report $9,097 of interest, $1,160 of ordinary dividends ($739 qualified, $108 section 199A REIT dividends, $42 foreign tax), $4,400 of regional transit board meeting stipends on Schedule C / Schedule SE, a final passive partnership Schedule K-1 (NMCS LLC, -$198 current loss + -$142 prior passive loss allowed on complete disposition = -$340), a California household employee on Schedule H ($6,008 wages, 1.8% experience rate on $6,541 CA taxable wages, 1.2% CA FUTA credit reduction -> $1,116), Form 2441 dependent care ($6,130 paid across two providers -> $1,200 credit), Schedule A itemizing ($65,292, including the 2025 $40,000 SALT cap phased down to $37,793 at $507,356 AGI), Form 8959 ($2,514 tax, $1,128 withheld), Form 8960 ($355 NIIT with $174 deduction recovery and $739 allocable state tax), and Form 8995-A + Schedule C ($22 REIT QBI deduction; $1,038 QBI loss carryforward). The entire $4,754 overpayment is applied to 2026 estimated tax.

The answer key is every filed numeric line across all 16 attached forms. All checked lines match the filed return to the dollar.

## Inputs

| Input | Kind | File |
| --- | --- | --- |
| W-2, City of San Jose (box 1 $225,912, box 3 $0, box 5 $255,862, box 17 $18,599) | document, made from the return (`generate-docs.ts`) | `docs/01-city-of-san-jose-w2.pdf` |
| W-2, Cristo Rey San Jose High School (box 1 $267,438, box 3 $176,100, box 5 $269,393, CA SDI $3,490, box 17 $19,185) | document, made from the return (`generate-docs.ts`) | `docs/02-cristo-rey-high-school-w2.pdf` |
| Form 1099-INT, Goldman Sachs Bank USA (box 1 $8,767) | document, made from the return (`generate-docs.ts`) | `docs/03-goldman-sachs-1099-int.pdf` |
| Form 1099-INT, US Bank NA (box 1 $328) | document, made from the return (`generate-docs.ts`) | `docs/04-us-bank-1099-int.pdf` |
| Form 1099-INT, Charles Schwab (box 1 $2) | document, made from the return (`generate-docs.ts`) | `docs/05-charles-schwab-1099-int.pdf` |
| Form 1099-DIV, Charles Schwab (box 1a $1,160, box 1b $739, box 5 $108, box 7 $42) | document, made from the return (`generate-docs.ts`) | `docs/06-charles-schwab-1099-div.pdf` |
| Schedule K-1 (Form 1065), NMCS LLC (final K-1, box 1 -$198, §199A QBI -$198) | document, made from the return (`generate-docs.ts`) | `docs/07-nmcs-llc-k1-1065.pdf` |
| Form 1098, Silicon Valley Home Loans (box 1 $24,400, box 2 $500,000, box 3 01/01/2020) | document, made from the return (`generate-docs.ts`) | `docs/08-home-mortgage-1098.pdf` |
| Care provider statement, San Jose Preschool ($5,150) | document, made from the return (`generate-docs.ts`) | `docs/09-san-jose-preschool-care.pdf` |
| Care provider statement, Valley Youth Art Program ($980) | document, made from the return (`generate-docs.ts`) | `docs/10-valley-youth-art-care.pdf` |
| Schedule C regional transit board stipends ($4,400, non-QBI), Schedule H household employment, Schedule A real estate tax ($38,617) & cash charity ($3,099), Form 8960 adjustments ($174 / $739), estimated payments ($16,000) | answers | `facts.ts` |
| Filing status, itemize choice, overpayment applied to 2026 | decisions | `decisions.ts` |

## Where the facts go past the filed return

- The public disclosure does not attach the underlying W-2s, Forms 1099, Form 1098, or Schedule K-1; the amounts are taken directly from the return's statements (Statements 1, 9, 11, 12, 14, 19, 20, 21, 23, 24) and Partner Basis Worksheet ($6,563 beginning basis).
- Schedule C reports $4,400 of ex-officio regional transit board meeting stipends (Statement 12) which the filed return excludes from Form 8995-A (`qualifiedBusiness: false`, IRC § 199A(d)(1)(B) / § 3401(c)).
- NMCS LLC's $142 prior passive loss is not included on Schedule C (Form 8995-A) line 2 ($840 prior QBI loss carryforward only), so `carriedPassiveQualifiedBusinessLoss: 0`.
