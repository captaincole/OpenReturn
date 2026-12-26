/*
 * What the resolver reads for lines 2a, 2b, 2d, 2f, 2j to 2t and 3: the stated
 * adjustments (AMT_ADJUSTMENT_KEYS) and the trust and estate K-1 box 12 items.
 */

import { AMT_ADJUSTMENT_KEYS, PRIOR_YEAR_KEYS, readAmtWellGroup } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { num, type ResolverInputs } from "../../resolverInputs.js";
import type { EvaluatedForm } from "../../types.js";
import { resolve1116Info } from "../1116/resolveInfo.js";
import { k1ItemsWithRoute, receivedOnReturn } from "../passThrough/receipts.js";
import type { AmtStatedAdjustments, TrustAmtItems } from "./filingInfo.js";

/* Where a trust's box 12 items go (passThrough/routing.ts). */
const ROUTE = "form_6251";
/* trustBoxes.ts: the detail of each box 12 code. */
const CODE_A_DETAIL = "adjustment_total";
const PART_III_DETAIL = "part_of_code_a";
const STATEMENT_DETAIL = "own_line";

const NUMBER_KEYS = [
  "gstTaxOnIncomeDistributions",
  "taxRefundsOnLine8z",
  "depletion",
  "atnolCarryover",
  "atnolCarryoverOutsideLimit",
  "dispositionOfProperty",
  "postDepreciation1986",
  "passiveActivities",
  "lossLimitations",
  "circulationCosts",
  "longTermContracts",
  "miningCosts",
  "researchCosts",
  "pre1987InstallmentIncome",
  "mortgageInterestNotQualified",
  "otherAdjustments",
] as const;

/* Each stated adjustment, as stated; a key with no number is left out. */
export function statedAdjustments(inputs: ResolverInputs): AmtStatedAdjustments {
  const numbers = Object.fromEntries(
    NUMBER_KEYS.map((name) => [name, num(inputs, AMT_ADJUSTMENT_KEYS[name])]).filter(
      ([, value]) => value !== undefined,
    ),
  ) as AmtStatedAdjustments;
  // Line 2f takes the incoming loss as a positive amount, or zero for none.
  if ((numbers.atnolCarryover ?? 0) < 0) delete numbers.atnolCarryover;
  const oilGasWells = readAmtWellGroup(inputs.factByKey.get(AMT_ADJUSTMENT_KEYS.oilGasWells));
  const geothermalWells = readAmtWellGroup(
    inputs.factByKey.get(AMT_ADJUSTMENT_KEYS.geothermalWells),
  );
  const producer = inputs.factByKey.get(AMT_ADJUSTMENT_KEYS.independentProducer);
  return {
    ...numbers,
    ...(oilGasWells ? { oilGasWells } : {}),
    ...(geothermalWells ? { geothermalWells } : {}),
    ...(typeof producer === "boolean" ? { independentProducer: producer } : {}),
  };
}

/*
 * Line 2e adds back the regular deduction. Line 2f uses a separately figured
 * loss (irs-6251-inst-2025::sec::line-2f-alternative-tax-net-operating-loss::b01).
 * Ask on the filed form, after the filing test and the regular 80% limit.
 * A carryover alone does not mean the return deducted anything.
 */
export function askForAtnolCarryover(
  form: EvaluatedForm | undefined,
  adjustments: AmtStatedAdjustments | undefined,
): void {
  if (!form?.mustFile.ok || !form.mustFile.value || adjustments?.atnolCarryover !== undefined)
    return;
  const added = form.fields.find(
    (field) => field.fieldId === "form-6251.0.line.2e_net_operating_loss_deduction",
  )?.result;
  if (added?.ok && typeof added.value === "number" && added.value > 0) {
    form.missingInputs.push(AMT_ADJUSTMENT_KEYS.atnolCarryover);
  }
}

/* Line 2t asks whether the producer is independent only for oil and gas wells. */
export function missingAdjustmentAnswers(adjustments: AmtStatedAdjustments): string[] {
  return adjustments.oilGasWells !== undefined && adjustments.independentProducer === undefined
    ? [AMT_ADJUSTMENT_KEYS.independentProducer]
    : [];
}

/*
 * The box 12 items of every Schedule K-1 (Form 1041)
 * (irs-1041k1-inst-2025::sec::box-12-alternative-minimum-tax-items::b01):
 * "Code A ... is the total amount reported on Form 6251, line 2j"; codes B to F
 * are parts of it that change Part III; codes G to I go "on the applicable line";
 * code J helps figure the 2026 Form 8801 and goes on no 2025 line. Undefined
 * with no such item.
 */
export function trustAmtItems(inputs: ResolverInputs): TrustAmtItems | undefined {
  if (k1ItemsWithRoute(inputs, ROUTE).length === 0) return undefined;
  const receipt = receivedOnReturn(inputs, ROUTE);
  if (receipt.kind !== "received") return receipt;
  const withAmount = receipt.items.filter(({ item }) => (item.amount ?? 0) !== 0);
  const ofDetail = (detail: string) => withAmount.filter(({ item }) => item.detail === detail);
  const codeA = ofDetail(CODE_A_DETAIL).map(({ item }) => item.amount ?? 0);
  return {
    kind: "received",
    ...(codeA.length > 0 ? { codeA: roundDollars(sum(...codeA)) } : {}),
    partIIIAmounts: ofDetail(PART_III_DETAIL).length > 0,
    statementCodes: ofDetail(STATEMENT_DETAIL).map(({ item }) => item.code ?? item.box),
  };
}

const AMT_CARRYOVER_KEY = {
  passive: PRIOR_YEAR_KEYS.amtForeignTaxCarryoverPassive,
  general: PRIOR_YEAR_KEYS.amtForeignTaxCarryoverGeneral,
} as const;

/*
 * Line 8's AMT foreign tax credit carryovers (amtForeignTaxCredit.ts), and the
 * ones to ask: only while Form 1116 files (the election allows no carryover,
 * irs-6251-inst-2025::sec::amtftc-carryback-and-carryforward::b01) and the
 * category's regular carryover is above 0.
 */
export function amtForeignTaxCarryovers(inputs: ResolverInputs) {
  const carryovers = {
    passive: num(inputs, AMT_CARRYOVER_KEY.passive),
    general: num(inputs, AMT_CARRYOVER_KEY.general),
  };
  const info = resolve1116Info(inputs);
  const files1116 = info.mustFile?.["form-1116"]?.value === true && !info.foreignTax?.election;
  const asked = files1116
    ? (info.foreignTax?.categories ?? []).filter(
        (each) => typeof each.carryover === "number" && each.carryover > 0,
      )
    : [];
  const missing = asked
    .filter((each) => carryovers[each.category] === undefined)
    .map((each) => AMT_CARRYOVER_KEY[each.category]);
  return { carryovers, missing };
}
