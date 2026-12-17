/*
 * Builds the return's Schedules A (Form 8911) with Form 4562 section 179
 * coordination applied (4562/refuelingSection179.ts). Separated from
 * resolveInfo.ts so both 8911/resolveInfo.ts and 8911-schedule-a/resolveInfo.ts
 * can call it without an import cycle.
 */

import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import {
  linkedRefuelingSection179,
  type RefuelingSection179Activity,
} from "../4562/refuelingSection179.js";
import { form7220Inputs } from "../7220/creditCheck.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import type { RefuelingScheduleA } from "./filingInfo.js";
import { withForm7220Check } from "./form7220.js";
import { hasBusinessPart, line9Of, propertiesClaiming, scheduleAOf } from "./properties.js";

/*
 * The Schedules A of the return, with each property's line 11 checked against
 * its linked Form 4562 asset, and its increased business rate against its
 * Form 7220 (form7220.ts).
 */
export function resolvedRefuelingSchedulesA(inputs: ResolverInputs): RefuelingScheduleA[] {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const activities: RefuelingSection179Activity[] = [
    ...statedBusinessesOnReturn(inputs.facts, joint).businesses,
    ...statedRentalsOnReturn(inputs.facts, joint).properties,
  ];
  const form7220 = form7220Inputs(inputs.facts, inputs.decisionByKey);
  return propertiesClaiming(inputs.facts).map((fact) => {
    const section179 = hasBusinessPart(fact.value)
      ? linkedRefuelingSection179(fact.key, fact.value, line9Of(fact.value), activities)
      : undefined;
    return withForm7220Check(scheduleAOf(fact, section179), form7220);
  });
}
