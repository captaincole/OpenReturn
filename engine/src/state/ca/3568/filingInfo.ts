import type { CaNoIdDependentFactValue, DependentFactValue } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/* One FTB 3568: a claimed dependent with no SSN and no ITIN, and the stated answers. */
export interface Form3568Dependent {
  /* The dependent fact (dependent.<slug>): the name, date of birth and relationship. */
  dependentFactKey: string;
  dependent: DependentFactValue;
  /* The FTB 3568 answers (ca_no_id_dependent.<slug>); undefined while none is recorded. */
  answers?: Partial<CaNoIdDependentFactValue>;
}

/*
 * FTB 3568 reads its copies here, one form for each dependent. Form 540 (and
 * Form 540NR) line 10 reads the two key lists: the dependents whose SSN cell
 * reads "no id", and the dependents that line 10 leaves off.
 */
export interface Form3568FilingInfo extends BaseFilingInfo {
  /* Every claimed dependent with no SSN and no ITIN that the form may identify, in the order recorded. */
  form3568Dependents?: Form3568Dependent[];
  /* The copy being evaluated (state/ca/index.ts copies); absent: the first. */
  form3568CopyIndex?: number;
  /* Dependent fact keys whose line 10 SSN cell reads "no id": lines 2a and 2b let the form identify them. */
  form3568NoIdDependentKeys?: string[];
  /* Dependent fact keys with no SSN or ITIN that the form cannot identify (line 2a "No", 2b "Yes", or unfiled form). */
  form3568IneligibleDependentKeys?: string[];
  /* Supporting-documentation eligibility errors keyed by dependent fact key (lines.ts). */
  form3568DocumentGaps?: Record<string, string>;
}
