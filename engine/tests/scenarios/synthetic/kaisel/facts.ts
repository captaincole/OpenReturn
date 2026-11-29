/*
 * A made-up taxpayer (README.md): every name and amount is invented. No input
 * documents beyond the W-2's boxes: the redeterminations, the earlier returns
 * and the contested taxes are what the taxpayer states.
 */

import {
  FOREIGN_TAX_CREDIT_KEYS,
  makeContestedForeignTaxKey,
  makeForeignTaxOriginalReturnKey,
  makeForeignTaxRedeterminationKey,
  makeW2FactKey,
  scheduleCCopyId,
  type ContestedForeignTaxValue,
  type ForeignTaxOriginalReturnValue,
  type ForeignTaxRedeterminationValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const KAISEL_USER_ID = "kaisel-integration";
export const KAISEL_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-28T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: KAISEL_USER_ID,
  taxYear: KAISEL_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const KAISEL = {
  firstName: "Kaisel",
  lastName: "Tarrowmere",
  ssn: "400-00-1116",
  street: "2208 Alder Crest Lane",
  city: "Seattle",
  state: "WA",
  zip: "98117",
};

const address = { line1: KAISEL.street, city: KAISEL.city, state: KAISEL.state, zip: KAISEL.zip };

// The W-2 from Cascadia Ledger Systems (made up): back in Seattle for all of 2025.
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Cascadia Ledger Systems Inc",
  employerEin: "00-0011160",
  employerAddress: { line1: "900 Westlake Avenue N", city: "Seattle", state: "WA", zip: "98109" },
  employee: { firstName: KAISEL.firstName, lastName: KAISEL.lastName, ssn: KAISEL.ssn, address },
  box1: 182000,
  box2: 31500,
  box3: 176100,
  box4: 10918.2,
  box5: 182000,
  box6: 2639,
};

const SELF = `${KAISEL.firstName} ${KAISEL.lastName}`;
const THAMESGATE = { payorName: "Thamesgate Advisory LLP", payorId: "98-0001116", country: "UK" };
const GERMANY = { payorName: SELF, payorId: "KT-GM-WAGES", country: "GM" };
const JAPAN = { payorName: SELF, payorId: "KT-JA-FEES", country: "JA" };

const general = (value: Omit<ForeignTaxRedeterminationValue, "category">) => ({
  category: "general" as const,
  ...value,
});

/* The general category: German wages, a UK partnership, Japanese consulting fees (2023–2024). */
const generalRows: Record<string, ForeignTaxRedeterminationValue> = {
  "germany-2024-assessment": general({
    change: "increase",
    relationBackYearEnd: "12/31/2024",
    ...GERMANY,
    date: "06/16/2025",
    foreignTaxYearEnd: "12/31/2024",
    payorIncomeSubjectToTax: 118400,
    amountInLocalCurrency: 3150,
    originalExchangeRate: "0.9243",
    taxReportedOnOriginalReturn: 27860,
  }),
  "thamesgate-2024-assessment": general({
    change: "increase",
    relationBackYearEnd: "12/31/2024",
    ...THAMESGATE,
    date: "09/30/2025",
    foreignTaxYearEnd: "04/05/2024",
    payorIncomeSubjectToTax: 42000,
    amountInLocalCurrency: 880,
    payorFunctionalCurrency: "local",
    originalExchangeRate: "0.7827",
    taxReportedOnOriginalReturn: 6210,
  }),
  "japan-2024-contest": general({
    change: "increase",
    relationBackYearEnd: "12/31/2024",
    ...JAPAN,
    date: "08/14/2025",
    foreignTaxYearEnd: "12/31/2024",
    payorIncomeSubjectToTax: 6800000,
    amountInLocalCurrency: 270000,
    originalExchangeRate: "151.4",
    taxReportedOnOriginalReturn: 3950,
    contestedTaxReferenceId: "KT7204JA0001",
  }),
  "germany-2023-assessment": general({
    change: "increase",
    relationBackYearEnd: "12/31/2023",
    ...GERMANY,
    date: "03/20/2025",
    foreignTaxYearEnd: "12/31/2023",
    payorIncomeSubjectToTax: 109000,
    amountInLocalCurrency: 1640,
    originalExchangeRate: "0.9248",
    taxReportedOnOriginalReturn: 24920,
  }),
  "thamesgate-2023-assessment": general({
    change: "increase",
    relationBackYearEnd: "12/31/2023",
    ...THAMESGATE,
    date: "01/31/2025",
    foreignTaxYearEnd: "04/05/2023",
    payorIncomeSubjectToTax: 39500,
    amountInLocalCurrency: 410,
    payorFunctionalCurrency: "local",
    originalExchangeRate: "0.8040",
    taxReportedOnOriginalReturn: 5480,
  }),
  "thamesgate-2024-refund": general({
    change: "decrease",
    relationBackYearEnd: "12/31/2024",
    ...THAMESGATE,
    date: "11/12/2025",
    foreignTaxYearEnd: "04/05/2024",
    payorIncomeSubjectToTax: 42000,
    amountInLocalCurrency: 300,
    payorFunctionalCurrency: "local",
    originalExchangeRate: "0.7827",
    taxReportedOnOriginalReturn: 6210,
  }),
  // The 2023 solidarity surcharge accrued and still unpaid on 12/31/2025: a deemed refund.
  "germany-2023-unpaid": general({
    change: "decrease",
    relationBackYearEnd: "12/31/2023",
    ...GERMANY,
    foreignTaxYearEnd: "12/31/2023",
    payorIncomeSubjectToTax: 109000,
    amountInLocalCurrency: 520,
    originalExchangeRate: "0.9248",
    taxReportedOnOriginalReturn: 24920,
    twoYearRule: true,
  }),
};

/*
 * Income re-sourced by treaty (box f, line i Germany): U.S. dividends Germany
 * taxed while Kaisel lived there in 2024, treated as foreign by the treaty.
 * The German tax office lowered that tax in 2025 and refunded the difference.
 */
const treatyRefund: ForeignTaxRedeterminationValue = {
  change: "decrease",
  category: "treaty_resourced",
  categoryCountry: "GM",
  relationBackYearEnd: "12/31/2024",
  payorName: SELF,
  payorId: "KT-GM-DIVIDENDS",
  country: "GM",
  date: "07/08/2025",
  foreignTaxYearEnd: "12/31/2024",
  payorIncomeSubjectToTax: 14200,
  amountInLocalCurrency: 640,
  originalExchangeRate: "0.9243",
  taxReportedOnOriginalReturn: 2310,
};

const originalReturns: Array<[string, string, ForeignTaxOriginalReturnValue]> = [
  [
    "general",
    "2024",
    {
      foreignTaxesOnOriginalReturn: 38020,
      creditOnOriginalReturn: 35400,
      usTaxOnOriginalReturn: 41250,
    },
  ],
  [
    "general",
    "2023",
    {
      foreignTaxesOnOriginalReturn: 30400,
      creditOnOriginalReturn: 30400,
      usTaxOnOriginalReturn: 36780,
    },
  ],
  [
    scheduleCCopyId("treaty_resourced", "GM"),
    "2024",
    {
      foreignTaxesOnOriginalReturn: 2310,
      creditOnOriginalReturn: 2310,
      usTaxOnOriginalReturn: 41250,
    },
  ],
];

const contests: Record<string, ContestedForeignTaxValue> = {
  "japan-2024": {
    category: "general",
    relationBackYearEnd: "12/31/2024",
    payorName: SELF,
    referenceId: "KT7204JA0001",
    country: "JA",
    provisionalCredit: 1750,
    resolved: true,
    dateResolved: "08/14/2025",
    additionalTaxPaid: 1783,
  },
  "thamesgate-2024": {
    category: "general",
    relationBackYearEnd: "12/31/2024",
    payorName: THAMESGATE.payorName,
    referenceId: "TA7204UK0007",
    country: "UK",
    provisionalCredit: 940,
    resolved: true,
    dateResolved: "11/12/2025",
    taxRefunded: 383,
  },
  "germany-2023": {
    category: "general",
    relationBackYearEnd: "12/31/2023",
    payorName: SELF,
    referenceId: "KT7204GM0002",
    country: "GM",
    provisionalCredit: 2150,
    resolved: false,
  },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: KAISEL_USER_ID, taxYear: KAISEL_TAX_YEAR, suffix, value });

const STATED = "Stated by Kaisel, from the 2023 and 2024 returns and the foreign notices.";

export const kaiselFacts: TaxFactRow[] = [
  idFact("name.first", KAISEL.firstName),
  idFact("name.last", KAISEL.lastName),
  idFact("ssn", KAISEL.ssn),
  idFact("dob", "07/09/1986"),
  idFact("address.street", KAISEL.street),
  idFact("address.city", KAISEL.city),
  idFact("address.state", KAISEL.state),
  idFact("address.zip", KAISEL.zip),
  idFact("occupation", "Software architect"),
  idFact("phone", "206-555-0116"),
  fact("wages", makeW2FactKey("cascadia-ledger"), w2, "W-2 from Cascadia Ledger Systems."),
  fact(
    "foreign",
    FOREIGN_TAX_CREDIT_KEYS.claimAccrued,
    true,
    "Stated by Kaisel: the 2023 return chose to credit foreign taxes when they accrue.",
  ),
  ...Object.entries(generalRows).map(([slug, value]) =>
    fact("foreign", makeForeignTaxRedeterminationKey(slug), value, STATED),
  ),
  fact(
    "foreign",
    makeForeignTaxRedeterminationKey("germany-2024-treaty-refund"),
    treatyRefund,
    STATED,
  ),
  ...originalReturns.map(([copyId, year, value]) =>
    fact("foreign", makeForeignTaxOriginalReturnKey(copyId, year), value, STATED),
  ),
  ...Object.entries(contests).map(([slug, value]) =>
    fact("foreign", makeContestedForeignTaxKey(slug), value, STATED),
  ),
];
