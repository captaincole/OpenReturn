/*
 * Form 8582 Parts VI–IX: the special allowance (Part VI) and the unallowed
 * loss (Part VII) shared among the activities with an overall loss, and each
 * activity's allowed loss (Part VIII, or Part IX for an activity whose losses
 * are on two or more forms). Schedule E line 22 reads allowedLossForColumn,
 * which needs no Form 8582 field past line 9.
 *
 * irs-8582-inst-2025::sec::parts-iv-and-v::b01: activities with an overall loss
 * in column (e) share line 11 through Parts VI, VII, plus VIII and/or IX. Part
 * VI only with an amount (other than zero) on line 9.
 */

import { numberOrBlank, sum } from "../../money.js";
import type { PropertyColumn, RentalProperty } from "../schedule-e/filingInfo.js";
import { line21OfProperty } from "../schedule-e/lines.js";
import {
  activityLoss,
  MORE_ROWS_THAN_PRINTED,
  overallOf,
  passiveActivities,
  ROWS_PER_PART,
  type ActivitiesInfo,
  type OtherForm,
  type PassiveActivities,
  type PassiveActivity,
} from "./activities.js";
import { lossEntriesOf, part9Blocks, type Part9Block, type ReportingForm } from "./part9.js";
import { ratioText, scaledRatios, sharesOf } from "./ratios.js";

/* A field read by full id: Form 8582's lines and Schedule E's line 21. */
export type FieldReader = (fieldId: string) => unknown;

/* One activity of Parts VI to IX: Schedule E column (none for a K-1) and name. */
interface ActivityRef {
  factKey: string;
  column?: PropertyColumn;
  name: string;
}

export interface Part6Row extends ActivityRef {
  loss: number;
  ratio: string;
  allowance: number;
  /* Column (d); undefined when column (c)'s total equals column (a)'s (part-vi::b03). */
  remaining?: number;
  /* The forms that report its loss, when not only its own schedule. */
  lossForms?: ReportingForm[];
}

export interface Part7Row extends ActivityRef {
  loss: number;
  ratio: string;
  unallowed: number;
  /* The forms that report its loss, when not only its own schedule: Part IX holds it with two or more. */
  lossForms?: ReportingForm[];
}

export interface Part8Row extends ActivityRef {
  loss: number;
  unallowed: number;
  allowed: number;
  /* The other form that reports its whole loss; absent when its own schedule does. */
  lossForm?: OtherForm;
}

/* One activity of Part IX: its forms, at most three (its schedule and Form 4797's two parts). */
export interface Part9Activity extends ActivityRef {
  blocks: Part9Block[];
}

export interface LossAllocation {
  /* Undefined when Part VI is skipped (line 9 blank or zero). */
  part6?: Part6Row[];
  part7: Part7Row[];
  part8: Part8Row[];
  /* Undefined when no activity of Part VII has losses on two or more forms. */
  part9?: Part9Activity[];
}

const NONE: LossAllocation = { part7: [], part8: [] };

const refOf = ({ factKey, column, name }: ActivityRef): ActivityRef => ({ factKey, column, name });

const overallLoss = (activity: PassiveActivity) => -overallOf(activity);

/* The rows of one activity in Parts IV and V (a prior-year loss can sit in Part V). */
const rowsOfActivity = ({ part4, part5 }: PassiveActivities, factKey: string) =>
  [...part4, ...part5].filter((activity) => activity.factKey === factKey);

/* The forms that report the activity's loss; absent when only its own schedule does. */
function lossFormsOf(activities: PassiveActivities, factKey: string): ReportingForm[] | undefined {
  const forms = lossEntriesOf(rowsOfActivity(activities, factKey)).map((entry) => entry.form);
  return forms.length === 1 && forms[0] === "schedule" ? undefined : forms;
}

/* part-vi::b02–b04: line 9 shared among Part IV's overall losses. */
function part6Rows(activities: PassiveActivities, line9: number): Part6Row[] {
  const losing = activities.part4.filter((activity) => overallLoss(activity) > 0);
  if (losing.length === 0) return [];
  const losses = losing.map(overallLoss);
  const ratios = scaledRatios(losses);
  const allowances = sharesOf(ratios, line9);
  const withD = sum(...allowances) < sum(...losses);
  return losing.map((activity, index) => ({
    ...refOf(activity),
    loss: losses[index],
    ratio: ratioText(ratios[index]),
    allowance: allowances[index],
    remaining: withD ? losses[index] - allowances[index] : undefined,
    lossForms: lossFormsOf(activities, activity.factKey),
  }));
}

/*
 * part-vii-allocation-of-unallowed-losses::b01: Part VI column (d), or Part IV
 * column (e) without Part VI, then Part V column (e). One row per activity: a
 * rental whose prior-year loss is in Part V adds both (part-viii-allowed-losses::b01).
 */
function part7Losses(
  { part4, part5 }: PassiveActivities,
  part6: Part6Row[] | undefined,
): Array<ActivityRef & { loss: number }> {
  const fromPart4 = part6
    ? part6.map((row) => ({ ...refOf(row), loss: row.remaining ?? 0 }))
    : part4.map((activity) => ({ ...refOf(activity), loss: overallLoss(activity) }));
  const fromPart5 = part5.map((activity) => ({ ...refOf(activity), loss: overallLoss(activity) }));
  const merged = new Map<string, ActivityRef & { loss: number }>();
  for (const entry of [...fromPart4, ...fromPart5].filter((candidate) => candidate.loss > 0)) {
    const seen = merged.get(entry.factKey);
    merged.set(entry.factKey, seen ? { ...seen, loss: seen.loss + entry.loss } : entry);
  }
  return [...merged.values()];
}

/* part-vii-allocation-of-unallowed-losses::b02: line C (line 3 less line 9) shared by ratio. */
function part7Rows(
  losses: Array<ActivityRef & { loss: number }>,
  lineC: number,
  activities: PassiveActivities,
): Part7Row[] {
  if (losses.length === 0) return [];
  const ratios = scaledRatios(losses.map((entry) => entry.loss));
  const unallowed = sharesOf(ratios, lineC);
  return losses.map((entry, index) => ({
    ...entry,
    ratio: ratioText(ratios[index]),
    unallowed: unallowed[index],
    lossForms: lossFormsOf(activities, entry.factKey),
  }));
}

/*
 * parts-viii-and-ix::b01: losses on two or more forms use Part IX instead of Part VIII.
 *
 * DECISION (2026-11-29, by the author, 8582-3): a rental whose current loss is
 * in Part IV and whose prior-year loss is in Part V has one Part VIII row.
 * Publication 925 lists among the deductions to account for separately
 * "Deductions that arise in a rental real estate activity in tax years in which
 * you actively participate" and those in years "in which you don't actively
 * participate" (irs-pub-925-2025::sec::a-b-c-total::b03), and says to "Use Form
 * 8582, Part IX" for them (a-b-c-total::b02). The form's instructions say "Use
 * Part VIII ... even if part of the loss is a current year Schedule E loss and
 * part of it is a prior-year unallowed Schedule E loss"
 * (irs-8582-inst-2025::sec::part-viii-allowed-losses::b01), and their list of
 * forms kept apart has no such split (part-ix-activities-with-losses-reported-on-two::b01).
 * A form's own instructions decide how the form is filled.
 */
const usesPart9 = (row: Part7Row) => (row.lossForms?.length ?? 0) > 1;

/* part-viii-allowed-losses::b01–b02: columns (b) and (c) of Parts IV and V, less Part VII column (c). */
function part8Rows(part7: Part7Row[], activities: PassiveActivities): Part8Row[] {
  return part7
    .filter((entry) => !usesPart9(entry))
    .map((entry) => {
      const own = rowsOfActivity(activities, entry.factKey);
      const loss = sum(...own.map((activity) => activity.netLoss + activity.priorUnallowedLoss));
      const form = entry.lossForms?.[0];
      return {
        ...refOf(entry),
        loss,
        unallowed: entry.unallowed,
        allowed: loss - entry.unallowed,
        lossForm: form === undefined || form === "schedule" ? undefined : form,
      };
    });
}

/* part-ix-activities-with-losses-reported-on-two::b01–b04 and part-ix::b01, by activity. */
function part9Activities(part7: Part7Row[], activities: PassiveActivities): Part9Activity[] {
  return part7.filter(usesPart9).map((entry) => ({
    ...refOf(entry),
    blocks: part9Blocks(lossEntriesOf(rowsOfActivity(activities, entry.factKey)), entry.unallowed),
  }));
}

/*
 * Line 9, or 0 when Part II is skipped: line 1d (Part IV's rows) is not a loss.
 * Part IV holds no row for MFS spouses who lived together. Undefined while it waits.
 */
function specialAllowance(part4: PassiveActivity[], line9: unknown): number | undefined {
  if (sum(...part4.map(overallOf)) >= 0) return 0;
  return numberOrBlank(line9);
}

/* Parts VI–IX from the parts and lines 3 and 9, any number of rows; undefined while they wait. */
export function allocateAllLosses(
  activities: PassiveActivities | undefined,
  line3: unknown,
  line9: unknown,
): LossAllocation | undefined {
  if (!activities) return undefined;
  if (activities.part4.length + activities.part5.length === 0) return NONE;
  const combined = numberOrBlank(line3);
  if (combined === undefined) return undefined;
  // how-to-report-allowed-losses::b01: line 3 income or zero allows every loss in full.
  if (combined >= 0) return NONE;
  const allowance = specialAllowance(activities.part4, line9);
  if (allowance === undefined) return undefined;
  const part6 = allowance > 0 ? part6Rows(activities, allowance) : undefined;
  // Line C of Part VII; zero when line 11 equals every loss, allowed in full (how-to-report-allowed-losses::b01).
  const lineC = -combined - allowance;
  if (lineC <= 0) return { part6, part7: [], part8: [] };
  const part7 = part7Rows(part7Losses(activities, part6), lineC, activities);
  const part9 = part9Activities(part7, activities);
  return {
    part6,
    part7,
    part8: part8Rows(part7, activities),
    part9: part9.length > 0 ? part9 : undefined,
  };
}

/* The same, undefined when Part VII holds more rows than the form prints (FTB 3801 and the K-1 stage read it). */
export function allocateLosses(
  activities: PassiveActivities | undefined,
  line3: unknown,
  line9: unknown,
): LossAllocation | undefined {
  const allocation = allocateAllLosses(activities, line3, line9);
  return allocation && allocation.part7.length > ROWS_PER_PART ? undefined : allocation;
}

/* Parts VI–IX as the form's own fields compute them. */
export function lossAllocation(
  read: FieldReader,
  info: ActivitiesInfo,
): LossAllocation | undefined {
  const activities = passiveActivities(info, (_, property) => line21OfProperty(read, property));
  return allocateLosses(
    activities,
    read("form-8582.0.line.3_combined"),
    read("form-8582.0.line.9_special_allowance"),
  );
}

/* Part VII holds more activities than its five rows: Parts VI to IX are this gap (QUESTIONS.md). */
export function part7OverflowGap(read: FieldReader, info: ActivitiesInfo): string | undefined {
  const activities = passiveActivities(info, (_, property) => line21OfProperty(read, property));
  const allocation = allocateAllLosses(
    activities,
    read("form-8582.0.line.3_combined"),
    read("form-8582.0.line.9_special_allowance"),
  );
  if (!allocation || allocation.part7.length <= ROWS_PER_PART) return undefined;
  return MORE_ROWS_THAN_PRINTED("Part VII");
}

/*
 * Schedule E line 22 for one property (how-to-report-allowed-losses::b02–b03):
 * Part IX column (e) of the schedule's form for an activity listed there; Part
 * VIII column (c) for one listed there whose loss is on the schedule; otherwise
 * the schedule's loss is allowed in full, columns (b) and (c) of Parts IV and V
 * less a Form 4797 loss. A positive amount, 0 when none is allowed. Null when
 * the property is not a passive activity on Form 8582; undefined while Form 8582
 * waits (or is not filed).
 */
export function allowedLossForProperty(
  read: FieldReader,
  info: ActivitiesInfo,
  property: RentalProperty,
): number | null | undefined {
  const activities = passiveActivities(info, (_, entry) => line21OfProperty(read, entry));
  if (!activities) return undefined;
  const loss = activityLoss(activities, property.factKey);
  if (loss === undefined) return null;
  const allocation = lossAllocation(read, info);
  if (!allocation) return undefined;
  const split = allocation.part9?.find((entry) => entry.factKey === property.factKey);
  if (split) return split.blocks.find((block) => block.form === "schedule")?.allowed ?? 0;
  const listed = allocation.part8.find((row) => row.factKey === property.factKey);
  if (!listed) return loss;
  return listed.lossForm === undefined ? listed.allowed : 0;
}

/* Schedule E line 22 for a copy-0 column (thin wrapper around allowedLossForProperty). */
export function allowedLossForColumn(
  read: FieldReader,
  info: ActivitiesInfo,
  column: PropertyColumn,
): number | null | undefined {
  const property = info.rentalProperties?.find(
    (entry) => (entry.copyIndex ?? 0) === 0 && entry.column === column,
  );
  return property ? allowedLossForProperty(read, info, property) : null;
}
