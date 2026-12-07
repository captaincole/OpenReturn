/*
 * Brennock Vision Labs Limited (made up): the Irish company Sammael owns 40%
 * of, and its two cost sharing arrangements with his U.S. employer (README.md).
 * Every name and amount is invented.
 */

import type {
  CostSharingFactValue,
  ForeignCorporationFactValue,
  ForeignCorporationOtherInformation,
  ForeignCorporationShareholder,
} from "../../../../src/facts/index.js";

export const SAMMAEL = {
  firstName: "Sammael",
  lastName: "Corveth",
  ssn: "400-00-5541",
  street: "1180 Lakemont Boulevard SE",
  city: "Bellevue",
  state: "WA",
  zip: "98006",
};

const ORDINARY = "Ordinary shares, EUR 0.01 par";

const holder = (nameAddressAndId: string, shares: number): ForeignCorporationShareholder => ({
  nameAddressAndId,
  holdings: [{ description: ORDINARY, sharesBeginning: shares, sharesEnd: shares }],
});

// Schedule B, Part II: the three founders, each a direct U.S. shareholder.
const DIRECT_SHAREHOLDERS: ForeignCorporationShareholder[] = [
  holder(
    `${SAMMAEL.firstName} ${SAMMAEL.lastName}, ${SAMMAEL.street}, ${SAMMAEL.city}, ${SAMMAEL.state} ${SAMMAEL.zip}, ${SAMMAEL.ssn}`,
    400000,
  ),
  holder("Ilse Varnholt, 22 Pinecrest Lane, Redmond, WA 98052, 400-00-5472", 300000),
  holder("Tomas Ekwueme, 940 Harbor Steps Way, Seattle, WA 98101, 400-00-5473", 300000),
];

// Schedule G: every answer "No" but question 7, the cost sharing arrangements.
const OTHER_INFORMATION: ForeignCorporationOtherInformation = {
  ownsForeignPartnershipInterest: false,
  ownsTrustInterest: false,
  ownsDisregardedEntitiesOrBranches: false,
  hasQbuWithOtherCurrency: false,
  baseErosionPaymentOrBenefit: false,
  section267ADisallowed: false,
  costSharingArrangement: true,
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
};

/*
 * A 40% U.S. shareholder of a controlled foreign corporation that he does not
 * control: Category 5a, so page 1, Schedule B Part II, Schedule G and
 * Schedule I. The company is still developing its software and has a loss:
 * no subpart F income and no section 956 amount, so Schedule I states none.
 */
export const BRENNOCK: ForeignCorporationFactValue = {
  owner: "taxpayer",
  categories: ["5a"],
  votingStockPercentage: 40,
  periodBeginning: "2025-01-01",
  periodEnding: "2025-12-31",
  name: "Brennock Vision Labs Limited",
  address: "Unit 4, Lapps Quay, Cork T12 R2KX, Ireland",
  ein: "98-0175471",
  referenceId: "BRENNOCK2017",
  country: "Ireland",
  incorporationDate: "2017-03-08",
  principalPlaceOfBusiness: "Ireland",
  businessActivityCode: "541511",
  businessActivity: "Machine-vision software development",
  functionalCurrency: "EUR",
  booksCustodian: "Brennock Vision Labs Limited, finance office, Lapps Quay, Cork, Ireland",
  directShareholders: DIRECT_SHAREHOLDERS,
  otherInformation: OTHER_INFORMATION,
  shareholderIncome: {
    incomeBlocked: false,
    incomeUnblocked: false,
    hasExtraordinaryDispositionAccount: false,
  },
};

/*
 * Schedule G-1, one per arrangement. The first: the share was updated on
 * July 1 (35% before, 40% after), and Halvard contributed its existing code.
 * The second: Brennock joined an older arrangement on April 1, 2025.
 */
export const BRENNOCK_COST_SHARING: CostSharingFactValue = {
  arrangements: [
    {
      description:
        "Lumen platform CSA with Halvard Vision Systems Inc. (U.S.): shared development of the Lumen image-recognition software. Brennock holds the rights to exploit Lumen outside North America.",
      becameParticipant: false,
      inEffectBefore2009: false,
      periods: [
        { rabSharePercentage: 35, intangibleDevelopmentCosts: 1240000.4 },
        { rabSharePercentage: 40, intangibleDevelopmentCosts: 1385500.25 },
      ],
      platformContributions: true,
      platformContributionsPresentValue: 2750000,
      platformContributionsRabSharePercentage: 40,
      pricingMethods: ["income", "unspecified"],
      identifiedStockCompensation: 186400,
      unidentifiedStockCompensation: false,
    },
    {
      description:
        "Calibration firmware CSA with Halvard Vision Systems Inc. (U.S.) and Halvard Canada ULC: shared development of camera calibration firmware since 2006. Brennock joined on April 1, 2025, with the rights for Europe.",
      becameParticipant: true,
      inEffectBefore2009: true,
      periods: [{ rabSharePercentage: 20, intangibleDevelopmentCosts: 612000 }],
      platformContributions: false,
      identifiedStockCompensation: 48250,
      unidentifiedStockCompensation: true,
    },
  ],
};
