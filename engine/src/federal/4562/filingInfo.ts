import type {
  ActivityDepreciation,
  BusinessFactValue,
  FarmFactValue,
  RentalFactValue,
  ScopedDepreciation,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";

/* One business or rental with depreciation answers: Form 4562 and FTB 3885A read the same list. */
export type Form4562Activity = {
  factKey: string;
  /* The header's business or activity name. */
  name: string;
  depreciation: ActivityDepreciation;
} & (
  { kind: "business"; business: BusinessFactValue } | { kind: "rental"; rental: RentalFactValue }
);

/*
 * A farm whose Schedule F deducts vehicle expenses: its Form 4562 holds Part V
 * for the vehicles and the farm's stated depreciation (resolveInfo.ts farmCopies).
 */
export interface Form4562FarmActivity {
  factKey: string;
  name: string;
  kind: "farm";
  farm: FarmFactValue;
  depreciation: ScopedDepreciation;
}

export interface Form4562FilingInfo extends BaseFilingInfo {
  /* One Form 4562 per business or activity (irs-4562-inst-2025::sec::who-must-file::b01). */
  form4562Activities?: Array<Form4562Activity | Form4562FarmActivity>;
  /* Which activity this copy is for (renderCopies sets it); absent means the first. */
  form4562CopyIndex?: number;
}
