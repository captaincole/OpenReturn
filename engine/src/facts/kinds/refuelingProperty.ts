/*
 * Form 8911 and Schedule A (Form 8911): the alternative fuel vehicle refueling
 * property credit, for example a home electric vehicle charger. One fact per
 * single item of property placed in service in the tax year: "complete and file
 * a separate Schedule A (Form 8911) for each item of qualified alternative fuel
 * vehicle refueling property" (irs-8911-inst-2025::sec::specific-instructions-for-form::b01).
 * A charging port is one item (IRS Publication 6027). The installer's invoice
 * gives the cost; the other answers are the taxpayer's.
 *
 * A credit from a partnership or an S corporation (K-1 box 15 or box 13, code
 * AO) is not a fact of this kind: Form 8911 line 2 reads the K-1 fact.
 */

import type { DepreciationAssetLink } from "./depreciation.js";
import type { PassiveCreditActivity } from "./generalBusinessCredit.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * Schedule A line 3b: a coordinate in decimal degrees as text, with its sign
 * when negative ("47.658812", "-117.426047"), at most six digits after the
 * point (the form has six boxes).
 */
export type DecimalDegrees = string;

export interface RefuelingPropertyFactValue {
  /*
   * Schedule A line 1: the IRS-issued registration number, only for an
   * elective payment election or a transfer election
   * (irs-8911-inst-2025::sec::specific-instructions-for-schedule-a::b01). Absent: no election.
   */
  registrationNumber?: string;
  /* Schedule A line 2a: "Level 2 home charger, garage", as the taxpayer names it. */
  description: string;
  /* Line 2b: the owner's name and TIN, only when the owner is not the filer. Absent: the filer owns it. */
  ownerName?: string;
  ownerTin?: string;
  /*
   * Line 3: the location, an address (3a, "if applicable") or the coordinates
   * (3b), or both. Line 6 finds the census tract from "the address or
   * coordinates on line 3" (irs-8911-inst-2025::sec::line-6::b01), so one of
   * them is asked.
   */
  address?: string;
  latitude?: DecimalDegrees;
  longitude?: DecimalDegrees;
  /* Line 5: the date the property was placed in service (operational), YYYY-MM-DD (line-5::b01). */
  placedInServiceDate: string;
  /*
   * Line 4: the date construction began, YYYY-MM-DD (line-4::b01). Before
   * January 29, 2023, line 13 is "Yes" with no further test. Absent: not
   * stated yet; Schedule A asks for it.
   */
  constructionBeganDate?: string;
  /*
   * Line 6a: the property's 11-digit census tract GEOID is in the IRS list of
   * eligible tracts (line-6::b01). False: no credit for this property.
   */
  eligibleCensusTract: boolean;
  /* Line 6b: the 11-digit census tract GEOID. Asked when line 6a is "Yes". */
  censusTractGeoid?: string;
  /*
   * Line 7: the certification or permit number from the local or state
   * government. "If there is no applicable certification and/or permit
   * number, do not fill out this line" (irs-8911-inst-2025::sec::line-7::b01). Absent: none.
   */
  permitNumber?: string;
  /*
   * Line 8: the cost of the single item, with the cost of the associated
   * property directly attributable to it (wall mount, panel and wiring used
   * only for it) and labor (IRS Publication 6027). A cost shared by several
   * items is split among them.
   */
  cost: number;
  /* Line 9: the business/investment use percentage, 0 to 100; 0 for a charger used only at home. */
  businessUsePercent: number;
  /*
   * Line 9: the months of business/investment use when the use changed in the
   * year; line 9 is the percentage times the months, divided by 12
   * (irs-8911-inst-2025::sec::line-9::b01). Absent: the whole year.
   */
  businessUseMonths?: number;
  /* Line 11: the section 179 expense deduction taken for the property on Form 4562 Part I (line-11::b01). Absent: none. */
  section179Deduction?: number;
  /*
   * Line 13: the property is part of a project that meets the prevailing wage
   * and apprenticeship requirements (line-13::b01). Needed only when line 10 is
   * above 0 and construction did not begin before January 29, 2023.
   */
  meetsPwaRequirements?: boolean;
  /* Line 17: installed on property used as the taxpayer's main home. Needed when line 9 is below 100%. */
  mainHome?: boolean;
  /*
   * The Form 4562 asset that depreciates the business part: the business or
   * rental fact and the 2025 asset's description, or "none" when no Form 4562
   * asset of the return holds it. "You must reduce the basis of the property by
   * the sum of the amounts entered on lines 16 and 21" (irs-8911-inst-2025::sec::basis-reduction::b01):
   * the asset's basis goes down by line 16, the credit of the business part.
   * Asked when the return has a 2025 asset it could be (federal/4562/creditBasis.ts).
   */
  depreciationAsset?: DepreciationAssetLink;
  /*
   * The business use is in a passive activity of the taxpayer (section 469): a
   * trade or business without material participation, or a rental. The
   * business credit then goes in Form 3800 column (d) and through Form
   * 8582-CR (federal/3800/ownBusinessUse.ts). Asked for business use when the
   * return has an activity that can be passive; absent otherwise (not passive).
   */
  passive?: boolean;
  /* The passive activity, for the Form 8582-CR worksheets; asked when passive is true. */
  passiveActivity?: PassiveCreditActivity;
  /*
   * Election not to claim the section 30C credit for this property
   * (usc-26-2025::sec::s30c::e-4; irs-8911-inst-2025::sec::basis-reduction::b01).
   * True: no Schedule A files for this property, no credit is claimed, and no
   * Form 4562 basis reduction applies. Absent or false: credit claimed.
   */
  electOut?: boolean;
}

export interface RefuelingPropertyFact {
  key: string;
  value: RefuelingPropertyFactValue;
}

const PROPERTY_CATEGORY = "other";
const PROPERTY_PREFIX = "refueling_property.";

export function makeRefuelingPropertyFactKey(propertySlug: string): string {
  return `${PROPERTY_PREFIX}${propertySlug}`;
}

export function isRefuelingPropertyFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PROPERTY_PREFIX && parts[1] !== "";
}

/* Every refueling property fact, in the order recorded: the order of the Schedules A. */
export function getRefuelingPropertyFacts(facts: ReadonlyArray<FactRow>): RefuelingPropertyFact[] {
  return facts
    .filter((row) => row.category === PROPERTY_CATEGORY && isRefuelingPropertyFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as RefuelingPropertyFactValue }));
}
