/*
 * A credit carryover that holds an old part, past its own carryover period
 * before 2025 (FTB 3814's 2017 credit, FTB 3503's credit from before 2015).
 * The old part is gone unless a business credit limitation denied it: "The
 * carryover period for any credit that is not allowed due to the application
 * of this section shall be increased by the number of taxable years the
 * credit or any portion thereof was not allowed" (2020 and 2021:
 * ca-rtc-2025::sec::s17039.3::f; 2024 on: ::s17039.4::i). The shared answer
 * CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn says whether one did; after
 * a yes, the form asks the part of the old credit that the extension keeps
 * available in 2025.
 */

import { CA_CREDIT_LIMITATION_KEYS } from "../../facts/index.js";
import { atLeast } from "../../money.js";

/* The answers about the old part; a field is undefined while it waits. */
export interface OldCarryoverPart {
  /* The part of the carryover that is old credit. */
  part?: number;
  /* A business credit limitation denied credit on an earlier return. */
  limitationDenied?: boolean;
  /* After a yes: the part of the old credit still available in 2025. */
  extended?: number;
}

/* The fact keys the form asks under. */
export interface OldCarryoverKeys {
  part: string;
  extended: string;
}

const amount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;

/* The stated answers. */
export function oldCarryoverPartOf(
  factByKey: ReadonlyMap<string, unknown>,
  keys: OldCarryoverKeys,
): OldCarryoverPart {
  const denied = factByKey.get(CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn);
  return {
    part: amount(factByKey.get(keys.part)),
    limitationDenied: typeof denied === "boolean" ? denied : undefined,
    extended: amount(factByKey.get(keys.extended)),
  };
}

/* The keys still to ask: the old part, the limitation answer, and after a yes the extended part. */
export function oldCarryoverMissing(answers: OldCarryoverPart, keys: OldCarryoverKeys): string[] {
  return [
    ...(answers.part === undefined ? [keys.part] : []),
    ...(answers.limitationDenied === undefined
      ? [CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn]
      : []),
    ...(answers.limitationDenied === true && answers.extended === undefined ? [keys.extended] : []),
  ];
}

/*
 * The carryover still available in 2025: the stated carryover less the old
 * part, plus the old part the extension keeps (never more than the old part,
 * which is never more than the carryover). Undefined while an answer waits.
 */
export function openCarryover(carryover: number, answers: OldCarryoverPart): number | undefined {
  if (answers.part === undefined || answers.limitationDenied === undefined) return undefined;
  const old = Math.min(answers.part, carryover);
  if (!answers.limitationDenied) return atLeast(0, carryover - old);
  if (answers.extended === undefined) return undefined;
  return atLeast(0, carryover - old + Math.min(answers.extended, old));
}
