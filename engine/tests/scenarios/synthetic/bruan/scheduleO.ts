/*
 * Bruan's Schedule O answers for Halvren Optics KG (README.md): the three
 * properties he contributed on January 10, 2025, the same properties as lines
 * 2, 5 and 12 of his Schedule G (scheduleG.ts), $2,400,000 in all (his Form
 * 8865 contribution). Every amount is made up, in U.S. dollars. Each is
 * section 721(c) property under the gain deferral method, so the remedial
 * method applies and no gain is recognized.
 */

import type {
  ForeignPartnershipTransferFactValue,
  PartnershipScheduleOTransfer,
} from "../../../../src/facts/index.js";

const UNDER_GAIN_DEFERRAL = {
  transferDate: "2025-01-10",
  section704cMethod: "remedial",
  section721cProperty: true,
  usedPredominantlyAbroad: false,
} as const;

const transfers: PartnershipScheduleOTransfer[] = [
  {
    ...UNDER_GAIN_DEFERRAL,
    kind: "intangible_other",
    description: "Lens-coating patent",
    generalDescription: "U.S. patent for a multilayer lens coating, with its process know-how",
    fairMarketValue: 1200000,
    basis: 780000,
    recoveryPeriod: "15 years",
  },
  {
    ...UNDER_GAIN_DEFERRAL,
    kind: "tangible_business_property",
    description: "Precision polishing machine",
    generalDescription:
      "Precision lens-polishing machine, used in Reno, Nevada until the contribution",
    fairMarketValue: 800000,
    basis: 640000,
    recoveryPeriod: "7 years",
  },
  {
    ...UNDER_GAIN_DEFERRAL,
    kind: "intangible_other",
    description: "Anti-glare trademark",
    generalDescription: "U.S. and EU registrations of the anti-glare trademark for coated lenses",
    fairMarketValue: 400000,
    basis: 220000,
    recoveryPeriod: "15 years",
  },
];

export const halvrenScheduleO: ForeignPartnershipTransferFactValue = {
  transfers,
  // 50% before the contribution; 60% after, as on his Form 8865.
  interestsBefore: { capital: 50 },
  interestsAfter: { capital: 60 },
  platformContribution: false,
  investmentCompanyPartnership: false,
  deMinimisException: false,
};
