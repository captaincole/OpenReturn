/*
 * Kestrel's separate Schedule E answers, as Lanfear states them from its tax
 * returns and her adviser's tax pool records (README.md). Two separate
 * categories: general (GEN) and passive (PAS). Made up.
 */

import type { ForeignCorporationScheduleEValue } from "../../../../src/facts/index.js";

const KESTREL = "Kestrel Marine Components B.V.";
const KESTREL_ID = "KESTREL2019";

export const KESTREL_SCHEDULE_E: ForeignCorporationScheduleEValue = {
  exchangeRateElection: false,
  categories: [
    {
      code: "GEN",
      directTaxes: [
        // Dutch corporate income tax on its 2025 operating profit: tested income.
        {
          payorName: KESTREL,
          payorId: KESTREL_ID,
          country: "NL",
          foreignTaxYearEnd: "2025-12-31",
          incomeSubjectToTax: 1840000,
          localCurrency: "EUR",
          taxInLocalCurrency: 382400,
          group: "tested",
        },
        // Swiss withholding on a distribution of earlier-taxed earnings from its Swiss subsidiary.
        {
          payorName: KESTREL,
          payorId: KESTREL_ID,
          country: "SZ",
          foreignTaxYearEnd: "2025-12-31",
          incomeSubjectToTax: 60000,
          localCurrency: "CHF",
          taxInLocalCurrency: 21000,
          taxInFunctionalCurrency: 22350,
          group: "951a1A",
        },
        // A 2024 Panama tax suspended under section 909 last year, unsuspended in 2025.
        {
          payorName: "Kestrel Panama Agencia",
          payorId: "KESTRELPA2022",
          unsuspended: true,
          country: "PM",
          foreignTaxYearEnd: "2024-12-31",
          usTaxYearEnd: "2024-12-31",
          incomeSubjectToTax: 30000,
          localCurrency: "USD",
          taxInLocalCurrency: 7500,
          taxInFunctionalCurrency: 6800,
          group: "subpart_f",
        },
      ],
      deemedPaidTaxes: [
        {
          corporationName: "Kestrel Nordic AB",
          corporationId: "KESTRELSE2020",
          country: "SW",
          ptepGroup: "951a1A",
          ptepYear: 2024,
          ptepDistributed: 450000,
          ptepInGroup: 1200000,
          groupTaxes: 36000,
        },
        {
          corporationName: "Kestrel Nordic AB",
          corporationId: "KESTRELSE2020",
          country: "SW",
          ptepGroup: "951A",
          ptepYear: 2023,
          ptepDistributed: 150000,
          ptepInGroup: 600000,
          groupTaxes: 22000,
        },
      ],
      disallowedTaxes: [
        {
          payorName: KESTREL,
          payorId: KESTREL_ID,
          section901kl: 1200,
          usTaxes: 3400,
          suspended: 2600,
          other: 900,
        },
        { payorName: "Kestrel Offshore C.V.", payorId: "KESTRELCV2021", section901m: 1500 },
      ],
      earningsTaxes: {
        beginningBalance: { suspended: 7500, "951A": 2100, "951a1A": 4200 },
        beginningAdjustments: { "951a1A": 300 },
        redetermination: { "951A": -150 },
        nonrecognitionCarryover: { residual: 750 },
        otherAdjustments: { "951a1A": 200 },
        reclassified: { "959c1": 1000, "951a1A": -1000 },
        // The 2025 distribution of earlier-taxed earnings to Lanfear: an individual claims no deemed-paid credit.
        other: { "951a1A": -3100 },
      },
    },
    {
      code: "PAS",
      directTaxes: [
        // A Dutch provisional assessment on 2025 interest income, paid in December 2024.
        {
          payorName: KESTREL,
          payorId: KESTREL_ID,
          country: "NL",
          foreignTaxYearEnd: "2025-12-31",
          incomeSubjectToTax: 96000,
          localCurrency: "EUR",
          taxInLocalCurrency: 24000,
          rateException: "paid_before_year",
          paidOn: "2024-12-16",
          group: "subpart_f",
        },
      ],
    },
  ],
};
