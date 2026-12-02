import type {
  CleanEnergyPropertyFactValue,
  EnergyImprovementItem,
  EnergyInvoiceFactValue,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

export interface Form5695FilingInfo extends BaseFilingInfo {
  energyItems?: readonly EnergyImprovementItem[];
  /** Every invoice with an item, in the order recorded (line 21c homes, line 32b). */
  energyInvoices?: readonly EnergyInvoiceFactValue[];
  /** Lines 17a and 21a. */
  homeEnergyMainHomeInUs?: boolean;
  /** Lines 17b and 21b. */
  homeEnergyOriginalUser?: boolean;
  /** Line 17c. */
  homeEnergyLastsFiveYears?: boolean;
  /** Line 17e. */
  homeEnergyNewConstruction?: boolean;
  /** Line 25a: the enabling property and the property it enables were both installed in 2025. */
  homeEnergyEnablingBothIn2025?: boolean;
  /** Part I: the property facts, in the order recorded. */
  cleanEnergyProperty?: readonly CleanEnergyPropertyFactValue[];
  /** Line 12: the 2024 Form 5695 line 16. */
  cleanEnergyCarryforward?: number;
}
