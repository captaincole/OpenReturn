/*
 * Form 8941 from the small employer health credit facts
 * (facts/kinds/smallEmployerHealthCredit.ts): lines 1 to 14 for each employer
 * group on the return, and the prorated share of line 12 that comes off each
 * business's or farm's premiums deduction. "You must reduce your deduction for
 * the cost of providing health insurance coverage to your employees by the
 * amount of any credit" (irs-8941-inst-2025::sec::premium-deduction-reduced::b01;
 * IRC section 280C(h)): Schedule C line 14 (irs-1040sc-inst-2025::sec::line-14::b01,
 * facts/kinds/activitiesOnReturn.ts) or Schedule F line 15
 * (irs-1040sf-inst-2025::sec::line-15::b01, facts/kinds/farm.ts). Household and
 * other nonbusiness employees count on Form 8941 lines 1 to 14 but their credit
 * share never reduces a business deduction (Treas. Reg. section 1.45R-5(c)).
 * Line 12 is also the Form 3800 line 4h sources (form3800.ts). This file reads
 * only facts, so the facts layer can call it; the farms come from the caller,
 * so farm.ts can call it with no import circle.
 */

import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import type { FarmFactValue } from "../../facts/kinds/farm.js";
import {
  readSmallEmployerHealthCreditFacts,
  type AveragePremium,
  type EmployeeHealthCoverage,
  type HealthCreditEmployee,
  type SmallEmployerHealthCreditFact,
  type SmallEmployerHealthCreditFactValue,
} from "../../facts/kinds/smallEmployerHealthCredit.js";
import { prorateDollars, roundDollars, sum } from "../../money.js";
import {
  adjustedAveragePremium,
  creditLines,
  hoursOfService,
  type CreditLines,
  type WorksheetEmployee,
} from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };
export type StatedFarm = { key: string; value: FarmFactValue };
type Owner = "taxpayer" | "spouse";

const BUSINESS_PREFIX = "business.";
const FARM_PREFIX = "farm.";
const HOUSEHOLD_BUCKET = "__household__";

/* An activity that deducts premiums, as stated (before any credit). */
export interface PremiumActivity {
  kind: "business" | "farm";
  key: string;
  owner: Owner;
  materiallyParticipated?: boolean;
  /* Schedule C line 14 or Schedule F line 15 as stated. */
  benefitPrograms?: number;
}

/* One Schedule C or Schedule F activity's share of a Form 8941 copy. */
export interface ActivityCreditAllocation {
  activity: PremiumActivity;
  /* This activity's prorated share of Form 8941 line 12 (whole dollars). */
  credit: number;
  /* This activity's employer premiums paid (Worksheet 4 column (b) sum). */
  premiumsPaid: number;
}

export interface HealthCreditCopyFigures {
  fact: SmallEmployerHealthCreditFact;
  /* Line A "Yes", line C "No", and qualifyingArrangement is true: the form goes on to line 1. */
  claimsCredit: boolean;
  /* Line A "Yes", line C "No", and qualifyingArrangement is omitted: waits for confirmation. */
  waits: boolean;
  /* Lines 1 to 14; undefined with no claim, while waiting, or with a gap. */
  lines?: CreditLines;
  /* Per-activity prorated shares of line 12 (only Schedule C/F activities on this copy). */
  activityCredits: ActivityCreditAllocation[];
  /* Prorated share of line 12 attributable to household / nonbusiness employees (0 with none). */
  householdCredit: number;
  /* Why the engine cannot figure the credit or its reduction. */
  gap?: string;
}

export interface HealthCreditReturnFigures {
  /* On-return employer-group facts (excluding spouse-only facts on a separate return). */
  copies: HealthCreditCopyFigures[];
  /* Fact keys whose shape is malformed: Cade records them again. */
  malformedKeys: string[];
}

/*
 * Worksheet 4 column (b) of one plan: what the employer paid, plus a state
 * subsidy paid to the insurer, which counts "as an amount you paid for employee
 * health insurance coverage" (irs-8941-inst-2025::sec::employer-premiums-paid::b01).
 */
const columnB = (plan: EmployeeHealthCoverage): number =>
  sum(plan.employerPremiumsPaid, plan.stateSubsidyPaidToInsurer);

/*
 * Line 10: the stated subsidies and credits plus every subsidy paid to the
 * insurer. "Net premium payments are employer premiums paid ... minus ... any
 * state premium subsidies paid either to you or directly to your insurance
 * provider" (irs-8941-inst-2025::sec::state-premium-subsidy-and-tax::b01).
 */
function line10Amount(value: SmallEmployerHealthCreditFactValue): number {
  const toInsurer = value.employees.flatMap((employee) =>
    (employee.coverage ?? []).map((plan) => plan.stateSubsidyPaidToInsurer),
  );
  return sum(value.stateSubsidiesAndCredits, ...toInsurer);
}

/* Worksheets 1 and 4 for one employee (lines.ts). */
function worksheetRow(
  employee: HealthCreditEmployee,
  defaultAveragePremium: AveragePremium,
): WorksheetEmployee {
  const seasonal = employee.seasonal === true;
  const coverage = employee.coverage ?? [];
  const row = {
    hours: hoursOfService(employee.hoursOfService, seasonal),
    wages: seasonal ? 0 : employee.wages,
  };
  const paid = sum(...coverage.map(columnB));
  // Form 8941 lines 13-14 include only employees for whom the employer paid premiums (> $0).
  if (paid <= 0) return row;
  const average = (plan: EmployeeHealthCoverage) => {
    const table = plan.averagePremium ?? employee.averagePremium ?? defaultAveragePremium;
    return plan.tier === "employee_only" ? table.employeeOnly : table.family;
  };
  return {
    ...row,
    premiums: {
      employerPremiumsPaid: paid,
      adjustedAveragePremium: sum(
        ...coverage.map((plan) =>
          adjustedAveragePremium(columnB(plan), average(plan), plan.annualPremium),
        ),
      ),
    },
  };
}

/* The activity a key names, from the stated businesses and the given farms; undefined when not on the return. */
function activityOf(
  key: string,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  farms: ReadonlyArray<StatedFarm>,
  spouseFarmKeys: ReadonlyArray<string>,
): { activity?: PremiumActivity; offReturn: boolean; statedFarmCredit?: number } {
  if (key.startsWith(BUSINESS_PREFIX)) {
    const { businesses, spouseKeys } = statedBusinessesOnReturn(facts, joint);
    const business = businesses.find((each) => each.key === key)?.value;
    if (business === undefined) return { offReturn: spouseKeys.includes(key) };
    const { materiallyParticipated } = business;
    const benefitPrograms = business.expenses?.employeeBenefitPrograms;
    const owner: Owner = business.owner ?? "taxpayer";
    return {
      activity: { kind: "business", key, owner, materiallyParticipated, benefitPrograms },
      offReturn: false,
    };
  }
  if (key.startsWith(FARM_PREFIX)) {
    const farm = farms.find((each) => each.key === key);
    if (farm === undefined) return { offReturn: spouseFarmKeys.includes(key) };
    const { materiallyParticipated, expenses, smallEmployerHealthCredit } = farm.value;
    const benefitPrograms = expenses?.employeeBenefitPrograms;
    const owner: Owner = farm.value.owner ?? "taxpayer";
    return {
      activity: { kind: "farm", key, owner, materiallyParticipated, benefitPrograms },
      offReturn: false,
      statedFarmCredit: smallEmployerHealthCredit,
    };
  }
  return { offReturn: false };
}

const NOT_ON_RETURN = (key: string) =>
  `The small employer health credit names ${key}, which is not a Schedule C business or a farm on this return: the credit reduces that activity's deduction for the premiums (irs-8941-inst-2025::sec::premium-deduction-reduced::b01).`;

const STATED_FARM_CREDIT = (key: string) =>
  `The farm ${key} states a Form 8941 credit (smallEmployerHealthCredit), and the small employer health credit fact figures one for it too: state only the fact, so Schedule F line 15 is not reduced twice.`;

const MULTIPLE_NON_JOINT_GAP =
  "More than one small employer health credit fact claims the credit on a non-joint return: a sole proprietor with multiple businesses must aggregate them onto one Form 8941 (IRC section 45R(e)(5); irs-8941-inst-2025::sec::eligible-small-employers::b03).";

const TOO_MANY_COPIES_GAP =
  "More than two small employer health credit facts claim the credit: at most two Forms 8941 may be filed on a joint return (one per spouse under Treas. Reg. section 1.414(c)-4(b)(5)(ii); irs-8941-inst-2025::sec::eligible-small-employers::b04).";

const SAME_EMPLOYER_GROUP_GAP =
  "Two small employer health credit facts on a joint return do not represent separate taxpayer and spouse employer groups: businesses of the same spouse (or mixed-owner groups) must be combined onto one Form 8941 unless Treas. Reg. section 1.414(c)-4(b)(5)(ii) applies (irs-8941-inst-2025::sec::eligible-small-employers::b03, ::b04).";

/* Why the credit cannot come off the activity's stated premiums line; undefined when it can. */
function deductionGap(activity: PremiumActivity, credit: number): string | undefined {
  if (credit <= roundDollars(activity.benefitPrograms ?? 0)) return undefined;
  const line = activity.kind === "business" ? "Schedule C line 14" : "Schedule F line 15";
  return `The credit ($${credit}) is more than the stated employee benefit programs of ${activity.key} (${line}, $${roundDollars(activity.benefitPrograms ?? 0)}), which hold the premiums the credit reduces (irs-8941-inst-2025::sec::premium-deduction-reduced::b01).`;
}

/* Distinct Schedule C / Schedule F activity keys referenced by a fact, in order of first appearance. */
function referencedActivityKeys(value: SmallEmployerHealthCreditFactValue): string[] {
  const keys: string[] = [];
  for (const employee of value.employees) {
    if (employee.household === true) continue;
    const key = employee.activityKey ?? value.activityKey;
    if (key !== undefined && !keys.includes(key)) keys.push(key);
  }
  if (value.employees.length === 0 && value.activityKey !== undefined) {
    keys.push(value.activityKey);
  }
  return keys;
}

interface EvaluatedCopy {
  figures: HealthCreditCopyFigures;
  owners: Set<Owner>;
}

/* Evaluate one small employer health credit fact; undefined when it belongs exclusively to a spouse's separate return. */
function evaluateCopy(
  fact: SmallEmployerHealthCreditFact,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  farms: ReadonlyArray<StatedFarm>,
  spouseFarmKeys: ReadonlyArray<string>,
): EvaluatedCopy | undefined {
  const { value } = fact;
  const keys = referencedActivityKeys(value);
  const resolved = keys.map((key) => ({
    key,
    ...activityOf(key, facts, joint, farms, spouseFarmKeys),
  }));

  // On a separate return, a fact whose activities are all the spouse's (or a spouse-owned household-only fact) is off this return.
  if (keys.length > 0 && resolved.every((entry) => entry.offReturn)) return undefined;
  if (keys.length === 0 && !joint && value.owner === "spouse") return undefined;

  const owners = new Set<Owner>();
  for (const entry of resolved) {
    if (entry.activity !== undefined) owners.add(entry.activity.owner);
  }
  if (value.owner !== undefined) owners.add(value.owner);
  if (owners.size === 0) owners.add("taxpayer");

  const empty = { activityCredits: [] as ActivityCreditAllocation[], householdCredit: 0 };

  // Line A "No" or line C "Yes": "Stop. Do not file Form 8941".
  if (!value.shopCoverage || value.creditClaimedBefore2024) {
    return { figures: { fact, claimsCredit: false, waits: false, ...empty }, owners };
  }
  // IRC section 45R(d)(4), Treas. Reg. section 1.45R-4(a): qualifying arrangement required.
  if (value.qualifyingArrangement === false) {
    return { figures: { fact, claimsCredit: false, waits: false, ...empty }, owners };
  }
  if (value.qualifyingArrangement === undefined) {
    return { figures: { fact, claimsCredit: false, waits: true, ...empty }, owners };
  }

  const missingActivity = resolved.find((entry) => entry.activity === undefined);
  if (missingActivity !== undefined) {
    return {
      figures: {
        fact,
        claimsCredit: true,
        waits: false,
        ...empty,
        gap: NOT_ON_RETURN(missingActivity.key),
      },
      owners,
    };
  }
  const doubleFarm = resolved.find((entry) => (entry.statedFarmCredit ?? 0) > 0);
  if (doubleFarm !== undefined) {
    return {
      figures: {
        fact,
        claimsCredit: true,
        waits: false,
        ...empty,
        gap: STATED_FARM_CREDIT(doubleFarm.key),
      },
      owners,
    };
  }

  const activityByKey = new Map<string, PremiumActivity>();
  for (const entry of resolved) activityByKey.set(entry.key, entry.activity!);

  const rows = value.employees.map((employee) => worksheetRow(employee, value.averagePremium));
  const lines = creditLines(rows, line10Amount(value));

  // Bucket eligible premiums by activity (or household) in first-appearance order.
  const buckets = new Map<string, { paid: number; average: number }>();
  for (let i = 0; i < value.employees.length; i++) {
    const employee = value.employees[i]!;
    const row = rows[i]!;
    const bucketId =
      employee.household === true ? HOUSEHOLD_BUCKET : (employee.activityKey ?? value.activityKey)!;
    const current = buckets.get(bucketId) ?? { paid: 0, average: 0 };
    buckets.set(bucketId, {
      paid: sum(current.paid, row.premiums?.employerPremiumsPaid),
      average: sum(current.average, row.premiums?.adjustedAveragePremium),
    });
  }

  const useAverage =
    lines.line4 !== undefined && lines.line5 !== undefined && lines.line5 < lines.line4;
  const entries = [...buckets.entries()];
  const shares = entries.map(([, totals]) => (useAverage ? totals.average : totals.paid));
  const allocated = prorateDollars(lines.line12, shares);

  const activityCredits: ActivityCreditAllocation[] = [];
  let householdCredit = 0;
  for (let i = 0; i < entries.length; i++) {
    const [bucketId, totals] = entries[i]!;
    const credit = allocated[i] ?? 0;
    if (bucketId === HOUSEHOLD_BUCKET) {
      householdCredit = sum(householdCredit, credit);
    } else {
      const activity = activityByKey.get(bucketId)!;
      activityCredits.push({ activity, credit, premiumsPaid: totals.paid });
    }
  }

  for (const alloc of activityCredits) {
    const gap = deductionGap(alloc.activity, alloc.credit);
    if (gap !== undefined) {
      return { figures: { fact, claimsCredit: true, waits: false, ...empty, gap }, owners };
    }
  }

  return {
    figures: {
      fact,
      claimsCredit: true,
      waits: false,
      lines,
      activityCredits,
      householdCredit,
    },
    owners,
  };
}

/* Validate multi-copy Form 8941 rules (IRC section 45R(e)(5), Treas. Reg. section 1.414(c)-4(b)(5)(ii)). */
function multiCopyGap(active: ReadonlyArray<EvaluatedCopy>, joint: boolean): string | undefined {
  if (active.length <= 1) return undefined;
  if (!joint) return MULTIPLE_NON_JOINT_GAP;
  if (active.length > 2) return TOO_MANY_COPIES_GAP;
  const [first, second] = active;
  if (first!.owners.size !== 1 || second!.owners.size !== 1) return SAME_EMPLOYER_GROUP_GAP;
  const [ownerA] = first!.owners;
  const [ownerB] = second!.owners;
  if (ownerA === ownerB) return SAME_EMPLOYER_GROUP_GAP;
  return undefined;
}

/*
 * All Form 8941 employer-group figures on this return. Spouse-only facts on a
 * separate return are excluded, like the business. Two valid copies on a joint
 * return (taxpayer + spouse) are ordered taxpayer first, spouse second.
 */
export function healthCreditReturnFigures(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  farms: ReadonlyArray<StatedFarm>,
  spouseFarmKeys: ReadonlyArray<string> = [],
): HealthCreditReturnFigures {
  const { facts: validFacts, malformedKeys } = readSmallEmployerHealthCreditFacts(facts);
  const evaluated = validFacts
    .map((fact) => evaluateCopy(fact, facts, joint, farms, spouseFarmKeys))
    .filter((entry): entry is EvaluatedCopy => entry !== undefined);

  const active = evaluated.filter((entry) => entry.figures.claimsCredit || entry.figures.waits);
  const groupGap = multiCopyGap(active, joint);
  if (groupGap !== undefined) {
    const gapped = evaluated.map((entry) =>
      entry.figures.claimsCredit || entry.figures.waits
        ? {
            ...entry.figures,
            claimsCredit: true,
            waits: false,
            lines: undefined,
            activityCredits: [],
            householdCredit: 0,
            gap: groupGap,
          }
        : entry.figures,
    );
    return { copies: gapped, malformedKeys };
  }

  // On MFJ with two separate-spouse copies, order taxpayer copy 0 and spouse copy 1.
  if (active.length === 2 && active[0]!.owners.has("spouse") && active[1]!.owners.has("taxpayer")) {
    const ordered = [...evaluated].sort((first, second) => {
      const firstSpouse = first.owners.size === 1 && first.owners.has("spouse") ? 1 : 0;
      const secondSpouse = second.owners.size === 1 && second.owners.has("spouse") ? 1 : 0;
      return firstSpouse - secondSpouse;
    });
    return { copies: ordered.map((entry) => entry.figures), malformedKeys };
  }

  return { copies: evaluated.map((entry) => entry.figures), malformedKeys };
}

/* The credit that comes off each activity of a kind, by key; empty while a copy has a gap, waits, or has no credit. */
export function healthCreditReductions(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  kind: PremiumActivity["kind"],
  farms: ReadonlyArray<StatedFarm> = [],
  spouseFarmKeys: ReadonlyArray<string> = [],
): Map<string, number> {
  const { copies } = healthCreditReturnFigures(facts, joint, farms, spouseFarmKeys);
  const reductions = new Map<string, number>();
  for (const copy of copies) {
    if (copy.gap !== undefined || (copy.lines?.line12 ?? 0) <= 0) continue;
    for (const alloc of copy.activityCredits) {
      if (alloc.activity.kind === kind && alloc.credit > 0) {
        reductions.set(alloc.activity.key, sum(reductions.get(alloc.activity.key), alloc.credit));
      }
    }
  }
  return reductions;
}
