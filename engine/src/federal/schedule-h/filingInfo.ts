import type {
  HouseholdFutaEmployeeFactValue,
  StateUnemploymentFactValue,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

export interface HouseholdEmployee {
  name: string;
  socialSecurityWages: number;
  medicareWages: number;
  federalTaxWithheld: number;
}

/* Lines 15 and 20: one employee's cash wages for FUTA (facts/kinds/householdEmployment.ts). */
export type HouseholdFutaEmployee = HouseholdFutaEmployeeFactValue;

/* Line 17: one state account and rate period, in the order recorded. */
export type StateUnemploymentRow = StateUnemploymentFactValue;

export interface ScheduleHFilingInfo extends BaseFilingInfo {
  householdEmployees?: readonly HouseholdEmployee[];
  householdEmployerEin?: string;
  /** Line C / line 9: $1,000+ cash wages in any quarter of 2024 or 2025. */
  householdPaid1000InAQuarter?: boolean;
  /** Lines 15 and 20: every household employee's cash wages for FUTA. */
  householdFutaEmployees?: readonly HouseholdFutaEmployee[];
  /** True while an employee with a household W-2 has no FUTA wages fact (lines 15 and 20 wait). */
  householdFutaWagesWait?: boolean;
  /** Lines 10, 13, 14, 17 and the worksheets: the state unemployment accounts. */
  householdStateUnemployment?: readonly StateUnemploymentRow[];
  /** True while no state account is recorded and no answer says none was paid (line 10 waits). */
  householdStateAccountWait?: boolean;
  /** Line 11, as stated. */
  householdStateContributionsPaidOnTime?: boolean;
  /** Line 12, as stated. */
  householdFutaWagesAllStateTaxable?: boolean;
}
