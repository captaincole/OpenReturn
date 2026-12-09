/*
 * The two contributions Nesune made in 2025 to a made-up partnership with a
 * related foreign partner (README.md). Each one files its own Form 8838-P.
 */

import type { Section721cContributionFactValue } from "../../../../src/facts/index.js";

const PARTNERSHIP = {
  partnershipName: "Corvane Photonics Partners LP",
  partnershipIdentifyingNumber: "00-0008838",
  // The partnership's tax year ends June 30.
  partnershipYearEnd: "06-30",
};

/* March 14, 2025: a patent, under the gain deferral method (line 1a). */
export const PATENT_CONTRIBUTION: Section721cContributionFactValue = {
  ...PARTNERSHIP,
  contributionDate: "2025-03-14",
  properties: [
    {
      description: "U.S. patent for a thin-film optical coating process, issued 2019",
      gainDeferralMethod: true,
    },
  ],
};

/*
 * October 6, 2025: lab equipment, gain recognized (line 1b). It falls in the
 * partnership year that ends June 30, 2026, the year after the patent's.
 */
export const EQUIPMENT_CONTRIBUTION: Section721cContributionFactValue = {
  ...PARTNERSHIP,
  contributionDate: "2025-10-06",
  withinFivePartnershipYearsOfPriorGainDeferral: true,
  properties: [
    {
      description: "Raman spectrometer and calibration bench, lab equipment",
      gainDeferralMethod: false,
    },
  ],
};
