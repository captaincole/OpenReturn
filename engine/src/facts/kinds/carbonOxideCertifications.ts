/*
 * Schedules A, B, C and F (Form 8933): the certifications of the people who
 * store, inject or use captured carbon oxide (irs-8933-inst-2025::sec::instructions-for-schedules-a::b01).
 * "If you dispose of, inject, or utilize qualified carbon oxide, you must also
 * file Form 8933" (reporting-based-on-csa-ansi-iso-27916-19::b02), with:
 *
 * - Schedule A, one for each supplier, when the taxpayer owns a geological
 *   disposal site or an EOR project (schedule-a-disposal-or-enhanced-oil-recovery::b01);
 * - Schedule B or C when the taxpayer operates the site or the project
 *   (schedule-b-disposal-operator-certification::b01, schedule-c-enhanced-oil-recovery-operator::b01);
 * - Schedule F when the taxpayer owns a utilization facility
 *   (schedule-f-utilization-certification::b01).
 *
 * One fact is one schedule (Schedule F: one facility, with one Part III for
 * each supplier). The taxpayer states each answer from the site's EPA
 * filings, its contracts and its LCA approval letter; no information return
 * reports them.
 */

import type { CarbonOxideParty } from "./carbonOxideElection.js";

type FactRow = { key: string; value: unknown; category: string };

/* One supplier's carbon oxide at one owner, metric tons: delivered, and stored or utilized. */
export interface CarbonOxideDelivery {
  delivered: number;
  used: number;
}

/* An owner row of Part I and of the supplier table (Schedule B line 10, C line 20, F line 8). */
export interface CarbonOxideSiteOwner {
  name: string;
  address: string;
  ein: string;
  /* Operating interest, in percent (40 is 40%). */
  operatingInterestPercent: number;
  /* Columns (b) to (g): one entry for each supplier of the schedule, in its order; absent: none. */
  deliveries: Array<CarbonOxideDelivery | undefined>;
  /* Columns (j) and (k): nonqualified carbon oxide from all other suppliers; absent: none. */
  nonqualified?: CarbonOxideDelivery;
}

/* Schedule A: the owner of a geological disposal site or an EOR project, for one supplier. */
export interface CarbonOxideStorageOwnerFactValue {
  /* Line A. */
  site: "geological_disposal" | "enhanced_oil_recovery";
  /* Lines 1 to 3: the taxpayer as the owner (its business name and EIN). */
  owner: CarbonOxideParty;
  /* Lines 4 to 7. */
  supplier: {
    name: string;
    ein: string;
    facilityNameAndLocation?: string;
    industrialFacilityType: string;
  };
  /* Line 8: the supplier's EIN is the owner's. */
  ownerWasSupplier: boolean;
  /* Lines 9 and 10, unless line 8: the binding written contract and its date (YYYY-MM-DD, when attested). */
  bindingContract?: { attested: boolean; date?: string };
  /* Lines 11 and 12: qualified carbon oxide received from the supplier, and stored. */
  qualifiedReceived: number;
  qualifiedStored: number;
  /* Lines 13 and 14: nonqualified carbon oxide received, and stored; absent: none. */
  nonqualifiedReceived?: number;
  nonqualifiedStored?: number;
}

/* A supplier row of Schedule B line 9. */
export interface DisposalSupplier {
  name: string;
  ein: string;
  captureFacilityNameAndLocation: string;
  registrationNumber?: string;
  eggrtId?: string;
  suppliedNonqualified: boolean;
}

/* A supplier row of Schedule C line 19 (and of Schedule F line 6, with its registration numbers). */
export interface EorSupplier {
  name: string;
  ein: string;
  captureFacilityName: string;
  captureFacilityLocation: string;
  providedQualified: boolean;
  suppliedNonqualified: boolean;
}

/* The lines Schedules B and C share: the site or project, its operator and its owners. */
interface OperatorCommon {
  /* Line 1 (B and C), and the owner rows of line 10 or 20. */
  owners: CarbonOxideSiteOwner[];
  /* Line 2. */
  nameAndLocation: string;
  /* Line 3: "Name and EIN of the operator". */
  operator: { name: string; ein: string };
  /* Line 4. */
  otherOperators?: string;
  /* Lines 5a and 5b. */
  registrationNumbers?: string;
  eggrtIds?: string;
  /* Line 6, YYYY-MM: injection began. */
  injectionBegan: string;
  /* Line 11 (B) or 21 (C): the attestation that line 10 or 20 conforms to the EPA filings. */
  attestsConformity: boolean;
}

/* Schedule B: the operator of a geological disposal site. */
export interface DisposalOperatorFactValue extends OperatorCommon {
  site: "geological_disposal";
  /* Line 7: the stored figures agree with the MRV plan and subpart RR. */
  consistentWithMrv: boolean;
  /* Line 9, up to three suppliers; their order is the order of line 10's columns. */
  suppliers: DisposalSupplier[];
}

/* Schedule C: the operator of an EOR project. */
export interface EorOperatorFactValue extends OperatorCommon {
  site: "enhanced_oil_recovery";
  /* Line 7: a project certified under section 43 before, and its certification date (YYYY-MM-DD). */
  section43?: { projectName: string; certificationDate: string };
  /* Line 9. */
  naturalGasRecovery: boolean;
  /* Line 10: "If you answered 'No,' you can't claim the credit". */
  wellsPermitted: boolean;
  /* Lines 12 to 14: some wells are EPA Class VI; the MRV declaration and its approval date. */
  classVi?: { consistentWithMrv: boolean; mrvApprovalDate: string };
  /* Lines 15 and 16, with Yes to 10 and No to 12. */
  storageBasis?: { method: "subpart_rr"; mrvApprovalDate: string } | { method: "iso_27916" };
  /* Line 19, up to three suppliers. */
  suppliers: EorSupplier[];
}

export type CarbonOxideOperatorFactValue = DisposalOperatorFactValue | EorOperatorFactValue;

/* Schedule F Part III: one supplier of the taxpayer's utilization facility. */
export interface UtilizationSupplierCertification {
  /* Lines 4 to 7. */
  supplier: {
    name: string;
    ein: string;
    facilityNameAndLocation?: string;
    industrialFacilityType: string;
  };
  /* Line 8. */
  ownerWasSupplier: boolean;
  /* Lines 9 and 10, unless line 8 (date required when attested). */
  bindingContract?: { attested: boolean; date?: string };
  /* Lines 11 to 13, metric tons. */
  qualifiedReceived: number;
  qualifiedUtilized: number;
  nonqualifiedUtilized?: number;
}

/* Schedule F: the owner or lessee of a utilization facility. */
export interface CarbonOxideUtilizationFactValue {
  /* Line 1 and the owner rows of line 8. */
  owners: Array<CarbonOxideSiteOwner & { ownerOrLessee: "Owner" | "Lessee" }>;
  /* Lines 2 to 4. */
  facilityName: string;
  facilityLocation: string;
  registeredOwnerOrOperator: string;
  /* Line 5: each use with its description; 5c(1) and 5c(2) for a commercial market. */
  uses: {
    fixation?: string;
    chemicalConversion?: string;
    otherCommercial?: { description: string; marketAttested: boolean; statementAttached: boolean };
  };
  /* Line 6, up to three suppliers. */
  suppliers: Array<EorSupplier & { registrationNumber?: string; eggrtIds?: string }>;
  /* Line 7. */
  nonqualifiedSuppliers?: string;
  /* Line 9. */
  attestsLca: boolean;
  /* Line 11, asked when line 8 column (h) totals less than 25,000 metric tons. */
  verifiedMinimumCapture?: boolean;
  /* Part II lines 1 to 4 and 6 (dates YYYY-MM-DD). */
  lca: {
    title: string;
    submitted: string;
    controlNumber: string;
    approvalReceived: string;
    rulesApplied: string;
  };
  /* Part III lines 1 to 3: the taxpayer as the owner or lessee. */
  owner: CarbonOxideParty;
  /* Part III lines 4 to 14, one Schedule F for each. */
  supplierCertifications: UtilizationSupplierCertification[];
}

const CATEGORY = "other";
const STORAGE_OWNER_PREFIX = "carbon_oxide.storage_owner.";
const OPERATOR_PREFIX = "carbon_oxide.operator.";
const UTILIZATION_PREFIX = "carbon_oxide.utilization.";

export const makeCarbonOxideStorageOwnerFactKey = (slug: string) =>
  `${STORAGE_OWNER_PREFIX}${slug}`;
export const makeCarbonOxideOperatorFactKey = (slug: string) => `${OPERATOR_PREFIX}${slug}`;
export const makeCarbonOxideUtilizationFactKey = (slug: string) => `${UTILIZATION_PREFIX}${slug}`;

const keyWithPrefix = (prefix: string) => (key: string) =>
  key.startsWith(prefix) && key.length > prefix.length && !key.slice(prefix.length).includes(".");

function factsWithPrefix<T>(facts: ReadonlyArray<FactRow>, prefix: string) {
  const matches = keyWithPrefix(prefix);
  return facts
    .filter((row) => row.category === CATEGORY && matches(row.key))
    .map((row) => ({ key: row.key, value: row.value as T }));
}

/* Every Schedule A fact, in the order recorded. */
export const getCarbonOxideStorageOwnerFacts = (facts: ReadonlyArray<FactRow>) =>
  factsWithPrefix<CarbonOxideStorageOwnerFactValue>(facts, STORAGE_OWNER_PREFIX);

/* Every Schedule B or C fact, in the order recorded. */
export const getCarbonOxideOperatorFacts = (facts: ReadonlyArray<FactRow>) =>
  factsWithPrefix<CarbonOxideOperatorFactValue>(facts, OPERATOR_PREFIX);

/* Every Schedule F fact, in the order recorded. */
export const getCarbonOxideUtilizationFacts = (facts: ReadonlyArray<FactRow>) =>
  factsWithPrefix<CarbonOxideUtilizationFactValue>(facts, UTILIZATION_PREFIX);
