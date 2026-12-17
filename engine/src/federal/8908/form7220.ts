/*
 * The Form 7220 a Form 8908 home needs. "If you are claiming a credit on line
 * 3b or 4b, you must complete and attach to your tax return new Form 7220"
 * (irs-8908-inst-2025::sec::part-iii::b01), "to establish compliance with the
 * prevailing wage requirements and to claim the increased credit amount for
 * each home" (line-3::b01, line-4::b01). One home is one facility: the term
 * "also includes ... residence" (irs-7220-inst-2025::sec::purpose-of-form::b01).
 *
 * No exception applies. The beginning-of-construction (BOC) and One Megawatt
 * exceptions (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01)
 * come from credits whose statute has them; section 45L(g) has neither: the
 * increased amount needs only the prevailing wage requirements
 * (usc-26-2025::sec::s45l::g-1, ::g-2). The credit is claimed once, in the year
 * the home is acquired, and section 45L has no prevailing wage rule for
 * alteration or repair (irs-7220-inst-2025::sec::part-ii::b01, DECISION
 * 7220-2), so no home waits for a yearly Form 7220
 * (irs-7220-inst-2025::sec::purpose-of-form::b02).
 *
 * While any home waits for its Form 7220, lines 1 to 6 and line 8 of the form
 * are blank, the homes on other lines included (resolveInfo.ts). A declined or
 * mismatched Form 7220 makes the home's line 3b or 4b a gap, the whole line
 * with any other home on it, and line 8.
 */

import type { EnergyEfficientHomeFact } from "../../facts/kinds/energyEfficientHome.js";
import { form7220CheckFor, type Form7220Check, type Form7220Inputs } from "../7220/creditCheck.js";

/* A multifamily home that meets the prevailing wage requirements: line 3 or line 4 (lines.ts CREDIT_ROWS). */
export const needsForm7220 = (home: EnergyEfficientHomeFact): boolean =>
  home.value.program === "multifamily_new_construction" && home.value.prevailingWage === true;

/* The home's Form 7220 check (7220/creditCheck.ts); nothing for a home that needs none. */
export const homeForm7220Check = (
  home: EnergyEfficientHomeFact,
  inputs: Form7220Inputs,
): Form7220Check =>
  needsForm7220(home) ? form7220CheckFor(home.key, "8908", "Form 8908 home", inputs) : {};
