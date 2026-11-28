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

import {
  getCarbonOxideUtilizationFacts,
  type CarbonOxideUtilizationFactValue,
  type UtilizationSupplierCertification,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import {
  gapCells,
  percentText,
  tonsText,
  usDate,
  withPrefix,
  yesNo,
  type Cells,
  type FormCopy,
} from "../8933/cells.js";
import { supplierElectedToYou } from "../8933/election.js";
import {
  OWNER_ROWS,
  SUPPLIER_COLUMNS,
  supplierGridCells,
  type GridKeys,
} from "../8933/supplierGrid.js";

/* Line 8's keys (8933/supplierGrid.ts). */
export const SCHEDULE_F_GRID: GridKeys = {
  prefix: "1.part1.8_",
  supplierName: (column) => `1.part1.8_supplier_${column}`,
  owner: "utilization_facility_owner",
  used: "utilized",
  all: "all",
};

/* Line 11: "If the total for column (h) is less than 25,000 metric tons, have you verified with the supplier ...". */
export const MINIMUM_CAPTURE_TONS = 25_000;

const NO_MARKET_GAP =
  "\"Don't complete this schedule unless you answered 'Yes' to the questions on lines 5c(1) and 5c(2)\" (irs-8933-schf-face-2025::sec::face-part-i::b02), and one is No.";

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
    value.owners,
  );
  const below = tonsBelowMinimum(value);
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

/* Line 8's column (h) total is below 25,000 metric tons. */
function tonsBelowMinimum(value: CarbonOxideUtilizationFactValue): boolean {
  const delivered = value.owners.flatMap((owner) =>
    owner.deliveries.map((each) => each?.delivered),
  );
  return sum(...delivered) < MINIMUM_CAPTURE_TONS;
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
): Cells {
  const contract = certification.ownerWasSupplier ? undefined : certification.bindingContract;
  const other = value.uses.otherCommercial;
  const noMarket = other !== undefined && !(other.marketAttested && other.statementAttached);
  const tons: Cells = noMarket
    ? gapCells(PART_III_TONS, unsupported(NO_MARKET_GAP))
    : {
        [PART_III_TONS[0]!]: tonsText(certification.qualifiedReceived),
        [PART_III_TONS[1]!]: tonsText(certification.qualifiedUtilized),
        [PART_III_TONS[2]!]: tonsText(certification.nonqualifiedUtilized),
      };
  return withPrefix("2.part3.", {
    "1_owner_name": value.owner.name,
    "2_owner_address": value.owner.address,
    "3_owner_ein": value.owner.tin,
    "4_supplier_name": certification.supplier.name,
    "5_supplier_ein": certification.supplier.ein,
    "6_capture_facility_name_location": certification.supplier.facilityNameAndLocation,
    "7_industrial_facility_type": certification.supplier.industrialFacilityType,
    "8_you_were_a_supplier": certification.ownerWasSupplier,
    ...yesNo("9_binding_contract_attested", contract?.attested),
    "10_contract_date": usDate(contract?.date),
    ...tons,
    "14_supplier_election_attested": supplierElectedToYou(inputs, certification.supplier.ein, [
      "utilization",
    ]),
  });
}

/* Every Schedule F: for each facility, one for each Part III supplier (or one with none). */
export function scheduleFCopies(inputs: ResolverInputs): FormCopy[] {
  return getCarbonOxideUtilizationFacts(inputs.facts).flatMap(({ key, value }) => {
    const suppliers = supplierCells(value);
    const shared = { ...facilityCells(value), ...suppliers.cells, ...lcaCells(value) };
    const parts = value.supplierCertifications.map((each) => supplierPartIII(inputs, value, each));
    return (parts.length > 0 ? parts : [{}]).map((partIII, index) => ({
      key: index === 0 ? key : `${key}#${index + 1}`,
      cells: { ...shared, ...partIII },
      waiting: index === 0 && suppliers.waiting,
    }));
  });
}
