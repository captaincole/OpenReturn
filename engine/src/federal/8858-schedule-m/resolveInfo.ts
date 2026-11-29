import {
  getForeignDisregardedEntityScheduleMFacts,
  makeForeignDisregardedEntityScheduleMFactKey,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve8858Info } from "../8858/resolveInfo.js";
import { candidatesOf, hasNoTransactions, isWaiting, scheduleMCopyOf } from "./copies.js";
import type { Form8858ScheduleMFilingInfo } from "./filingInfo.js";

const FORM_ID = "form-8858-schedule-m";
const MUST_FILE_KEY = "decisions.scope.must_file_8858_schedule_m";

const NO_ENTITY =
  "Schedule M (Form 8858) files by decision, but no Form 8858 of this return is for an entity whose filer completes Schedule M and had a transaction with the filer or a related entity.";

const unique = (keys: ReadonlyArray<string>): string[] => [...new Set(keys)];

/*
 * Who files: "The following U.S. persons ... must file Form 8858, and Schedule
 * M (Form 8858)" (irs-8858-inst-2025::sec::who-must-file::b01), for the filer
 * categories that complete it (scope.ts), and "A Schedule M (Form 8858) must
 * be filed with each Form 8858 if the FDE or FB entered into any transaction
 * with the filer of the Form 8858 or other related entities"
 * (schedule-m-form::b01). So the schedule files with each Form 8858 that
 * files (federal/8858/resolveInfo.ts), whose filer completes Schedule M,
 * and whose answer does not say "no transactions". With no answer yet, the
 * schedule files with its lines blank and its answer's key is a missing input.
 * The explicit decision still wins.
 *
 * The schedule sends no amount to another form: it reports transactions of an
 * entity whose income is already the filer's own (Form 8858's resolver).
 */
export function resolve8858ScheduleMInfo(inputs: ResolverInputs): Form8858ScheduleMFilingInfo {
  const form8858 = resolve8858Info(inputs);
  const answers = getForeignDisregardedEntityScheduleMFacts(inputs.facts);
  const candidates = candidatesOf(
    form8858.form8858Copies ?? [],
    answers,
    makeForeignDisregardedEntityScheduleMFactKey,
  );
  const needed = candidates.filter((candidate) => !hasNoTransactions(candidate));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${needed.length} entity or entities with Form 8858 and Schedule M transactions`,
        value: needed.length > 0,
        triggeredByFactKeys: unique([
          ...needed.map((candidate) => candidate.copy.key),
          ...needed.flatMap((candidate) => (candidate.answer ? [candidate.key] : [])),
        ]),
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return filed;
  // Two Forms 8858 for one entity share one answer, so its key is listed once.
  const waiting = unique(needed.filter(isWaiting).map((candidate) => candidate.key));
  return {
    ...filed,
    form8858ScheduleMCopies: needed.map(scheduleMCopyOf),
    form8858ScheduleMGap: needed.length === 0 ? NO_ENTITY : undefined,
    missingInputs: { [FORM_ID]: waiting },
  };
}
