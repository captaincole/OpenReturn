/* A made-up facility for the Form 7220 unit tests: every name and amount is invented. */

import type {
  PwaApprenticeRow,
  PwaCorrectionRow,
  PwaFacilityFactValue,
  PwaWageRow,
} from "../../../../src/facts/index.js";

export const wageRow = (index: number): PwaWageRow => ({
  employer: `Contractor ${index}`,
  ein: "001234567",
  classification: "Electrician",
  workers: 2,
  hours: 100,
  wages: 5_000.4,
  fringeBenefits: 1_000.5,
});

export const apprenticeRow: PwaApprenticeRow = {
  employer: "Contractor 1",
  ein: "00-1234567",
  classification: "Electrician",
  apprentices: 1,
  hours: 300,
  wages: 9_000,
  fringeBenefits: 1_500,
  hoursShort: 12.5,
};

export const correctionRow: PwaCorrectionRow = {
  employer: "Contractor 2",
  ein: "00-7654321",
  classification: "Laborer",
  workersUnderWaiver: 1,
  workersWithPenalty: 2,
  correctionPayments: 1_200.49,
  interest: 80.5,
};

export const FACILITY: PwaFacilityFactValue = {
  claimedOn: "3468_part_vi",
  description: "Ground-mounted solar array",
  address: "100 Test Road, Austin, TX 78701",
  coordinates: { latitude: 30.267153, longitude: -97.743057 },
  constructionBegan: "2024-03-11",
  placedInService: "2025-08-29",
  projectLaborAgreement: false,
  alterationsOrRepairs: false,
  wages: [wageRow(1), wageRow(2)],
  apprentices: [apprenticeRow],
  corrections: [correctionRow],
  goodFaithRequests: [],
};

/* The same facility, placed in service in 2023: an earlier year. */
export const EARLIER_YEAR: PwaFacilityFactValue = {
  ...FACILITY,
  placedInService: "2023-06-01",
  constructionBegan: "2023-02-01",
};
