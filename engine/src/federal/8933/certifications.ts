/*
 * Shared certification, filing, and credit-eligibility checks across Form 8933
 * and Schedules A, B, C, and F: binding-written-contract attestations,
 * negative-storage recapture flags, operator MRV/permitting/conformity
 * certifications, EOR qualified-injection filing filters, and Schedule F
 * IRS LCA approval and completeness checks.
 */

import {
  getCarbonOxideOperatorFacts,
  getCarbonOxideRecaptureFacts,
  getCarbonOxideStorageOwnerFacts,
  getCarbonOxideUtilizationFacts,
  makeCarbonOxideRecaptureFactKey,
  type CarbonOxideElectionFact,
  type CarbonOxideFacilityFactValue,
  type CarbonOxideOperatorFactValue,
  type CarbonOxidePath,
  type CarbonOxideSiteOwner,
  type CarbonOxideTonnage,
  type CarbonOxideUtilizationFactValue,
  type DisposalOperatorFactValue,
  type EorOperatorFactValue,
  type UtilizationSupplierCertification,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { sameTin, usDate } from "./cells.js";

/* Schedule F Part I line 11: "If the total for column (h) is less than 25,000 metric tons...". */
export const MINIMUM_CAPTURE_TONS = 25_000;

export const OWNER_SUPPLIER_EIN_MISMATCH_GAP =
  "Line 8 may not be checked unless the supplier's EIN matches the owner's EIN; otherwise a binding written contract must be reported on lines 9 and 10 (26 CFR § 1.45Q-1(h)(2)).";

export const NO_BINDING_CONTRACT_GAP =
  "When the supplier's EIN differs from the owner's EIN, a binding written contract is required to claim the section 45Q credit (IRC § 45Q(f)(3)(A); 26 CFR § 1.45Q-1(h)(2)).";

export const DISPOSAL_CERTIFICATION_GAP =
  "Schedule B requires declaring that stored figures are consistent with the EPA MRV plan and subpart RR (line 7) and attesting conformity to EPA filings (line 11); without complete certifications, no section 45Q credit is allowed (26 CFR § 1.45Q-3(b)(1)(ii), (e)).";

export const EOR_WELLS_NOT_PERMITTED_GAP =
  "Schedule C line 10 states that if all injection wells are not appropriately permitted, no section 45Q credit may be claimed (26 CFR § 1.45Q-3(b)(2)(i)).";

export const EOR_CERTIFICATION_GAP =
  "Schedule C requires complete EPA MRV / ISO 27916 certifications (lines 13, 15, and 21); without complete certifications, no section 45Q credit is allowed (26 CFR § 1.45Q-3(e)).";

export const EOR_STORAGE_BASIS_GAP =
  "Schedule C line 15 requires selecting either subpart RR or ISO 27916 to demonstrate secure geological storage when injection wells are permitted and not Class VI (26 CFR § 1.45Q-3(b)(2), (e)).";

export const NO_MARKET_GAP =
  "\"Don't complete this schedule unless you answered 'Yes' to the questions on lines 5c(1) and 5c(2)\" (irs-8933-schf-face-2025::sec::face-part-i::b02), and one is No.";

export const UNAPPROVED_LCA_GAP =
  "Schedule F may not be filed and no section 45Q utilization credit is allowed prior to receiving IRS approval of the lifecycle analysis (LCA) (Form 8933 Schedule F Part I line 10; 26 CFR § 1.45Q-4(c)(6)).";

export const LCA_ATTESTATION_GAP =
  "Schedule F Part I line 9 requires attesting that utilized carbon oxide figures conform to the approved LCA; without complete certification, no section 45Q credit is allowed (26 CFR § 1.45Q-3(e)).";

export const MINIMUM_CAPTURE_UNVERIFIED_GAP =
  "Schedule F Part I line 11 requires verifying with the supplier that its facility meets minimum capture requirements when column (h) totals less than 25,000 metric tons (26 CFR § 1.45Q-3(e)).";

export const MISSING_SCHEDULE_F_GAP =
  "Claiming a section 45Q utilization credit requires prior IRS LCA approval and a complete Schedule F (Form 8933) (26 CFR §§ 1.45Q-4(c)(6), 1.45Q-3(e)).";

/* Schedule C files only when captured qualified carbon oxide was injected (or recaptured) during the year. */
export function operatorFactFiles(value: CarbonOxideOperatorFactValue): boolean {
  if (value.site === "geological_disposal") return true;
  const hasQualifiedSupplier = value.suppliers.some((supplier) => supplier.providedQualified);
  const hasQualifiedDelivery = value.owners.some((owner) =>
    owner.deliveries.some(
      (delivery) => delivery !== undefined && (delivery.delivered > 0 || delivery.used !== 0),
    ),
  );
  return hasQualifiedSupplier && hasQualifiedDelivery;
}

export const filedOperatorFacts = (inputs: ResolverInputs) =>
  getCarbonOxideOperatorFacts(inputs.facts).filter(({ value }) => operatorFactFiles(value));

export const hasNegativeStorageDelivery = (owners: ReadonlyArray<CarbonOxideSiteOwner>): boolean =>
  owners.some((owner) =>
    owner.deliveries.some((delivery) => delivery !== undefined && delivery.used < 0),
  );

/* The slug of a fact key: the part after its last dot. */
const slugOfKey = (key: string): string => key.slice(key.lastIndexOf(".") + 1);

/*
 * A negative certified volume on Schedule A, B or C means the leak of the
 * year exceeded what was stored: "If the volume of carbon oxide certified and
 * reported is a negative amount, see Regulations section 1.45Q-5 for rules
 * regarding recapture" (irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b02).
 * Carbon oxide "for which a section 45Q credit has been previously claimed
 * ceases to be disposed of" then (cfr-26-2025::sec::s1.45q-5::b), and the
 * recapture amount comes from the site's earlier years and rates on Schedule D
 * (irs-8933-inst-2025::sec::apprenticeship-requirements::b03), which only the
 * taxpayer can state. So the return asks for the Schedule D answer, one key
 * for each schedule that certifies a negative volume, until any Schedule D
 * fact is on the return (one with no recapture event, such as no credit
 * claimed before, answers it too). The schedules print the certified amounts.
 */
export function unreportedNegativeStorageKeys(inputs: ResolverInputs): string[] {
  if (getCarbonOxideRecaptureFacts(inputs.facts).length > 0) return [];
  const owners = getCarbonOxideStorageOwnerFacts(inputs.facts).filter(
    ({ value }) => value.qualifiedStored < 0,
  );
  const operators = filedOperatorFacts(inputs).filter(({ value }) =>
    hasNegativeStorageDelivery(value.owners),
  );
  return [...owners, ...operators].map(({ key }) =>
    makeCarbonOxideRecaptureFactKey(slugOfKey(key)),
  );
}

/* Schedule A, B or C certifies a negative volume and no Schedule D answer is on the return. */
export const hasUnreportedNegativeStorage = (inputs: ResolverInputs): boolean =>
  unreportedNegativeStorageKeys(inputs).length > 0;

export function disposalOperatorGap(value: DisposalOperatorFactValue): string | undefined {
  if (!value.consistentWithMrv || !value.attestsConformity) return DISPOSAL_CERTIFICATION_GAP;
  return undefined;
}

export function eorOperatorGap(value: EorOperatorFactValue): string | undefined {
  if (!value.wellsPermitted) return EOR_WELLS_NOT_PERMITTED_GAP;
  if (value.classVi !== undefined && !value.classVi.consistentWithMrv) return EOR_CERTIFICATION_GAP;
  if (value.classVi === undefined && value.storageBasis === undefined) return EOR_STORAGE_BASIS_GAP;
  if (!value.attestsConformity) return EOR_CERTIFICATION_GAP;
  return undefined;
}

export const eorOperatorWaits = (value: EorOperatorFactValue): boolean =>
  value.wellsPermitted && value.classVi === undefined && value.storageBasis === undefined;

/* Schedule F Part I line 10: do not file without IRS LCA approval received. */
export const hasApprovedLca = (value: CarbonOxideUtilizationFactValue): boolean =>
  usDate(value.lca.approvalReceived) !== undefined;

export const filedUtilizationFacts = (inputs: ResolverInputs) =>
  getCarbonOxideUtilizationFacts(inputs.facts).filter(({ value }) => hasApprovedLca(value));

export function utilizationHasNoMarket(value: CarbonOxideUtilizationFactValue): boolean {
  const other = value.uses.otherCommercial;
  return other !== undefined && !(other.marketAttested && other.statementAttached);
}

export function utilizationTonsBelowMinimum(value: CarbonOxideUtilizationFactValue): boolean {
  const delivered = value.owners.flatMap((owner) =>
    owner.deliveries.map((each) => each?.delivered),
  );
  return sum(...delivered) < MINIMUM_CAPTURE_TONS;
}

/* Facility-wide Schedule F certification gaps (excluding per-supplier Part III issues). */
export function utilizationFacilityGap(value: CarbonOxideUtilizationFactValue): string | undefined {
  if (!hasApprovedLca(value)) return UNAPPROVED_LCA_GAP;
  if (utilizationHasNoMarket(value)) return NO_MARKET_GAP;
  if (!value.attestsLca) return LCA_ATTESTATION_GAP;
  if (utilizationTonsBelowMinimum(value) && value.verifiedMinimumCapture === false) {
    return MINIMUM_CAPTURE_UNVERIFIED_GAP;
  }
  return undefined;
}

/* Per-supplier Part III contract/EIN certification gap on Schedule F. */
export function utilizationSupplierCertGap(
  value: CarbonOxideUtilizationFactValue,
  certification: UtilizationSupplierCertification,
): string | undefined {
  const sameEntity = sameTin(value.owner.tin, certification.supplier.ein);
  if (certification.ownerWasSupplier && !sameEntity) return OWNER_SUPPLIER_EIN_MISMATCH_GAP;
  if (certification.ownerWasSupplier && sameEntity) return undefined;
  if (certification.bindingContract?.attested === false) return NO_BINDING_CONTRACT_GAP;
  return undefined;
}

export function utilizationSupplierCertWaits(
  _value: CarbonOxideUtilizationFactValue,
  certification: UtilizationSupplierCertification,
): boolean {
  if (certification.ownerWasSupplier) return false;
  const contract = certification.bindingContract;
  return contract === undefined || (contract.attested && usDate(contract.date) === undefined);
}

/* Complete, IRS-approved Schedule F fact eligible to satisfy Form 8933 Part II line 1 and utilization credits. */
export function isCompleteApprovedScheduleF(value: CarbonOxideUtilizationFactValue): boolean {
  if (utilizationFacilityGap(value) !== undefined) return false;
  if (utilizationTonsBelowMinimum(value) && value.verifiedMinimumCapture !== true) return false;
  return value.supplierCertifications.every(
    (cert) =>
      utilizationSupplierCertGap(value, cert) === undefined &&
      !utilizationSupplierCertWaits(value, cert),
  );
}

export const hasCompleteApprovedScheduleF = (inputs: ResolverInputs): boolean =>
  getCarbonOxideUtilizationFacts(inputs.facts).some(({ value }) =>
    isCompleteApprovedScheduleF(value),
  );

function firstUtilizationGap(
  facts: ReadonlyArray<{ value: CarbonOxideUtilizationFactValue }>,
): string {
  for (const { value } of facts) {
    const facilityGap = utilizationFacilityGap(value);
    if (facilityGap !== undefined) return facilityGap;
    for (const cert of value.supplierCertifications) {
      const certGap = utilizationSupplierCertGap(value, cert);
      if (certGap !== undefined) return certGap;
    }
  }
  return MISSING_SCHEDULE_F_GAP;
}

/* Form 8933 facility Part II line 1 (IRS LCA approval). */
export function facilityLcaApproved(
  inputs: ResolverInputs,
  facility: CarbonOxideFacilityFactValue,
): boolean {
  if (facility.utilization === undefined) return false;
  const utilFacts = getCarbonOxideUtilizationFacts(inputs.facts);
  if (facility.utilization.byYou > 0)
    return utilFacts.some(({ value }) => isCompleteApprovedScheduleF(value));
  // Third-party-only utilization (byYou === 0): allowed unless an incomplete Schedule F exists on the return.
  return (
    utilFacts.length === 0 || utilFacts.some(({ value }) => isCompleteApprovedScheduleF(value))
  );
}

/* Certification gap blocking a facility copy's Part III path on Form 8933. */
export function ownPathCertificationGap(
  inputs: ResolverInputs,
  path: CarbonOxidePath,
  tons: CarbonOxideTonnage,
): string | undefined {
  if (path === "disposal") {
    for (const { value } of filedOperatorFacts(inputs)) {
      if (value.site === "geological_disposal") {
        const gap = disposalOperatorGap(value);
        if (gap !== undefined) return gap;
      }
    }
    return undefined;
  }
  if (path === "injection") {
    for (const { value } of filedOperatorFacts(inputs)) {
      if (value.site === "enhanced_oil_recovery") {
        const gap = eorOperatorGap(value);
        if (gap !== undefined) return gap;
      }
    }
    return undefined;
  }
  const utilFacts = getCarbonOxideUtilizationFacts(inputs.facts);
  if (tons.byYou > 0) {
    if (utilFacts.some(({ value }) => isCompleteApprovedScheduleF(value))) return undefined;
    return firstUtilizationGap(utilFacts);
  }
  // Third-party-only utilization (byYou === 0, e.g. talene): unblocked when no Schedule F fact exists.
  if (utilFacts.length === 0) return undefined;
  if (utilFacts.some(({ value }) => isCompleteApprovedScheduleF(value))) return undefined;
  return firstUtilizationGap(utilFacts);
}

/* Certification gap blocking a received Schedule E election on Form 8933 line 7 and Form 3800 line 1x. */
export function receivedElectionCertificationGap(
  inputs: ResolverInputs,
  fact: CarbonOxideElectionFact,
): string | undefined {
  const { path, electingTaxpayer } = fact.value;
  if (path === "disposal" || path === "injection") {
    const expectedSite = path === "disposal" ? "geological_disposal" : "enhanced_oil_recovery";
    // Schedule A binding-contract check (8933-schedule-a-F3).
    for (const { value } of getCarbonOxideStorageOwnerFacts(inputs.facts)) {
      if (value.site !== expectedSite) continue;
      if (!sameTin(value.supplier.ein, electingTaxpayer.tin)) continue;
      const sameEntity = sameTin(value.owner.tin, value.supplier.ein);
      if (!sameEntity && value.bindingContract?.attested === false) return NO_BINDING_CONTRACT_GAP;
    }
    // Schedule B / C operator certification check (8933-schedule-b-F2, 8933-schedule-c-F1/F2).
    for (const { value } of filedOperatorFacts(inputs)) {
      if (value.site !== expectedSite) continue;
      const matchesSupplier =
        value.suppliers.length === 0 ||
        value.suppliers.some((supplier) => sameTin(supplier.ein, electingTaxpayer.tin));
      if (!matchesSupplier) continue;
      const gap =
        value.site === "geological_disposal" ? disposalOperatorGap(value) : eorOperatorGap(value);
      if (gap !== undefined) return gap;
    }
    return undefined;
  }
  // Utilization: received election requires a complete, IRS-approved Schedule F (8933-schedule-f-F2/F5/F14).
  const utilFacts = getCarbonOxideUtilizationFacts(inputs.facts);
  if (utilFacts.length === 0) return MISSING_SCHEDULE_F_GAP;
  const matching = utilFacts.filter(
    ({ value }) =>
      value.supplierCertifications.some((cert) =>
        sameTin(cert.supplier.ein, electingTaxpayer.tin),
      ) || value.suppliers.some((supplier) => sameTin(supplier.ein, electingTaxpayer.tin)),
  );
  const candidates = matching.length > 0 ? matching : utilFacts;
  if (candidates.some(({ value }) => isCompleteApprovedScheduleF(value))) return undefined;
  return firstUtilizationGap(candidates);
}
