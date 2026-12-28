/* The values of issuerLayouts.test.ts, but for the W-2, which is in w2Values.ts. */

import type { PrintedInterest } from "../../scenarios/documents/bankInterestLetter.js";
import type { PrintedDistribution } from "../../scenarios/documents/custodianStatement.js";
import type { MortgageStatementData } from "../../scenarios/documents/mortgageServicerLetter.js";

export const PARTIES = {
  payerStreet: "2200 Prairie Avenue",
  payerCityStateZip: "Austin, TX 78799",
  payerPhone: "512-555-0142",
  recipientName: "Dana R Hollowell",
  recipientTin: "400-00-8801",
  recipientStreet: "118 Birchrow Lane",
  recipientCityStateZip: "Sacramento, CA 95899",
  accountNumber: "7731-004417",
};

export const INTEREST: PrintedInterest = {
  payerName: "First Prairie Bank, N.A.",
  payerTin: "00-0008820",
  box1: 2912.77,
  box2: 118.4,
  accounts: [
    { accountNumber: "****4471", description: "Prairie High Yield Savings", box1: 1688.41 },
    {
      accountNumber: "****9920",
      description: "12-Month Certificate of Deposit",
      box1: 1212.04,
      box2: 118.4,
    },
    { accountNumber: "****0318", description: "Everyday Checking", box1: 12.32 },
  ],
};

/* An IRA payment, a rollover from a plan and a Roth payment, in one envelope. */
export const DISTRIBUTIONS: PrintedDistribution = {
  payerName: "Oakhaven Trust Company",
  payerTin: "00-0008830",
  box1: 24000,
  box2a: 24000,
  box2b: { taxableAmountNotDetermined: true },
  box4: 2400,
  box7: "7",
  box7IraSepSimple: true,
  more: [
    {
      planName: "Redfern Mills 401(k) Plan",
      box1: 50000,
      box2a: 0,
      box7: "G",
      box7IraSepSimple: false,
      box13: "03/14/2025",
    },
    {
      box1: 6100,
      box2b: { taxableAmountNotDetermined: true, totalDistribution: true },
      box7: "T",
      box7IraSepSimple: false,
      box14: 0,
      box15: "CA/800-1234-5",
      box16: 6100,
    },
  ],
};

export const MORTGAGE = {
  lenderName: "Bluestem Home Lending LLC",
  lenderTin: "00-0008840",
  lenderStreet: "2200 Prairie Avenue",
  lenderCityStateZip: "Austin, TX 78799",
  lenderPhone: "512-555-0142",
  borrowerName: "Dana R Hollowell",
  borrowerTin: "400-00-8801",
  borrowerStreet: "118 Birchrow Lane",
  borrowerCityStateZip: "Sacramento, CA 95899",
  accountNumber: "7731-004417",
  box1: 32118.44,
  box2: 548210.09,
  box3: "06/14/2021",
  box8PropertyAddress: "118 Birchrow Lane, Sacramento, CA 95899",
  account: {
    propertyTax: 11482.6,
    escrow: {
      beginning: 4210.33,
      deposits: 14400,
      payments: [
        {
          date: "01/22/2025",
          kind: "property tax",
          paidTo: "Juniper County Tax Office",
          amount: 5710.2,
        },
        { date: "08/04/2025", kind: "insurance", paidTo: "Fennwarren Mutual", amount: 2904.18 },
        {
          date: "12/18/2025",
          kind: "property tax",
          paidTo: "Juniper County Tax Office",
          amount: 5772.4,
        },
      ],
      ending: 4223.55,
    },
    principal: { beginning: 548210.09, paid: 11902.4, ending: 536307.69 },
  },
} satisfies MortgageStatementData;
