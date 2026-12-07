/*
 * Schedule C (Form 8933), the EOR operator certification: "Use Schedule C
 * (Form 8933) if you're the operator (or designated operator) of an enhanced
 * oil or gas recovery project (EOR project) at which captured qualified carbon
 * oxide was injected during the year"
 * (irs-8933-inst-2025::sec::schedule-c-enhanced-oil-recovery-operator::b01).
 * One for each operator fact of an EOR project. Lines 13 to 16 follow lines
 * 10 and 12 as the face says (irs-8933-schc-face-2025::sec::face-part-ii::b02).
 */

import type { EorOperatorFactValue } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import {
  gapCells,
  monthYear,
  usDate,
  withPrefix,
  yesNo,
  type Cells,
  type FormCopy,
} from "../8933/cells.js";
import {
  eorOperatorGap,
  eorOperatorWaits,
  filedOperatorFacts,
  hasNegativeStorageDelivery,
  NEGATIVE_STORED_RECAPTURE_GAP,
} from "../8933/certifications.js";
import { recaptureEvents } from "../8933/recapture.js";
import {
  OWNER_ROWS,
  siteOwnerRows,
  SUPPLIER_COLUMNS,
  supplierGridCells,
  totalRowKeys,
  usedTotalKeys,
  type GridKeys,
} from "../8933/supplierGrid.js";

const PAGE_1 = "0.line.";

/* Line 20's keys (8933/supplierGrid.ts). */
export const SCHEDULE_C_GRID: GridKeys = {
  prefix: "1.line.20_",
  supplierName: (column) => `1.line.20_supplier_${column}_name`,
  owner: "eor_project_owner",
  used: "stored",
  all: "all_suppliers",
};

/* Line 19, rows A to C. */
function supplierRows(value: EorOperatorFactValue): Cells {
  const cells: Cells = {};
  value.suppliers.slice(0, SUPPLIER_COLUMNS.length).forEach((supplier, index) => {
    const row = `row_${OWNER_ROWS[index]}_`;
    cells[`${row}supplier_col_i`] = supplier.name;
    cells[`${row}supplier_ein_col_ii`] = supplier.ein;
    cells[`${row}capture_facility_name_col_iii`] = supplier.captureFacilityName;
    cells[`${row}capture_facility_location_col_iv`] = supplier.captureFacilityLocation;
    cells[`${row}provided_qualified_col_v`] = supplier.providedQualified;
    cells[`${row}supplied_nonqualified_col_vi`] = supplier.suppliedNonqualified;
  });
  return withPrefix("1.line.19_", cells);
}

/* Lines 12 to 16: suppressed when line 10 is No; otherwise Class VI wells, or with No to 12, the storage basis. */
function storageCells(value: EorOperatorFactValue): Cells {
  if (!value.wellsPermitted) return {};
  const classVi = value.classVi;
  const basis = classVi === undefined ? value.storageBasis : undefined;
  return {
    ...yesNo("12_epa_class_vi_wells", classVi !== undefined),
    "13_figures_consistent_with_epa_mrv": classVi?.consistentWithMrv,
    "14_class_vi_mrv_approval_date": usDate(classVi?.mrvApprovalDate),
    "15_secure_storage_subpart_rr": basis?.method === "subpart_rr",
    "15_secure_storage_iso_27916": basis?.method === "iso_27916",
    "16_subpart_rr_mrv_approval_date": usDate(
      basis?.method === "subpart_rr" ? basis.mrvApprovalDate : undefined,
    ),
  };
}

function scheduleCCells(inputs: ResolverInputs, value: EorOperatorFactValue): Cells {
  const section43 = value.section43;
  const project: Cells = {
    "2_eor_project_name_location": value.nameAndLocation,
    "3_project_operator_name_ein": `${value.operator.name}, ${value.operator.ein}`,
    "4_other_operator_companies_purpose": value.otherOperators,
    "5a_irs_registration_numbers": value.registrationNumbers,
    "5b_epa_eggrt_id_numbers": value.eggrtIds,
    "6_injection_start_date": monthYear(value.injectionBegan),
    "7_section_43_project_name_date":
      section43 && `${section43.projectName}, ${usDate(section43.certificationDate)}`,
    ...yesNo("9_enhanced_natural_gas_recovery", value.naturalGasRecovery),
    ...yesNo("10_injection_wells_permitted", value.wellsPermitted),
    ...storageCells(value),
  };
  const grid = supplierGridCells(
    SCHEDULE_C_GRID,
    value.suppliers.map((supplier) => supplier.name),
    value.owners,
  );
  const certGap = eorOperatorGap(value);
  const negativeGap =
    hasNegativeStorageDelivery(value.owners) && recaptureEvents(inputs).length === 0
      ? NEGATIVE_STORED_RECAPTURE_GAP
      : undefined;
  if (certGap !== undefined) {
    for (const key of totalRowKeys(SCHEDULE_C_GRID)) {
      if (typeof grid[key] !== "object") grid[key] = unsupported(certGap);
    }
  } else if (negativeGap !== undefined) {
    Object.assign(
      grid,
      gapCells(
        usedTotalKeys(SCHEDULE_C_GRID, value.owners, (delivery) => delivery.used < 0),
        unsupported(negativeGap),
      ),
    );
  }
  return {
    ...siteOwnerRows(`${PAGE_1}1_`, "eor_project_owner", value.owners),
    ...withPrefix(PAGE_1, project),
    ...supplierRows(value),
    ...grid,
    "1.line.21_attest_epa_iso_conformity": value.attestsConformity,
  };
}

/* Every Schedule C with qualified injection, in the order the facts were recorded. */
export function scheduleCCopies(inputs: ResolverInputs): FormCopy[] {
  return filedOperatorFacts(inputs).flatMap(({ key, value }) =>
    value.site === "enhanced_oil_recovery"
      ? [{ key, cells: scheduleCCells(inputs, value), waiting: eorOperatorWaits(value) }]
      : [],
  );
}

export const scheduleCFactKeys = (inputs: ResolverInputs) =>
  filedOperatorFacts(inputs)
    .filter(({ value }) => value.site === "enhanced_oil_recovery")
    .map((fact) => fact.key);
