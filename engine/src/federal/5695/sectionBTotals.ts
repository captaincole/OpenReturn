/* Form 5695 lines 28, 29h and 31: the yearly limits and the limit based on tax liability. */

import type { FormAccessor } from "../../defineForm.js";
import type { EnergyImprovementItem } from "../../facts/index.js";
import { numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { computeEnergyCreditLimit } from "../../worksheets/energyCreditLimit.js";
import { auditItems, sectionAItems, sectionBItems, type Info } from "./formRows.js";
import { sharedCreditGap } from "./limits.js";
import { isSpouseHomeCopy } from "./mainHomes.js";
import {
  allocatedLimit,
  credit,
  enablingQualifies,
  paidByAllOccupants,
  sharedWithOccupants,
} from "./partII.js";

/* Line 28: "Enter the smaller of line 27 or $1,200". */
export const YEARLY_LIMIT = 1_200;
/* Line 29h: "Do not enter more than $2,000". */
export const HEAT_PUMP_LIMIT = 2_000;

/* The items of lines 18a, 19a, 19f, 20a, 20b, 22a, 22b, 23a, 23b, 24a, 24b, 25c and 26b. */
function line27Items(info: Info): EnergyImprovementItem[] {
  return [
    ...sectionAItems(info, "insulation"),
    ...sectionAItems(info, "exterior_door"),
    ...sectionAItems(info, "window_skylight"),
    ...sectionBItems(info, "central_air_conditioner"),
    ...sectionBItems(info, "water_heater"),
    ...sectionBItems(info, "furnace_boiler"),
    ...(enablingQualifies(info) ? sectionBItems(info, "enabling_property") : []),
    ...auditItems(info),
  ];
}

/*
 * Line 28. With joint occupants: "If the total on line 27 is more than $1,200,
 * then the credit allocable to you is further limited. Multiply $1,200 by a
 * fraction. The numerator is the sum of the amounts on lines 18a, 19a, 19f,
 * 20a, 20b, 22a, 22b, 23a, 23b, 24a, 24b, 25c, and 26b. The denominator is the
 * total amount paid by you and all other occupants for the corresponding
 * properties. Enter the result on line 28"
 * (irs-5695-inst-2025::sec::section-b-residential-energy-property::b04).
 */
export function line28(line27: number | undefined, info: Info): number | undefined {
  if (line27 === undefined) return undefined;
  const items = line27Items(info);
  if (line27 <= YEARLY_LIMIT || !sharedWithOccupants(items)) return Math.min(line27, YEARLY_LIMIT);
  const paid = sum(...items.map((item) => item.cost));
  return roundDollars((YEARLY_LIMIT * paid) / paidByAllOccupants(items));
}

/*
 * Line 29h: 30% of line 29g, at most $2,000. With joint occupants: "Multiply
 * $2,000 by a fraction. The numerator is the amount on line 29g. The
 * denominator is the total amount paid by you and all other occupants for the
 * item of property" (section-b-residential-energy-property::b04, b05).
 */
export function line29h(line29g: number | undefined, info: Info): number | undefined {
  const items = [
    ...sectionBItems(info, "heat_pump"),
    ...sectionBItems(info, "heat_pump_water_heater"),
    ...sectionBItems(info, "biomass_stove_boiler"),
  ];
  return allocatedLimit(credit(line29g, HEAT_PUMP_LIMIT), items, HEAT_PUMP_LIMIT);
}

/*
 * Line 31, the Energy Efficient Home Improvement Credit Limit Worksheet
 * (irs-5695-inst-2025::sec::energy-efficient-home-improvement-credit-limit::b01):
 * Form 1040 line 18 less Schedule 3 lines 6l, 1, 2, 6d, 3 and 4; -0- when zero or less.
 * A credit it subtracts that is a gap makes line 31 a gap with its reason: the
 * accessor reads a gap as blank, and a blank would raise the limit.
 */
export function line31(form: FormAccessor<object>, info: Info): number | Unsupported | undefined {
  const tax = numberOrBlank(form["form-1040.line.18"]);
  // The spouse's copy stops at line 30: the taxpayer's copy holds the combined amount.
  if (isSpouseHomeCopy(info)) return undefined;
  if (numberOrBlank(form["form-5695.3.line.30"]) === undefined) return undefined;
  // Before line 18: the same gap can reach Form 1040 line 18, which the accessor reads as blank.
  const gap = sharedCreditGap(form, info);
  if (gap !== undefined) return unsupported(`Line 31's worksheet subtracts ${gap}`);
  if (tax === undefined) return undefined;
  return computeEnergyCreditLimit({
    tax,
    form8978Amount: numberOrBlank(form["schedule-3.0.line.6l"]),
    foreignTaxCredit: numberOrBlank(form["schedule-3.0.line.1"]),
    dependentCareCredit: numberOrBlank(form["schedule-3.0.line.2"]),
    elderlyOrDisabledCredit: numberOrBlank(form["schedule-3.0.line.6d"]),
    educationCredits: numberOrBlank(form["schedule-3.0.line.3"]),
    retirementSavingsCredit: numberOrBlank(form["schedule-3.0.line.4"]),
  }).line3;
}

/* Line 32: the smaller of lines 30 and 31; line 31's gap stays a gap here. */
export function line32(form: FormAccessor<object>, info: Info): number | Unsupported | undefined {
  const line30 = numberOrBlank(form["form-5695.3.line.30"]);
  const limit = line31(form, info);
  if (typeof limit === "object") return limit;
  return line30 === undefined || limit === undefined ? undefined : Math.min(line30, limit);
}
