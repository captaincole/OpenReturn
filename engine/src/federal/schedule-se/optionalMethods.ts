/*
 * Part II, the optional methods (irs-1040sse-face-2025::sec::face-part-ii::b01;
 * irs-1040sse-inst-2025::sec::instructions-for-part-ii::b02 to ::b05). The person
 * elects a method (a stated answer, SELF_EMPLOYMENT_TAX_KEYS); the engine applies
 * it only when its tests pass. A method that is not elected, or whose tests fail,
 * leaves its part to the regular method: "You must use the regular method to the
 * extent you don't use one or both of the optional methods"
 * (irs-pub-225-2025::sec::methods-for-figuring-net::b02).
 */

import type { SelfEmploymentTaxAnswers } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import {
  farmOptionalLine15,
  farmOptionalMethodAllowed,
  nonfarmOptionalLine16,
  nonfarmOptionalLine17,
  nonfarmOptionalMethodAllowed,
} from "./lines.js";

/* One method: not used (not elected, or its tests fail), applied, waiting for an answer, or a gap. */
export type FarmOptionalMethod =
  | { kind: "not_used" }
  | { kind: "applied"; line15: number }
  | { kind: "waits" }
  | { kind: "gap"; reason: string };

export type NonfarmOptionalMethod =
  | { kind: "not_used" }
  | { kind: "applied"; line16: number; line17: number }
  | { kind: "waits" }
  | { kind: "gap"; reason: string };

export interface OptionalMethods {
  farm: FarmOptionalMethod;
  nonfarm: NonfarmOptionalMethod;
}

/* The taxpayer's farms, as Schedule F figures them (Schedule F lines 9 and 34). */
export interface FarmAmounts {
  any: boolean;
  /* Line 9, added; undefined while a farm's line 9 waits. */
  grossIncome: number | undefined;
  /* Line 34, added; undefined while it waits or is a gap. */
  profit: number | undefined;
  /* The CRP payments line 1b would hold, cents kept. */
  crp: number | undefined;
  gap: string | undefined;
}

/* The taxpayer's Schedule C businesses that go on line 2. */
export interface NonfarmAmounts {
  any: boolean;
  /* Line 7, added; undefined while a business's line 7 is not known. */
  grossIncome: number | undefined;
  /* Why line 7 cannot be figured, when that is so. */
  grossIncomeGap: string | undefined;
  /* Line 31, added; undefined while a line 31 waits. */
  profit: number | undefined;
}

export const NO_COST_OF_GOODS_SOLD =
  "The nonfarm optional method needs gross nonfarm income, Schedule C line 7 (the form, Part II, note 4), and a business that sells goods needs line 4, the cost of goods sold, which the engine does not figure.";

const FARM_OPTIONAL_GAP =
  "The farm optional method is elected, but the farm's Schedule F line 34 cannot be figured";

/* Line 15: the farm optional method, when it is elected and its test passes. */
function farmMethod(answers: SelfEmploymentTaxAnswers, farm: FarmAmounts): FarmOptionalMethod {
  if (answers.farmOptionalMethod !== true || !farm.any) return { kind: "not_used" };
  if (farm.gap) return { kind: "gap", reason: `${FARM_OPTIONAL_GAP}: ${farm.gap}` };
  if (farm.grossIncome === undefined || farm.profit === undefined) return { kind: "waits" };
  // Net farm profits: line 34 less the amount line 1b would hold (::instructions-for-part-ii::b03).
  const netFarmProfits = roundDollars(farm.profit) - roundDollars(farm.crp ?? 0);
  const gross = roundDollars(farm.grossIncome);
  if (!farmOptionalMethodAllowed(gross, netFarmProfits)) return { kind: "not_used" };
  return { kind: "applied", line15: farmOptionalLine15(gross) };
}

/* Lines 16 and 17: the nonfarm optional method, when it is elected and its tests pass. */
function nonfarmMethod(
  answers: SelfEmploymentTaxAnswers,
  nonfarm: NonfarmAmounts,
  farm: FarmOptionalMethod,
): NonfarmOptionalMethod {
  if (answers.nonfarmOptionalMethod !== true || !nonfarm.any) return { kind: "not_used" };
  if (nonfarm.grossIncomeGap) return { kind: "gap", reason: nonfarm.grossIncomeGap };
  if (farm.kind === "gap") return { kind: "gap", reason: farm.reason };
  const { regularlySelfEmployed, nonfarmOptionalPriorYears } = answers;
  if (
    farm.kind === "waits" ||
    nonfarm.grossIncome === undefined ||
    nonfarm.profit === undefined ||
    regularlySelfEmployed === undefined ||
    nonfarmOptionalPriorYears === undefined
  ) {
    return { kind: "waits" };
  }
  const line16 = nonfarmOptionalLine16(farm.kind === "applied" ? farm.line15 : undefined);
  const gross = roundDollars(nonfarm.grossIncome);
  const line17 = nonfarmOptionalLine17(gross, line16);
  const allowed = nonfarmOptionalMethodAllowed({
    netNonfarmProfits: roundDollars(nonfarm.profit),
    grossNonfarmIncome: gross,
    regularlySelfEmployed,
    priorYearsUsed: nonfarmOptionalPriorYears,
    line17,
  });
  return allowed ? { kind: "applied", line16, line17 } : { kind: "not_used" };
}

export function optionalMethods(
  answers: SelfEmploymentTaxAnswers,
  farm: FarmAmounts,
  nonfarm: NonfarmAmounts,
): OptionalMethods {
  const farmResult = farmMethod(answers, farm);
  return { farm: farmResult, nonfarm: nonfarmMethod(answers, nonfarm, farmResult) };
}

/* Line 4b: "the total of lines 15 and 17"; undefined with no method applied or while one waits. */
export function optionalNetEarnings(methods: OptionalMethods): number | undefined {
  const { farm, nonfarm } = methods;
  if (farm.kind === "waits" || nonfarm.kind === "waits") return undefined;
  if (farm.kind === "gap" || nonfarm.kind === "gap") return undefined;
  if (farm.kind !== "applied" && nonfarm.kind !== "applied") return undefined;
  return (
    (farm.kind === "applied" ? farm.line15 : 0) + (nonfarm.kind === "applied" ? nonfarm.line17 : 0)
  );
}

/* A method that is a gap: its reason, else undefined. */
export function optionalMethodGap(methods: OptionalMethods): string | undefined {
  if (methods.farm.kind === "gap") return methods.farm.reason;
  if (methods.nonfarm.kind === "gap") return methods.nonfarm.reason;
  return undefined;
}

export const optionalMethodWaits = (methods: OptionalMethods) =>
  methods.farm.kind === "waits" || methods.nonfarm.kind === "waits";

export const anyOptionalMethodApplied = (methods: OptionalMethods) =>
  methods.farm.kind === "applied" || methods.nonfarm.kind === "applied";
