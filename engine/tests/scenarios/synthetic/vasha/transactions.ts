/*
 * The two reportable transactions the made-up taxpayer discloses (README.md).
 * Every name, number and amount is invented. Each is her own answers: no
 * document holds them.
 */

import type { ReportableTransactionFactValue } from "../../../../src/facts/index.js";

const ANNUITY_DESCRIPTION = [
  "In March 2025 I contributed $1,250,000 of cash to Harrowgate Holdings LP for a limited partner interest.",
  "The partnership paid a single premium for a private placement variable annuity issued to Harrowgate Policy Trust, a Bermuda trust, and the trust holds the annuity for my benefit.",
  "The annuity's investment account holds a managed portfolio that I may direct, and its earnings are expected to be excluded from my income until distributions begin in 2037.",
  "The advisor expects about $412,300 of federal tax deferred or excluded over twelve years.",
  "My engagement letter bars me from sharing the advisor's structure with anyone but my own counsel, and I paid a fee of more than $50,000.",
].join(" ");

/* Statement 1 of 2: entered in 2025, so this is the initial year of its disclosure. */
export const ANNUITY_WRAPPER: ReportableTransactionFactValue = {
  name: "Harrowgate Private Placement Annuity Wrapper",
  initialYear: 2025,
  registrationNumber: "MA250012345",
  types: ["confidential", "transaction_of_interest"],
  publishedGuidance: "Notice 2009-55",
  similarTransactions: 1,
  initialYearFiler: true,
  protectiveDisclosure: false,
  entities: [
    {
      type: "partnership",
      name: "Harrowgate Holdings LP",
      ein: "88-0001234",
      k1Received: true,
      k1ReceivedDate: "2026-03-14",
    },
    {
      type: "trust",
      foreign: true,
      name: "Harrowgate Policy Trust",
      ein: "98-0004321",
      k1Received: false,
    },
  ],
  feeRecipients: [
    {
      name: "Ostrander Wealth Structuring LLC",
      identifyingNumber: "88-0005678",
      feesPaid: 62500.4,
      address: { line1: "900 Sierra Crest Blvd Ste 410", city: "Reno", state: "NV", zip: "89501" },
    },
    {
      name: "Pellam & Voss LLP",
      identifyingNumber: "88-0009012",
      feesPaid: 18749.6,
      address: { line1: "75 Market St Fl 12", city: "San Francisco", state: "CA", zip: "94105" },
    },
  ],
  taxBenefits: ["exclusions_from_gross_income", "deferral", "other"],
  otherTaxBenefit: "Character of later distributions",
  totalTaxBenefits: 412300,
  benefitYears: 12,
  totalInvestment: 1250000,
  description: ANNUITY_DESCRIPTION,
  parties: [
    {
      foreign: true,
      name: "Harrowgate Policy Trust",
      identifyingNumber: "98-0004321",
      address: "14 Front Street, Hamilton HM 11, Bermuda",
      description:
        "Holder of the annuity policy for my benefit. A trust organized and existing under the laws of Bermuda; its trustee is Kestrel Fiduciary Ltd, a Bermuda company.",
    },
    {
      related: true,
      name: "Ilan Merrowind",
      identifyingNumber: "400-00-8887",
      address: "2210 Juniper Hollow Rd, Carson City, NV 89703",
      description:
        "My brother, related under section 267(b)(4). He serves as protector of Harrowgate Policy Trust and may replace its trustee. He paid no fee and holds no interest in the partnership.",
    },
  ],
};

/* Statement 2 of 2: entered in 2023 and disclosed before; this year's form is protective. */
export const FEE_REFUND_PROGRAM: ReportableTransactionFactValue = {
  name: "Cindervale Fee-Refund Equipment Leasing Program",
  initialYear: 2023,
  types: ["contractual_protection"],
  similarTransactions: 2,
  initialYearFiler: false,
  protectiveDisclosure: true,
  feeRecipients: [
    {
      name: "Cindervale Advisory Group Inc",
      feesPaid: 9800,
      address: { line1: "41 Lakeview Plaza", city: "Henderson", state: "NV", zip: "89052" },
    },
  ],
  taxBenefits: ["deferral"],
  totalTaxBenefits: 36000,
  benefitYears: 3,
  totalInvestment: 150000,
  description:
    "Two equipment leasing programs entered in 2023 under one engagement. The advisor refunds its fee if the deferral is not sustained.",
};
