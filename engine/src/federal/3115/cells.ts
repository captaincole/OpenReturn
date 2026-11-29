/*
 * The shapes every part of Form 3115 shares: the copy a binding reads, and
 * the Yes/No box pairs.
 */

import type { BindingFn } from "../../defineForm.js";
import type { AccountingMethodChangeFactValue } from "../../facts/kinds/accountingMethodChange.js";
import type { Form3115Copy, Form3115FilingInfo } from "./filingInfo.js";
import type { Form3115 } from "./types.js";

export type Bindings = Partial<{
  [K in keyof Form3115]: BindingFn<Form3115, Form3115FilingInfo, K>;
}>;

/* The Form 3115 this copy prints; undefined when the form has no change to print. */
export function copyOf(info: Form3115FilingInfo): Form3115Copy | undefined {
  return info.form3115Copies?.[info.form3115CopyIndex ?? 0];
}

export const changeOf = (info: Form3115FilingInfo): AccountingMethodChangeFactValue | undefined =>
  copyOf(info)?.change;

type Answer = (change: AccountingMethodChangeFactValue) => boolean | undefined;

/*
 * A Yes box and a No box for one answer: Yes checked on true, No checked on
 * false, both blank while the question is not asked (undefined).
 */
export function yesNo<Y extends keyof Form3115, N extends keyof Form3115>(
  yesField: Y,
  noField: N,
  answer: Answer,
): Bindings {
  const read = (info: Form3115FilingInfo) => {
    const change = changeOf(info);
    return change === undefined ? undefined : answer(change);
  };
  return {
    [yesField]: (_: unknown, info: Form3115FilingInfo) => read(info),
    [noField]: (_: unknown, info: Form3115FilingInfo) => {
      const value = read(info);
      return value === undefined ? undefined : !value;
    },
  } as Bindings;
}

/* One field from the change; blank with no change. */
export function fromChange<T>(
  read: (change: AccountingMethodChangeFactValue) => T | undefined,
): (form: unknown, info: Form3115FilingInfo) => T | undefined {
  return (_, info) => {
    const change = changeOf(info);
    return change === undefined ? undefined : read(change);
  };
}

/* A question the form asks only when `asked` holds: undefined otherwise. */
export const onlyWhen =
  (asked: (change: AccountingMethodChangeFactValue) => boolean, answer: Answer): Answer =>
  (change) =>
    asked(change) ? answer(change) : undefined;
