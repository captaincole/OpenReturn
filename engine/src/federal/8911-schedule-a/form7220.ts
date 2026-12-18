/*
 * Schedule A (Form 8911) and Form 7220. Line 13 "Yes" puts the business part
 * at 30% in place of 6% ("For property of a character subject to depreciation
 * (business/investment use property), the credit is 6% (30% if PWA
 * requirements are met)", irs-8911-inst-2025::sec::amount-of-credit::b01).
 * "You must file Form 7220 ... File a separate Form 7220 for each item of
 * qualified alternative fuel vehicle refueling property for which you are
 * claiming increased credit amounts" (irs-8911-inst-2025::sec::line-13::b01).
 *
 * Two cases need no Form 7220:
 * - Construction before January 29, 2023: line 13 is "Yes" with no PWA test
 *   (irs-8911-scha-face-2025::sec::face-part-ii::b01), and "If you're
 *   claiming the increased credit or deduction amounts and satisfy the BOC
 *   ... exception, you're not required to file Form 7220"
 *   (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01).
 * - The personal use part (Part III): its 30% is not an increase. Section
 *   30C(g)(1)(A) multiplies the credit only for property "of a character
 *   subject to an allowance for depreciation" (usc-26-2025::sec::s30c::g-1).
 * Section 30C has no One Megawatt exception: that exception is for energy
 * property that generates electricity, and section 30C(g) has none.
 */

import type { RefuelingPropertyFactValue } from "../../facts/kinds/refuelingProperty.js";
import { form7220CheckFor, type Form7220Inputs } from "../7220/creditCheck.js";
import type { RefuelingScheduleA } from "./filingInfo.js";
import { constructionBeforePwaRules } from "./lines.js";
import { hasBusinessPart, isThirdPartyOwned } from "./properties.js";

/* Form 7220 line 6: "Schedule A (Form 8911), Part II" (irs-7220-face-2025::sec::face-part-i::b01). */
const LINE_6 = "8911_schedule_a_part_ii";
const CREDIT_FORM = "Schedule A (Form 8911) property";

/*
 * The property claims the increased business rate on line 13 from its own
 * PWA answer: a business part, "Yes", and construction on or after January
 * 29, 2023. With no construction date the copy already waits on the property
 * fact (line 4), and the Form 7220 is asked once the date is known.
 */
export function claimsPwaIncrease(property: RefuelingPropertyFactValue): boolean {
  return (
    hasBusinessPart(property) &&
    property.meetsPwaRequirements === true &&
    property.constructionBeganDate !== undefined &&
    !constructionBeforePwaRules(property.constructionBeganDate)
  );
}

/*
 * The copy after its Form 7220 check. A copy that waits or has a gap of its
 * own keeps it, as Form 3468 does. With no Form 7220 for the property, lines
 * 14 and 16 wait and the copy names the pwa.facility key; with a declined or
 * wrong Form 7220, lines 14 and 16 are a gap (pwaGap). Lines 8 to 13 and
 * Part III do not depend on it.
 */
export function withForm7220Check(
  sheet: RefuelingScheduleA,
  inputs: Form7220Inputs,
): RefuelingScheduleA {
  if (!claimsPwaIncrease(sheet.property)) return sheet;
  if (sheet.amountsWait || sheet.section179Gap !== undefined) return sheet;
  if (isThirdPartyOwned(sheet.property)) return sheet;
  const check = form7220CheckFor(sheet.factKey, LINE_6, CREDIT_FORM, inputs);
  if (check.wait !== undefined) {
    const lines = { ...sheet.lines, line14: undefined, line16: undefined };
    return { ...sheet, lines, amountsWait: true, waitingKeys: [check.wait] };
  }
  return check.gap === undefined ? sheet : { ...sheet, pwaGap: check.gap };
}
