/* Values for householdLayouts.test.ts: an ordinary household, and one that fills every box. The W-2s are in w2Values.ts. */

import type { EscrowPayment, MortgageInterestValue } from "../../scenarios/documents/form1098.js";
import type { PrintedInterest } from "../../scenarios/documents/form1099Int.js";
import type { Distribution, PrintedDistribution } from "../../scenarios/documents/form1099R.js";
import type { DocumentParties } from "../../scenarios/documents/layout.js";

export const PARTIES: DocumentParties = {
  issuer: {
    street: "4100 Quarry Bend Road",
    cityStateZip: "Austin, TX 78799",
    phone: "512-555-0142",
  },
  recipient: {
    name: "Dana R Hollowell",
    tin: "400-00-8801",
    street: "118 Birchrow Lane",
    cityStateZip: "Austin, TX 78799",
  },
  accountNumber: "7731-004417",
};

export const LONG_PARTIES: DocumentParties = {
  issuer: {
    street: "One Commerce Exchange Plaza, North Tower, 41st Floor, Mail Stop 41-207",
    cityStateZip: "Rancho Santa Margarita, CA 92688-4417",
    phone: "949-555-0177",
  },
  recipient: {
    name: "Maximiliana Theodora Vandersloot-Featherstonehaugh III",
    tin: "400-00-8802",
    street: "28841 Avenida de las Estrellas del Norte, Apt 1207-B",
    cityStateZip: "Rancho Santa Margarita, CA 92688-4417",
  },
  accountNumber: "0000-4417-8821-99301-RSM-00012",
};

/* ===== 1099-INT ===== */

export const INTEREST: PrintedInterest = {
  payerName: "First Prairie Bank, N.A.",
  payerTin: "00-0008820",
  box1: 1688.41,
  box4: 0,
};

export const INTEREST_ACCOUNTS: PrintedInterest = {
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

export const INTEREST_FULL: PrintedInterest = {
  payerName:
    "The Farmers, Merchants and Mechanics Cooperative Savings Bank and Trust Company of Northern Minnehaha County",
  payerTin: "00-0008898",
  box1: 1284417.93,
  box2: 12410.5,
  box3: 88210.66,
  box4: 308260.3,
  box5: 1204,
  box6: 88.12,
  box7: "UNITED KINGDOM",
  box8: 441200.4,
  box9: 12000,
  box10: 451.09,
  box11: 9120.55,
  box12: 2210.4,
  box13: 1100,
  box15: "CA",
  box16: "00-0008898-441",
  box17: 18220.1,
  corrected: true,
};

/* Thirty accounts take two pages, and the boxes a third. */
export const INTEREST_FULL_ACCOUNTS: PrintedInterest = {
  ...INTEREST_FULL,
  accounts: Array.from({ length: 30 }, (_, index) => ({
    accountNumber: `0044-${1000 + index}-88210${index}`,
    description: "Premier Relationship Money Market Investment Account",
    ...(index === 0
      ? { box1: 1255410.68, box2: 12410.5, box3: 88210.66, box4: 308260.3, box8: 441200.4 }
      : { box1: 1000.25 }),
  })),
};

/* ===== 1099-R ===== */

export const DISTRIBUTION: PrintedDistribution = {
  payerName: "Oakhaven Trust Company",
  payerTin: "00-0008830",
  box1: 24000,
  box2a: 24000,
  box2b: { taxableAmountNotDetermined: true },
  box4: 2400,
  box7: "7",
  box7IraSepSimple: true,
};

/* An IRA payment, a rollover from a plan and a Roth payment, in one envelope. */
export const DISTRIBUTIONS: PrintedDistribution = {
  ...DISTRIBUTION,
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

const FULL_DISTRIBUTION: Distribution = {
  planName: "Consolidated Pacific Coast Building Trades Defined Benefit Pension Plan No. 2",
  box1: 1204417.93,
  box2a: 1188210.4,
  box2b: { taxableAmountNotDetermined: true, totalDistribution: true },
  box3: 12000.5,
  box4: 301204.48,
  box5: 16207.53,
  box6: 88120.11,
  box7: "4G",
  box7IraSepSimple: true,
  box8: 1402.6,
  box8Percent: 40,
  box9a: 33.33,
  box9b: 41200.75,
  box10: 5120,
  box11: 2014,
  box12: true,
  box13: "11/28/2025",
  box14: 98204.1,
  box15: "CA/800-1234-5",
  box16: 1188210.4,
  box17: 1204.5,
  box18: "RANCHO CITY",
  box19: 11200.2,
};

/* Nine full distributions take three pages of a custodian's statement. */
export const DISTRIBUTION_FULL: PrintedDistribution = {
  payerName:
    "Transcontinental Mutual Fiduciary Retirement Services and Trust Company, N.A., Custodian",
  payerTin: "00-0008897",
  ...FULL_DISTRIBUTION,
  corrected: true,
  more: Array.from({ length: 8 }, (_, index) => ({
    ...FULL_DISTRIBUTION,
    box7: "1278BJPQ"[index],
  })),
};

/* ===== 1098 ===== */

export const MORTGAGE: MortgageInterestValue = {
  lenderName: "Bluestem Home Lending LLC",
  lenderTin: "00-0008840",
  box1: 32118.44,
  box2: 548210.09,
  box3: "06/14/2021",
  box7SameAddress: true,
  box10Other: "Real estate taxes paid $11,482.60",
};

export const MORTGAGE_ESCROW: MortgageInterestValue = {
  lenderName: "Bluestem Home Lending LLC",
  lenderTin: "00-0008840",
  box1: 32118.44,
  box2: 548210.09,
  box3: "06/14/2021",
  box8PropertyAddress: "118 Birchrow Lane, Austin, TX 78799",
  box9: 1,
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
        { date: "08/04/2025", kind: "insurance", paidTo: "Stonegate Mutual", amount: 2904.18 },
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
};

const COLLECTOR = "County of Santa Esperanza Treasurer and Tax Collector, Secured Roll";
const monthlyInsurance = Array.from({ length: 12 }, (_, index): EscrowPayment => ({
  date: `${String(index + 1).padStart(2, "0")}/05/2025`,
  kind: "mortgage insurance",
  paidTo: "Consolidated Residential Mortgage Guaranty Insurance Company",
  amount: 412.77,
}));

export const MORTGAGE_FULL: MortgageInterestValue = {
  lenderName:
    "Intermountain and Pacific Residential Mortgage Servicing Corporation, a Division of Meridian Harbor Bancorp",
  lenderTin: "00-0008896",
  box1: 214880.17,
  box2: 3448210.09,
  box3: "11/30/2017",
  box4: 1204.1,
  box5: 4953.24,
  box6: 38200,
  box7SameAddress: true,
  box8PropertyAddress:
    "28841 Avenida de las Estrellas del Norte, Apt 1207-B, Rancho Santa Margarita, CA 92688-4417 (Parcel 0482-117-29-0000)",
  box9: 2,
  box10Other: "Property tax $43,521.01; hazard insurance $9,820.40; interest on escrow $118.22",
  box11: "04/01/2025",
  corrected: true,
  account: {
    propertyTax: 43521.01,
    escrow: {
      beginning: 18210.4,
      deposits: 60000,
      payments: [
        ...monthlyInsurance,
        { date: "02/06/2025", kind: "property tax", paidTo: COLLECTOR, amount: 21402.11 },
        {
          date: "09/30/2025",
          kind: "insurance",
          paidTo: "Golden Poppy Fair Plan Association",
          amount: 9820.4,
        },
        { date: "12/04/2025", kind: "property tax", paidTo: COLLECTOR, amount: 22118.9 },
      ],
      ending: 19915.75,
    },
    principal: { beginning: 3448210.09, paid: 61204.55, ending: 3387005.54 },
  },
};
