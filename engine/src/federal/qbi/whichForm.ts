import type { MustFileResolution } from "../../filingInfo.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { scheduleCOpen } from "../schedule-c/resolveInfo.js";
import { hasCooperativePatronFarm } from "./farms.js";
import { qbiIncomeMayExceedThreshold } from "./incomeBound.js";
import { qualifiedReitDividends } from "./reitPtpIncome.js";
import { qbiBusinesses, rentalsWithoutQbiAnswer } from "./resolveInfo.js";

/*
 * Form 8995 or Form 8995-A: the one rule for which of them figures the QBI
 * deduction. Both resolvers call qbiMustFile.
 */

export type QbiForm = "form-8995" | "form-8995-a";

const EXPLICIT_KEYS: Record<QbiForm, string> = {
  "form-8995": "decisions.scope.must_file_8995",
  "form-8995-a": "decisions.scope.must_file_8995_a",
};

export function qbiFormByIncome(inputs: ResolverInputs): QbiForm {
  return qbiIncomeMayExceedThreshold(inputs) || hasCooperativePatronFarm(inputs)
    ? "form-8995-a"
    : "form-8995";
}

/*
 * The must-file answer for one of the two forms. Any Schedule C business, and a
 * rental the taxpayer calls a trade or business, is QBI. While Schedule C, or a
 * rental's QBI answer with no business, is open only REIT dividends can say yes,
 * and nothing can say no. An explicit must-file decision for the other form takes
 * the deduction there.
 */
export function qbiMustFile(inputs: ResolverInputs, form: QbiForm): MustFileResolution {
  const reit = qualifiedReitDividends(inputs) ?? 0;
  const { businesses, malformedKeys } = qbiBusinesses(inputs);
  const businessKeys = [...businesses.map((business) => business.factKey), ...malformedKeys];
  const other: QbiForm = form === "form-8995" ? "form-8995-a" : "form-8995";
  const here =
    qbiFormByIncome(inputs) === form && inputs.decisionByKey.get(EXPLICIT_KEYS[other]) !== true;
  const choice = `${form} by the upper bound on taxable income before the QBI deduction and no ${EXPLICIT_KEYS[other]} (${here})`;
  const reitFallback = {
    rule: `fallback: section 199A dividends and qualified PTP income or loss $${reit}, not 0; ${choice}`,
    // A PTP loss alone files too: Form 8995-A line 40 carries it (law audit 8995-a-F14).
    value: reit !== 0 && here,
  };
  const businessFallback = {
    rule: `fallback: a Schedule C business or a QBI rental (qualified business income); ${choice}`,
    value: businessKeys.length > 0 && here,
    triggeredByFactKeys: businessKeys,
  };
  const unanswered = rentalsWithoutQbiAnswer(inputs);
  const open = scheduleCOpen(inputs) || (unanswered.length > 0 && businessKeys.length === 0);
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: EXPLICIT_KEYS[form],
    fallbacks: open ? (reit !== 0 ? [reitFallback] : []) : [reitFallback, businessFallback],
  });
}
