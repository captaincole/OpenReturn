import { BUSINESS_LOSS_LIMIT_KEYS, farmsOnReturn } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { filingStatusOf, num, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve4797Info } from "../4797/resolveInfo.js";
import { resolve4835Info } from "../4835/resolveInfo.js";
import { excessBusinessLossThreshold, form461Required } from "../passThrough/excessBusinessLoss.js";
import { passThroughEntitiesOnReturn } from "../passThrough/items.js";
import { businessLossesBeforeExcessBusinessLoss } from "../passThrough/limits.js";
import { limitContextOf, receivedOnReturn } from "../passThrough/receipts.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import { passThroughGaps } from "../schedule-e/partII.js";
import { resolveScheduleEInfo } from "../schedule-e/resolveInfo.js";
import { farmsTotal } from "../schedule-f/totals.js";
import { businessLossesOnReturn } from "./businessLosses.js";
import { rentalAnswerKey, sortK1Items, sortProperties } from "./classify.js";
import type { Form461Figures, Form461FilingInfo, Form461LineGaps } from "./filingInfo.js";
import { form461OtherLosses } from "./otherLosses.js";

const FORM_4835_GAP =
  "Form 4835 files, and Form 461 does not sort its farm rental (Schedule E line 40, part of Form 461 line 5) into business or nonbusiness amounts (lines 10 and 11).";
const OVERFLOW_GAP =
  "More than three rental or royalty properties need a second Schedule E, which the engine does not fill: Schedule 1 line 5 (Form 461 line 5) is not known.";

const decided = (resolution: { mustFile?: Record<string, { value?: boolean }> }, formId: string) =>
  resolution.mustFile?.[formId]?.value === true;

/* The Part I lines the engine cannot fill on this return, each with its reason. */
function lineGaps(inputs: ResolverInputs): Form461LineGaps {
  const scheduleE = resolveScheduleEInfo(inputs);
  const line5 = [
    ...passThroughGaps(scheduleE),
    ...(scheduleE.rentalPropertiesOverflow ? [OVERFLOW_GAP] : []),
    ...(decided(resolve4835Info(inputs), "form-4835") ? [FORM_4835_GAP] : []),
  ];
  return {
    line4: form4797Gap(inputs),
    line5: line5.length > 0 ? line5.join(" ") : undefined,
    line6: scheduleFGap(inputs),
  };
}

/*
 * Line 4 is Schedule 1 line 4 (irs-461-inst-2025::sec::line-4::b01), which is
 * Form 4797 line 18b (irs-1040-inst-2025::sec::line-4-2::b01): a gap when Form
 * 4797 files and its line 18b is one. A gap Form 8582 makes at evaluation
 * reaches line 4 through Schedule 1 line 4 (figures.ts, line4Source).
 */
function form4797Gap(inputs: ResolverInputs): string | undefined {
  const info = resolve4797Info(inputs);
  if (!decided(info, "form-4797")) return undefined;
  const gap = info.form4797Gap ?? info.form4797SummaryGap;
  return gap === undefined
    ? undefined
    : `Schedule 1 line 4 (Form 461 line 4) is not known: Form 4797: ${gap}`;
}

/*
 * True when Form 4797 files and sends (or may send) a Schedule 1 line 4 amount:
 * a Part II ordinary gain/loss (line 18b), a waiting answer, a passive-loss
 * limit that can change line 18b at evaluation, or a gap. False when Form 4797
 * has only a Part I/III section 1231 gain going to Schedule D line 11.
 */
function form4797SendsLine4(inputs: ResolverInputs): boolean {
  const info = resolve4797Info(inputs);
  if (!decided(info, "form-4797")) return false;
  return (
    info.form4797?.line18b !== undefined ||
    info.form4797?.waitsForLine8 === true ||
    info.form4797PassiveLimit !== undefined ||
    info.form4797Gap !== undefined ||
    info.form4797SummaryGap !== undefined ||
    info.form4797IncomeGap !== undefined
  );
}

/* Line 6 is Schedule 1 line 6 (irs-461-inst-2025::sec::line-6::b01): a gap when a farm's line 34 is one. */
function scheduleFGap(inputs: ResolverInputs): string | undefined {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const total = farmsTotal(farmsOnReturn(inputs.facts, joint).farms);
  return total?.kind === "gap"
    ? `Schedule 1 line 6 (Form 461 line 6) is not known: ${total.reason}`
    : undefined;
}

/*
 * What the lines read: the threshold (line 15), the two stated answers, and
 * Schedule E's amounts sorted into business and not business (classify.ts),
 * with the facts whose answer is still missing.
 */
export function form461Figures(inputs: ResolverInputs): {
  figures: Form461Figures;
  missing: string[];
} {
  const scheduleE = resolveScheduleEInfo(inputs);
  const onScheduleE = scheduleE.mustFile?.["schedule-e"]?.value === true;
  const onPartI = onScheduleE ? (scheduleE.rentalProperties ?? []) : [];
  const properties = sortProperties(onPartI);
  const rentalAnswer = (entityKey: string) => {
    const answer = inputs.factByKey.get(rentalAnswerKey(entityKey));
    return typeof answer === "boolean" ? answer : undefined;
  };
  const receipts = [
    receivedOnReturn(inputs, "schedule_e_part_ii"),
    receivedOnReturn(inputs, "schedule_e_part_iii"),
  ];
  const k1 = sortK1Items(receipts, rentalAnswer);
  const missing = [
    ...(properties.kind === "waiting" ? properties.factKeys : []),
    ...(k1.kind === "waiting" ? k1.factKeys : []),
  ];
  return {
    figures: {
      threshold: excessBusinessLossThreshold(filingStatusOf(inputs)),
      // Stated amounts in whole dollars, like the lines they join.
      businessCapitalGain: roundDollars(
        num(inputs, BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain) ?? 0,
      ),
      otherBusinessIncome: roundDollars(num(inputs, BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome)),
      nonbusinessColumns: properties.kind === "sorted" ? properties.value : undefined,
      k1Nonbusiness: k1.kind === "sorted" ? k1.value : undefined,
      businessLosses: businessLossesOnReturn(inputs, onPartI, receipts, rentalAnswer),
      form4797SendsLine4: form4797SendsLine4(inputs),
      gaps: lineGaps(inputs),
    },
    missing,
  };
}

/*
 * The return's business losses added without any income, by the line they
 * reach: the K-1s' as the loss limits allow them before the excess business
 * loss stage, the other ones (Schedule C, rentals; undefined while an amount
 * is unknown) and a stated line 8 loss, positive. FTB 3461 reads them too.
 */
export function businessLossesWithoutIncome(inputs: ResolverInputs) {
  const context = limitContextOf(inputs);
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const { entities } = passThroughEntitiesOnReturn(inputs.facts, joint);
  const line8 = num(inputs, BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome) ?? 0;
  return {
    k1Losses: businessLossesBeforeExcessBusinessLoss(entities, context),
    other: context.otherBusinessLosses,
    line8Loss: line8 < 0 ? 0 - line8 : 0,
    entityKeys: entities.map((entity) => entity.key),
  };
}

/*
 * Who files (irs-461-inst-2025::sec::who-must-file::b01): a noncorporate
 * taxpayer whose "net losses from all of your trades or businesses are more
 * than $313,000 ($626,000 for taxpayers filing a joint return)", or who "would
 * report a loss of more than $156,500 on any one of Form 461, lines 1 through
 * 8". The resolver cannot see the lines, so it bounds them with the return's
 * business losses added without any income: the K-1s' as the loss limits
 * allow them before the excess business loss stage, the Schedule C losses,
 * the rentals' losses with their prior-year unallowed losses, Form 4835's
 * losses, a Form 4797 or Form 4684 ordinary loss, the farm losses and a
 * stated line 8 loss (excessBusinessLoss.ts, form461Required; otherLosses.ts).
 * The explicit decision wins.
 */
export function resolve461Info(inputs: ResolverInputs): Form461FilingInfo {
  const { k1Losses, other, line8Loss, entityKeys } = businessLossesWithoutIncome(inputs);
  const status = filingStatusOf(inputs);
  const more = form461OtherLosses(inputs);
  const lineLosses = other && {
    ...other,
    ordinaryLosses: more.ordinaryLosses,
    otherScheduleELosses: more.otherScheduleELosses,
    unknownKeys: [...other.unknownKeys, ...more.unknownKeys],
  };
  const required =
    lineLosses !== undefined && form461Required(k1Losses, lineLosses, line8Loss, status);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_461",
    fallbacks: [
      {
        rule: "fallback: business losses, added without any income, of more than $156,500 on one Form 461 line (2, 4, 5, 6 or 8), or more than the threshold in all",
        value: required,
        triggeredByFactKeys: required ? entityKeys : [],
      },
    ],
  });
  if (mustFile.value !== true) return { mustFile: { "form-461": mustFile } };
  const { figures, missing } = form461Figures(inputs);
  return {
    mustFile: { "form-461": mustFile },
    missingInputs: { "form-461": [...new Set(missing)] },
    form461: figures,
  };
}
