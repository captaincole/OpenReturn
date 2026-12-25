/*
 * Each plan fact as a SelfEmployedHealthPlan: lines 1, 2, 4 and 11 from facts,
 * where lines 9 and 12 come from, and why a plan cannot be figured. Lines 7,
 * 9 and 12 read other forms' lines, so results.ts figures them.
 */

import {
  businessesOnReturn,
  farmOwnerOf,
  farmsOnReturn,
  isW2FactKey,
  nineDigitsOf,
  ownerOf,
  type ForeignEarnedIncomeFactValue,
  type SelfEmployedHealthPlanFact,
  type W2FactValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { w2Owner, type ResolverInputs } from "../../resolverInputs.js";
import type { Form2555Filer } from "../2555/person.js";
import { passThroughEntitiesOnReturn } from "../passThrough/items.js";
import { netProfit } from "../schedule-c/lines.js";
import { netFarmProfit } from "../schedule-f/lines.js";
import type { ForeignExclusionSource, SelfEmployedHealthPlan } from "./filingInfo.js";
import { longTermCareLine2 } from "./lines.js";

export const GAPS = {
  partnership:
    "The plan is established under a partnership: Schedule SE takes no partnership earnings (Schedule K-1 (Form 1065) box 14, code A), so Schedule 1 line 15 and Form 7206 lines 4, 5 and 7 cannot be figured.",
  partnerEarnings:
    "A partnership K-1 on the return shows net earnings from self-employment (box 14, code A): Form 7206 line 5 adds them, and Schedule SE, which the engine figures from Schedules C and F only, leaves them out of Schedule 1 line 15.",
  missingBusiness: "The plan names a business, farm or W-2 that is not on the return.",
  noBox5:
    "The S corporation's W-2 shows no Medicare wages (box 5), which line 11 takes (irs-7206-face-2025::sec::face-page-1::b03).",
  marketplace:
    "The plan was bought through the Marketplace and Form 8962 files: Pub. 974 figures the deduction and the premium tax credit together (irs-7206-inst-2025::sec::general-instructions::b06), which the engine does not model.",
  sharedRetirementPlan:
    "Schedule 1 line 16 has an amount and the return has more than one business or farm: line 9 takes only the part for this business, and the plan fact does not state it.",
  foreignMixed:
    "Form 2555 excludes income from more than this business: line 12 takes only the part of line 45 attributable to it, and no rule shares line 45 out.",
} as const;

/* The return's activities, read once for every plan. */
export interface PlanContext {
  inputs: ResolverInputs;
  joint: boolean;
  businesses: ReturnType<typeof businessesOnReturn>;
  farms: ReturnType<typeof farmsOnReturn>;
  /* A partnership K-1 shows box 14 code A earnings. */
  partnerEarnings: boolean;
  form8962Files: boolean;
  /* Form 2555 files; each person's form. */
  form2555Files: boolean;
  form2555Filers: Form2555Filer[];
  selfEmployedPlanDeduction?: number;
  /* Long-term care already counted for each person on earlier copies. */
  longTermCareUsed: Map<string, number>;
}

/* Every business and farm on the return, the spouse's on a joint return too. */
export function activityCount(ctx: PlanContext): number {
  return ctx.businesses.businesses.length + ctx.farms.farms.length;
}

/* One person's businesses and farms on the return. */
function ownerActivityCount(ctx: PlanContext, owner: "taxpayer" | "spouse"): number {
  const businesses = ctx.businesses.businesses.filter((each) => ownerOf(each.value) === owner);
  const farms = ctx.farms.farms.filter((each) => farmOwnerOf(each.value) === owner);
  return businesses.length + farms.length;
}

/*
 * Line 5 for one owner: "the total of all net profits from Schedule C (Form
 * 1040), line 31; Schedule F (Form 1040), line 34; or Schedule K-1 (Form 1065),
 * box 14, code A ... Don't include Conservation Reserve Program payments exempt
 * from self-employment tax ... Don't include any net losses"
 * (irs-7206-face-2025::sec::face-page-1::b03). Split by plan owner on a joint
 * return because each spouse has their own Schedule SE (26 U.S.C. 162(l)(2)(A)).
 * Whole dollars; undefined while any of the owner's lines waits.
 */
export function ownerLine5(ctx: PlanContext, owner: "taxpayer" | "spouse"): number | undefined {
  const all = ctx.businesses.businesses.map((each) => each.value);
  const businesses = ctx.businesses.businesses
    .filter((each) => ownerOf(each.value) === owner)
    .map((each) => roundDollars(netProfit(each.value, all)));
  const farms = ctx.farms.farms
    .filter((each) => farmOwnerOf(each.value) === owner)
    .map((each) => {
      const result = netFarmProfit(each.value, each.key);
      if (result.kind !== "amount") return undefined;
      const crp = roundDollars(each.value.crpPaymentsWhileReceivingSocialSecurity ?? 0);
      return roundDollars(result.amount) - crp;
    });
  const profits = [...businesses, ...farms];
  if (profits.some((each) => each === undefined)) return undefined;
  return sum(...profits.map((each) => atLeast(0, each)));
}

type Part = Pick<
  SelfEmployedHealthPlan,
  "owner" | "line4" | "line11" | "sCorporationK1Key" | "sCorporationK1Conflict" | "gap"
>;

/* Line 4 for a Schedule C business: line 31, whole dollars. */
function businessPart(ctx: PlanContext, key: string): Part {
  const found = ctx.businesses.businesses.find((each) => each.key === key);
  if (!found) return { owner: "taxpayer", gap: GAPS.missingBusiness };
  const all = ctx.businesses.businesses.map((each) => each.value);
  return { owner: ownerOf(found.value), line4: roundDollars(netProfit(found.value, all)) };
}

/* Line 4 for a farm: line 34 less the CRP payments exempt from SE tax (the form's line 4). */
function farmPart(ctx: PlanContext, key: string): Part {
  const found = ctx.farms.farms.find((each) => each.key === key);
  if (!found) return { owner: "taxpayer", gap: GAPS.missingBusiness };
  const owner = farmOwnerOf(found.value);
  const result = netFarmProfit(found.value, key);
  if (result.kind === "gap") return { owner, gap: result.reason };
  if (result.kind === "waits") return { owner };
  const crp = roundDollars(found.value.crpPaymentsWhileReceivingSocialSecurity ?? 0);
  return { owner, line4: roundDollars(result.amount) - crp };
}

/*
 * The Schedule K-1 (Form 1120-S) of the corporation that issued the W-2: the
 * same EIN, as Form 8839 finds a shareholder's employer (8839/sCorporation.ts).
 * The plan fact already establishes eligibility. On a joint return an employee
 * can qualify through a spouse's shares (usc-26-2025::sec::s1372::b, s318::a-1),
 * so a sole matching K-1 can name the other spouse. With several K-1s, use
 * the plan owner's own statement.
 * Fact order cannot settle an unknown owner or duplicate matches.
 */
function k1OfEmployer(
  ctx: PlanContext,
  key: string,
  w2: W2FactValue,
  owner: "taxpayer" | "spouse" | undefined,
): Pick<Part, "sCorporationK1Key" | "sCorporationK1Conflict"> {
  const employer = nineDigitsOf(w2.employerEin);
  if (employer === undefined) return {};
  const k1s = passThroughEntitiesOnReturn(ctx.inputs.facts, ctx.joint).entities.filter(
    (entity) => entity.form === "1120-S" && nineDigitsOf(entity.ein) === employer,
  );
  if (k1s.length <= 1) return { sCorporationK1Key: k1s[0]?.key };
  const missingOwners = k1s
    .filter((entity) => ctx.joint && entity.holding?.owner === undefined)
    .map((entity) => entity.holdingKey);
  if (owner === undefined) missingOwners.push(key);
  const own = k1s.filter((entity) => !ctx.joint || entity.holding?.owner === owner);
  if (missingOwners.length === 0 && own.length === 1) return { sCorporationK1Key: own[0].key };
  return { sCorporationK1Conflict: { keys: k1s.map((entity) => entity.key), missingOwners } };
}

/* Line 11 for an S corporation: the W-2's box 5; and its K-1. */
function sCorporationPart(ctx: PlanContext, key: string): Part {
  const w2 = isW2FactKey(key) ? ctx.inputs.factByKey.get(key) : undefined;
  if (w2 === undefined) return { owner: "taxpayer", gap: GAPS.missingBusiness };
  const value = w2 as W2FactValue;
  const owner = w2Owner(ctx.inputs, value);
  const part: Part = { owner: owner ?? "taxpayer", ...k1OfEmployer(ctx, key, value, owner) };
  if (typeof value.box5 !== "number") return { ...part, gap: GAPS.noBox5 };
  return { ...part, line11: roundDollars(value.box5) };
}

/* A partially recorded S corporation plan still needs its line 1 amount, including a zero. */
export const missingShareholderPremiums = (fact: SelfEmployedHealthPlanFact) =>
  fact.value.establishedUnder.kind === "s_corporation" &&
  !Number.isFinite(fact.value.healthPremiums);

function partOf(ctx: PlanContext, fact: SelfEmployedHealthPlanFact): Part {
  const { kind, factKey } = fact.value.establishedUnder;
  if (kind === "s_corporation") return sCorporationPart(ctx, factKey);
  if (kind === "partnership") return { owner: "taxpayer", gap: GAPS.partnership };
  const part = kind === "schedule_c" ? businessPart(ctx, factKey) : farmPart(ctx, factKey);
  if (part.gap) return part;
  if (ctx.partnerEarnings) return { ...part, gap: GAPS.partnerEarnings };
  return part;
}

/*
 * Line 9: "the amount, if any, from Schedule 1 (Form 1040), line 16 ...
 * attributable to the same trade or business" (the form). A stated amount; else
 * all of line 16 with one business or farm on the return, as QBI reads it
 * (qbi/resolveInfo.ts); else nothing to take with no line 16 amount.
 */
function line9Source(
  ctx: PlanContext,
  fact: SelfEmployedHealthPlanFact,
): number | "line16" | { gap: string } {
  if (fact.value.retirementPlanDeduction !== undefined) return fact.value.retirementPlanDeduction;
  if ((ctx.selfEmployedPlanDeduction ?? 0) <= 0) return 0;
  return activityCount(ctx) === 1 ? "line16" : { gap: GAPS.sharedRetirementPlan };
}

/* Income on the person's Form 2555 other than a business of their own (lines 19, 20b, 21–23). */
function hasOtherForeignIncome(answers: ForeignEarnedIncomeFactValue): boolean {
  return [
    answers.wages,
    answers.partnership,
    answers.noncash,
    answers.allowances,
    answers.otherIncome,
  ].some((each) => each !== undefined);
}

/*
 * Line 12: "any amount from Form 2555, line 45, attributable to the amount
 * entered on line 4 or 11" (the form). The engine settles it only when the
 * answer is all or nothing (QUESTIONS.md question 6).
 */
function line12Source(
  ctx: PlanContext,
  fact: SelfEmployedHealthPlanFact,
  owner: "taxpayer" | "spouse",
): ForeignExclusionSource {
  if (!ctx.form2555Files) return "none";
  const filer = ctx.form2555Filers.find((each) => each.owner === owner);
  if (!filer) return "none";
  const answers = filer.answers;
  if (fact.value.establishedUnder.kind === "s_corporation") {
    const employment = [answers.wages, answers.noncash, answers.allowances];
    return employment.every((each) => each === undefined) ? "zero" : { gap: GAPS.foreignMixed };
  }
  if (answers.business === undefined)
    return answers.partnership ? { gap: GAPS.foreignMixed } : "zero";
  const owned = ownerActivityCount(ctx, owner) === 1;
  return owned && !hasOtherForeignIncome(answers) ? "line45" : { gap: GAPS.foreignMixed };
}

/* One plan fact as its Form 7206: amounts from facts, the sources of lines 9 and 12, any gap. */
export function planOf(ctx: PlanContext, fact: SelfEmployedHealthPlanFact): SelfEmployedHealthPlan {
  const { value } = fact;
  const part = partOf(ctx, fact);
  const line9 = line9Source(ctx, fact);
  const line12 = line12Source(ctx, fact, part.owner);
  const marketplace = value.throughMarketplace === true && ctx.form8962Files;
  const gap =
    part.gap ??
    (marketplace ? GAPS.marketplace : undefined) ??
    (typeof line9 === "object" && value.establishedUnder.kind !== "s_corporation"
      ? line9.gap
      : undefined) ??
    (typeof line12 === "object" ? line12.gap : undefined);
  return {
    factKey: fact.key,
    kind: value.establishedUnder.kind,
    businessKey: value.establishedUnder.factKey,
    sCorporationK1Key: part.sCorporationK1Key,
    sCorporationK1Conflict: part.sCorporationK1Conflict,
    missingPremiums: missingShareholderPremiums(fact),
    owner: part.owner,
    premiums: {
      line1: roundDollars(sum(value.healthPremiums)),
      line2: longTermCareLine2(value.longTermCare ?? [], ctx.longTermCareUsed),
    },
    line4: part.line4,
    line5:
      value.establishedUnder.kind === "s_corporation" ? undefined : ownerLine5(ctx, part.owner),
    line11: part.line11,
    line9Source: typeof line9 === "object" ? 0 : line9,
    line12Source: line12,
    gap,
  };
}

/*
 * One Form 7206 for each business: "Use a separate Form 7206 for each trade or
 * business under which an insurance plan is established" (irs-7206-face-2025::sec::face-page-1::b01;
 * irs-7206-inst-2025::sec::general-instructions::b06), and the limit is "the
 * taxpayer's earned income ... derived ... from the trade or business with
 * respect to which the plan ... is established" (26 U.S.C. 162(l)(2)(A)).
 * Plans under the same business share one form: lines 1 and 2 add their
 * premiums (line 2 already counts each person's age limit once across plans),
 * and the business's lines 4 to 13 are the first plan's, as are its line 9
 * and line 12 sources, which belong to the business. The first gap wins.
 */
export function plansByBusiness(
  plans: ReadonlyArray<SelfEmployedHealthPlan>,
): SelfEmployedHealthPlan[] {
  const keys = [...new Set(plans.map((plan) => plan.businessKey))];
  return keys.map((key) => {
    const group = plans.filter((plan) => plan.businessKey === key);
    const [first] = group as [SelfEmployedHealthPlan, ...SelfEmployedHealthPlan[]];
    return {
      ...first,
      missingPremiums: group.some((plan) => plan.missingPremiums),
      premiums: {
        line1: sum(...group.map((plan) => plan.premiums.line1)),
        line2: sum(...group.map((plan) => plan.premiums.line2)),
      },
      gap: group.find((plan) => plan.gap !== undefined)?.gap,
    };
  });
}
