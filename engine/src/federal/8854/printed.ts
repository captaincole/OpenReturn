/* What every binding of Form 8854 shares: the figures of the filing, read with its gap. */

import type { BindingFn } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8854Figures, Form8854FilingInfo, Form8854Initial } from "./filingInfo.js";
import type { Form8854 } from "./types.js";

export type Value = string | number | boolean | Unsupported | undefined;
export type Bindings = Partial<{
  [K in keyof Form8854]: BindingFn<Form8854, Form8854FilingInfo, K>;
}>;

/* A line of any part: unsupported with the form's gap, blank while Part I is missing. */
export function figuresLine<T extends Value>(
  pick: (figures: Form8854Figures, info: Form8854FilingInfo) => T,
) {
  return (_: unknown, info: Form8854FilingInfo): T | Unsupported | undefined => {
    if (info.form8854Gap) return unsupported(info.form8854Gap);
    return info.form8854 === undefined ? undefined : pick(info.form8854, info);
  };
}

/* A line of Part II: the initial statement only. */
export function initialLine<T extends Value>(
  pick: (initial: Form8854Initial, figures: Form8854Figures) => T,
) {
  return figuresLine((figures) =>
    figures.initial === undefined ? undefined : pick(figures.initial, figures),
  );
}

/* A line of Sections C and D: a covered expatriate only (section-c-property-owned-on-date-of::b01). */
export function coveredLine<T extends Value>(pick: (initial: Form8854Initial) => T) {
  return initialLine((initial) => (initial.covered === true ? pick(initial) : undefined));
}

/* A Yes/No pair: the box of the answer is checked, the other is blank. */
export const yesBox = (answer: boolean | undefined) => (answer === true ? true : undefined);
export const noBox = (answer: boolean | undefined) => (answer === false ? true : undefined);

/* A row of a table: the item at that index, or blank past the last. */
export function rowLine<T>(
  rows: (figures: Form8854Figures) => readonly T[] | undefined,
  gap: (figures: Form8854Figures) => string | undefined,
  index: number,
  cell: (row: T) => Value,
) {
  return figuresLine((figures): Value => {
    const reason = gap(figures);
    if (reason !== undefined) return unsupported(reason);
    const row = rows(figures)?.[index];
    return row === undefined ? undefined : cell(row);
  });
}
