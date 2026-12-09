/*
 * A made-up single filer in Texas (README.md): every name and amount is
 * invented. No input documents: the facts are the boxes as the documents would
 * print them (a W-2 and one Form 1098), and the answers she states. She bought
 * her home from its owner with seller financing, so her Schedule A shows line
 * 8b with the seller's name, SSN and address, and a loan from her uncle went
 * partly to a car, so the line 8 box is checked.
 */

import { MORTGAGE_KEYS, makeW2FactKey, type W2FactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const FALENDRE_USER_ID = "falendre-synthetic";
export const FALENDRE_TAX_YEAR = 2025;

const CREATED_AT = "2026-12-01T00:00:00Z";

export const FALENDRE = {
  firstName: "Falendre",
  lastName: "Corvanne",
  ssn: "400-00-8402",
  street: "2209 Live Oak Ridge",
  city: "Dripping Springs",
  state: "TX",
  zip: "78620",
};

const address = {
  line1: FALENDRE.street,
  city: FALENDRE.city,
  state: FALENDRE.state,
  zip: FALENDRE.zip,
};

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: FALENDRE_USER_ID,
  taxYear: FALENDRE_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: FALENDRE_USER_ID, taxYear: FALENDRE_TAX_YEAR, suffix, value });

// Her W-2 from a made-up Austin engineering firm. Texas has no income tax: no boxes 15–17.
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Balcones Structural Partners LLC",
  employerEin: "00-0008402",
  employerAddress: { line1: "901 Congress Avenue", city: "Austin", state: "TX", zip: "78701" },
  employee: {
    firstName: FALENDRE.firstName,
    lastName: FALENDRE.lastName,
    ssn: FALENDRE.ssn,
    address,
  },
  box1: 168000,
  box2: 27500,
  box3: 168000,
  box4: 10416,
  box5: 168000,
  box6: 2436,
};

/* Line 8b: the seller who financed the purchase sent no Form 1098 (line-8b::b02). */
const SELLER = {
  name: "Oren Thackeray",
  ssn: "400-00-5512",
  address: "88 Pecan Hollow Lane, Wimberley, TX 78676",
};

const mortgageFacts: TaxFactRow[] = [
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestForm1098,
    4180,
    "Form 1098 from Hill Country Federal Credit Union, box 1; no points in box 6.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.outstandingPrincipalForm1098,
    62000,
    "Form 1098 from Hill Country Federal Credit Union, box 2.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.originationDateForm1098,
    "03/15/2024",
    "Form 1098 from Hill Country Federal Credit Union, box 3.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.form1098ProceedsNotAllForHome,
    false,
    "Verbal: the credit union loan paid for the new addition, all of it.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestNotForm1098,
    15720,
    "Verbal, from her payment records: $14,350 to Oren Thackeray on the seller-financed note, plus $1,370 of interest paid to her uncle.",
  ),
  /* Pub. 936 Table 1: the uncle's loan went partly to a car, so the table applies (README). */
  fact(
    "mortgage",
    MORTGAGE_KEYS.averageBalanceGrandfathered,
    0,
    "Verbal: no loan on the home from before October 14, 1987.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.averageBalanceAcquisitionBefore2018,
    0,
    "Verbal: she bought the home in 2023; no loan from before December 16, 2017.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.averageBalanceAcquisitionAfter2017,
    282700,
    "Lender and note statements, monthly balances averaged: seller note $205,000, credit union loan $59,700, the roof part of her uncle's loan $18,000.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.averageBalanceAllMortgages,
    294200,
    "Lender and note statements, monthly balances averaged: seller note $205,000, credit union loan $59,700, her uncle's loan $29,500.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.otherProceedsNotAllForHome,
    true,
    "Verbal: of her uncle's $30,000 loan, secured by the home, $12,000 paid off her car loan.",
  ),
  fact(
    "mortgage",
    MORTGAGE_KEYS.paidToSeller,
    true,
    "Verbal: she bought the home from Oren Thackeray, who financed it.",
  ),
  fact("mortgage", MORTGAGE_KEYS.sellerName, SELLER.name, "The promissory note."),
  fact(
    "mortgage",
    MORTGAGE_KEYS.sellerIdentifyingNumber,
    SELLER.ssn,
    "Stated by the seller in a letter.",
  ),
  fact("mortgage", MORTGAGE_KEYS.sellerAddress, SELLER.address, "The promissory note."),
  fact(
    "mortgage",
    MORTGAGE_KEYS.interestOnOtherPersonsForm1098,
    false,
    "Verbal: she is the only borrower on each loan.",
  ),
];

export const falendreFacts: TaxFactRow[] = [
  idFact("name.first", FALENDRE.firstName),
  idFact("name.last", FALENDRE.lastName),
  idFact("ssn", FALENDRE.ssn),
  idFact("dob", "07/14/1983"),
  idFact("address.street", FALENDRE.street),
  idFact("address.city", FALENDRE.city),
  idFact("address.state", FALENDRE.state),
  idFact("address.zip", FALENDRE.zip),
  idFact("occupation", "Structural engineer"),
  idFact("phone", "512-555-0184"),
  fact("wages", makeW2FactKey("balcones-structural"), w2, "W-2 from Balcones Structural Partners."),
  ...mortgageFacts,
  fact("medical", "medical.expenses_total", 0, "Verbal: none worth listing."),
  fact("state_local_tax", "state_local_tax.real_estate", 7900, "Hays County tax statement."),
  fact("state_local_tax", "state_local_tax.personal_property", 0, "Verbal: none."),
  fact(
    "state_local_tax",
    "state_local_tax.general_sales_tax",
    2650,
    "IRS Sales Tax Deduction Calculator for Texas, her income and a car bought in 2025.",
  ),
  fact("charitable", "charitable.cash", 2400, "Church and food bank giving statements."),
  fact(
    "charitable",
    "charitable.noncash",
    450,
    "Thrift store receipt for clothing, valued by her.",
  ),
  fact("charitable", "charitable.carryover", 0, "Verbal: none."),
  fact(
    "state_local_tax",
    "state_local_tax.estimated_payments",
    0,
    "Verbal: no state or local estimated tax paid in 2025.",
  ),
  fact(
    "state_local_tax",
    "state_local_tax.prior_year_balance_paid",
    0,
    "Verbal: no earlier year's state or local tax paid in 2025.",
  ),
  fact(
    "charitable",
    "charitable.all_to_fifty_percent_organizations",
    true,
    "Verbal: every gift went to a public charity, church or government unit.",
  ),
  fact("health_coverage", "health_coverage.full_year_mec", true, "Verbal: employer plan all year."),
];
