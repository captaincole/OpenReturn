# Schedule 8812 — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-8812-F1 | already fixed | dependentCredit already checks the filers' own numbers (identity.ssn_is_itin, one SSN enough on a joint return) and gives a child the credit for other dependents when only the filer lacks an SSN (section 24(h)(4)(C)): a single filer with an ITIN gets $500, not $2,200, for a child with an SSN. | tests/unit/dependents.test.ts ("the filers' own numbers") |
| schedule-8812-F2 | fixed | Line 21 and Credit Limit Worksheet B line 7 add lines 8 to 15 of the Additional Medicare Tax and RRTA Tax Worksheet (rrta.ts): W-2 box 14 tier 1 tax and Medicare tax, Form 8959 line 17, and half of the Form CT-2 tier 1 taxes (two new fields of the CT-2 fact, asked only with three children or a Puerto Rico resident); 3 children, $4,000 pay, $306 tier 1 tax: line 21 is $306, not $0. Line 17 split between a W-2 and Form CT-2 is a gap. | tests/unit/federal/schedule-8812/rrta.test.ts |
| schedule-8812-F3 | already fixed | Line 2b is blank, not a gap, without Form 2555 (commit 5597d2558). | tests/unit/federal/2555/form.test.ts |
| schedule-8812-F4 | fixed | A child born and died in 2025 with no SSN counts as having one for the child tax credit (the birth certificate replaces it): $2,200, not $0. | tests/unit/dependents.test.ts |
| schedule-8812-F5 | fixed | A dependent who is not a U.S. citizen, national or resident alien, recorded as a son, daughter or adopted child who lived with the taxpayer all year, waits for a new answer (adoptedByCitizen on the dependent fact); true passes the citizen test: $500 credit for other dependents for an adopted child with an ATIN. | tests/unit/dependents.test.ts |
