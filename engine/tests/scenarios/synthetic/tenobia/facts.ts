/*
 * A made-up married couple (README.md): every name and amount is invented. No
 * input documents: the W-2 facts are the boxes as the form would print them,
 * and the business and the life insurance answers are Tenobia's own, from the
 * firm's books, its policies and its consent files.
 */

import {
  SPOUSE_KEYS,
  makeBusinessFactKey,
  makeEmployerOwnedLifeInsuranceFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type EmployerOwnedLifeInsuranceFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const TENOBIA_USER_ID = "tenobia-integration";
export const TENOBIA_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: TENOBIA_USER_ID,
  taxYear: TENOBIA_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const TENOBIA = {
  taxpayer: { firstName: "Tenobia", lastName: "Quillmarsh", ssn: "400-00-8925" },
  spouse: { firstName: "Corvin", lastName: "Quillmarsh", ssn: "400-00-8926" },
  street: "4410 Saddle Creek Road",
  city: "Amarillo",
  state: "TX",
  zip: "79109",
};

const address = {
  line1: TENOBIA.street,
  city: TENOBIA.city,
  state: TENOBIA.state,
  zip: TENOBIA.zip,
};

/* Tenobia's civil engineering firm: services only, no inventory, 14 employees at year end. */
const engineeringFirm: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Civil engineering services",
  code: "541330",
  name: "Quillmarsh Civil Engineering",
  ein: "00-0008925",
  address: { street: "1200 South Polk Street", city: "Amarillo", state: "TX", zip: "79101" },
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 980000,
  expenses: {
    insurance: 18000,
    rentOtherProperty: 72000,
    supplies: 30000,
    utilities: 12000,
    wages: 700000,
  },
  specifiedService: false,
  w2WagesPaid: 700000,
  qualifiedPropertyUbia: 0,
};

/* Corvin's W-2 from the county (made up): a surveyor on salary. */
const corvinW2: W2FactValue = {
  owner: "spouse",
  employerName: "Potter County Road Department",
  employerEin: "00-0008926",
  employerAddress: {
    line1: "900 South Fillmore Street",
    city: "Amarillo",
    state: "TX",
    zip: "79101",
  },
  employee: {
    firstName: TENOBIA.spouse.firstName,
    lastName: TENOBIA.spouse.lastName,
    ssn: TENOBIA.spouse.ssn,
    address,
  },
  box1: 68000,
  box2: 5400,
  box3: 68000,
  box4: 4216,
  box5: 68000,
  box6: 986,
};

/*
 * The firm's key-person policies, all issued after August 17, 2006: 4 of its 14
 * employees are insured, $2,750,000 of insurance in all. One engineer signed the
 * consent 14 months before her policy was issued, so that consent is not valid
 * (irs-8925-form-2025::sec::line-4a::b01).
 */
const firmInsurance: EmployerOwnedLifeInsuranceFactValue = {
  owner: "taxpayer",
  typeOfBusiness: "Civil engineering services",
  employeesAtYearEnd: 14,
  employeesInsured: 4,
  insuranceInForce: 2750000,
  employeesWithoutValidConsent: 1,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: TENOBIA_USER_ID, taxYear: TENOBIA_TAX_YEAR, suffix, value });

const VERBAL = "Verbal, 2026-11-28";

export const tenobiaFacts: TaxFactRow[] = [
  idFact("name.first", TENOBIA.taxpayer.firstName),
  idFact("name.last", TENOBIA.taxpayer.lastName),
  idFact("ssn", TENOBIA.taxpayer.ssn),
  idFact("dob", "04/17/1976"),
  idFact("address.street", TENOBIA.street),
  idFact("address.city", TENOBIA.city),
  idFact("address.state", TENOBIA.state),
  idFact("address.zip", TENOBIA.zip),
  idFact("occupation", "Civil engineer"),
  idFact("phone", "806-555-0125"),
  fact("identity", SPOUSE_KEYS.firstName, TENOBIA.spouse.firstName, "Stated by Tenobia."),
  fact("identity", SPOUSE_KEYS.lastName, TENOBIA.spouse.lastName, "Stated by Tenobia."),
  fact("identity", SPOUSE_KEYS.occupation, "Land surveyor", "Stated by Corvin."),
  fact("identity", SPOUSE_KEYS.ssn, TENOBIA.spouse.ssn, "Corvin's W-2, box a."),
  fact("identity", SPOUSE_KEYS.dob, "10/02/1974", "Stated by Corvin."),
  fact(
    "self_employment",
    makeBusinessFactKey("quillmarsh-civil-engineering"),
    engineeringFirm,
    `${VERBAL}: the firm's books.`,
  ),
  fact("wages", makeW2FactKey("potter-county"), corvinW2, "W-2 from Potter County."),
  fact(
    "other",
    makeEmployerOwnedLifeInsuranceFactKey("taxpayer"),
    firmInsurance,
    `${VERBAL}: the firm's payroll at December 31, the policies and the signed consents.`,
  ),
];
