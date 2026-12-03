import {
  readAccountingMethodChangeFacts,
  statedBusinessesOnReturn,
  statedFarmsOnReturn,
  statedRentalsOnReturn,
} from "../../facts/index.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { missingAnswers } from "./answers.js";
import type { Form3115Copy, Form3115FilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3115";

/* The activities on this return by fact key, each with its six-digit code; and the spouse's activities a separate return holds. */
function activitiesOf(inputs: ResolverInputs, joint: boolean) {
  const businesses = statedBusinessesOnReturn(inputs.facts, joint);
  const farms = statedFarmsOnReturn(inputs.facts, joint);
  const rentals = statedRentalsOnReturn(inputs.facts, joint);
  const codes = new Map<string, string | undefined>([
    ...businesses.businesses.map(({ key, value }) => [key, value.code] as const),
    ...farms.farms.map(({ key, value }) => [key, value.code] as const),
    ...rentals.properties.map(({ key }) => [key, undefined] as const),
  ]);
  const offReturn = new Set([...businesses.spouseKeys, ...farms.spouseKeys, ...rentals.spouseKeys]);
  return { codes, offReturn };
}

/*
 * Who files: "File Form 3115 to request a change in either an overall
 * accounting method or the accounting treatment of any item"
 * (irs-3115-inst-2025::sec::general-instructions::b01); the original is
 * attached to the return for the year of change (when-and-where-to-file::b01).
 * Each change fact of an activity on this return files one Form 3115
 * ("a separate Form 3115 for each accounting method change",
 * method-change-procedures::b02); the explicit decision still wins. A change
 * of a spouse's activity on a separate return is not on this one. A change
 * that names no activity on the return, or lacks an answer the form asks,
 * is a missing input, so Cade asks again and its adjustment waits.
 */
export function resolve3115Info(inputs: ResolverInputs): Form3115FilingInfo {
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  const { changes, malformedKeys } = readAccountingMethodChangeFacts(inputs.facts);
  const { codes, offReturn } = activitiesOf(inputs, joint);
  const kept = changes.filter((change) => !offReturn.has(change.value.activityKey));
  const placed = kept.filter((change) => codes.has(change.value.activityKey));
  const unplaced = kept.filter((change) => !codes.has(change.value.activityKey));
  const open = malformedKeys.length > 0 || unplaced.length > 0;
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks:
      open && placed.length === 0
        ? []
        : [
            {
              rule: `fallback: ${placed.length} change(s) in accounting method for 2025`,
              value: placed.length > 0,
              triggeredByFactKeys: placed.map((change) => change.key),
            },
          ],
  });
  const copies: Form3115Copy[] = placed.map((change) => ({
    key: change.key,
    change: change.value,
    activityCode: codes.get(change.value.activityKey),
  }));
  const changesOfYear = changes.map((change) => change.value);
  const waiting = [
    ...malformedKeys,
    ...unplaced.map((change) => change.key),
    ...placed
      .filter((change) => missingAnswers(change.value, changesOfYear).length > 0)
      .map((change) => change.key),
  ];
  return {
    mustFile: { "form-3115": mustFile },
    missingInputs: {
      "form-3115": missingInputs(Object.fromEntries(waiting.map((key) => [key, undefined]))),
    },
    form3115Copies: mustFile.value === true ? copies : undefined,
  };
}
