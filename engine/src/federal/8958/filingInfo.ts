import type { BaseFilingInfo } from "../../filingInfo.js";
import type { Form8958Table } from "./form.js";
import type { Form8958Shares } from "./shares.js";

export interface Form8958FilingInfo extends BaseFilingInfo {
  /* The rows of lines 1–12; undefined when the form does not file. */
  form8958?: Form8958Table;
  /* What the items give the return, by Form 1040 line (shares.ts); undefined when the form does not file. */
  form8958Shares?: Form8958Shares;
  /* The filer's own yes (COMMUNITY_PROPERTY_KEYS.splitsIncome): each kind of income needs an item. */
  splitsCommunityIncome?: boolean;
}
