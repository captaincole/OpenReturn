/*
 * Form 8582 Parts IV and V: which Schedule E properties are passive activities,
 * the part each one goes in, and its amounts. Parts VI–VIII and Schedule E
 * line 22 read the same list (allocation.ts).
 *
 * irs-8582-inst-2025::sec::specific-instructions::b01: Part IV holds rental real
 * estate activities with active participation; Part V holds all other passive
 * activities (irs-8582-inst-2025::sec::part-v::b01). A rental's Form 4797 gain
 * or loss joins its row (part-iv-2::b01–b02), so its losses can be on two forms
 * (Part IX, allocation.ts).
 */

import type { RentalFactValue } from "../../facts/index.js";
import { numberOrBlank, roundDollars, sum } from "../../money.js";
import { isRentalActivity, selfRentalState } from "../rentals/passive.js";
import type { PropertyColumn, RentalProperty } from "../schedule-e/filingInfo.js";
import type { Form8582FilingInfo } from "./filingInfo.js";

/* Each part prints five rows; the instructions give no rule for more (QUESTIONS.md). */
export const ROWS_PER_PART = 5;

export type ActivityPart = "part4" | "part5";

/*
 * A form other than the activity's own schedule that reports a current year
 * amount: Form 4797 Part I or Part II. Part IX keeps them apart
 * (irs-8582-inst-2025::sec::part-ix-activities-with-losses-reported-on-two::b01).
 */
export type OtherForm = "form4797_part_i" | "form4797_part_ii";

/* An other form's net amount for the activity, signed whole dollars (never 0). */
export interface OtherFormAmount {
  form: OtherForm;
  net: number;
}

export interface PassiveActivity {
  /* The property's fact key, or the K-1's. */
  factKey: string;
  /* The Schedule E Part I column; undefined for a K-1 activity (Schedule E line 28). */
  column?: PropertyColumn;
  part: ActivityPart;
  name: string;
  /* Column (a): current year net income; 0 when none. */
  netIncome: number;
  /* Column (b): current year net loss, as a positive amount; 0 when none. */
  netLoss: number;
  /* Column (c): prior years' unallowed loss, as a positive amount; 0 when none. */
  priorUnallowedLoss: number;
  /* The current year amounts on other forms, already in columns (a) and (b); absent with none. */
  otherForms?: OtherFormAmount[];
}

const lossOf = (entry: OtherFormAmount) => (entry.net < 0 ? -entry.net : 0);
const incomeOf = (entry: OtherFormAmount) => (entry.net > 0 ? entry.net : 0);

/* The row's own schedule: its columns (a) and (b) less the other forms' amounts. */
export function scheduleIncome(row: PassiveActivity): number {
  return row.netIncome - sum(...(row.otherForms ?? []).map(incomeOf));
}

export function scheduleLoss(row: PassiveActivity): number {
  return row.netLoss - sum(...(row.otherForms ?? []).map(lossOf));
}

/*
 * part-iv-2::b02: "If an activity has net income on one form or schedule and a
 * net loss on another form or schedule, report the net amounts separately in
 * columns (a) and (b)". Each other form adds its net to one column.
 */
export function withOtherForms(row: PassiveActivity, others: OtherFormAmount[]): PassiveActivity {
  if (others.length === 0) return row;
  return {
    ...row,
    netIncome: row.netIncome + sum(...others.map(incomeOf)),
    netLoss: row.netLoss + sum(...others.map(lossOf)),
    otherForms: others,
  };
}

/*
 * A property's Form 4797 amounts (4797/activities.ts): Part I, and the rest of
 * its total as Part II. Empty when the property sold nothing.
 *
 * DECISION (2026-11-29, by the author, 8582-2): columns (a) and (b) net each
 * form: "If an activity has net income on one form or schedule and a net loss
 * on another form or schedule, report the net amounts separately in columns (a)
 * and (b)" (irs-8582-inst-2025::sec::part-iv-2::b02). Part IX keeps the two
 * parts of Form 4797 apart: "Forms 4684 (Section B), 4797 (Parts I and II), and
 * 4835" (irs-8582-inst-2025::sec::part-ix-activities-with-losses-reported-on-two::b01).
 * The engine treats Part I and Part II of Form 4797 as two forms in Parts IV and
 * V too, so one rule splits the amounts the same way in every part.
 */
export function form4797AmountsOf(info: ActivitiesInfo, factKey: string): OtherFormAmount[] {
  const activities = info.form4797Activities;
  const total = activities?.amounts.find((entry) => entry.key === factKey)?.total ?? 0;
  const partI = activities?.section1231?.find((entry) => entry.key === factKey)?.amount ?? 0;
  const entries: OtherFormAmount[] = [
    { form: "form4797_part_i", net: partI },
    { form: "form4797_part_ii", net: total - partI },
  ];
  return entries.filter((entry) => entry.net !== 0);
}

/*
 * Form 4797 could not be figured (a malformed fact, a sale with no price) and a
 * passive property on this form sold property: its row is not known.
 */
export function form4797GapOf(info: ActivitiesInfo): string | undefined {
  const activities = info.form4797Activities;
  if (activities?.totalGap === undefined) return undefined;
  const passiveKeys = new Set(
    (info.rentalProperties ?? []).flatMap((property) =>
      property.passive === true ? [property.factKey] : [],
    ),
  );
  const named = activities.amounts.some((entry) => passiveKeys.has(entry.key));
  return named ? `Form 4797: ${activities.totalGap}` : undefined;
}

/* Each part's rows in Schedule E column order. */
export type PassiveActivities = Record<ActivityPart, PassiveActivity[]>;

/*
 * The Part V rows of the K-1s (irs-8582-inst-2025::sec::part-v::b01), after
 * Schedule E's properties. settled is false while a K-1 that may be passive
 * waits or is unsupported before the passive limit: Part V waits on it.
 */
export interface PassiveK1Activities {
  rows: PassiveActivity[];
  settled: boolean;
  /*
   * A K-1 that is or may be passive and that the engine cannot put on the form
   * (passThrough/form8582Rows.ts): every amount of the form is this gap.
   */
  gap?: string;
  /* Those K-1s with a passive loss or deduction: the form files for them. */
  unmodeledWithDeductions?: string[];
}

/*
 * The same, with a part undefined while a property that could add a row to it
 * is undecided or its amounts wait: the part's row order and totals (Part I
 * lines 1 or 2) depend on it. The other part's rows still print.
 */
export type ActivitiesByPart = Partial<PassiveActivities>;

/*
 * What the parts read: Schedule E's properties, the MFS caution's answers, and
 * the K-1 activities (passThrough/form8582Rows.ts).
 */
export type ActivitiesInfo = Pick<
  Form8582FilingInfo,
  | "rentalProperties"
  | "rentalPropertiesOverflow"
  | "filingStatus"
  | "livedApartFromSpouseAllYear"
  | "passiveK1Activities"
  | "form4797Activities"
>;

/* Schedule E line 21 for a property: signed whole dollars; not a number while blocked. */
export type Line21Reader = (column: PropertyColumn, property: RentalProperty) => unknown;

/* Where the current year amounts (columns (a)–(b)) and the prior-year loss (column (c)) go. */
export interface Placement {
  current: ActivityPart;
  prior: ActivityPart;
}

/* Why a property's place is undecided: its passive answer, another property answer, or living apart. */
export type Undecided = "passive" | "property" | "lived_apart";

const whole = (part: ActivityPart): Placement => ({ current: part, prior: part });

/* Facts the engine does not model leave the property's place open; Pub. 596 Worksheet 1 reads it too. */
export function unmodeled(value: RentalFactValue, net: number | undefined): boolean {
  // Type 8 can be real estate (Part IV) or personal property (Part V).
  if (value.propertyType === "other") return true;
  const income = net === undefined || net > 0;
  // A passive trade or business may be a significant participation activity, whose income is recharacterized.
  if (value.propertyType !== "royalties" && isRentalActivity(value) === false) return income;
  // Land's net income is nonpassive under 30% depreciable basis (rental-of-nondepreciable-property::b01): no fact holds it.
  return value.propertyType === "land" && income;
}

/*
 * Complete disposition of a passive rental (IRC § 469(g)(1);
 * irs-8582-inst-2025::sec::reporting-an-entire-disposition-on-form-4797-or::b01–b03):
 * combine current-year Schedule E net, prior-year unallowed loss, and any Form
 * 4797 gain or loss linked to the property.
 * - "overall_loss" (combined < 0): stays off Form 8582; all current and
 *   prior-year losses are allowed in full on Schedule E line 22 (and Form 4797).
 * - "overall_gain" (combined >= 0): stays on Form 8582 Parts IV/V, with the
 *   Form 4797 gain in column (a), current loss in column (b), and prior-year
 *   unallowed loss in column (c) (Example 1).
 * - "waits": Schedule E net or Form 4797 amounts are not settled yet.
 */
export type RentalDispositionState = "not_disposed" | "waits" | "overall_loss" | "overall_gain";

export function rentalDispositionState(
  property: { factKey?: string; value: RentalFactValue },
  info: Pick<ActivitiesInfo, "form4797Activities">,
  net: number | undefined,
): RentalDispositionState {
  if (property.value.disposedOfEntirely !== true) return "not_disposed";
  if (net === undefined || info.form4797Activities?.waiting) return "waits";
  const prior = roundDollars(property.value.priorYearUnallowedLoss ?? 0);
  const saleNet =
    property.factKey === undefined
      ? 0
      : sum(...form4797AmountsOf(info, property.factKey).map((entry) => entry.net));
  return net - prior + saleNet < 0 ? "overall_loss" : "overall_gain";
}

/*
 * A self-rental's net income is off Form 8582 (irs-pub-925-2025::sec::disclosure-requirement::b05);
 * a net loss is placed as any passive rental (undefined here). Income over a prior-year
 * loss allows that loss outside the form, which no line models: it waits, as does an unknown net.
 */
function selfRentalPlacement(
  value: RentalFactValue,
  net: number | undefined,
): "property" | null | undefined {
  const state = selfRentalState(value, net);
  if (state === "recharacterized") return null;
  if (state === undefined || state === "waits") return "property";
  return undefined;
}

/* A passive rental real estate activity: Part IV with active participation (part-iv-2::b01). */
function realEstatePlacement(value: RentalFactValue, info: ActivitiesInfo): Placement | Undecided {
  if (value.activeParticipation === undefined) return "property";
  if (!value.activeParticipation) return whole("part5");
  // part-iv-2::b01: MFS spouses who lived together at any time use Part V.
  if (info.filingStatus === "married_filing_separately") {
    if (info.livedApartFromSpouseAllYear === undefined) return "lived_apart";
    if (!info.livedApartFromSpouseAllYear) return whole("part5");
  }
  if ((value.priorYearUnallowedLoss ?? 0) === 0) return whole("part4");
  // part-iv-2::b01: column (c) stays in Part IV only with active participation in the year the loss arose too.
  if (value.activeParticipationWhenLossArose === undefined) return "property";
  return { current: "part4", prior: value.activeParticipationWhenLossArose ? "part4" : "part5" };
}

/*
 * The parts of one property: null when it is not on Form 8582. net is Schedule E
 * line 21 (undefined while blank); its sign, or a self-rental's net with its prior-year loss.
 */
export function placementOf(
  property: Pick<RentalProperty, "value" | "passive"> & { factKey?: string },
  info: ActivitiesInfo,
  net: number | undefined,
): Placement | Undecided | null {
  const value = property.value;
  if (property.passive === undefined) return "passive";
  /*
   * A former passive activity disposed of entirely stays off Form 8582 and
   * releases its prior-year unallowed loss in full (reporting-an-entire-disposition-on-form-4797-or::b01).
   * One not disposed of is not modeled.
   */
  if (!property.passive) {
    return (value.priorYearUnallowedLoss ?? 0) > 0 && value.disposedOfEntirely !== true
      ? "property"
      : null;
  }
  if (unmodeled(value, net)) return "property";
  const disposition = rentalDispositionState(property, info, net);
  if (disposition === "waits") return "property";
  if (disposition === "overall_loss") return null;
  const selfRental = selfRentalPlacement(value, net);
  if (selfRental !== undefined) return selfRental;
  if (value.propertyType === "royalties") return whole("part5");
  // Not a rental activity: a passive trade or business goes in Part V (reporting-income-and-losses-from-the::b01).
  if (isRentalActivity(value) === false) return whole("part5");
  return realEstatePlacement(value, info);
}

/* Schedule E line 1a's address; a royalty may have none. FTB 3801 names its rows the same way. */
export function activityName(property: RentalProperty): string {
  const place = property.value.address;
  if (place) return `${place.street}, ${place.city}, ${place.state} ${place.zip}`;
  const kind = property.value.propertyType === "royalties" ? "Royalties" : "Rental";
  return `${kind}, Schedule E property ${property.column.toUpperCase()}`;
}

/* One row, or two when the prior-year loss goes in Part V (part-iv-2::b01). FTB 3801 builds its rows with it. */
export function rowsOf(
  property: RentalProperty,
  placement: Placement,
  net: number,
): PassiveActivity[] {
  const base = { factKey: property.factKey, column: property.column, name: activityName(property) };
  const prior = roundDollars(property.value.priorYearUnallowedLoss ?? 0);
  const current = {
    ...base,
    part: placement.current,
    netIncome: net > 0 ? net : 0,
    netLoss: net < 0 ? -net : 0,
  };
  if (placement.prior === placement.current) return [{ ...current, priorUnallowedLoss: prior }];
  return [
    { ...current, priorUnallowedLoss: 0 },
    { ...base, part: placement.prior, netIncome: 0, netLoss: 0, priorUnallowedLoss: prior },
  ];
}

/* The parts an undecided property could add a row to: a royalty or a short stay only Part V. */
function possibleParts(property: RentalProperty, placement: Placement | Undecided): ActivityPart[] {
  if (typeof placement !== "string") return [placement.current, placement.prior];
  const value = property.value;
  if (value.propertyType === "royalties" || isRentalActivity(value) === false) return ["part5"];
  return ["part4", "part5"];
}

/* Every row of each part, and the parts that wait. */
function collectRows(info: ActivitiesInfo, line21: Line21Reader) {
  const rows: PassiveActivities = { part4: [], part5: [] };
  const waiting = new Set<ActivityPart>();
  for (const property of info.rentalProperties ?? []) {
    const net = numberOrBlank(line21(property.column, property));
    const placement = placementOf(property, info, net);
    if (placement === null) continue;
    if (typeof placement === "string" || net === undefined) {
      for (const part of possibleParts(property, placement)) waiting.add(part);
      continue;
    }
    // The Form 4797 amounts are current year amounts: the current row takes them.
    const [current, ...prior] = rowsOf(property, placement, net);
    const others = form4797AmountsOf(info, property.factKey);
    for (const row of [withOtherForms(current, others), ...prior]) rows[row.part].push(row);
  }
  const k1 = info.passiveK1Activities;
  if (k1 && !k1.settled) waiting.add("part5");
  rows.part5.push(...(k1?.rows ?? []));
  return { rows, waiting };
}

/* Parts IV and V, each undefined while it waits; undefined while a property is past Schedule E's columns. */
export function activitiesByPart(
  info: ActivitiesInfo,
  line21: Line21Reader,
): ActivitiesByPart | undefined {
  // A property past Schedule E's three columns is on no column the engine reads.
  if (info.rentalPropertiesOverflow) return undefined;
  const { rows, waiting } = collectRows(info, line21);
  const settled = (part: ActivityPart) =>
    waiting.has(part) || rows[part].length > ROWS_PER_PART ? undefined : rows[part];
  return { part4: settled("part4"), part5: settled("part5") };
}

export const MORE_ROWS_THAN_PRINTED = (part: string) =>
  `Form 8582 ${part} has more activities than its five rows, and the instructions give no rule for the rows past five (an attached statement or another copy), which the engine does not write.`;

/* A part that holds more rows than it prints: every amount of the form is this gap (QUESTIONS.md). */
export function rowsOverflowGap(info: ActivitiesInfo, line21: Line21Reader): string | undefined {
  if (info.rentalPropertiesOverflow) return undefined;
  const { rows, waiting } = collectRows(info, line21);
  const over = (["part4", "part5"] as const).find(
    (part) => !waiting.has(part) && rows[part].length > ROWS_PER_PART,
  );
  if (over === undefined) return undefined;
  return MORE_ROWS_THAN_PRINTED(over === "part4" ? "Part IV" : "Part V");
}

/* Both parts, or undefined while either waits: Parts VI–VIII and Schedule E line 22 need every row. */
export function passiveActivities(
  info: ActivitiesInfo,
  line21: Line21Reader,
): PassiveActivities | undefined {
  const parts = activitiesByPart(info, line21);
  return parts?.part4 && parts.part5 ? { part4: parts.part4, part5: parts.part5 } : undefined;
}

/*
 * One Schedule E property's loss on the form: columns (b) and (c) of its Part
 * IV and Part V rows (a prior-year loss can sit in Part V), less a Form 4797
 * loss, which Form 4797 reports. Undefined when the property has no row: it is
 * not a passive activity on Form 8582. Matches by factKey (or column for unit
 * tests with a single copy).
 */
export function activityLoss(
  activities: PassiveActivities,
  identifier: string,
): number | undefined {
  const own = [...activities.part4, ...activities.part5].filter(
    (row) => row.factKey === identifier || row.column === identifier,
  );
  return own.length === 0
    ? undefined
    : sum(...own.map((row) => scheduleLoss(row) + row.priorUnallowedLoss));
}

/* Columns (d) and (e): (a) less (b) and (c). Positive is an overall gain. */
export function overallOf(activity: PassiveActivity): number {
  return activity.netIncome - activity.netLoss - activity.priorUnallowedLoss;
}
