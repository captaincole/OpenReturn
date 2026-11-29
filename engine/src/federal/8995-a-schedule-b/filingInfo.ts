import type { QbiAggregationFact } from "../../facts/index.js";
import type { QbiFilingInfo } from "../qbi/filingInfo.js";

/* The rows are QBI businesses (Form 8995-A's resolver fills the QBI slots). */
export interface Form8995AScheduleBFilingInfo extends QbiFilingInfo {
  /* The stated aggregations, in the order recorded; undefined with none. Form 8995-A reads them too. */
  qbiAggregations?: QbiAggregationFact[];
}
