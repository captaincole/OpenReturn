import { getNolCarryoverRows, NOL_KEYS, QBI_LOSS_CARRYFORWARD_KEY } from "../../facts/index.js";
import {
  filesByItsLinesFallback,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { isFarmRental } from "../qbi/farmRentals.js";
import type { QbiBusiness } from "../qbi/filingInfo.js";
import { hasExcessBusinessLossQbi } from "../qbi/nolExcessBusinessLoss.js";
import { qbiBusinesses } from "../qbi/resolveInfo.js";
import { qbiMustFile } from "../qbi/whichForm.js";
import { netIncomeOrLoss } from "../schedule-e/lines.js";
import { resolveScheduleEInfo } from "../schedule-e/resolveInfo.js";
import type { Form8995AScheduleCFilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8995_a_schedule_c";

/*
 * irs-8995a-inst-2025::sec::schedule-c-form-8995-a-loss-netting-and::b01: complete
 * Schedule C (Form 8995-A) when a trade or business has a qualified business loss,
 * or there is a carryforward from prior years: a Schedule C net loss, a QBI
 * rental's loss, a K-1's QBI loss, the stated carryforward, or a K-1's carried
 * qualified loss allowed this year (carryforwardKeys). A passive rental's loss is QBI only as far as Form 8582 allows it
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b16), which the
 * resolver cannot see; MANUAL EDIT: it files anyway. b01 does not require the
 * schedule when Form 8582 suspends the whole loss, but column (a) is then the
 * allowed loss of 0 (rentalQbi) and a row of 0 nets nothing. A passive royalty's loss
 * stays open: its QBI waits (rentalQbi). The schedule attaches to Form 8995-A:
 * when Form 8995 figures the deduction, it does not file. A business with a
 * profit whose QBI is a loss (its deductions, Form 4797's ordinary loss) is
 * found by the schedule's own line 3 (whoFilesByLines.ts, filesByItsLinesFallback).
 */
export function resolve8995AScheduleCInfo(inputs: ResolverInputs): Form8995AScheduleCFilingInfo {
  const form8995A = qbiMustFile(inputs, "form-8995-a").value;
  const qbi = form8995A === false ? [] : qbiBusinesses(inputs).businesses;
  const properties = resolveScheduleEInfo(inputs).rentalProperties ?? [];
  const rentalOf = (factKey: string) => properties.find((property) => property.factKey === factKey);
  const losses = qbi.map((business) => {
    if (business.kind === "business") {
      // A blank line 31 may be a loss: the question stays open.
      const profit = business.netProfit;
      // A gap with no profit (a statutory employee's W-2) shows on Form 8995-A line 2 instead.
      if (profit === undefined && business.qbiGap) return { business, loss: false };
      return { business, loss: profit === undefined ? undefined : profit < 0 };
    }
    // MANUAL EDIT: a K-1's QBI is its statement's; undefined while the K-1 waits. A gap is reported on Form 8995-A.
    if (business.kind === "passThrough") {
      const qbi = business.statementQbi;
      if (business.qbiGap) return { business, loss: false };
      return { business, loss: qbi === undefined ? undefined : qbi < 0 };
    }
    // A farm rental's QBI is its Form 4835 line 32 or 34c (qbi/farmRentals.ts).
    if (isFarmRental(business)) {
      const qbi = business.farmRentalQbi;
      return { business, loss: business.qbiGap ? false : qbi === undefined ? undefined : qbi < 0 };
    }
    const property = rentalOf(business.factKey);
    if (property === undefined) return { business, loss: false };
    // Schedule E line 21 before the at-risk test; undefined while an answer is open.
    const net = netIncomeOrLoss(property.value);
    if (net === undefined) return { business, loss: undefined };
    const loss = net < 0;
    const royalty = property.value.propertyType === "royalties";
    return { business, loss: loss && royalty && property.passive !== false ? undefined : loss };
  });
  const open = losses.some((entry) => entry.loss === undefined);
  const withLoss = losses.filter((entry) => entry.loss === true);
  const stated = statedCarryforward(inputs);
  const carriedKeys = form8995A === false ? [] : carryforwardKeys(inputs, qbi, stated);
  const triggers = [...withLoss.map((entry) => entry.business.factKey), ...carriedKeys];
  return {
    priorYearQbiLossCarryforward: stated,
    mustFile: {
      "form-8995-a-schedule-c": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks:
          (open && triggers.length === 0) || (form8995A === undefined && triggers.length > 0)
            ? []
            : [
                {
                  rule: "fallback: a business or QBI rental with a loss, or a qualified loss carryforward",
                  value: triggers.length > 0,
                  triggeredByFactKeys: triggers,
                },
                filesByItsLinesFallback(inputs, "form-8995-a-schedule-c"),
              ],
      }),
    },
  };
}

// The stated carryforward (facts/kinds/qbiLossCarryforward.ts) when above 0.
function statedCarryforward(inputs: ResolverInputs): number | undefined {
  const value = inputs.factByKey.get(QBI_LOSS_CARRYFORWARD_KEY);
  return typeof value === "number" && value > 0 ? value : undefined;
}

/*
 * b01: "or you have a qualified business net loss carryforward from prior
 * years". Line 2 takes the stated amount and a K-1's carried qualified loss
 * allowed this year (line-2::b01). The fact keys that bring one.
 */
function carryforwardKeys(
  inputs: ResolverInputs,
  businesses: QbiBusiness[],
  stated: number | undefined,
): string[] {
  const k1Keys = businesses
    .filter((business) => (business.priorYearQbiLoss ?? 0) > 0)
    .map((business) => business.factKey);
  // A deducted NOL from an excess business loss nets on line 2 too (qbi/nolExcessBusinessLoss.ts).
  const nolKeys = hasExcessBusinessLossQbi(getNolCarryoverRows(inputs.facts) ?? undefined)
    ? [NOL_KEYS.carryovers]
    : [];
  return [...(stated === undefined ? [] : [QBI_LOSS_CARRYFORWARD_KEY]), ...k1Keys, ...nolKeys];
}
