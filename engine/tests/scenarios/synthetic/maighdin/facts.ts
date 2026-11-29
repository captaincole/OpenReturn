/*
 * A made-up partner (README.md): every name and amount is invented. The three
 * Forms 8986 are made documents (generate-docs.ts renders them from the
 * objects below); the W-2 has no PDF. The year facts are her answers: the
 * totals of each earlier return, the partner-level amounts that changed, and
 * the corrected tax from her preparer's statements.
 */

import {
  makeForm8986FactKey,
  makePartnerAdjustmentYearFactKey,
  makeW2FactKey,
  type Form8986FactValue,
  type PartnerAdjustmentYearFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { identityFact } from "../../../helpers/fixtureBuilders.js";

export const MAIGHDIN_USER_ID = "maighdin-integration";
export const MAIGHDIN_TAX_YEAR = 2025;

const CREATED_AT = "2026-11-29T00:00:00Z";

const fact = (category: string, key: string, value: unknown, sourceNote: string): TaxFactRow => ({
  id: `f-${key}`,
  userId: MAIGHDIN_USER_ID,
  taxYear: MAIGHDIN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote,
  createdAt: CREATED_AT,
});

export const MAIGHDIN = {
  firstName: "Maighdin",
  lastName: "Torvale",
  ssn: "400-00-8979",
  street: "2280 Sagebrush Ridge Lane",
  city: "Reno",
  state: "NV",
  zip: "89523",
};

const address = {
  line1: MAIGHDIN.street,
  city: MAIGHDIN.city,
  state: MAIGHDIN.state,
  zip: MAIGHDIN.zip,
};

// W-2 from Truckee Basin Water Authority (made up).
const w2: W2FactValue = {
  owner: "taxpayer",
  employerName: "Truckee Basin Water Authority",
  employerEin: "00-0008979",
  employerAddress: { line1: "900 Riverbend Avenue", city: "Reno", state: "NV", zip: "89501" },
  employee: {
    firstName: MAIGHDIN.firstName,
    lastName: MAIGHDIN.lastName,
    ssn: MAIGHDIN.ssn,
    address,
  },
  box1: 195000,
  box2: 47000,
  box3: 176100,
  box4: 10918.2,
  box5: 195000,
  box6: 2827.5,
};

const share = (percent: number) => ({
  profit: { asReported: percent, change: 0, corrected: percent },
  loss: { asReported: percent, change: 0, corrected: percent },
  capital: { asReported: percent, change: 0, corrected: percent },
});

/*
 * Form 8986 from Ridgecrest Mining Partners LP after a BBA audit of 2021
 * (Part I box 1), with a tracking number. Line 6b is part of line 6a, so it
 * prints with a zero amount.
 */
export const ridgecrest: Form8986FactValue = {
  trackingNumber: "RM-2021-00311",
  auditControlNumber: "ACN-52-10877",
  submitter: "audited_partnership",
  returnType: "1065",
  partnershipName: "Ridgecrest Mining Partners LP",
  partnershipAddress: "45 Comstock Way, Elko, NV 89801",
  partnershipTin: "00-0008990",
  reviewYearEnded: "2021-12-31",
  adjustmentYearEnded: "2025-12-31",
  extendedDueDate: "2026-09-15",
  dateFurnished: "2025-05-14",
  partnerShare: share(4),
  adjustments: [
    { lineNumber: "1", lineTitle: "Ordinary business income (loss)", netAdjustment: 22000 },
    { lineNumber: "5", lineTitle: "Interest income", netAdjustment: 1200 },
    { lineNumber: "6a", lineTitle: "Ordinary dividends", netAdjustment: 900 },
    { lineNumber: "6b", lineTitle: "Qualified dividends", netAdjustment: 700 },
    { lineNumber: "9a", lineTitle: "Net long-term capital gain (loss)", netAdjustment: -8000 },
    { lineNumber: "12", lineTitle: "Section 179 deduction", netAdjustment: -2000 },
    { lineNumber: "13", lineTitle: "Other deductions", code: "W", netAdjustment: -1500 },
    { lineNumber: "15", lineTitle: "Credits", code: "M", netAdjustment: -900 },
    { lineNumber: "15", lineTitle: "Credits", code: "P", netAdjustment: -200 },
  ],
};

/*
 * Form 8986 from Tamarack Holdings LP, a pass-through partner (Part I box 2)
 * of Highmesa Royalty Partners LP, audited for its year ended June 30, 2022.
 * The adjustments relate to Tamarack's year ended December 31, 2022 (Part
 * III item C). No tracking or audit control number is printed, so Schedule A
 * shows Tamarack's TIN.
 */
export const highmesa: Form8986FactValue = {
  submitter: "pass_through_of_audited",
  returnType: "1065",
  partnershipName: "Highmesa Royalty Partners LP",
  partnershipAddress: "310 Basin Street, Ely, NV 89301",
  partnershipTin: "00-0008991",
  reviewYearEnded: "2022-06-30",
  adjustmentYearEnded: "2024-06-30",
  // A June year: the Form 1065 is due September 15, 2024, six months later with an extension.
  extendedDueDate: "2025-03-15",
  dateFurnished: "2025-03-03",
  passThroughPartner: {
    name: "Tamarack Holdings LP",
    address: "77 Lakeview Court, Carson City, NV 89703",
    tin: "00-0008992",
    taxYearEnded: "2022-12-31",
  },
  partnerShare: share(3),
  adjustments: [
    { lineNumber: "7", lineTitle: "Royalties", netAdjustment: 2400 },
    { lineNumber: "11", lineTitle: "Other income (loss)", code: "ZZ", netAdjustment: 600 },
    { lineNumber: "12", lineTitle: "Section 179 deduction", netAdjustment: -1000 },
    { lineNumber: "15", lineTitle: "Credits", code: "M", netAdjustment: -300 },
  ],
};

/* Form 8986 from Silverpine Lodging Fund LLC after a BBA audit of 2023; only the audit control number. */
export const silverpine: Form8986FactValue = {
  auditControlNumber: "ACN-77-40125",
  submitter: "audited_partnership",
  returnType: "1065",
  partnershipName: "Silverpine Lodging Fund LLC",
  partnershipAddress: "1500 Alpine Drive, Stateline, NV 89449",
  partnershipTin: "00-0008993",
  reviewYearEnded: "2023-12-31",
  adjustmentYearEnded: "2025-12-31",
  extendedDueDate: "2026-09-15",
  dateFurnished: "2025-08-21",
  partnerShare: share(1.5),
  adjustments: [
    { lineNumber: "2", lineTitle: "Net rental real estate income (loss)", netAdjustment: 5500 },
    { lineNumber: "3", lineTitle: "Other net rental income (loss)", netAdjustment: -1000 },
    { lineNumber: "12", lineTitle: "Section 179 deduction", netAdjustment: -500 },
    { lineNumber: "13", lineTitle: "Other deductions", code: "W", netAdjustment: -800 },
    { lineNumber: "15", lineTitle: "Credits", code: "M", netAdjustment: -400 },
    { lineNumber: "15", lineTitle: "Credits", code: "P", netAdjustment: -150 },
  ],
};

const audit = (line: "income" | "deductions" | "credits", description: string, amount: number) => ({
  source: "bba_audit" as const,
  line,
  description,
  amount,
});

const CARRYOVER = "Capital loss carryover from 2021";
const QBI = "Qualified business income deduction (Form 8995)";
const GBC = "General business credit carryforward (Form 3800)";

/* 2021, the first affected year of the Ridgecrest audit: the $8,000 loss is limited to $3,000. */
const year2021: PartnerAdjustmentYearFactValue = {
  taxYear: 2021,
  totalIncome: 205000,
  totalDeductions: 20000,
  totalCredits: 1200,
  totalIncomeTax: 38827,
  attributeAdjustments: [
    audit("income", "Capital loss limit, section 1211(b): $3,000 allowed in 2021", 5000),
    audit("credits", "Foreign tax credit (Form 1116)", 150),
  ],
  bbaAudit: { incomeTax: 47904 },
};

/* 2022, the first affected year of the Highmesa statement. */
const year2022: PartnerAdjustmentYearFactValue = {
  taxYear: 2022,
  totalIncome: 198000,
  totalDeductions: 22000,
  totalCredits: 0,
  totalIncomeTax: 36552,
  attributeAdjustments: [
    audit("income", CARRYOVER, -3000),
    audit("deductions", QBI, 600),
    audit("credits", GBC, 300),
  ],
  bbaAudit: { incomeTax: 36680 },
};

/* 2023, the first affected year of the Silverpine audit, and the last $2,000 of the capital loss. */
const year2023: PartnerAdjustmentYearFactValue = {
  taxYear: 2023,
  totalIncome: 215000,
  totalDeductions: 21000,
  totalCredits: 800,
  totalIncomeTax: 40112,
  attributeAdjustments: [
    audit("income", CARRYOVER, -2000),
    audit("deductions", QBI, 1100),
    audit("credits", GBC, 200),
  ],
  bbaAudit: { incomeTax: 41776 },
};

/* 2024, an intervening year: carryovers changed by the earlier years. */
const year2024: PartnerAdjustmentYearFactValue = {
  taxYear: 2024,
  totalIncome: 225000,
  totalDeductions: 22000,
  totalCredits: 600,
  totalIncomeTax: 42047,
  attributeAdjustments: [
    audit("income", "Passive activity loss carryover reduced (Form 8582)", 1500),
    audit("deductions", QBI, 300),
    audit("deductions", "Investment interest expense (Form 4952)", 200),
    audit("credits", GBC, -250),
  ],
  bbaAudit: { incomeTax: 42967 },
};

const idFact = (suffix: string, value: string) =>
  identityFact({ userId: MAIGHDIN_USER_ID, taxYear: MAIGHDIN_TAX_YEAR, suffix, value });

const yearFact = (value: PartnerAdjustmentYearFactValue) =>
  fact(
    "k1",
    makePartnerAdjustmentYearFactKey(value.taxYear),
    value,
    `Stated by Maighdin: her ${value.taxYear} return as filed, and her preparer's statement of the corrected tax.`,
  );

const statementFact = (slug: string, value: Form8986FactValue, file: string) =>
  fact(
    "k1",
    makeForm8986FactKey(slug),
    value,
    `Form 8986 from ${value.passThroughPartner?.name ?? value.partnershipName} (docs/${file}).`,
  );

export const MAIGHDIN_DOCUMENTS = [
  { slug: "ridgecrest-mining-2021", form: ridgecrest, file: "01-form-8986-ridgecrest-mining.pdf" },
  { slug: "highmesa-royalty-2022", form: highmesa, file: "02-form-8986-highmesa-royalty.pdf" },
  {
    slug: "silverpine-lodging-2023",
    form: silverpine,
    file: "03-form-8986-silverpine-lodging.pdf",
  },
];

export const maighdinFacts: TaxFactRow[] = [
  idFact("name.first", MAIGHDIN.firstName),
  idFact("name.last", MAIGHDIN.lastName),
  idFact("ssn", MAIGHDIN.ssn),
  idFact("dob", "03/22/1981"),
  idFact("address.street", MAIGHDIN.street),
  idFact("address.city", MAIGHDIN.city),
  idFact("address.state", MAIGHDIN.state),
  idFact("address.zip", MAIGHDIN.zip),
  idFact("occupation", "Hydrologist"),
  idFact("phone", "775-555-0143"),
  fact("wages", makeW2FactKey("truckee-basin"), w2, "W-2 from Truckee Basin Water Authority."),
  ...MAIGHDIN_DOCUMENTS.map(({ slug, form, file }) => statementFact(slug, form, file)),
  yearFact(year2021),
  yearFact(year2022),
  yearFact(year2023),
  yearFact(year2024),
];
