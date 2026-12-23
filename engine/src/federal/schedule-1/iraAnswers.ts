/*
 * The IRA Deduction Worksheet's answers (Schedule 1 line 20), from the facts:
 * the taxpayer's column, and on a joint return a column for each spouse
 * (irs-1040-inst-2025::sec::your-ira-spouse-s-ira::b01). Form 8606 line 1 and
 * Form 8815 line 9 ask the same answers whether line 20 is figured.
 */

import { bornBeforeJan2Of } from "../../birthDate.js";
import {
  ADJUSTMENT_KEYS,
  makeTaxFavoredAccountsFactKey,
  OTHER_INCOME_KEYS,
  readSaversCreditFact,
  readTaxFavoredAccountsFact,
  readTraditionalIraFact,
  SPOUSE_KEYS,
  type IraOwner,
  type W2FactValue,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  num,
  text,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { coupleReachesBothLimits, DOB_KEYS } from "../5329/iraCompensation.js";
import { resolveScheduleSEInfo } from "../schedule-se/resolveInfo.js";
import { iraWorksheetGap } from "./iraDeduction.js";
import { needsPub590AWorksheets } from "./pub590a.js";

/* irs-1040-inst-2025::sec::your-ira-spouse-s-ira::b01: age 50 or older at the end of 2025. */
const BORN_BEFORE_FOR_AGE_50 = 1976;
const COMBAT_PAY_CODE = "Q";
const NONQUALIFIED_PLAN_CODE = "Z";
const ADOPTION_BENEFITS_CODE = "T";
const SECTION_501C18D_CODE = "H";

export const PLAN_OWNER_GAP =
  "A joint return with IRA contributions and a self-employed SEP, SIMPLE or qualified plan deduction: no fact says which spouse has the plan, and only that spouse is covered by it (irs-1040-inst-2025::sec::were-you-covered-by-a-retirement::b02). The engine places it only when one spouse alone has self-employment.";
export const SECTION_501C18_GAP =
  "A joint return with IRA contributions and a section 501(c)(18)(D) plan (W-2 box 12 code H): those contributions reduce the IRA limit (irs-pub-590a-2025::sec::how-much-can-you-deduct::b02; usc-26-2025::sec::s219::b-1), and the engine does not figure that limit.";

/* One person's column of the worksheet, as the facts give it. */
export interface IraPerson {
  /* Line 11: the year's traditional IRA contributions, 0 with none. */
  contributions: number;
  /* Form 8606 line 1 as stated. */
  nondeductibleContributions?: number;
  /* Line 1: a plan at work (W-2 box 13) or a self-employed SEP, SIMPLE or qualified plan. */
  coveredByPlan: boolean;
  /* Undefined while the date of birth is missing. */
  age50OrOlder?: boolean;
  /* The person's part of line 8: W-2 wages and nontaxable combat pay. */
  wages: number;
}

/* A person's column on a joint return, with what the spousal limit reads. */
export interface JointIraPerson extends IraPerson {
  /* The person's Roth IRA contributions; undefined while the other spouse's limit waits for them. */
  rothContributions?: number;
  /* Last year's excess (Form 5329 line 9), which this year's room may absorb. */
  priorExcess: number;
  /* The person's part of Schedule 1 line 16. */
  planDeduction: number;
}

export interface JointIra {
  taxpayer: JointIraPerson;
  spouse: JointIraPerson;
  /* Why the engine does not figure the couple's worksheet. */
  gap?: string;
  /* The W-2s that no fact places with one spouse and that change a column: the columns wait. */
  unplacedW2Keys: string[];
  /* W-2 box 1 amounts that are not compensation, whose spouse no fact names. */
  notCompensation: number;
}

const isJoint = (inputs: ResolverInputs) => filingStatusOf(inputs) === "married_filing_jointly";

const w2Rows = (inputs: ResolverInputs) =>
  factsInCategory(inputs, "wages").map((row) => ({ key: row.key, w2: row.value as W2FactValue }));

/* Whose W-2 it is; undefined on a joint return when no fact places it. */
const ownerOfW2 = (inputs: ResolverInputs, w2: W2FactValue): IraOwner | undefined =>
  isJoint(inputs) ? w2Owner(inputs, w2) : (w2.owner ?? "taxpayer");

const box12Total = (w2: W2FactValue, code: string): number =>
  sum(...(w2.box12 ?? []).filter((entry) => entry.code === code).map((entry) => entry.amount));

const hasCode = (w2: W2FactValue, code: string): boolean =>
  (w2.box12 ?? []).some((entry) => entry.code === code);

/*
 * IRA Deduction Worksheet line 8: box 1 less the nonqualified plan income in it,
 * "shown in (a) box 11 of your Form W-2, (b) box 12 of your Form W-2 with code
 * Z" (irs-1040-inst-2025::sec::use-the-ira-deduction-worksheet-to::b01, ::b02;
 * usc-26-2025::sec::s219::f-1), plus nontaxable combat pay (box 12 code Q).
 * Never below 0 for one W-2.
 */
const iraCompensationOf = (w2: W2FactValue): number =>
  atLeast(0, w2.box1 - (w2.box11 ?? 0) - box12Total(w2, NONQUALIFIED_PLAN_CODE)) +
  box12Total(w2, COMBAT_PAY_CODE);

/* The person's W-2s; one that no fact places counts as the taxpayer's (unplacedW2s asks when that matters). */
const w2sOf = (inputs: ResolverInputs, owner: IraOwner): W2FactValue[] =>
  w2Rows(inputs)
    .map((row) => row.w2)
    .filter((w2) => (ownerOfW2(inputs, w2) ?? "taxpayer") === owner);

/*
 * The W-2s that no fact places with one spouse and whose owner changes a
 * column: with a plan at work, only that spouse is covered; and without
 * compensation for both limits, each spouse's own wages count.
 */
const unplacedW2s = (inputs: ResolverInputs, roomForBoth: boolean): string[] =>
  w2Rows(inputs)
    .filter(({ w2 }) => ownerOfW2(inputs, w2) === undefined)
    .filter(({ w2 }) => !roomForBoth || w2.box13?.retirementPlan === true)
    .map(({ key }) => key);

/* One person's column; `planDeduction` is the self-employed plan deduction that is theirs. */
function iraPerson(inputs: ResolverInputs, owner: IraOwner, planDeduction: number): IraPerson {
  const ira = readTraditionalIraFact(inputs.factByKey, owner);
  const own = w2sOf(inputs, owner);
  return {
    contributions: ira?.contributions ?? 0,
    nondeductibleContributions: ira?.nondeductibleContributions,
    coveredByPlan: own.some((w2) => w2.box13?.retirementPlan === true) || planDeduction > 0,
    age50OrOlder: bornBeforeJan2Of(text(inputs, DOB_KEYS[owner]), BORN_BEFORE_FOR_AGE_50),
    wages: sum(...own.map(iraCompensationOf)),
  };
}

const planDeductionOf = (inputs: ResolverInputs): number =>
  num(inputs, ADJUSTMENT_KEYS.selfEmployedPlanDeduction) ?? 0;

/* The one spouse with self-employment, whose plan the deduction is; undefined with none or two. */
function planOwner(inputs: ResolverInputs): IraOwner | undefined {
  const people = resolveScheduleSEInfo(inputs).scheduleSEPeople ?? [];
  const selfEmployed = people.filter((person) => person.files !== false || (person.line3 ?? 0) > 0);
  return selfEmployed.length === 1 ? selfEmployed[0].owner : undefined;
}

/*
 * The person's Roth IRA contributions, from the Form 5329 answers or else the
 * saver's credit answers. In either fact an absent amount means none.
 */
function statedRoth(inputs: ResolverInputs, owner: IraOwner): number | undefined {
  const accounts = readTaxFavoredAccountsFact(inputs.factByKey, owner);
  const saver = readSaversCreditFact(inputs.factByKey, owner);
  if (accounts === undefined && saver === undefined) return undefined;
  return accounts?.rothIraContributions ?? saver?.rothIraContributions ?? 0;
}

/*
 * W-2 box 1 amounts that are not compensation: Medicaid waiver payments that
 * are not "includible in the individual's gross income"
 * (usc-26-2025::sec::s219::b-1) and a nonqualified plan's pension
 * (usc-26-2025::sec::s219::f-1). The answers do not say whose W-2 has them.
 */
const notCompensationOf = (inputs: ResolverInputs): number =>
  sum(
    num(inputs, OTHER_INCOME_KEYS.medicaidWaiverInW2Box1),
    num(inputs, OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1),
  );

/* The couple's two columns on a joint return. */
function jointIraOf(inputs: ResolverInputs): JointIra {
  const plan = planDeductionOf(inputs);
  const owner = plan > 0 ? planOwner(inputs) : undefined;
  const notCompensation = notCompensationOf(inputs);
  // With compensation for both limits, no Roth IRA contribution changes the other spouse's limit.
  const roomForBoth = coupleReachesBothLimits(inputs) && notCompensation === 0;
  const own = (person: IraOwner) => iraPerson(inputs, person, owner === person ? plan : 0);
  const columns = { taxpayer: own("taxpayer"), spouse: own("spouse") };
  const personOf = (person: IraOwner, other: IraOwner): JointIraPerson => ({
    ...columns[person],
    rothContributions:
      statedRoth(inputs, person) ??
      (roomForBoth || columns[other].contributions <= 0 ? 0 : undefined),
    priorExcess:
      readTaxFavoredAccountsFact(inputs.factByKey, person)?.traditionalIraPriorExcess ?? 0,
    planDeduction: owner === person ? plan : 0,
  });
  return {
    taxpayer: personOf("taxpayer", "spouse"),
    spouse: personOf("spouse", "taxpayer"),
    gap: jointGapOf(inputs, plan > 0 && owner === undefined),
    unplacedW2Keys: unplacedW2s(inputs, roomForBoth),
    notCompensation,
  };
}

/*
 * Why the couple's worksheet is not figured. One modified AGI serves both
 * columns, so either spouse's plan with either spouse's excluded adoption
 * benefits sends the couple to Pub. 590-A.
 */
function jointGapOf(inputs: ResolverInputs, planUnplaced: boolean): string | undefined {
  const w2s = w2Rows(inputs).map((row) => row.w2);
  const covered =
    planDeductionOf(inputs) > 0 || w2s.some((w2) => w2.box13?.retirementPlan === true);
  const general = iraWorksheetGap({
    status: "married_filing_jointly",
    coveredByPlan: covered,
    adoptionBenefits: w2s.some((w2) => hasCode(w2, ADOPTION_BENEFITS_CODE)),
    livedApartAllYear: undefined,
    pub590aWorksheets: needsPub590AWorksheets(inputs),
  });
  if (general !== undefined) return general;
  if (planUnplaced) return PLAN_OWNER_GAP;
  return w2s.some((w2) => hasCode(w2, SECTION_501C18D_CODE)) ? SECTION_501C18_GAP : undefined;
}

/*
 * The worksheet's answers as filing-info slots: the taxpayer's column, and on a
 * joint return both columns in `jointIra`. `iraContributions` is every
 * contribution that line 20 of this return may deduct, the spouse's too: "You
 * must file a joint return to deduct contributions to your spouse's IRA"
 * (irs-1040-inst-2025::sec::use-the-ira-deduction-worksheet-to::b02).
 */
export function iraAnswers(inputs: ResolverInputs) {
  const jointIra = isJoint(inputs) ? jointIraOf(inputs) : undefined;
  const taxpayer = jointIra?.taxpayer ?? iraPerson(inputs, "taxpayer", planDeductionOf(inputs));
  const contributions = sum(taxpayer.contributions, jointIra?.spouse.contributions);
  return {
    iraContributions: contributions > 0 ? contributions : undefined,
    iraNondeductibleContributions: taxpayer.nondeductibleContributions,
    iraCoveredByPlan: taxpayer.coveredByPlan,
    iraAge50OrOlder: taxpayer.age50OrOlder,
    iraWages: taxpayer.wages,
    iraAdoptionBenefits: w2sOf(inputs, "taxpayer").some((w2) =>
      hasCode(w2, ADOPTION_BENEFITS_CODE),
    ),
    livedApartAllYear: inputs.factByKey.get(SPOUSE_KEYS.livedApartAllYear) as boolean | undefined,
    jointIra,
  };
}

export type IraAnswers = ReturnType<typeof iraAnswers>;

/* Why line 20 is not figured on this return, or undefined. */
export function iraGapOnReturn(inputs: ResolverInputs, answers: IraAnswers): string | undefined {
  if (answers.jointIra) return answers.jointIra.gap;
  return iraWorksheetGap({
    status: filingStatusOf(inputs),
    coveredByPlan: answers.iraCoveredByPlan,
    adoptionBenefits: answers.iraAdoptionBenefits,
    livedApartAllYear: answers.livedApartAllYear,
    pub590aWorksheets: needsPub590AWorksheets(inputs),
  });
}

/* The person's line 11 may hold an amount: contributions, or last year's excess. */
export const hasLine11 = (person: JointIraPerson): boolean =>
  person.contributions > 0 || person.priorExcess > 0;

/* The answers a joint return's columns wait for. */
function jointMissingAnswers(inputs: ResolverInputs, joint: JointIra): Record<string, unknown> {
  if (!hasLine11(joint.taxpayer) && !hasLine11(joint.spouse)) return {};
  const ofPerson = (owner: IraOwner) => ({
    ...(hasLine11(joint[owner]) ? { [DOB_KEYS[owner]]: joint[owner].age50OrOlder } : {}),
    [makeTaxFavoredAccountsFactKey(owner)]: joint[owner].rothContributions,
  });
  return {
    ...ofPerson("taxpayer"),
    ...ofPerson("spouse"),
    ...Object.fromEntries(joint.unplacedW2Keys.map((key) => [key, undefined])),
  };
}

/* The answers line 20 waits for, by fact key. */
export function iraMissingAnswers(
  inputs: ResolverInputs,
  answers: IraAnswers,
): Record<string, unknown> {
  if (answers.jointIra) return jointMissingAnswers(inputs, answers.jointIra);
  if ((answers.iraContributions ?? 0) <= 0) return {};
  const separate = filingStatusOf(inputs) === "married_filing_separately";
  return {
    ...(separate ? { [SPOUSE_KEYS.livedApartAllYear]: answers.livedApartAllYear } : {}),
    [DOB_KEYS.taxpayer]: answers.iraAge50OrOlder,
  };
}
