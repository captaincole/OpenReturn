/*
 * The shared shape of a Form 8840 binding: each field prints one stated
 * answer of this copy's claim (facts/kinds/closerConnection.ts), or the
 * copy's whole-form gap (resolveInfo.ts).
 */

import type { CloserConnectionFact, CloserConnectionFactValue } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8840FilingInfo } from "./filingInfo.js";

export type Answer<T> = (form: unknown, info: Form8840FilingInfo) => T | Unsupported | undefined;
export type Claim = Partial<CloserConnectionFactValue>;

/* The claim this copy prints; undefined on a copy with none. */
export const claimOf = (info: Form8840FilingInfo): CloserConnectionFact | undefined =>
  info.form8840Claims?.[info.form8840CopyIndex ?? 0];

/* A field of this copy's claim: the gap when the form cannot print, blank with no claim. */
export function answer<T>(
  pick: (value: Claim, info: Form8840FilingInfo) => T | Unsupported | undefined,
): Answer<T> {
  return (_, info) => {
    if (info.form8840Gap) return unsupported(info.form8840Gap);
    const claim = claimOf(info);
    return claim === undefined ? undefined : pick(claim.value, info);
  };
}

/* A checkbox: checked (true) or blank. */
export const checked = (on: boolean): true | undefined => (on ? true : undefined);

/* The Yes box and the No box of a stated yes-or-no answer. */
export function yesNo(read: (value: Claim) => boolean | undefined): {
  yes: Answer<true>;
  no: Answer<true>;
} {
  return {
    yes: answer((value) => checked(read(value) === true)),
    no: answer((value) => checked(read(value) === false)),
  };
}

/* A follow-up text that prints only with the answer that asks for it. */
export function when(
  asked: (value: Claim) => boolean,
  read: (value: Claim) => string | undefined,
): Answer<string> {
  return answer((value) => (asked(value) ? read(value) : undefined));
}
