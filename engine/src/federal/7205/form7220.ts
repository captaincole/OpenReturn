/*
 * The Form 7220 a Form 7205 row needs. "Use Form 7220 to report information
 * for each facility that you're claiming increased credit or deduction
 * amounts for satisfying certain PWA requirements", Form 7205 among the forms
 * (irs-7220-inst-2025::sec::purpose-of-form::b01). Column 1(d) is met either
 * way: the installation "began prior to January 29, 2023", or the prevailing
 * wage and apprenticeship requirements are met
 * (irs-7205-inst-2025::sec::part-i-building-and-eep-information::b02; section
 * 179D(b)(3)(B), usc-26-2025::sec::s179d::b-3). "If you're claiming the
 * increased credit or deduction amounts and satisfy the BOC or the One
 * Megawatt exception, you're not required to file Form 7220"
 * (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01). The
 * One Megawatt exception is for a facility that generates electricity; section
 * 179D has none, so only the date excepts a row.
 *
 * The deduction is claimed once, in the year the EECBP is placed in service or
 * the year of the EEBRP's final certification (figures.ts rowEligibilityGap).
 * Section 179D has no prevailing wage rule for alteration or repair after that
 * (irs-7220-inst-2025::sec::part-ii::b01, DECISION 7220-2), so no row waits
 * for a yearly Form 7220 (purpose-of-form::b02).
 *
 * What waits and what is a gap: a row that waits (for its Form 7220, or for
 * its installation date) is left out of the form, as a malformed fact is, and
 * line 3 and the deduction it names on Schedule C or E wait with it. A
 * declined or mismatched Form 7220 makes the row's column 2(k) a gap, the base
 * amount included (figures.ts rowGap), and so line 3 and the activity's lines
 * that read it.
 */

import type { EnergyEfficientBuildingFact } from "../../facts/kinds/energyEfficientBuilding.js";
import { form7220CheckFor, type Form7220Check, type Form7220Inputs } from "../7220/creditCheck.js";

/* The beginning-of-construction (BOC) exception: installation begun before this day (part-i-building-and-eep-information::b02). */
export const PWA_START = "2023-01-29";

/* Whether a row needs a Form 7220: yes, no, or waits on its own building fact for the date that decides. */
export type Form7220Need = "needed" | "not_needed" | "waits";

/*
 * The row checks column 1(d) and its installation began on or after January
 * 29, 2023. With no date stated, a property placed in service before that day
 * began before it too; one placed in service from that day waits on the
 * building fact for installationBegan, the one date that decides, before it is
 * asked for a whole Form 7220 (as Schedule A (Form 8911) waits for its
 * construction date, 8911-schedule-a/form7220.ts).
 */
export function form7220Need(building: EnergyEfficientBuildingFact): Form7220Need {
  const { increasedAmountCriteriaMet, installationBegan, placedInService } = building.value;
  if (!increasedAmountCriteriaMet || placedInService < PWA_START) return "not_needed";
  if (installationBegan === undefined) return "waits";
  return installationBegan >= PWA_START ? "needed" : "not_needed";
}

/*
 * The row's Form 7220 check (7220/creditCheck.ts): the building fact while its
 * installation date is missing, nothing for a row that needs no Form 7220.
 */
export function buildingForm7220Check(
  building: EnergyEfficientBuildingFact,
  inputs: Form7220Inputs,
): Form7220Check {
  const need = form7220Need(building);
  if (need === "waits") return { wait: building.key };
  if (need === "not_needed") return {};
  return form7220CheckFor(building.key, "7205", "Form 7205 building", inputs);
}
