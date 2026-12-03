/*
 * A made-up couple (README.md): every name and amount is invented. The W-2s
 * are their boxes as printed. Each foreign tax payment is a stated foreign tax
 * (Form 1116 Parts I and II); the two contested taxes name the payments that
 * remitted them, so each amount is stated once.
 */

import {
  FOREIGN_TAX_CREDIT_KEYS,
  PRIOR_YEAR_KEYS,
  SPOUSE_KEYS,
  makeContestedForeignTaxKey,
  makeProvisionalCreditElectionKey,
  makeStatedForeignTaxKey,
  makeW2FactKey,
  type ContestedForeignTaxValue,
  type StatedForeignTaxValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const WEILIN_USER_ID = "weilin-synthetic";
export const WEILIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

export const WEILIN = {
  firstName: "Weilin",
  lastName: "Tamsworth",
  ssn: "400-00-7204",
  street: "4410 Linden Ave N",
  apt: "Apt 3B",
  city: "Seattle",
  state: "WA",
  zip: "98103",
};

export const ODALYS = { firstName: "Odalys", lastName: "Tamsworth", ssn: "400-00-7205" };

const address = { line1: WEILIN.street, city: WEILIN.city, state: WEILIN.state, zip: WEILIN.zip };

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: WEILIN_USER_ID,
  taxYear: WEILIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

/* Weilin's W-2: box 1 holds the wages of the three months in Munich too. */
const weilinW2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Halvard Rail Systems, Inc.",
  employerEin: "00-0007204",
  employerAddress: { line1: "1200 Fourth Ave", city: "Seattle", state: "WA", zip: "98101" },
  employee: { firstName: WEILIN.firstName, lastName: WEILIN.lastName, ssn: WEILIN.ssn, address },
  box1: 262000,
  box2: 48900,
  box3: 176100,
  box4: 10918.2,
  box5: 262000,
  // 1.45% of box 5, and 0.9% of the wages over $200,000.
  box6: 4357,
  box12: [{ code: "D", amount: 23500 }],
};

/* Odalys's W-2: box 1 holds the wages of the two months in Tokyo too. */
const odalysW2: W2FactValue = {
  owner: "spouse",
  employerName: "Cedar Loom Architects LLP",
  employerEin: "00-0007205",
  employerAddress: { line1: "88 Yesler Way", city: "Seattle", state: "WA", zip: "98104" },
  employee: { firstName: ODALYS.firstName, lastName: ODALYS.lastName, ssn: ODALYS.ssn, address },
  box1: 141000,
  box2: 21400,
  box3: 141000,
  box4: 8742,
  box5: 141000,
  box6: 2044.5,
};

const wages = { category: "general", incomeKind: "other", description: "Wages" } as const;

/* German wage tax withheld on the 2025 Munich months: not contested. */
const germanWageTax: StatedForeignTaxValue = {
  ...wages,
  payer: "Halvard Rail Systems, Inc. (Munich assignment)",
  country: "Germany",
  grossIncome: 65000,
  foreignTaxPaid: 15820,
  foreignTaxInForeignCurrency: 14000,
  datePaid: "Various",
};

/*
 * Germany's audit of the 2024 Munich assignment: two payments of the extra
 * income tax in 2025. The wages are 2024's, so line 1a takes no income for them.
 */
const germanAssessmentMarch: StatedForeignTaxValue = {
  ...wages,
  payer: "Finanzamt Muenchen (2024 assessment)",
  country: "Germany",
  grossIncome: 0,
  foreignTaxPaid: 6540,
  foreignTaxInForeignCurrency: 6000,
  datePaid: "03/14/2025",
};

const germanAssessmentSeptember: StatedForeignTaxValue = {
  ...germanAssessmentMarch,
  foreignTaxPaid: 4680,
  foreignTaxInForeignCurrency: 4000,
  datePaid: "09/15/2025",
};

/* Japanese income tax withheld on Odalys's Tokyo months: not contested. */
const japaneseWageTax: StatedForeignTaxValue = {
  ...wages,
  payer: "Cedar Loom Architects LLP (Tokyo project)",
  country: "Japan",
  grossIncome: 28000,
  foreignTaxPaid: 8100,
  foreignTaxInForeignCurrency: 1200000,
  datePaid: "Various",
};

/* Japan's reassessment of the Tokyo months: one payment, contested. */
const japaneseReassessment: StatedForeignTaxValue = {
  ...wages,
  payer: "Shiba Tax Office (2025 reassessment)",
  country: "Japan",
  grossIncome: 0,
  foreignTaxPaid: 3380,
  foreignTaxInForeignCurrency: 500000,
  datePaid: "11/20/2025",
};

export const GERMAN_CONTEST_SLUG = "germany-2024-assessment";
export const JAPAN_CONTEST_SLUG = "japan-2025-reassessment";

const GERMAN_MARCH = makeStatedForeignTaxKey("germany-assessment-march");
const GERMAN_SEPTEMBER = makeStatedForeignTaxKey("germany-assessment-september");
const JAPAN_REASSESSMENT = makeStatedForeignTaxKey("japan-reassessment");

/* Cash basis: line 1 is the year the tax was remitted, 2025. */
export const germanContest: ContestedForeignTaxValue = {
  relationBackYearEnd: "12/31/2025",
  foreignTaxKeys: [GERMAN_MARCH, GERMAN_SEPTEMBER],
  country: "GM",
  currency: "EUR",
  description:
    "Foreign initiated audit of 2024 wages for services in Munich; German individual income tax " +
    "(Einkommensteuer); objection (Einspruch) at the Munich tax office.",
  payorName: "Weilin Tamsworth",
  payorIdNumber: WEILIN.ssn,
};

export const japanContest: ContestedForeignTaxValue = {
  relationBackYearEnd: "12/31/2025",
  foreignTaxKeys: [JAPAN_REASSESSMENT],
  country: "JA",
  currency: "JPY",
  description:
    "Reassessment of the 2025 Tokyo project wages; Japanese income tax on a nonresident; request for reinvestigation at the National Tax Tribunal.",
  payorName: "Odalys Tamsworth",
  payorIdNumber: ODALYS.ssn,
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: WEILIN_USER_ID, taxYear: WEILIN_TAX_YEAR, suffix, value });

const foreignTax = (slugKey: string, value: StatedForeignTaxValue, note: string) =>
  fact("foreign", slugKey, value, note);

const contest = (slug: string, value: ContestedForeignTaxValue, note: string) =>
  fact("foreign", makeContestedForeignTaxKey(slug), value, note);

const election = (slug: string) =>
  fact(
    "foreign",
    makeProvisionalCreditElectionKey(makeContestedForeignTaxKey(slug)),
    true,
    "Verbal, 2026-11-28: claim the credit now and sign the consent (Form 7204).",
  );

export const weilinFacts: TaxFactRow[] = [
  idFact("name.first", WEILIN.firstName),
  idFact("name.last", WEILIN.lastName),
  idFact("ssn", WEILIN.ssn),
  idFact("dob", "08/21/1984"),
  idFact("address.street", WEILIN.street),
  idFact("address.apt", WEILIN.apt),
  idFact("address.city", WEILIN.city),
  idFact("address.state", WEILIN.state),
  idFact("address.zip", WEILIN.zip),
  idFact("occupation", "Rail signaling engineer"),
  idFact("phone", "206-555-0172"),
  fact("identity", SPOUSE_KEYS.firstName, ODALYS.firstName, "Stated by Weilin."),
  fact("identity", SPOUSE_KEYS.lastName, ODALYS.lastName, "Stated by Weilin."),
  fact("identity", SPOUSE_KEYS.ssn, ODALYS.ssn, "Stated by Odalys."),
  fact("identity", SPOUSE_KEYS.dob, "02/11/1986", "Stated by Odalys."),
  fact("identity", SPOUSE_KEYS.occupation, "Architect", "Stated by Odalys."),
  fact("wages", makeW2FactKey("halvard"), weilinW2, "W-2 from Halvard Rail Systems."),
  fact("wages", makeW2FactKey("cedar-loom"), odalysW2, "W-2 from Cedar Loom Architects."),
  foreignTax(
    makeStatedForeignTaxKey("germany-wage-tax"),
    germanWageTax,
    "Verbal, 2026-11-28: German wage tax statement (Lohnsteuerbescheinigung) for 2025.",
  ),
  foreignTax(
    GERMAN_MARCH,
    germanAssessmentMarch,
    "Verbal, 2026-11-28: bank transfer to the Munich tax office, 03/14/2025.",
  ),
  foreignTax(
    GERMAN_SEPTEMBER,
    germanAssessmentSeptember,
    "Verbal, 2026-11-28: bank transfer to the Munich tax office, 09/15/2025.",
  ),
  foreignTax(
    makeStatedForeignTaxKey("japan-wage-tax"),
    japaneseWageTax,
    "Verbal, 2026-11-28: Japanese withholding slip for the Tokyo project.",
  ),
  foreignTax(
    JAPAN_REASSESSMENT,
    japaneseReassessment,
    "Verbal, 2026-11-28: payment receipt from the Shiba tax office, 11/20/2025.",
  ),
  contest(
    GERMAN_CONTEST_SLUG,
    germanContest,
    "Verbal, 2026-11-28: the 2024 assessment notice and the objection letter.",
  ),
  election(GERMAN_CONTEST_SLUG),
  contest(
    JAPAN_CONTEST_SLUG,
    japanContest,
    "Verbal, 2026-11-28: the reassessment notice and the request for reinvestigation.",
  ),
  election(JAPAN_CONTEST_SLUG),
  fact("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral, 0, "Verbal, 2026-11-28: none."),
  fact("other", PRIOR_YEAR_KEYS.foreignLossAccounts, false, "Verbal, 2026-11-28: none."),
  fact(
    "foreign",
    FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable,
    false,
    "Verbal, 2026-11-28: all of the foreign tax is creditable (the common case).",
  ),
];
