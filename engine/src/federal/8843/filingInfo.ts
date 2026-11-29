import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8843Person } from "./person.js";

export interface Form8843FilingInfo extends BaseFilingInfo {
  /* One Form 8843 for each person who files one: the taxpayer, then the spouse on a joint return. */
  form8843People?: Form8843Person[];
  /* The copy being printed (spec.ts copies.select). */
  form8843CopyIndex?: number;
  /* Why every line is a gap: the decision files the form, and no fact states a claim. */
  form8843Gap?: string;
}
