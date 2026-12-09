/*
 * Schedule D (Form 8933), the recapture certification, one for each supplier
 * of a recapture event: "Complete a Part III for each supplier"
 * (irs-8933-schd-face-2025::sec::face-part-iii::b01). Each copy repeats Parts
 * I and II, the site and the leak, as the operator gives them to each owner
 * (face-part-ii-2::b02, line 13). A fact whose line 5 is not above zero files
 * no schedule ("Don't complete this schedule if a recapture event didn't
 * occur", face-part-ii::b01).
 */

import type {
  CarbonOxideRecaptureFact,
  CarbonOxideRecaptureFactValue,
  RecaptureSupplier,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import {
  gapCells,
  monthYear,
  percentText,
  splitText,
  tonsText,
  withPrefix,
  yesNo,
  type Cells,
  type FormCopy,
} from "../8933/cells.js";
import {
  recaptureEvents,
  recapturePartII,
  supplierRecapture,
  supplierRecaptureGap,
  TAX_YEAR,
  type RecapturePartII,
} from "../8933/recapture.js";
import { OWNER_ROWS } from "../8933/supplierGrid.js";

/* Part I line 1 columns (a) current year to (d) 3rd previous year; line 9 columns (d) to (h); rows A to C. */
const YEAR_COLUMNS = ["a", "b", "c", "d"];
const OWNER_COLUMNS = ["d", "e", "f", "g", "h"];
const YEAR_ROWS = ["a", "b", "c"];

/* Part I line 1: the tax years and each owner's row in each year. */
function partIOwners(value: CarbonOxideRecaptureFactValue): Cells {
  const cells: Cells = {};
  YEAR_COLUMNS.forEach((column, index) => {
    cells[`1_tax_year_col_${column}`] = String(TAX_YEAR - index);
  });
  value.owners.slice(0, OWNER_ROWS.length).forEach((years, row) => {
    years.forEach((owner, index) => {
      if (owner === undefined) return;
      const at = (what: string) => `1_row_${OWNER_ROWS[row]}_${what}_col_${YEAR_COLUMNS[index]}`;
      cells[at("owner_name")] = owner.name;
      cells[at("owner_ein")] = owner.ein;
      cells[at("owner_address")] = owner.address;
      cells[at("operating_interest_pct")] = percentText(owner.operatingInterestPercent);
    });
  });
  return withPrefix("0.part1.", cells);
}

/* Part I Section 2, lines 2 to 10. */
function partIProject(value: CarbonOxideRecaptureFactValue): Cells {
  const project = value.project;
  const eor = project.site === "enhanced_oil_recovery";
  return withPrefix("1.part1.", {
    "2_project_geological_disposal_site": !eor,
    "2_project_eor": eor,
    "3_site_name_and_location": project.nameAndLocation,
    "4a_eor_operator_name": project.eorOperator?.name,
    "4b_eor_operator_ein": project.eorOperator?.ein,
    "5_other_operators_and_purpose": project.otherOperators,
    "6a_irs_registration_numbers": project.registrationNumbers,
    "6b_epa_eggrt_id_numbers": project.eggrtIds,
    "7_date_injection_began": monthYear(project.injectionBegan),
    "8a_previously_certified_project_name": project.section43?.projectName,
    "8b_petroleum_engineer_certification_date": monthYear(project.section43?.certificationDate),
    ...yesNo("10_enhanced_natural_gas_recovery", eor ? project.naturalGasRecovery : undefined),
  });
}

const OVERFLOW_GAP = unsupported(
  "More than four owners (line 1) or five owners (line 9) go on an attached schedule (irs-8933-inst-2025::sec::instructions-for-schedules-a::b01), which the engine does not write, so the column (i) totals would add owners the schedule does not show.",
);

/* Column (i) of rows A to D, the totals over owners, or their gap when an owner does not fit. */
function totalCells(value: CarbonOxideRecaptureFactValue, figures: RecapturePartII): Cells {
  const keys = [...YEAR_ROWS.map((row) => `9${row}_total_col_i`), "9d_total_col_i"];
  if (value.owners.length > OWNER_ROWS.length || value.allocations.length > OWNER_COLUMNS.length)
    return gapCells(keys, OVERFLOW_GAP);
  const totals = [...figures.allocatedTotals, figures.line9Di];
  return Object.fromEntries(keys.map((key, index) => [key, tonsText(totals[index])]));
}

/* Part II lines 1 to 12. */
function partIICells(value: CarbonOxideRecaptureFactValue, figures: RecapturePartII): Cells {
  const page3: Cells = {};
  value.allocations.slice(0, OWNER_COLUMNS.length).forEach((owner, index) => {
    const column = OWNER_COLUMNS[index]!;
    const [first, second] = splitText(owner.name);
    page3[`9_owner_name_line1_col_${column}`] = first;
    page3[`9_owner_name_line2_col_${column}`] = second;
    page3[`9_owner_ein_col_${column}`] = owner.ein;
    page3[`9_qualified_carbon_oxide_col_${column}`] = owner.qualified;
    YEAR_ROWS.forEach((row, year) => {
      page3[`9${row}_allocation_col_${column}`] = tonsText(owner.tons[year]);
    });
    page3[`9d_total_allocation_col_${column}`] = tonsText(figures.ownerTotals[index]);
  });
  YEAR_ROWS.forEach((row, year) => {
    page3[`9${row}_year_prior_col_a`] = String(TAX_YEAR - 1 - year);
    page3[`9${row}_metric_tons_stored_col_b`] = tonsText(value.priorYearsStored[year]);
    page3[`9${row}_stored_co_subject_to_recapture_col_c`] = tonsText(
      figures.subjectToRecapture[year],
    );
  });
  return {
    ...withPrefix("1.part2.", {
      "1_total_metric_tons_stored": tonsText(value.storedThisYear),
      "2_metric_tons_leaked": tonsText(value.leaked),
      "3_leaked_will_migrate_to_atmosphere": tonsText(value.leakedWillMigrate),
      "5_carbon_oxide_subject_to_recapture": tonsText(figures.line5),
      "7_regulatory_agencies_notified": value.regulatoryAgencies,
    }),
    ...withPrefix("2.part2.", {
      ...page3,
      ...totalCells(value, figures),
      "9d_total_subject_to_recapture_col_c": tonsText(figures.line9Dc),
      "9e_tons_not_subject_to_recapture": tonsText(figures.line9E),
      "12_allocation_not_pro_rata": value.allocationNotProRata,
    }),
  };
}

const PART_III_TOTAL_KEYS = [
  "8d_total_tons_elected_col_f",
  "8e_credit_you_must_recapture_col_g",
  "8f_total_tons_not_elected_col_h",
  "8g_supplier_must_recapture_col_i",
];

/* Part III of one supplier. */
function partIIICells(
  value: CarbonOxideRecaptureFactValue,
  figures: RecapturePartII,
  supplier: RecaptureSupplier,
): Cells {
  const recapture = supplierRecapture(figures, value, supplier);
  const gap = supplierRecaptureGap(supplier);
  const totals: Cells =
    gap !== undefined
      ? gapCells(PART_III_TOTAL_KEYS, unsupported(gap))
      : {
          "8d_total_tons_elected_col_f": tonsText(recapture.line8D),
          "8e_credit_you_must_recapture_col_g": recapture.line8E,
          "8f_total_tons_not_elected_col_h": tonsText(recapture.line8F),
          "8g_supplier_must_recapture_col_i": recapture.line8G,
        };
  const cells: Cells = {
    "1_owner_name": value.owner.name,
    "2_owner_ein": value.owner.tin,
    "3_owner_address": value.owner.address,
    "4_supplier_name": supplier.name,
    "5_supplier_ein": supplier.ein,
    "6_capture_facility_name_location": supplier.facilityNameAndLocation,
    "7_industrial_facility_type": supplier.industrialFacilityType,
    "8_supplier_name": supplier.name,
    ...totals,
  };
  recapture.rows.forEach((row, index) => {
    const at = (what: string) => `8${YEAR_ROWS[index]}_${what}`;
    cells[at("year_col_a")] = String(row.year);
    cells[at("total_tons_stored_col_b")] = tonsText(row.stored);
    cells[at("tons_subject_to_recapture_col_c")] = tonsText(row.subject);
    cells[at("your_tons_subject_to_recapture_col_d")] = tonsText(row.yourTons);
    cells[at("credit_rate_col_e")] = row.rate;
    cells[at("tons_supplier_elected_col_f")] = tonsText(row.electedTons);
    cells[at("credit_supplier_elected_col_g")] = row.electedCredit;
    cells[at("tons_supplier_not_elected_col_h")] = tonsText(row.otherTons);
    cells[at("credit_supplier_not_elected_col_i")] = row.otherCredit;
  });
  return withPrefix("3.part3.", cells);
}

/* The copies of one recapture event: one for each supplier, or one with Parts I and II alone. */
function eventCopies({ key, value }: CarbonOxideRecaptureFact): FormCopy[] {
  const figures = recapturePartII(value);
  const shared = { ...partIOwners(value), ...partIProject(value), ...partIICells(value, figures) };
  if (value.suppliers.length === 0) return [{ key, cells: shared, waiting: false }];
  return value.suppliers.map((supplier, index) => ({
    key: index === 0 ? key : `${key}#${index + 1}`,
    cells: { ...shared, ...partIIICells(value, figures, supplier) },
    waiting: false,
  }));
}

/* Every Schedule D: the facts with a recapture event, in the order recorded. */
export function scheduleDCopies(inputs: ResolverInputs): FormCopy[] {
  return recaptureEvents(inputs).flatMap(eventCopies);
}
