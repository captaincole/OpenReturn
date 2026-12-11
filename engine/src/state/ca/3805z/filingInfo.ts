import type {
  CaEnterpriseZoneIncomeItem,
  CaEnterpriseZoneNolCarryover,
} from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { SectionAAmounts } from "./lines.js";

/* The business fact once every answer the form reads is in (resolveInfo.ts). */
export interface EnterpriseZoneBusiness {
  name: string;
  address: string;
  zoneName: string;
  role: "operator" | "investor";
  /* Items E to H: an operator's only. */
  activityCode?: string;
  employeesInZone?: number;
  grossReceipts?: number;
  totalAssetValue?: number;
  /* Worksheet I, Section A: the amounts, "entirely_within_zone", or undefined for an investor. */
  sectionA?: SectionAAmounts | "entirely_within_zone";
  incomeItems: CaEnterpriseZoneIncomeItem[];
  throughDisregardedEntity: boolean;
}

/* What FTB 3805Z reads. A field is undefined while its answer waits. */
export interface EnterpriseZoneInputs {
  business?: EnterpriseZoneBusiness;
  /*
   * Schedule Z line 8B column (b): the stated carryover less the part the
   * taxpayer states ran out before 2025 (resolveInfo.ts, decision 3805z-1).
   * Undefined while the amount, its earliest year or its parts wait.
   */
  hiringCarryover?: number;
  /* The part of hiringCarryover whose period ends with 2025 (0 from a year after 2015). */
  hiringEndsIn2025?: number;
  /* Earliest origination year of the hiring credit carryover, as stated. */
  hiringCreditOriginationYear?: number;
  /*
   * Schedule Z line 9B column (b): the stated carryover, 0 when its period
   * ran out with no extension, or less the part that ran out past an extension
   * (resolveInfo.ts, decision 3805z-1).
   */
  salesTaxCarryover?: number;
  /* The part of salesTaxCarryover whose extended period ends with 2025. */
  salesEndsIn2025?: number;
  /*
   * CA_BUSINESS_CREDIT_REFUNDABLE_ELECTION_KEY: the FTB 3870 election. Not
   * asked here: unstated is no election (line 1d).
   */
  refundableElection?: boolean;
  /* Worksheet II column (b). */
  nolCarryovers?: CaEnterpriseZoneNolCarryover[];
}

/*
 * FTB 3805Z reads its inputs here. Schedule P (540), Form 540 lines 43 to 45,
 * Schedule S, FTB 3801-CR and FTB 3804-CR read the credit it lets the return
 * use through creditUsed.ts.
 */
export interface Form3805ZFilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  enterpriseZone?: EnterpriseZoneInputs;
}
