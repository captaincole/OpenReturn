/*
 * Schedule B (Form 8933), the disposal operator certification: "Use Schedule
 * B (Form 8933) if you're the operator (or designated operator) of a
 * geological disposal site ... Don't use this schedule if carbon oxide was
 * injected for enhanced oil or natural gas recovery"
 * (irs-8933-inst-2025::sec::schedule-b-disposal-operator-certification::b01).
 * One for each operator fact of a geological disposal site.
 */

import { getCarbonOxideOperatorFacts, type DisposalOperatorFactValue } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import { gapCells, monthYear, withPrefix, type Cells, type FormCopy } from "../8933/cells.js";
import {
  disposalOperatorGap,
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

/* Line 10's keys (8933/supplierGrid.ts). */
export const SCHEDULE_B_GRID: GridKeys = {
  prefix: "1.line.10_",
  supplierName: (column) => `1.line.10_supplier_${column}`,
  owner: "disposal_site_owner",
  used: "stored",
  all: "all_suppliers",
};

/* Line 9, rows A to C. */
function supplierRows(value: DisposalOperatorFactValue): Cells {
  const cells: Cells = {};
  value.suppliers.slice(0, SUPPLIER_COLUMNS.length).forEach((supplier, index) => {
    const row = `row_${OWNER_ROWS[index]}_`;
    cells[`${row}carbon_oxide_supplier`] = supplier.name;
    cells[`${row}supplier_ein`] = supplier.ein;
    cells[`${row}capture_facility_name_location`] = supplier.captureFacilityNameAndLocation;
    cells[`${row}irs_registration_number`] = supplier.registrationNumber;
    cells[`${row}epa_eggrt_id`] = supplier.eggrtId;
    cells[`${row}supplied_nonqualified_carbon_oxide`] = supplier.suppliedNonqualified;
  });
  return withPrefix(`${PAGE_1}9_`, cells);
}

function scheduleBCells(inputs: ResolverInputs, value: DisposalOperatorFactValue): Cells {
  const site: Cells = {
    "2_disposal_site_name_location": value.nameAndLocation,
    "3_site_operator_name_ein": `${value.operator.name}, ${value.operator.ein}`,
    "4_other_operator_companies_purpose": value.otherOperators,
    "5a_irs_registration_numbers": value.registrationNumbers,
    "5b_epa_eggrt_id_numbers": value.eggrtIds,
    "6_injection_start_date": monthYear(value.injectionBegan),
    "7_figures_consistent_with_epa_mrv": value.consistentWithMrv,
  };
  const grid = supplierGridCells(
    SCHEDULE_B_GRID,
    value.suppliers.map((supplier) => supplier.name),
    value.owners,
  );
  const certGap = disposalOperatorGap(value);
  const negativeGap =
    hasNegativeStorageDelivery(value.owners) && recaptureEvents(inputs).length === 0
      ? NEGATIVE_STORED_RECAPTURE_GAP
      : undefined;
  if (certGap !== undefined) {
    for (const key of totalRowKeys(SCHEDULE_B_GRID)) {
      if (typeof grid[key] !== "object") grid[key] = unsupported(certGap);
    }
  } else if (negativeGap !== undefined) {
    Object.assign(
      grid,
      gapCells(
        usedTotalKeys(SCHEDULE_B_GRID, value.owners, (delivery) => delivery.used < 0),
        unsupported(negativeGap),
      ),
    );
  }
  return {
    ...siteOwnerRows(`${PAGE_1}1_`, "disposal_site_owner", value.owners),
    ...withPrefix(PAGE_1, site),
    ...supplierRows(value),
    ...grid,
    "1.line.11_attest_conforms_epa_filings": value.attestsConformity,
  };
}

/* Every Schedule B, in the order the facts were recorded. */
export function scheduleBCopies(inputs: ResolverInputs): FormCopy[] {
  return getCarbonOxideOperatorFacts(inputs.facts).flatMap(({ key, value }) =>
    value.site === "geological_disposal"
      ? [{ key, cells: scheduleBCells(inputs, value), waiting: false }]
      : [],
  );
}

export const scheduleBFactKeys = (inputs: ResolverInputs) =>
  getCarbonOxideOperatorFacts(inputs.facts)
    .filter(({ value }) => value.site === "geological_disposal")
    .map((fact) => fact.key);
