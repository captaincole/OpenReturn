/*
 * Who files each schedule of Form 8933, written once: the explicit decision,
 * else one schedule for each copy its facts make (a schedule fact files
 * it). The schedules attach to Form 8933 ("Attach to Form 8933", each face's
 * header), which those facts file too (8933/resolveInfo.ts).
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { FormCopy } from "./cells.js";

export interface ScheduleFiling {
  info: BaseFilingInfo;
  /* Undefined while the schedule does not file, or files with no copy (a blank schedule). */
  copies?: FormCopy[];
}

export function resolveScheduleFiling(
  inputs: ResolverInputs,
  opts: {
    formId: string;
    explicitKey: string;
    what: string;
    factKeys: string[];
    copies: () => FormCopy[];
  },
): ScheduleFiling {
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: opts.explicitKey,
    fallbacks: [
      {
        rule: `fallback: ${opts.factKeys.length} ${opts.what}`,
        value: opts.factKeys.length > 0,
        triggeredByFactKeys: opts.factKeys,
      },
    ],
  });
  const filed = { mustFile: { [opts.formId]: mustFile } };
  if (mustFile.value !== true) return { info: { ...filed, missingInputs: { [opts.formId]: [] } } };
  const copies = opts.copies();
  const missing = copies.filter((copy) => copy.waiting).map((copy) => copy.key);
  return {
    info: { ...filed, missingInputs: { [opts.formId]: missing } },
    copies: copies.length > 0 ? copies : undefined,
  };
}
