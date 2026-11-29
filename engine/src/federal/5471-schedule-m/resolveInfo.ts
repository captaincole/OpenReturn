import {
  getForeignCorporationTransactionsFacts,
  makeForeignCorporationTransactionsFactKey,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import type { Form5471ScheduleMCopy, Form5471ScheduleMFilingInfo } from "./filingInfo.js";
import { SCHEDULE_M_CATEGORIES } from "./lines.js";

/*
 * Who files: "Every U.S. person described in Category 4 must file Schedule M"
 * (irs-5471-inst-2025::sec::schedule-m::b01), "a separate Schedule M for each
 * controlled foreign corporation" (irs-5471-schm-face-2025::sec::face-page-1::b01).
 * So one Schedule M for each Form 5471 copy whose categories include 4
 * (federal/5471/corporations.ts). A dormant corporation's summary filing
 * completes page 1 of Form 5471 only (::dormant-foreign-corporations::b01).
 */
export function requiresScheduleM(copy: Form5471Copy): boolean {
  if (copy.fact.dormantSummaryFiling === true) return false;
  return copy.fact.categories.some((category) => SCHEDULE_M_CATEGORIES.includes(category));
}

/*
 * Each required copy, with the corporation's Schedule M fact when stated. The
 * explicit decision still wins. A required copy with no fact waits for it: its
 * key is in missingInputs and its lines stay blank.
 */
export function resolve5471ScheduleMInfo(inputs: ResolverInputs): Form5471ScheduleMFilingInfo {
  const totals = form5471Totals(inputs);
  const stated = getForeignCorporationTransactionsFacts(inputs.facts);
  const copies: Form5471ScheduleMCopy[] = (totals?.copies ?? [])
    .filter(requiresScheduleM)
    .map((corporation) => ({
      key: makeForeignCorporationTransactionsFactKey(corporation.slug),
      corporation,
      transactions: stated.find((fact) => fact.slug === corporation.slug)?.value,
    }));
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_5471_schedule_m",
    fallbacks: [
      {
        rule: `fallback: ${copies.length} Form 5471 copy(ies) of a Category 4 filer`,
        value: copies.length > 0,
        triggeredByFactKeys: copies.map((copy) => copy.corporation.key),
      },
    ],
  });
  const waiting = copies.filter((copy) => copy.transactions === undefined).map((copy) => copy.key);
  return {
    mustFile: { "form-5471-schedule-m": resolution },
    missingInputs: { "form-5471-schedule-m": resolution.value === true ? waiting : [] },
    form5471ScheduleM: totals === undefined ? undefined : copies,
  };
}
