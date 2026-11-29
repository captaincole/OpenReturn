/*
 * The Schedule M answers of Bornhald's two corporations (README.md): each
 * year's totals by kind of transaction and by related person, from the books,
 * in the corporation's functional currency. The engine translates Cascadia's
 * Canadian dollars at the IRS 2025 yearly average (1.398 per U.S. dollar).
 * Made up.
 *
 * The columns: filer is Bornhald (b); filerDomesticEntities is Ashcombe
 * Marine Supply Inc., her Washington corporation (c); filerForeignEntities is
 * her other foreign corporation (d); otherUsShareholders is Corlan, her
 * brother (e). No corporation controls either company, so column (f) is empty.
 * Nothing is paid to her (column (b) of lines 16 to 29): any such amount would
 * be income on her own return.
 */

import type { ForeignCorporationTransactionsFactValue } from "../../../../src/facts/index.js";

/* Cascadia Rigging Ltd., in Canadian dollars. Column (d) is the Hong Kong company. */
export const CASCADIA_TRANSACTIONS: ForeignCorporationTransactionsFactValue = {
  // Rigging for her own sailboat, and inventory her U.S. company resells.
  salesOfInventory: { filer: 4200, filerDomesticEntities: 1860000 },
  salesOfTangibleProperty: { filerDomesticEntities: 75000 },
  salesOfPropertyRights: { filerDomesticEntities: 40000 },
  platformContributionsReceived: { filerForeignEntities: 120000 },
  costSharingReceived: { filerForeignEntities: 210000 },
  servicesCompensationReceived: { filerDomesticEntities: 96000, filerForeignEntities: 54000 },
  commissionsReceived: { filerDomesticEntities: 33000 },
  // Her rent for the company's flat on her visits, and a trademark license.
  rentsAndRoyaltiesReceived: { filer: 9000, filerDomesticEntities: 64000 },
  interestReceived: { filerForeignEntities: 18000 },
  loanGuaranteeFeesReceived: { filerDomesticEntities: 6500 },
  otherAmountsReceived: [
    {
      description: "Shared warehouse cost reimbursements",
      amounts: { filerDomesticEntities: 22000, filerForeignEntities: 8400 },
    },
    { description: "Trade show booth recharges", amounts: { filerDomesticEntities: 5600 } },
  ],
  purchasesOfInventory: { filerDomesticEntities: 430000, filerForeignEntities: 515000 },
  purchasesOfTangibleProperty: { filerDomesticEntities: 58000 },
  // A patent bought from Corlan.
  purchasesOfPropertyRights: { otherUsShareholders: 120000 },
  platformContributionsPaid: { filerForeignEntities: 45000 },
  costSharingPaid: { filerForeignEntities: 160000 },
  servicesCompensationPaid: { filerDomesticEntities: 72000, otherUsShareholders: 45000 },
  commissionsPaid: { filerDomesticEntities: 27500, filerForeignEntities: 19000 },
  rentsAndRoyaltiesPaid: { filerDomesticEntities: 38000, filerForeignEntities: 61000 },
  interestPaid: { filerDomesticEntities: 3600, otherUsShareholders: 9000 },
  loanGuaranteeFeesPaid: { filerDomesticEntities: 4000 },
  otherAmountsPaid: [
    { description: "Warranty claims reimbursed", amounts: { filerDomesticEntities: 14000 } },
  ],
  accountsPayable: { filerDomesticEntities: 118000, filerForeignEntities: 16800 },
  amountsBorrowed: { filerDomesticEntities: 50000, otherUsShareholders: 200000 },
  accountsReceivable: { filer: 1500, filerDomesticEntities: 195000, filerForeignEntities: 24000 },
  amountsLoaned: { filerForeignEntities: 300000 },
};

/* Ashcombe Trading (Hong Kong) Limited, in U.S. dollars. Column (d) is Cascadia. */
export const HONG_KONG_TRANSACTIONS: ForeignCorporationTransactionsFactValue = {
  salesOfInventory: { filerDomesticEntities: 212000, filerForeignEntities: 368383 },
  platformContributionsReceived: { filerForeignEntities: 32189 },
  costSharingReceived: { filerForeignEntities: 114449 },
  servicesCompensationReceived: { filerDomesticEntities: 18000 },
  commissionsReceived: { filerForeignEntities: 13591 },
  rentsAndRoyaltiesReceived: { filerForeignEntities: 43634 },
  purchasesOfInventory: { filerDomesticEntities: 64000 },
  platformContributionsPaid: { filerForeignEntities: 85837 },
  costSharingPaid: { filerForeignEntities: 150215 },
  servicesCompensationPaid: { filerForeignEntities: 38627 },
  interestPaid: { filerForeignEntities: 12876 },
  otherAmountsPaid: [
    {
      description: "Shared warehouse cost reimbursements",
      amounts: { filerForeignEntities: 6009 },
    },
  ],
  accountsPayable: { filerForeignEntities: 17167 },
  amountsBorrowed: { filerForeignEntities: 214592 },
  accountsReceivable: { filerDomesticEntities: 21000, filerForeignEntities: 12017 },
};
