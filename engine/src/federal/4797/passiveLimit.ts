/*
 * Form 4797 with the passive activity loss limit. "If you have an overall loss
 * from passive activities and you report a loss on an asset used in a passive
 * activity, use Form 8582 ... to see how much loss is allowed before entering it
 * on Form 4797" (irs-4797-inst-2025::sec::passive-loss-limitations::b01). The
 * allowed loss is Form 8582 Part VIII column (c) or Part IX column (e)
 * (irs-8582-inst-2025::sec::how-to-report-allowed-losses::b02), and it goes on
 * the line of the loss: "Enter any allowed losses for Form 4797 or Form 8949 on
 * the appropriate line. ... On Form 4797, enter 'PAL' to the left of the entry
 * space (for example, line 2 or line 10)" (how-to-report-allowed-losses::b05).
 * The unallowed loss stays off Form 4797; Form 8582 Part VII carries it forward.
 *
 * The limit is figured once, by Form 8582's own allocation (8582/allocation.ts),
 * from its lines 3 and 9 at evaluation. Form 4797's resolver keeps every loss in
 * full: Form 8582 Parts IV and V take the full loss (part-iv-2::b01).
 */

import { sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { ActivitiesInfo, OtherForm } from "../8582/activities.js";
import { lossAllocation, type FieldReader, type LossAllocation } from "../8582/allocation.js";
import { form8582GapOf } from "../8582/formGaps.js";
import type { MagiGapInfo } from "../8582/magiGap.js";
import { scaledRatios, sharesOf } from "../8582/ratios.js";
import { form4797Lines, type Form4797Inputs, type Form4797Lines } from "./lines.js";
import type { PlacedProperty } from "./properties.js";

export interface PassiveLimit {
  /* What lines.ts reads, with every loss in full. */
  inputs: Form4797Inputs;
  /*
   * For each property of inputs.properties: the fact key of the passive rental
   * whose loss on line 2 or 10 it is, else undefined.
   */
  activities: Array<string | undefined>;
  /* A loss row's activity is not answered yet: lines 7 to 18b wait while Cade asks. */
  waits: boolean;
}

/* What the limit reads besides Form 4797's own figures: Form 8582's activities and gaps. */
export type PassiveLimitInfo = {
  form4797?: Form4797Lines;
  form4797PassiveLimit?: PassiveLimit;
} & ActivitiesInfo &
  MagiGapInfo;

const FORM_OF_PART: Record<"part_i" | "part_ii", OtherForm> = {
  part_i: "form4797_part_i",
  part_ii: "form4797_part_ii",
};

/*
 * The unallowed loss of an activity on one part of Form 4797: Part VII column
 * (c) when Part VIII lists the activity with its whole loss on that part, or
 * Part IX column (d) of that part. Undefined when neither lists it there: its
 * loss on that part is allowed in full (how-to-report-allowed-losses::b01).
 */
export function unallowedOn(
  allocation: LossAllocation,
  activity: string,
  form: OtherForm,
): number | undefined {
  const row = allocation.part8.find((each) => each.factKey === activity);
  if (row) return row.lossForm === form ? row.unallowed : undefined;
  const split = allocation.part9?.find((each) => each.factKey === activity);
  return split?.blocks.find((block) => block.form === form)?.unallowed;
}

const PART_NAMES = {
  part_i: { name: "Part I", line: "2" },
  part_ii: { name: "Part II", line: "10" },
} as const;

interface Share {
  index: number;
  unallowed: number;
}

/*
 * One activity's loss rows on one part, each with its part of the unallowed
 * loss: each loss's share, as Parts VII and IX share by ratio, the last row the
 * remainder. A string when the unallowed loss is more than the rows' losses
 * (the rest of the part's loss is on another line, such as a Form 8824 amount).
 */
function sharesOnPart(
  properties: PlacedProperty[],
  activities: Array<string | undefined>,
  activity: string,
  part: "part_i" | "part_ii",
  unallowed: number,
): Share[] | string {
  const indices = properties.flatMap((each, index) =>
    activities[index] === activity && each.part === part && each.row.gainOrLoss < 0 ? [index] : [],
  );
  const losses = indices.map((index) => {
    const each = properties[index];
    return each.part === "part_iii" ? 0 : -each.row.gainOrLoss;
  });
  if (unallowed > sum(...losses)) {
    const { name, line } = PART_NAMES[part];
    return `Form 8582 leaves ${unallowed} of the activity's loss on Form 4797 ${name} unallowed, more than its losses on line ${line} (the rest is on another line, such as a Form 8824 amount); the engine enters the allowed loss only on line ${line}.`;
  }
  if (indices.length === 0) return [];
  const shares = sharesOf(scaledRatios(losses), unallowed);
  return indices.map((index, at) => ({ index, unallowed: shares[at] }));
}

/* A loss row with its allowed loss in column (g), marked "PAL" (how-to-report-allowed-losses::b05). */
function withAllowedLoss(property: PlacedProperty, unallowed: number): PlacedProperty {
  if (property.part === "part_iii") return property;
  const row = property.row;
  return {
    ...property,
    row: { ...row, description: `PAL ${row.description}`, gainOrLoss: row.gainOrLoss + unallowed },
  };
}

/*
 * The properties as Form 4797 enters them: each passive rental's loss on line 2
 * or 10 less its part of the unallowed loss, or a string with the gap.
 */
export function allowedProperties(
  properties: PlacedProperty[],
  activities: Array<string | undefined>,
  allocation: LossAllocation,
): PlacedProperty[] | string {
  const keys = [...new Set(activities.flatMap((each) => each ?? []))];
  const groups = keys.flatMap((activity) =>
    (["part_i", "part_ii"] as const).map((part) => ({ activity, part })),
  );
  const perGroup = groups.flatMap(({ activity, part }) => {
    const unallowed = unallowedOn(allocation, activity, FORM_OF_PART[part]);
    return unallowed === undefined
      ? []
      : [sharesOnPart(properties, activities, activity, part, unallowed)];
  });
  const gap = perGroup.find((each): each is string => typeof each === "string");
  if (gap !== undefined) return gap;
  const shares = new Map(
    perGroup
      .flatMap((each) => (typeof each === "string" ? [] : each))
      .map((each) => [each.index, each.unallowed]),
  );
  return properties.map((each, index) => {
    const unallowed = shares.get(index);
    return unallowed === undefined ? each : withAllowedLoss(each, unallowed);
  });
}

/*
 * Form 4797's lines after the limit: the resolver's lines with no passive loss
 * to limit; else a Form 8582 gap, undefined while Form 8582 or a sale's answer
 * waits, or the lines with each allowed loss.
 */
export function form4797AfterPassiveLimit(
  read: FieldReader,
  info: PassiveLimitInfo,
): Form4797Lines | Unsupported | undefined {
  const limit = info.form4797PassiveLimit;
  if (limit === undefined) return info.form4797;
  if (limit.waits) return undefined;
  const gap = form8582GapOf(read, info, { readsLine6: true, allocates: true });
  if (gap) return unsupported(`Form 8582: ${gap.reason}`);
  const allocation = lossAllocation(read, info);
  if (allocation === undefined) return undefined;
  const properties = allowedProperties(limit.inputs.properties, limit.activities, allocation);
  if (typeof properties === "string") return unsupported(properties);
  return form4797Lines({ ...limit.inputs, properties });
}
