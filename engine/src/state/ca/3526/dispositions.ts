/*
 * FTB 3526 lines 4b and 4c in California amounts. The federal lines (Form 4952
 * lines 4d and 4e, federal/4952/lines.ts) are the start; California's own
 * capital amounts differ from them only where Schedule D (540) says they do
 * (ca-540-sched-d-inst-2025::sec::purpose::b01): a sale's California basis, the
 * California capital loss carryover, and a capital asset installment sale's
 * FTB 3805E gain. Each difference keeps the holding period of its sale, so
 * line 4c (long-term gain over short-term loss) can be figured too.
 */

import {
  CAPITAL_LOSS_CARRYOVER_KEYS,
  CA_CAPITAL_LOSS_CARRYOVER_KEY,
  INVESTMENT_INTEREST_KEYS,
  isLongTermBox,
} from "../../../facts/index.js";
import { netGainFromDispositions } from "../../../federal/4952/lines.js";
import { form6252TotalsOf } from "../../../federal/6252/resolveInfo.js";
import type { Destination } from "../../../federal/6252/totals.js";
import { isUnsupported } from "../../../lineAmount.js";
import { atLeast, roundDollars, sum } from "../../../money.js";
import { num, type ResolverInputs } from "../../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { form3805ETotalsOf } from "../3805e/resolveInfo.js";
import { scheduleDRow } from "../3805e/totals.js";
import { salesWithBases } from "../schedule-d-ca/mustFile.js";

/* California's capital gain less the federal one, by holding period. */
export interface CaliforniaCapitalDifference {
  shortTerm: number;
  longTerm: number;
  /* Answers the difference waits on; empty when it is known. */
  waitsOn: string[];
  gap?: string;
}

const NONE: CaliforniaCapitalDifference = { shortTerm: 0, longTerm: 0, waitsOn: [] };

/*
 * A sale whose California basis is not its federal basis: the gain differs by
 * the federal basis less the California basis, each rounded as its row prints.
 */
function salesDifference(inputs: ResolverInputs): CaliforniaCapitalDifference {
  // salesWithBases and the boxed trades are built in one loop: index i is the same sale.
  const differences = salesWithBases(inputs).map((sale, index) => ({
    longTerm: isLongTermBox(inputs.trades.boxed[index]?.box ?? ""),
    amount:
      sale.californiaBasis === undefined || sale.federalBasis === undefined
        ? 0
        : sum(roundDollars(sale.federalBasis)) - sum(roundDollars(sale.californiaBasis)),
  }));
  const termTotal = (longTerm: boolean) =>
    sum(...differences.filter((each) => each.longTerm === longTerm).map((each) => each.amount));
  return { shortTerm: termTotal(false), longTerm: termTotal(true), waitsOn: [] };
}

/*
 * The carryover (Schedule D lines 6 and 14; Schedule D (540) line 6): a smaller
 * loss carried in is a larger gain. California states one amount; when it is
 * not the federal total, line 4c needs its long-term part (asked).
 */
function carryoverDifference(inputs: ResolverInputs): CaliforniaCapitalDifference {
  const california = num(inputs, CA_CAPITAL_LOSS_CARRYOVER_KEY);
  const federalShort = num(inputs, CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm) ?? 0;
  const federalLong = num(inputs, CAPITAL_LOSS_CARRYOVER_KEYS.longTerm) ?? 0;
  if (california === undefined || california === federalShort + federalLong) return NONE;
  const californiaLong = num(inputs, INVESTMENT_INTEREST_KEYS.caLongTermLossCarryover);
  if (californiaLong === undefined) {
    return { ...NONE, waitsOn: [INVESTMENT_INTEREST_KEYS.caLongTermLossCarryover] };
  }
  return {
    shortTerm: federalShort - (california - californiaLong),
    longTerm: federalLong - californiaLong,
    waitsOn: [],
  };
}

/* A federal Form 6252 destination as an amount: its gap or its wait first. */
function destinationAmount(destination: Destination | undefined): number | Unsupported | undefined {
  if (destination === undefined) return 0;
  if (destination.gap !== undefined) return unsupported(destination.gap);
  return destination.waits ? undefined : sum(...destination.amounts);
}

/*
 * A capital asset installment sale: California's gain is the FTB 3805E row on
 * Schedule D (540) line 1 (ca-3805e-inst-2025::sec::line-26-and-line-37::b01),
 * the federal one Form 6252's Schedule D line 4 (short term) or 11 (long term).
 * No FTB 3805E: California takes the federal amounts.
 */
function installmentDifference(inputs: ResolverInputs): CaliforniaCapitalDifference {
  const california = form3805ETotalsOf(inputs);
  if (california === undefined) return NONE;
  if (california.gap !== undefined) return { ...NONE, gap: california.gap };
  const capital = california.forms.filter((form) => form.sale.use === "capital_asset");
  const rows = capital.map((form) => ({ longTerm: form.longTerm, row: scheduleDRow(form) }));
  const gap = rows.find(({ row }) => row?.gap !== undefined)?.row?.gap;
  if (gap !== undefined) return { ...NONE, gap };
  if (rows.some(({ row }) => row !== undefined && row.gain === undefined)) {
    return { ...NONE, waitsOn: capital.map((form) => form.key) };
  }
  const gainOf = (longTerm: boolean) =>
    sum(...rows.filter((row) => row.longTerm === longTerm).map(({ row }) => row?.gain));
  const federal = form6252TotalsOf(inputs);
  const federalShort = destinationAmount(federal?.scheduleDLine4);
  const federalLong = destinationAmount(federal?.scheduleDLine11);
  if (isUnsupported(federalShort)) return { ...NONE, gap: federalShort.reason };
  if (isUnsupported(federalLong)) return { ...NONE, gap: federalLong.reason };
  if (federalShort === undefined || federalLong === undefined) return NONE;
  return {
    shortTerm: gainOf(false) - federalShort,
    longTerm: gainOf(true) - federalLong,
    waitsOn: [],
  };
}

/* Every California difference of the investment capital amounts. */
export function californiaCapitalDifference(inputs: ResolverInputs): CaliforniaCapitalDifference {
  const parts = [
    salesDifference(inputs),
    carryoverDifference(inputs),
    installmentDifference(inputs),
  ];
  return {
    shortTerm: sum(...parts.map((part) => part.shortTerm)),
    longTerm: sum(...parts.map((part) => part.longTerm)),
    waitsOn: parts.flatMap((part) => part.waitsOn),
    gap: parts.find((part) => part.gap !== undefined)?.gap,
  };
}

/* A binding of any form reads another form's lines through this part of its accessor. */
type CrossFormReader = { readonly [crossFormFieldId: string]: unknown };

const FEDERAL_LINE_7 = "schedule-d.0.line.7_net_short_term_gain_loss";
const FEDERAL_LINE_15 = "schedule-d.0.line.15_net_long_term_gain_loss";

/* The difference, or what stops it: its gap, or undefined while it waits. */
function differenceOrStop(
  difference: CaliforniaCapitalDifference | undefined,
): CaliforniaCapitalDifference | Unsupported | undefined {
  if (difference === undefined) return NONE;
  if (difference.gap !== undefined) return unsupported(difference.gap);
  return difference.waitsOn.length > 0 ? undefined : difference;
}

/*
 * Line 4b (ca-3526-inst-2025::sec::line-4b::b01): "the excess of total gains
 * over total losses from the disposition of property held for investment",
 * capital gain distributions included: the federal net gain (Form 4952 line 4d's
 * reading) plus California's differences, a net loss entered as 0.
 */
export function californiaNetGain(
  form: CrossFormReader,
  difference: CaliforniaCapitalDifference | undefined,
): number | Unsupported | undefined {
  const known = differenceOrStop(difference);
  if (known === undefined || isUnsupported(known)) return known;
  const federal = netGainFromDispositions(form);
  if (federal === undefined) return undefined;
  return atLeast(0, federal + known.shortTerm + known.longTerm);
}

/* Net long-term gain over net short-term loss, 0 when there is none. */
const netCapitalGain = (shortTerm: number, longTerm: number) =>
  atLeast(0, atLeast(0, longTerm) - atLeast(0, -shortTerm));

/*
 * Line 4c (ca-3526-inst-2025::sec::line-4c::b01): "the excess of your net
 * long-term capital gain over net short-term capital loss", capped at line 4b
 * as federal line 4e is. With no California difference it is the federal
 * reading; otherwise Schedule D lines 7 and 15 (without a Schedule D, 1040 line
 * 7a, all long term) with the differences by holding period.
 */
export function californiaNetCapitalGain(
  form: CrossFormReader,
  difference: CaliforniaCapitalDifference | undefined,
  line4b: number,
  federalNetCapitalGain: number,
): number {
  const known = difference ?? NONE;
  if (known.shortTerm === 0 && known.longTerm === 0) return Math.min(line4b, federalNetCapitalGain);
  const line15 = form[FEDERAL_LINE_15];
  const line7 = form[FEDERAL_LINE_7];
  const withSchedule = typeof line15 === "number";
  const shortTerm = withSchedule && typeof line7 === "number" ? line7 : 0;
  const longTerm = withSchedule ? line15 : atLeast(0, form["form-1040.line.7a"]);
  return Math.min(line4b, netCapitalGain(shortTerm + known.shortTerm, longTerm + known.longTerm));
}
