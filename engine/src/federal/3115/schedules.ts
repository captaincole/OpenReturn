/*
 * Schedules D and E: long-term contracts, inventories, the method of cost
 * allocation, and depreciation. Each is printed only for a change that
 * states it (Table B, irs-3115-inst-2025::sec::line-1a::b02).
 */

import type {
  AccountingMethodChangeFactValue,
  CostCell,
  CostMark,
  IdentificationMethod,
  InventoryMethodColumn,
  ValuationMethod,
} from "../../facts/kinds/accountingMethodChange.js";
import { roundDollars } from "../../money.js";
import { fromChange, yesNo, type Bindings } from "./cells.js";
import { partTwoInventories } from "./lines.js";

/* Section B rows 1 to 28 and Section C rows 1 to 11, as the catalog names them. */
const SECTION_B_ROWS = [
  "direct_material",
  "direct_labor",
  "indirect_labor",
  "officers_compensation",
  "pension_related_costs",
  "employee_benefits",
  "indirect_materials_supplies",
  "purchasing_costs",
  "handling_processing_assembly",
  "offsite_storage",
  "depreciation_amortization",
  "depletion",
  "rent",
  "other_taxes",
  "insurance",
  "utilities",
  "maintenance_repairs",
  "engineering_design",
  "rework_scrap_spoilage",
  "tools_equipment",
  "quality_control",
  "bidding_expenses",
  "licensing_franchise",
  "service_costs",
  "administrative_costs",
  "research_experimental",
  "interest",
  "other_costs",
];
const SECTION_C_ROWS = [
  "marketing_selling_advertising",
  "research_experimental",
  "bidding_expenses",
  "general_administrative",
  "income_taxes",
  "cost_of_strikes",
  "warranty_product_liability",
  "section_179_costs",
  "on_site_storage",
  "depreciation_amortization",
  "other_costs",
];

/*
 * "Check the appropriate boxes showing the costs that are or will be fully
 * included ... Mark 'N/A' in a box if those costs are not incurred by the
 * applicant. If a box is not checked, it is assumed that those costs are not
 * fully included" (irs-3115-face-2025::sec::section-b-direct-and-indirect-costs-required-to-be-allocated::b01).
 */
const CHECK = "X";
const NOT_INCURRED = "N/A";
const markText = (mark: CostMark | undefined) =>
  mark === "included" ? CHECK : mark === "not_incurred" ? NOT_INCURRED : undefined;

function costRows(
  page: number,
  section: "secb" | "secc",
  rows: readonly string[],
  cellOf: (change: AccountingMethodChangeFactValue, row: number) => CostCell | undefined,
): Bindings {
  const out: Record<string, unknown> = {};
  rows.forEach((name, index) => {
    const row = index + 1;
    const prefix = `${page}.schedd_part3_${section}.${row}_${name}`;
    out[`${prefix}_present`] = fromChange((change) => markText(cellOf(change, row)?.present));
    out[`${prefix}_proposed`] = fromChange((change) => markText(cellOf(change, row)?.proposed));
  });
  return out as Bindings;
}

/* Schedule D, Part I: long-term contracts (also Part III). */
function longTermContractBindings(): Bindings {
  const contracts = (change: AccountingMethodChangeFactValue) => change.longTermContracts;
  return {
    ...yesNo(
      "5.schedd_part1.2a_long_term_contracts_yes",
      "5.schedd_part1.2a_long_term_contracts_no",
      (change) => contracts(change)?.areLongTermContracts,
    ),
    // Line 2b: "If 'Yes,' do all the contracts qualify for the exception under section 460(e)?"
    ...yesNo(
      "5.schedd_part1.2b_all_qualify_460e_yes",
      "5.schedd_part1.2b_all_qualify_460e_no",
      (change) =>
        contracts(change)?.areLongTermContracts
          ? contracts(change)?.allQualifyForExemption
          : undefined,
    ),
    ...yesNo(
      "5.schedd_part1.2c_percentage_completion_yes",
      "5.schedd_part1.2c_percentage_completion_no",
      (change) => contracts(change)?.percentageOfCompletionCostToCost,
    ),
    // Line 2d after a Yes on 2c, line 2e after a No.
    ...yesNo(
      "5.schedd_part1.2d_simplified_cost_to_cost_yes",
      "5.schedd_part1.2d_simplified_cost_to_cost_no",
      (change) =>
        contracts(change)?.percentageOfCompletionCostToCost === true
          ? contracts(change)?.simplifiedCostToCost
          : undefined,
    ),
    ...yesNo(
      "5.schedd_part1.2e_exempt_contract_method_yes",
      "5.schedd_part1.2e_exempt_contract_method_no",
      (change) =>
        contracts(change)?.percentageOfCompletionCostToCost === false
          ? contracts(change)?.exemptContractPercentageOfCompletion
          : undefined,
    ),
    ...yesNo(
      "5.schedd_part1.3a_manufacturing_contracts_yes",
      "5.schedd_part1.3a_manufacturing_contracts_no",
      (change) => contracts(change)?.manufacturingContracts,
    ),
    ...yesNo(
      "5.schedd_part1.4a_cost_plus_contracts_yes",
      "5.schedd_part1.4a_cost_plus_contracts_no",
      (change) => contracts(change)?.costPlusContracts,
    ),
    ...yesNo(
      "5.schedd_part1.4b_federal_contracts_yes",
      "5.schedd_part1.4b_federal_contracts_no",
      (change) => contracts(change)?.federalContracts,
    ),
  };
}

const IDENTIFICATION_ROWS: ReadonlyArray<[string, IdentificationMethod]> = [
  ["specific_id", "specific_identification"],
  ["fifo", "fifo"],
  ["lifo", "lifo"],
  ["other_id", "other"],
];
const VALUATION_ROWS: ReadonlyArray<[string, ValuationMethod]> = [
  ["cost", "cost"],
  ["cost_or_market", "lower_of_cost_or_market"],
  ["retail_cost", "retail_cost"],
  ["retail_lcm", "retail_lower_of_cost_or_market"],
  ["other_valuation", "other"],
];
const COLUMNS: ReadonlyArray<[string, "present" | "proposed" | "notChanged"]> = [
  ["present_col_a", "present"],
  ["proposed_col_b", "proposed"],
  ["not_changed_col_c", "notChanged"],
];

/* Line 4a: one box for each method a column states; a column of goods not being changed only when there are any. */
function inventoryChartBindings(): Bindings {
  const out: Record<string, unknown> = {};
  const column = (change: AccountingMethodChangeFactValue, which: (typeof COLUMNS)[number][1]) =>
    partTwoInventories(change)?.[which] as InventoryMethodColumn | undefined;
  for (const [suffix, which] of COLUMNS) {
    for (const [row, method] of IDENTIFICATION_ROWS)
      out[`5.schedd_part2.4a_${row}_${suffix}`] = fromChange((change) =>
        partTwoInventories(change) ? column(change, which)?.identification === method : undefined,
      );
    for (const [row, method] of VALUATION_ROWS)
      out[`5.schedd_part2.4a_${row}_${suffix}`] = fromChange((change) =>
        partTwoInventories(change) ? column(change, which)?.valuation === method : undefined,
      );
  }
  return out as Bindings;
}

/* Schedule D, Part II: valuing inventories (also Part III); nothing for a change within LIFO (lines.ts). */
function inventoryBindings(): Bindings {
  const inventories = partTwoInventories;
  return {
    ...yesNo(
      "5.schedd_part2.3a_subject_to_263a_yes",
      "5.schedd_part2.3a_subject_to_263a_no",
      (change) => inventories(change)?.subjectToSection263A,
    ),
    // Line 3a: "If 'No,' go to line 4a."
    ...yesNo(
      "5.schedd_part2.3b_present_method_263a_compliant_yes",
      "5.schedd_part2.3b_present_method_263a_compliant_no",
      (change) =>
        inventories(change)?.subjectToSection263A
          ? inventories(change)?.presentMethodCompliesWith263A
          : undefined,
    ),
    ...inventoryChartBindings(),
    "5.schedd_part2.4b_ending_value_present_col_a": fromChange((change) =>
      roundDollars(inventories(change)?.endingValuePresent),
    ),
    "5.schedd_part2.4b_ending_value_proposed_col_b": fromChange((change) =>
      roundDollars(inventories(change)?.endingValueProposed),
    ),
    ...yesNo(
      "5.schedd_part2.6_afs_cost_offset_yes",
      "5.schedd_part2.6_afs_cost_offset_no",
      (change) => inventories(change)?.costOffsetMethod,
    ),
  };
}

/* Schedule E: a change in depreciation or amortization. */
function depreciationBindings(): Bindings {
  const depreciation = (change: AccountingMethodChangeFactValue) => change.depreciation;
  return {
    ...yesNo(
      "7.schede.1_cladr_depreciation_yes",
      "7.schede.1_cladr_depreciation_no",
      (change) => depreciation(change)?.cladr,
    ),
    ...yesNo("7.schede.2_capitalized_263a_yes", "7.schede.2_capitalized_263a_no", (change) =>
      depreciation(change)
        ? depreciation(change)?.capitalizedUnderSection !== undefined
        : undefined,
    ),
    "7.schede.2_capitalized_section": fromChange(
      (change) => depreciation(change)?.capitalizedUnderSection,
    ),
    ...yesNo("7.schede.3_election_made_yes", "7.schede.3_election_made_no", (change) =>
      depreciation(change) ? depreciation(change)?.electionMade !== undefined : undefined,
    ),
    "7.schede.3_election_made_description": fromChange(
      (change) => depreciation(change)?.electionMade,
    ),
    // Line 4b asks only for residential rental property.
    ...yesNo(
      "7.schede.4b_lived_before_renting_yes",
      "7.schede.4b_lived_before_renting_no",
      (change) => depreciation(change)?.livedInBeforeRenting,
    ),
    ...yesNo(
      "7.schede.4c_public_utility_yes",
      "7.schede.4c_public_utility_no",
      (change) => depreciation(change)?.publicUtilityProperty,
    ),
  };
}

export const scheduleBindings: Bindings = {
  ...longTermContractBindings(),
  ...inventoryBindings(),
  ...costRows(6, "secb", SECTION_B_ROWS, (change, row) => change.costAllocation?.sectionB[row]),
  // "Complete Section C only if the applicant is requesting to change its method for these costs" (form-3115-rev-12-2022-page-8::b01).
  ...costRows(7, "secc", SECTION_C_ROWS, (change, row) => change.costAllocation?.sectionC?.[row]),
  ...depreciationBindings(),
};
