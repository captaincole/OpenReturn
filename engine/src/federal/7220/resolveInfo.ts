import { MUST_FILE_7220_DECISION } from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { form7220Copies, type Form7220Copy } from "./copies.js";
import type { Form7220FilingInfo } from "./filingInfo.js";

/*
 * Who files: "Use Form 7220 to report information for each facility that
 * you're claiming increased credit or deduction amounts for satisfying certain
 * PWA requirements" and "file a separate Form 7220 for each facility"
 * (irs-7220-inst-2025::sec::purpose-of-form::b01); also for ongoing compliance
 * on a facility placed in service in an earlier year (::purpose-of-form::b02).
 * A facility fact files it; the explicit decision still wins.
 */
export function form7220MustFile(inputs: ResolverInputs, copies: Form7220Copy[]) {
  const facilities = copies.filter((copy) => copy.page === 0);
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_7220_DECISION,
    fallbacks: [
      {
        rule: `fallback: ${facilities.length} facilit(ies) with prevailing wage and apprenticeship records`,
        value: facilities.length > 0,
        triggeredByFactKeys: facilities.map((copy) => copy.key),
      },
    ],
  });
}

/*
 * A facility waits while an answer its form reads is missing (plan.ts): the
 * facility fact is listed again, as Form 3468 lists a property.
 */
export function resolve7220Info(inputs: ResolverInputs): Form7220FilingInfo {
  const copies = form7220Copies(inputs);
  const mustFile = form7220MustFile(inputs, copies);
  const filed = { mustFile: { "form-7220": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-7220": [] } };
  const missing = copies.filter((copy) => copy.waiting).map((copy) => copy.key);
  return { ...filed, missingInputs: { "form-7220": missing }, form7220Copies: copies };
}
