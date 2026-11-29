/*
 * Ribeira Azulejaria Lda, a made-up Portuguese tile maker, as Tallanvor
 * states it (README.md): the Form 5471 fact and its Schedule O answers.
 * Euro amounts are the books; the U.S. dollar amounts of Schedules C and F
 * are his adviser's translation (federal/5471 decision 5471-1). Made up.
 */

import type {
  ForeignCorporationFactValue,
  ForeignCorporationScheduleOValue,
} from "../../../../src/facts/index.js";

export const TALLANVOR = {
  firstName: "Tallanvor",
  lastName: "Brenwick",
  ssn: "400-00-6046",
  // Short enough for Section B column (b), which holds 34 characters.
  street: "318 Palm Cove Dr",
  city: "Tampa",
  state: "FL",
  zip: "33606",
};

const TALLANVOR_ENTRY = `${TALLANVOR.firstName} ${TALLANVOR.lastName}, ${TALLANVOR.street}, ${TALLANVOR.city}, ${TALLANVOR.state} ${TALLANVOR.zip}, ${TALLANVOR.ssn}`;

// His cousin, a U.S. citizen who holds 10% or more since 2021 and bought another 10% in 2025.
const INGTAR = {
  name: "Ingtar Valcourt",
  address: "77 Harbor View Lane, Charleston, SC 29401",
  identifyingNumber: "400-00-6047",
};

const LUSITANIA =
  "Lusitania Ceramics Investments SA, Avenida da Boavista 1200, 4100-130 Porto, Portugal";

const ORDINARY = "Ordinary shares, EUR 1 par";
const holding = (sharesBeginning: number, sharesEnd: number) => [
  { description: ORDINARY, sharesBeginning, sharesEnd },
];
const both = (functionalCurrency: number, usDollars: number) => ({ functionalCurrency, usDollars });
const balance = (beginning: number, end: number) => ({ beginning, end });

/*
 * Categories 2 and 3: he is a director, and in 2025 he crossed 10% (Category 3)
 * while his cousin, a U.S. person, bought an additional 10% (Category 2). U.S.
 * persons hold about 35%, so it is not a controlled foreign corporation.
 */
export const RIBEIRA: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["2", "3"],
  /*
   * Item C counts direct, indirect and constructive stock
   * (irs-5471-inst-2025::sec::item-c-percentage-of-voting-stock-owned::b01):
   * 140,000 direct + 8,000 through Brenwick Holdings Inc. = 148,000 of 1,100,000.
   */
  votingStockPercentage: 13.45,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Ribeira Azulejaria Lda",
  address: "Rua de Sao Joao 41, 4050-552 Porto, Portugal",
  referenceId: "RIBEIRA2019",
  country: "Portugal",
  incorporationDate: "2019-03-04",
  principalPlaceOfBusiness: "Portugal",
  businessActivityCode: "327110",
  businessActivity: "Ceramic tile manufacturing",
  functionalCurrency: "EUR",
  booksCustodian: "Ribeira Azulejaria Lda, accounts office, Rua de Sao Joao 41, Porto, Portugal",
  stockClasses: [{ description: ORDINARY, sharesBeginning: 1000000, sharesEnd: 1100000 }],
  usShareholders: [
    { nameAddressAndId: TALLANVOR_ENTRY, holdings: holding(50000, 140000) },
    {
      nameAddressAndId: `${INGTAR.name}, ${INGTAR.address}, ${INGTAR.identifyingNumber}`,
      holdings: holding(110000, 240000),
    },
  ],
  directShareholders: [
    { nameAddressAndId: LUSITANIA, holdings: holding(700000, 572000) },
    {
      nameAddressAndId: `${INGTAR.name}, ${INGTAR.address}, ${INGTAR.identifyingNumber}`,
      holdings: holding(110000, 240000),
    },
    { nameAddressAndId: TALLANVOR_ENTRY, holdings: holding(50000, 140000) },
  ],
  incomeStatement: {
    grossReceipts: both(2400000, 2596800),
    costOfGoodsSold: both(1550000, 1677100),
    interest: both(4000, 4328),
    compensation: both(420000, 454440),
    depreciation: both(95000, 102790),
    otherDeductions: both(120000, 129840),
    incomeTaxCurrent: both(44000, 47608),
  },
  balanceSheet: {
    cash: balance(310000, 365200),
    tradeReceivables: balance(420000, 455000),
    inventories: balance(380000, 402500),
    depreciableAssets: balance(900000, 1440000),
    accumulatedDepreciation: balance(310000, 412790),
    land: balance(150000, 150000),
    accountsPayable: balance(260000, 281400),
    otherLiabilities: balance(140000, 120000),
    commonStock: balance(1000000, 1100000),
    paidInCapital: balance(150000, 554000),
    retainedEarnings: balance(300000, 344510),
  },
  otherInformation: {
    ownsForeignPartnershipInterest: false,
    ownsTrustInterest: false,
    ownsDisregardedEntitiesOrBranches: false,
    hasQbuWithOtherCurrency: false,
    baseErosionPaymentOrBenefit: false,
    section267ADisallowed: false,
    costSharingArrangement: false,
    triangularReorganizationStock: false,
    section367dIntangibles: false,
    expatriatedForeignSubsidiary: false,
    reportableTransaction: false,
    section901mDisqualifiedTax: false,
    section909Taxes: false,
    line14Yes: false,
    section163jDisallowed: false,
    section163jCarryforward: false,
    extraordinaryReduction: false,
    safeHavenLoanWithinRange: false,
    safeHavenLoanOutsideRange: false,
    topUpTaxPaid: false,
    section304Transaction: false,
  },
};

/*
 * Schedule O. Part I: the two U.S. persons who crossed a 10% step in 2025.
 * Part II: his 2025 purchases, his company's purchase (owned constructively),
 * the gift to his daughter, the May reorganization and an earlier one.
 */
export const RIBEIRA_SCHEDULE_O: ForeignCorporationScheduleOValue = {
  officerReports: [
    { shareholder: "filer", originalAcquisitionDate: "2025-03-14" },
    {
      shareholder: INGTAR,
      originalAcquisitionDate: "2021-08-09",
      additionalAcquisitionDate: "2025-10-01",
    },
  ],
  shareholdersFiling: [
    {
      shareholder: "filer",
      latestReturnForm: "1040",
      latestReturnFiledOn: "2025-04-08",
      latestReturnEFiled: true,
      // His Form 5471 as a director when his cousin first crossed 10% in 2021.
      lastSection6046ReturnOn: "2022-04-12",
    },
  ],
  officersAndDirectors: [
    { person: "filer", director: true },
    { person: INGTAR, officer: true },
    {
      person: {
        name: "Siuan Harrow",
        address: "12 Elm Street, Boston, MA 02108",
        identifyingNumber: "400-00-6048",
      },
      officer: true,
      director: true,
    },
  ],
  acquisitions: [
    {
      shareholder: "filer",
      stockClass: "Ordinary",
      date: "2025-03-14",
      method: "purchase",
      shares: { direct: 60000 },
      amountPaid: 84000,
      currency: "EUR",
      acquiredFrom: "Joaquim Ferreira, Rua das Flores 15, 4050-262 Porto, Portugal",
    },
    {
      shareholder: "filer",
      stockClass: "Ordinary",
      date: "2025-09-22",
      method: "purchase",
      shares: { direct: 40000 },
      amountPaid: 61500,
      acquiredFrom: "Marta Sousa, Avenida da Liberdade 210, 1250-147 Lisboa, Portugal",
    },
    {
      // Brenwick Holdings Inc., his wholly owned U.S. corporation: section 958(b) ownership.
      shareholder: "filer",
      stockClass: "Ordinary",
      date: "2025-11-03",
      method: "purchase",
      shares: { constructive: 8000 },
      amountPaid: 12400,
      acquiredFrom: LUSITANIA,
    },
  ],
  dispositions: [
    {
      shareholder: "filer",
      stockClass: "Ordinary",
      date: "2025-12-15",
      method: "gift",
      shares: { direct: 10000 },
      amountReceived: 0,
      disposedTo: "Elaida Brenwick, 318 Palm Cove Dr, Tampa, FL 33606",
    },
  ],
  transfers: [
    {
      transferor: "Douro Clay Holdings SGPS SA, Rua do Almada 88, 4050-036 Porto, Portugal",
      date: "2025-05-15",
      assetsDescription: "Kiln plant and equipment, Vila Nova de Gaia",
      fairMarketValue: 450000,
      currency: "EUR",
      consideration: "90,000 ordinary shares of Ribeira Azulejaria Lda",
    },
    {
      transferor: `${INGTAR.name}, ${INGTAR.address}`,
      transferorIdentifyingNumber: INGTAR.identifyingNumber,
      date: "2025-05-15",
      assetsDescription: "Cash",
      fairMarketValue: 14000,
      adjustedBasis: 14000,
      consideration: "10,000 ordinary shares of Ribeira Azulejaria Lda",
    },
  ],
  // May 2025 is in Section E; 2020 is more than 4 years back.
  reorganizationDates: ["2025-05-15", "2023-02-01", "2020-07-01"],
};
