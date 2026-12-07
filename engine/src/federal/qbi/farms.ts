import { farmOwnerOf, farmsOnReturn, type FarmFactValue } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { cooperativeTaxable } from "../schedule-f/income.js";
import { netFarmProfit } from "../schedule-f/lines.js";
import type { QbiBusiness } from "./filingInfo.js";

/*
 * A farm as a QBI trade or business (Schedule F line 34), and the cooperative
 * patron rule a farm's Forms 1099-PATR bring.
 */

export type FarmOnReturn = { key: string; value: FarmFactValue; owner: "taxpayer" | "spouse" };

export function qbiFarms(inputs: ResolverInputs): FarmOnReturn[] {
  return farmsOnReturn(inputs.facts, filingStatusOf(inputs) === "married_filing_jointly").farms.map(
    (farm) => ({ ...farm, owner: farmOwnerOf(farm.value) }),
  );
}

/* Schedule F line 3a holds cooperative distributions: the farmer is a cooperative's patron. */
const hasCoopDistributions = (farm: FarmFactValue) => (farm.cooperativeDistributions ?? 0) > 0;

/*
 * Form 1099-PATR box 7 qualified payments: stated amount when given (even when
 * Schedule F line 3a is 0 or omitted), undefined while a line 3a patron has not
 * answered box 7, and 0 otherwise.
 */
const qualifiedPaymentsOf = (farm: FarmFactValue) =>
  farm.cooperativeQualifiedPayments ?? (hasCoopDistributions(farm) ? undefined : 0);

/*
 * irs-8995-inst-2025::sec::who-can-take-the-deduction::b01: Form 8995 only if
 * "You aren't a patron in a specified agricultural or horticultural
 * cooperative." A farm's line 3a comes from Forms 1099-PATR, and the farm fact
 * does not say whether the cooperative is a specified one, so any line 3a
 * amount or stated box 7 qualified payments takes the deduction to Form 8995-A,
 * which at or below the threshold gives the Form 8995 result
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01).
 */
export function hasCooperativePatronFarm(inputs: ResolverInputs): boolean {
  return qbiFarms(inputs).some(
    (farm) =>
      hasCoopDistributions(farm.value) || (farm.value.cooperativeQualifiedPayments ?? 0) > 0,
  );
}

/* The patron farms whose qualified payments (Form 1099-PATR box 7) are not stated: Cade asks. */
export function farmsWithoutQualifiedPaymentsAnswer(inputs: ResolverInputs): string[] {
  return qbiFarms(inputs)
    .filter(
      (farm) =>
        hasCoopDistributions(farm.value) && farm.value.cooperativeQualifiedPayments === undefined,
    )
    .map((farm) => farm.key);
}

/* The patron farms whose qualified items of income (the 1099-PATR attachment) are not stated: Cade asks. */
export function farmsWithoutQualifiedItemsAnswer(inputs: ResolverInputs): string[] {
  return qbiFarms(inputs)
    .filter(
      (farm) =>
        hasCoopDistributions(farm.value) &&
        (farm.value.cooperativeQualifiedItems === undefined ||
          farm.value.cooperativeSstbQualifiedItems === undefined),
    )
    .map((farm) => farm.key);
}

export const SSTB_COOPERATIVE_ITEMS_GAP =
  "A cooperative reports qualified items of income from a specified service trade or business on Form 1099-PATR, and taxable income before the QBI deduction may be above the threshold: they are QBI only below it (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b20), and the phase-in of such items is not modeled.";

/*
 * The part of line 3b that is not QBI
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b20): line 3b less
 * the qualified items of income the cooperatives report, at least 0. The
 * items from an SSTB count only at or below the threshold: with any, the
 * part is a gap unless the income bound is at or below it. Undefined while
 * unanswered; 0 for a farm that is no patron.
 */
function cooperativeNotQbi(
  farm: FarmFactValue,
  incomeMayExceedThreshold: () => boolean,
): number | { gap: string } | undefined {
  if (!hasCoopDistributions(farm)) return 0;
  const items = farm.cooperativeQualifiedItems;
  const sstbItems = farm.cooperativeSstbQualifiedItems;
  if (items === undefined || sstbItems === undefined) return undefined;
  if (sstbItems > 0 && incomeMayExceedThreshold()) return { gap: SSTB_COOPERATIVE_ITEMS_GAP };
  const reported = roundDollars(sum(items, sstbItems));
  return atLeast(0, sum(cooperativeTaxable(farm)) - reported);
}

/*
 * irs-8995-inst-2025::sec::determining-your-qualified-business::b07: "If you
 * received qualified payments reported to you on Form 1099-PATR from a
 * specified agricultural or horticultural cooperative, you must reduce your QBI
 * by the patron reduction and use Form 8995-A". Schedule D (Form 8995-A) figures
 * it from the QBI and W-2 wages allocable to the payments
 * (irs-8995a-inst-2025::sec::line-14::b01): the farms with qualified payments
 * whose two allocations are not stated, for Cade to ask.
 */
export function farmsWithoutPatronAllocation(inputs: ResolverInputs): string[] {
  return qbiFarms(inputs)
    .filter(
      (farm) =>
        (qualifiedPaymentsOf(farm.value) ?? 0) > 0 &&
        (farm.value.qbiAllocableToQualifiedPayments === undefined ||
          farm.value.w2WagesAllocableToQualifiedPayments === undefined),
    )
    .map((farm) => farm.key);
}

/*
 * Form 8995-A line 38: "DPAD under section 199A(g) allocated from an
 * agricultural or horticultural cooperative" (irs-8995a-face-2025::sec::face-part-iv::b01),
 * which a specified cooperative passes to its patron on Form 1099-PATR
 * (irs-1040sf-inst-2025::sec::form-7205-energy-efficient-commercial-buildings-deduc::b02).
 * The farms with qualified payments whose box 6 answer is open, for Cade to ask.
 */
export function farmsWithoutSection199AgAnswer(inputs: ResolverInputs): string[] {
  return qbiFarms(inputs)
    .filter(
      (farm) =>
        (qualifiedPaymentsOf(farm.value) ?? 0) > 0 &&
        farm.value.cooperativeSection199AgDeduction === undefined,
    )
    .map((farm) => farm.key);
}

/* The farms with Form 1099-PATR box 7 qualified payments: the columns of Schedule D (Form 8995-A). */
export function farmsWithQualifiedPayments(inputs: ResolverInputs): string[] {
  return qbiFarms(inputs)
    .filter((farm) => (qualifiedPaymentsOf(farm.value) ?? 0) > 0)
    .map((farm) => farm.key);
}

export interface FarmQbiContext {
  /* Every Schedule C business and farm on the return. */
  activities: number;
  planDeduction: number | undefined;
  /* The plan deduction names no business while two or more are on the return. */
  planGap: string | undefined;
  /* Taxable income before the QBI deduction may be above the threshold (qbi/incomeBound.ts). */
  incomeMayExceedThreshold: () => boolean;
}

/*
 * A farm's QBI row: line 34 less the patronage dividends that are not QBI
 * (cooperativeNotQbi). Its QBI waits while a patron's qualified payments or
 * qualified items are not stated. With qualified payments, Form 8995-A line 14
 * takes the patron reduction from Schedule D (Form 8995-A).
 */
export function farmQbiBusiness(farm: FarmOnReturn, context: FarmQbiContext): QbiBusiness {
  const { key, value, owner } = farm;
  const line34 = netFarmProfit(value, key);
  const qualifiedPayments = qualifiedPaymentsOf(value);
  const notQbi = cooperativeNotQbi(value, context.incomeMayExceedThreshold);
  const known = line34.kind === "amount" && qualifiedPayments !== undefined;
  return {
    factKey: key,
    kind: "business",
    owner,
    name: value.activity,
    ein: value.ein,
    // Farming is a section 162 trade or business and not on the SSTB list (irs-8995-inst-2025::sec::determining-your-qualified-trades-or::b01, ::b04).
    specifiedService: false,
    netProfit: known && typeof notQbi === "number" ? line34.amount - notQbi : undefined,
    retirementPlanDeduction: context.activities === 1 ? context.planDeduction : undefined,
    qbiGap:
      line34.kind === "gap"
        ? line34.reason
        : (context.planGap ?? (typeof notQbi === "object" ? notQbi.gap : undefined)),
    w2WagesPaid: value.w2WagesPaid,
    qualifiedPropertyUbia: value.qualifiedPropertyUbia,
    qualifiedPayments,
    qbiAllocableToQualifiedPayments: value.qbiAllocableToQualifiedPayments,
    w2WagesAllocableToQualifiedPayments: value.w2WagesAllocableToQualifiedPayments,
    section199AgDeduction:
      qualifiedPayments === undefined || qualifiedPayments > 0
        ? value.cooperativeSection199AgDeduction
        : 0,
  };
}
