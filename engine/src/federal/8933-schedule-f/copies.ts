/*
 * Schedule F (Form 8933), the utilization certification: "Use Schedule F
 * (Form 8933) if you're the owner of the utilization facility who utilized
 * qualified carbon oxide during the year. Don't combine information from
 * separate utilization facilities on the same schedule"
 * (irs-8933-inst-2025::sec::schedule-f-utilization-certification::b01), and
 * "Complete multiple schedules if you had more than one supplier"
 * (irs-8933-schf-face-2025::sec::face-part-iii::b01): one schedule for each
 * supplier of Part III, each with the facility's Parts I and II.
 */

import type {
  CarbonOxideDelivery,
  CarbonOxideSiteOwner,
  CarbonOxideUtilizationFactValue,
  UtilizationSupplierCertification,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import {
  gapCells,
  percentText,
  sameTin,
  tonsText,
  usDate,
  withPrefix,
  yesNo,
  type Cells,
  type FormCopy,
} from "../8933/cells.js";
import {
  filedUtilizationFacts,
  MINIMUM_CAPTURE_TONS,
  NO_BINDING_CONTRACT_GAP,
  OWNER_SUPPLIER_EIN_MISMATCH_GAP,
  utilizationFacilityGap,
  utilizationTonsBelowMinimum,
} from "../8933/certifications.js";
import { supplierElectedToYou } from "../8933/election.js";
import {
  OWNER_ROWS,
  SUPPLIER_COLUMNS,
  supplierGridCells,
  totalRowKeys,
  type GridKeys,
} from "../8933/supplierGrid.js";

export { MINIMUM_CAPTURE_TONS };

/* Line 8's keys (8933/supplierGrid.ts). */
export const SCHEDULE_F_GRID: GridKeys = {
  prefix: "1.part1.8_",
  supplierName: (column) => `1.part1.8_supplier_${column}`,
  owner: "utilization_facility_owner",
  used: "utilized",
  all: "all",
};

const PART_III_RECONCILIATION_GAP =
  "Schedule F Part III lines 11 to 13 must agree with the metric tons reported for this owner and supplier on Part I line 8 (irs-8933-schf-face-2025::sec::face-part-iii::b02).";

/*
 * DECISION (2026-12-11, by the author, 8933-schedule-f-1): the metric tons
 * utilized (Part I line 8 columns (c), (e), (g), and Part III line 12) are at
 * most the metric tons of the supplier's qualified carbon oxide delivered to
 * the facility (columns (b), (d), (f), and Part III line 11).
 * - "The amount of qualified carbon oxide utilized by you for purposes of the
 *   credit can't exceed the amount of qualified carbon oxide measured at the
 *   source of capture" (irs-8933-inst-2025::sec::specific-instructions::b02;
 *   cfr-26-2025::sec::s1.45q-4::b).
 * - Line 12 is the tons "utilized in your facility and determined by an LCA"
 *   (irs-8933-schf-face-2025::sec::face-part-iii::b02); an LCA can find more
 *   CO2e than the tons received.
 * The schedule tells each supplier how much of its carbon oxide counts, and
 * the only measure of that supplier's captured carbon oxide it holds is the
 * tons delivered.
 */
const withinDelivered = (delivery: CarbonOxideDelivery): CarbonOxideDelivery => ({
  delivered: delivery.delivered,
  used: Math.min(delivery.used, delivery.delivered),
});

/* The owner rows with each supplier's tons utilized at most its tons delivered. */
const ownersWithinDelivered = (owners: CarbonOxideSiteOwner[]): CarbonOxideSiteOwner[] =>
  owners.map((owner) => ({
    ...owner,
    deliveries: owner.deliveries.map((delivery) => delivery && withinDelivered(delivery)),
  }));

const EIN_MISMATCH_KEYS = [
  "8_you_were_a_supplier",
  "9_binding_contract_attested_yes",
  "9_binding_contract_attested_no",
  "10_contract_date",
  "11_qualified_tons_received_used",
  "12_qualified_tons_utilized_lca",
  "13_nonqualified_tons_utilized_lca",
];

const PART_III_TONS = [
  "11_qualified_tons_received_used",
  "12_qualified_tons_utilized_lca",
  "13_nonqualified_tons_utilized_lca",
];

/* Line 1 rows A to D, and lines 2 to 5c(2). */
function facilityCells(value: CarbonOxideUtilizationFactValue): Cells {
  const cells: Cells = {};
  value.owners.slice(0, OWNER_ROWS.length).forEach((owner, index) => {
    const row = `1_row_${OWNER_ROWS[index]}_`;
    cells[`${row}owner_name`] = owner.name;
    cells[`${row}owner_or_lessee`] = owner.ownerOrLessee;
    cells[`${row}owner_address`] = owner.address;
    cells[`${row}owner_ein`] = owner.ein;
    cells[`${row}owner_operating_interest_pct`] = percentText(owner.operatingInterestPercent);
  });
  const other = value.uses.otherCommercial;
  return withPrefix("0.part1.", {
    ...cells,
    "2_utilization_facility_name": value.facilityName,
    "3_utilization_facility_location": value.facilityLocation,
    "4_registered_owner_or_operator": value.registeredOwnerOrOperator,
    "5a_fixation_photosynthesis_chemosynthesis": value.uses.fixation !== undefined,
    "5a_fixation_utilization_description": value.uses.fixation,
    "5b_chemical_conversion_secure_storage": value.uses.chemicalConversion !== undefined,
    "5b_chemical_conversion_utilization_description": value.uses.chemicalConversion,
    "5c_other_commercial_market_purpose": other !== undefined,
    "5c_other_purpose_utilization_description": other?.description,
    ...yesNo("5c1_commercial_market_attested", other?.marketAttested),
    ...yesNo("5c2_substantiation_statement_attached", other?.statementAttached),
  });
}

/* Lines 6 to 11. */
function supplierCells(value: CarbonOxideUtilizationFactValue): { cells: Cells; waiting: boolean } {
  const rows: Cells = {};
  value.suppliers.slice(0, SUPPLIER_COLUMNS.length).forEach((supplier, index) => {
    const row = `6_row_${OWNER_ROWS[index]}_`;
    rows[`${row}supplier_col_i`] = supplier.name;
    rows[`${row}supplier_ein_col_ii`] = supplier.ein;
    rows[`${row}capture_facility_name_col_iii`] = supplier.captureFacilityName;
    rows[`${row}capture_facility_location_col_iv`] = supplier.captureFacilityLocation;
    rows[`${row}irs_registration_number_col_v`] = supplier.registrationNumber;
    rows[`${row}epa_eggrt_id_col_vi`] = supplier.eggrtIds;
    rows[`${row}supplied_nonqualified_col_vii`] = supplier.suppliedNonqualified;
  });
  const grid = supplierGridCells(
    SCHEDULE_F_GRID,
    value.suppliers.map((each) => each.name),
    ownersWithinDelivered(value.owners),
  );
  const facilityGap = utilizationFacilityGap(value);
  if (facilityGap !== undefined) {
    for (const key of totalRowKeys(SCHEDULE_F_GRID)) {
      if (typeof grid[key] !== "object") grid[key] = unsupported(facilityGap);
    }
  }
  const below = utilizationTonsBelowMinimum(value);
  const answer = below ? value.verifiedMinimumCapture : undefined;
  return {
    cells: {
      ...withPrefix("1.part1.", {
        ...rows,
        "7_nonqualified_suppliers": value.nonqualifiedSuppliers,
      }),
      ...grid,
      ...withPrefix("1.part1.", {
        "9_attest_lca_conforms": value.attestsLca,
        ...yesNo("11_verified_minimum_capture", answer),
      }),
    },
    waiting: below && answer === undefined,
  };
}

/* Match a Part III certification to its supplier column index on Part I line 8. */
function supplierColumnIndex(
  value: CarbonOxideUtilizationFactValue,
  certification: UtilizationSupplierCertification,
  certIndex: number,
): number {
  const einMatches = value.suppliers
    .map((supplier, index) => ({ supplier, index }))
    .filter(({ supplier }) => sameTin(supplier.ein, certification.supplier.ein));
  if (einMatches.length === 0) return -1;
  if (einMatches.length === 1) return einMatches[0]!.index;
  const target = certification.supplier.facilityNameAndLocation?.trim().toLowerCase();
  if (target) {
    const byLocation = einMatches.find(({ supplier }) => {
      const name = supplier.captureFacilityName.trim().toLowerCase();
      const loc = supplier.captureFacilityLocation.trim().toLowerCase();
      return (loc !== "" && target.includes(loc)) || (name !== "" && target.includes(name));
    });
    if (byLocation !== undefined) return byLocation.index;
  }
  const sameEinCerts = value.supplierCertifications
    .map((cert, idx) => ({ cert, idx }))
    .filter(({ cert }) => sameTin(cert.supplier.ein, certification.supplier.ein));
  const position = sameEinCerts.findIndex(({ idx }) => idx === certIndex);
  return einMatches[position]?.index ?? einMatches[0]!.index;
}

/* Part II lines 1 to 6. */
function lcaCells(value: CarbonOxideUtilizationFactValue): Cells {
  return withPrefix("2.part2.", {
    "1_lca_title": value.lca.title,
    "2_lca_submitted_date": usDate(value.lca.submitted),
    "3_lca_control_number": value.lca.controlNumber,
    "4_approval_letter_received_date": usDate(value.lca.approvalReceived),
    "6_td_or_nprm_applied": value.lca.rulesApplied,
  });
}

/* Part III lines 1 to 14 for one supplier. */
function supplierPartIII(
  inputs: ResolverInputs,
  value: CarbonOxideUtilizationFactValue,
  certification: UtilizationSupplierCertification,
  certIndex: number,
): { cells: Cells; waiting: boolean } {
  const sameEntity = sameTin(value.owner.tin, certification.supplier.ein);
  const line8Checked = certification.ownerWasSupplier && sameEntity;
  const einMismatch = certification.ownerWasSupplier && !sameEntity;
  const contract = line8Checked ? undefined : certification.bindingContract;
  const contractMissing =
    !line8Checked &&
    !einMismatch &&
    (contract === undefined || (contract.attested && usDate(contract.date) === undefined));
  const noContract = !line8Checked && !einMismatch && contract?.attested === false;
  const facilityGap = utilizationFacilityGap(value);

  // Reconcile Part III lines 11-13 against Part I line 8 (8933-schedule-f-F11).
  const ownerRow = value.owners.find((owner) => sameTin(owner.ein, value.owner.tin));
  const supIdx = supplierColumnIndex(value, certification, certIndex);
  let mismatchWithPartI = false;
  if (ownerRow !== undefined) {
    const delivery = supIdx >= 0 ? ownerRow.deliveries[supIdx] : undefined;
    const delivered = delivery?.delivered ?? 0;
    const used = delivery?.used ?? 0;
    const nonqualUsed = ownerRow.nonqualified?.used ?? 0;
    mismatchWithPartI =
      certification.qualifiedReceived !== delivered ||
      certification.qualifiedUtilized !== used ||
      (certification.nonqualifiedUtilized ?? 0) > nonqualUsed;
  }

  const multipleForSameSupplier =
    value.supplierCertifications.filter((other) =>
      sameTin(other.supplier.ein, certification.supplier.ein),
    ).length > 1;

  const contractAndTons: Cells = einMismatch
    ? gapCells(EIN_MISMATCH_KEYS, unsupported(OWNER_SUPPLIER_EIN_MISMATCH_GAP))
    : {
        "8_you_were_a_supplier": line8Checked,
        ...yesNo("9_binding_contract_attested", contract?.attested),
        "10_contract_date": contract?.attested === true ? usDate(contract.date) : undefined,
        ...(facilityGap !== undefined
          ? gapCells(PART_III_TONS, unsupported(facilityGap))
          : noContract
            ? gapCells(PART_III_TONS, unsupported(NO_BINDING_CONTRACT_GAP))
            : mismatchWithPartI
              ? gapCells(PART_III_TONS, unsupported(PART_III_RECONCILIATION_GAP))
              : {
                  [PART_III_TONS[0]!]: tonsText(certification.qualifiedReceived),
                  [PART_III_TONS[1]!]: tonsText(
                    Math.min(certification.qualifiedUtilized, certification.qualifiedReceived),
                  ),
                  [PART_III_TONS[2]!]: tonsText(certification.nonqualifiedUtilized),
                }),
      };

  return {
    cells: withPrefix("2.part3.", {
      "1_owner_name": value.owner.name,
      "2_owner_address": value.owner.address,
      "3_owner_ein": value.owner.tin,
      "4_supplier_name": certification.supplier.name,
      "5_supplier_ein": certification.supplier.ein,
      "6_capture_facility_name_location": certification.supplier.facilityNameAndLocation,
      "7_industrial_facility_type": certification.supplier.industrialFacilityType,
      ...contractAndTons,
      "14_supplier_election_attested": supplierElectedToYou(
        inputs,
        certification.supplier.ein,
        ["utilization"],
        {
          facilityNameAndLocation: certification.supplier.facilityNameAndLocation,
          multipleForSameSupplier,
        },
      ),
    }),
    waiting: contractMissing,
  };
}

/* Every Schedule F (with IRS LCA approval): for each facility, one for each Part III supplier (or one with none). */
export function scheduleFCopies(inputs: ResolverInputs): FormCopy[] {
  return filedUtilizationFacts(inputs).flatMap(({ key, value }) => {
    const suppliers = supplierCells(value);
    const shared = { ...facilityCells(value), ...suppliers.cells, ...lcaCells(value) };
    const parts = value.supplierCertifications.map((each, idx) =>
      supplierPartIII(inputs, value, each, idx),
    );
    const list = parts.length > 0 ? parts : [{ cells: {}, waiting: false }];
    return list.map((partIII, index) => ({
      key: index === 0 ? key : `${key}#${index + 1}`,
      cells: { ...shared, ...partIII.cells },
      waiting: (index === 0 && suppliers.waiting) || partIII.waiting,
    }));
  });
}
