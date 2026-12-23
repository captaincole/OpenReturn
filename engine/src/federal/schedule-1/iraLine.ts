/*
 * Schedule 1 line 20 (irs-1040-inst-2025::sec::line-20::b01 and the IRA
 * Deduction Worksheet): the traditional IRA contributions of the taxpayer, and
 * on a joint return of the spouse too, limited by the worksheet
 * (iraDeduction.ts). Every line is read by its full field id, so Form 8606
 * line 1 figures the same columns.
 */

import type { IraOwner } from "../../facts/index.js";
import { isUnsupported, sumWhenAllKnown, type LineAmount } from "../../lineAmount.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { files2555 } from "../2555/results.js";
import { iraAbsorbedPriorExcess, iraAbsorbedPriorExcessOf } from "../5329/receivers.js";
import { filersOf, lineOfPerson, withLaterCopies } from "../schedule-se/copies.js";
import type { Schedule1FilingInfo } from "./filingInfo.js";
import { hasLine11, type JointIra, type JointIraPerson } from "./iraAnswers.js";
import {
  compensationCoversBoth,
  iraDeduction,
  iraWorksheetGap,
  jointIraColumns,
  NONDEDUCTIBLE_DISAGREES,
  nondeductibleLeftover,
  worksheetLine10,
  type JointIraColumn,
  type JointIraColumnInputs,
} from "./iraDeduction.js";

type ReturnFields = { readonly [fieldId: string]: unknown };
type Info = Schedule1FilingInfo;

export const IRA_WITH_FORM_2555 =
  "A traditional IRA deduction with Form 2555: Pub. 590-A takes the excluded income out of compensation and adds it back to the modified AGI, and the engine does not model those worksheets.";
export const COMPENSATION_OWNER_GAP =
  "A joint return with IRA contributions and little compensation: the limit of each spouse's IRA deduction needs each spouse's own compensation (usc-26-2025::sec::s219::c-1), and no fact says which spouse received the alimony, or whose W-2 box 1 has the Medicaid waiver payments or the nonqualified pension.";

/* Worksheet line 4: "Schedule 1, lines 11 through 19a, plus 23 and 25" (::your-ira-spouse-s-ira::b02). */
const OTHER_ADJUSTMENTS = ["11", "12", "13", "14", "15", "16", "17", "18", "19a", "23", "25"].map(
  (line) => `schedule-1.1.line.${line}`,
);

/*
 * Worksheet lines 3 and 4. With nobody covered by a plan, line 1 skips lines
 * 2–6: then neither is read, because Form 8815 line 9 reads line 20 and changes
 * Form 1040 line 9 and Schedule 1 line 11. Undefined while line 9 waits.
 */
function worksheetIncome(form: ReturnFields, covered: boolean) {
  if (!covered) return { totalIncome: 0, otherAdjustments: 0 };
  const totalIncome = form["form-1040.line.9"];
  if (typeof totalIncome !== "number") return undefined;
  return { totalIncome, otherAdjustments: sum(...OTHER_ADJUSTMENTS.map((id) => form[id])) };
}

/* A stated Form 8606 line 1 that is not what the worksheet leaves (traditionalIra.ts). */
const statedDisagrees = (stated: number | undefined, leftover: number): boolean =>
  stated !== undefined && roundDollars(leftover) !== roundDollars(stated);

/* Line 20 on a return that is not joint: the worksheet's one column. */
function singleLine20(form: ReturnFields, info: Info): LineAmount {
  // MANUAL EDIT: worksheet line 11 adds the prior-year excess Form 5329 line 10 absorbs (federal/5329/receivers.ts).
  const contributions = sum(info.iraContributions, iraAbsorbedPriorExcess(form));
  if (!contributions) return undefined;
  const covered = info.iraCoveredByPlan === true;
  const gap = iraWorksheetGap({
    status: info.filingStatus,
    coveredByPlan: covered,
    adoptionBenefits: info.iraAdoptionBenefits === true,
    livedApartAllYear: info.livedApartAllYear,
    pub590aWorksheets: info.pub590aWorksheets === true,
  });
  if (gap) return unsupported(gap);
  // MANUAL EDIT: "If you claim either of the exclusions, special rules apply in figuring the amount of your IRA deduction" (irs-2555-inst-2025::sec::choosing-the-exclusion-s::b03).
  if (files2555(info)) return unsupported(IRA_WITH_FORM_2555);
  const income = worksheetIncome(form, covered);
  if (income === undefined || info.iraAge50OrOlder === undefined) return undefined;
  // The worksheet's line 9: "net earnings from self-employment ... minus any deductions on Schedule 1, lines 15 and 16" (irs-1040-inst-2025::sec::ira-deduction-worksheet-continued::b02).
  const seLine6 = withLaterCopies(form["schedule-se.0.line.6"], info, "0.line.6");
  const earnings = sum(seLine6) - sum(form["schedule-1.1.line.15"], form["schedule-1.1.line.16"]);
  const wagesAndAlimony = sum(info.iraWages, form["schedule-1.0.line.2a"]);
  const deduction = roundDollars(
    iraDeduction({
      status: info.filingStatus,
      contributions,
      coveredByPlan: covered,
      age50OrOlder: info.iraAge50OrOlder,
      livedApartAllYear: info.livedApartAllYear,
      ...income,
      wagesAndAlimony,
      selfEmploymentEarnings: earnings,
    }),
  );
  if (deduction === undefined) return undefined;
  const line10 = worksheetLine10(wagesAndAlimony, earnings);
  const leftover = nondeductibleLeftover(line10, contributions, deduction);
  return statedDisagrees(info.iraNondeductibleContributions, leftover)
    ? unsupported(NONDEDUCTIBLE_DISAGREES)
    : deduction;
}

/*
 * One spouse's self-employment compensation: the profit less the deductible
 * part of the self-employment tax and the plan deduction, as Pub. 590-A and
 * section 401(c)(2)(A) read the worksheet's line 9 (decision 5329-4 in
 * federal/5329/iraCompensation.ts). A loss counts as 0. Undefined while the
 * person's Schedule SE waits.
 */
function businessCompensation(
  form: ReturnFields,
  info: Info,
  owner: IraOwner,
  planDeduction: number,
): LineAmount {
  const person = info.scheduleSEPeople?.find((each) => each.owner === owner);
  if (person === undefined) return 0;
  if (!filersOf(info).includes(person)) {
    const waits =
      person.files === undefined || person.scheduleCNetProfitWaits || person.farmNetProfitWaits;
    return waits ? undefined : atLeast(0, sum(person.line3) - planDeduction);
  }
  const halfTax = lineOfPerson(form, info, owner, "0.line.13");
  if (typeof halfTax !== "number") return halfTax;
  // Church employee income alone leaves line 3 blank: it is on the W-2.
  const profit = lineOfPerson(form, info, owner, "0.line.3");
  if (isUnsupported(profit)) return profit;
  return atLeast(0, sum(profit) - halfTax - planDeduction);
}

/* One spouse's column inputs; undefined while an answer or a line it reads waits. */
function columnInputs(
  form: ReturnFields,
  info: Info,
  owner: IraOwner,
  person: JointIraPerson,
): JointIraColumnInputs | Unsupported | undefined {
  const absorbed = person.priorExcess > 0 ? iraAbsorbedPriorExcessOf(info, owner) : 0;
  const business = businessCompensation(form, info, owner, person.planDeduction);
  const contributions = sumWhenAllKnown(person.contributions, absorbed);
  const compensation = sumWhenAllKnown(person.wages, business);
  if (isUnsupported(contributions)) return contributions;
  if (isUnsupported(compensation)) return compensation;
  if (contributions === undefined || compensation === undefined) return undefined;
  if (person.rothContributions === undefined) return undefined;
  // The age of a spouse with no contributions changes nothing, and is not asked.
  if (hasLine11(person) && person.age50OrOlder === undefined) return undefined;
  return {
    contributions,
    coveredByPlan: person.coveredByPlan,
    age50OrOlder: person.age50OrOlder === true,
    compensation,
    rothContributions: person.rothContributions,
  };
}

/*
 * The compensation of each spouse is known only up to an amount that no fact
 * places: alimony received can only add to one of them, and the W-2 amounts
 * that are not compensation can only lower one. The columns stand when the
 * least it can be still covers every contribution.
 */
function ownersSettled(
  form: ReturnFields,
  joint: JointIra,
  taxpayer: JointIraColumnInputs,
  spouse: JointIraColumnInputs,
): boolean {
  if (sum(form["schedule-1.0.line.2a"]) <= 0 && joint.notCompensation <= 0) return true;
  const atItsLeast = (person: JointIraColumnInputs) => ({
    ...person,
    compensation: atLeast(0, person.compensation - joint.notCompensation),
  });
  return compensationCoversBoth(atItsLeast(taxpayer), atItsLeast(spouse));
}

/* Both columns of the worksheet on a joint return, a gap, or undefined while an answer waits. */
export function jointIraOnReturn(
  form: ReturnFields,
  info: Info,
): { taxpayer: JointIraColumn; spouse: JointIraColumn } | Unsupported | undefined {
  const joint = info.jointIra;
  if (joint === undefined || !(hasLine11(joint.taxpayer) || hasLine11(joint.spouse))) {
    return undefined;
  }
  if (joint.gap !== undefined) return unsupported(joint.gap);
  if (files2555(info)) return unsupported(IRA_WITH_FORM_2555);
  if (joint.unplacedW2Keys.length > 0) return undefined;
  const covered = joint.taxpayer.coveredByPlan || joint.spouse.coveredByPlan;
  const income = worksheetIncome(form, covered);
  if (income === undefined) return undefined;
  const taxpayer = columnInputs(form, info, "taxpayer", joint.taxpayer);
  if (taxpayer === undefined || isUnsupported(taxpayer)) return taxpayer;
  const spouse = columnInputs(form, info, "spouse", joint.spouse);
  if (spouse === undefined || isUnsupported(spouse)) return spouse;
  if (!ownersSettled(form, joint, taxpayer, spouse)) return unsupported(COMPENSATION_OWNER_GAP);
  return jointIraColumns(taxpayer, spouse, income.totalIncome - income.otherAdjustments);
}

/* What the worksheet leaves of one spouse's contributions: Form 8606 line 1. */
export const leftoverOf = (column: JointIraColumn): number =>
  nondeductibleLeftover(column.line10, column.line11, column.line12);

/* Line 20 on a joint return: "Add the amounts on lines 12a and 12b" (::ira-deduction-worksheet-continued::b03). */
function jointLine20(form: ReturnFields, info: Info, joint: JointIra): LineAmount {
  const columns = jointIraOnReturn(form, info);
  if (columns === undefined || isUnsupported(columns)) return columns;
  const disagrees =
    statedDisagrees(joint.taxpayer.nondeductibleContributions, leftoverOf(columns.taxpayer)) ||
    statedDisagrees(joint.spouse.nondeductibleContributions, leftoverOf(columns.spouse));
  if (disagrees) return unsupported(NONDEDUCTIBLE_DISAGREES);
  return roundDollars(sum(columns.taxpayer.line12, columns.spouse.line12));
}

export const line20 = (form: ReturnFields, info: Info): LineAmount =>
  info.jointIra ? jointLine20(form, info, info.jointIra) : singleLine20(form, info);

/* A contribution, or an earlier excess that counts as one, puts an amount on worksheet line 11. */
export function hasIraWorksheet(form: ReturnFields, info: Info): boolean {
  if (info.jointIra) return hasLine11(info.jointIra.taxpayer) || hasLine11(info.jointIra.spouse);
  return sum(info.iraContributions, iraAbsorbedPriorExcess(form)) > 0;
}
