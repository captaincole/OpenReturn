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
  /** Line 17a; line 26a's main home; line 21a when all Section B property is at this home. */
  homeEnergyMainHomeInUs?: boolean;
  /** Line 17b. */
  homeEnergyOriginalUser?: boolean;
  /** Section A: the taxpayer owned the main home during 2025. */
  homeEnergyOwnsMainHome?: boolean;
  /** Line 21a, when asked. */
  homeEnergyResidenceInUs?: boolean;
  /** Line 21b. */
  homeEnergyPlacedInServiceByYou?: boolean;
  /** Line 26a: the audit's inspection and written report. */
  homeEnergyAuditQualifies?: boolean;
  /** A business on the return uses part of the home (a home office): each item's nonbusiness share is asked. */
  homeEnergyBusinessUse?: boolean;
  /** Which main home this copy is for (renderCopies sets it): 1 is the spouse's; absent is the taxpayer's. */
  form5695Copy?: number;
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
