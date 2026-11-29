/*
 * How a Form T field reads its copy's item: the item of its part that the
 * copy prints, its gap as unsupported, blank when the copy has no item there.
 */

import { unsupported } from "../../types.js";
import type { BasisRow, BasisRows } from "./basisRows.js";
import type { FormTFigures } from "./figures.js";
import type { FormTTimberFilingInfo } from "./filingInfo.js";
import { quantityText } from "./format.js";

export type Binding = (form: unknown, info: FormTTimberFilingInfo) => unknown;
export type Bindings = Record<string, Binding>;

/* A field read from the whole form's figures and the copy it is on; the form's gap first. */
export function onForm(read: (figures: FormTFigures, copyIndex: number) => unknown): Binding {
  return (_, info): unknown => {
    const figures = info.formT;
    if (figures === undefined) return undefined;
    if (figures.gap !== undefined) return unsupported(figures.gap);
    return read(figures, info.formTCopyIndex ?? 0);
  };
}

/* A field of the part `pick` selects, on the copy the binding fills. */
export function cellOf<T>(
  pick: (figures: FormTFigures) => ReadonlyArray<T | string>,
  read: (item: T) => unknown,
): Binding {
  return onForm((figures, copyIndex) => {
    const item = pick(figures)[copyIndex];
    if (item === undefined) return undefined;
    return typeof item === "string" ? unsupported(item) : read(item);
  });
}

/* A field printed on the first copy only, from the whole form's figures. */
export const firstCopyOf = (read: (figures: FormTFigures) => unknown): Binding =>
  onForm((figures, copyIndex) => (copyIndex === 0 ? read(figures) : undefined));

/* The names of one row's four boxes, and the description box of a row that has one. */
export interface RowFieldNames {
  description?: string;
  unit?: string;
  units: string;
  perUnit: string;
  total: string;
}

/* Whether the form prints the number of units as text (Part III) or as a number (Part I). */
export type UnitsAs = "number" | "text";

/* The four (or five) bindings of one row of a basis table. */
export function rowBindings(
  names: RowFieldNames,
  row: (rows: BasisRows) => BasisRow | undefined,
  rowsOf: (read: (rows: BasisRows) => unknown) => Binding,
  unitsAs: UnitsAs,
): Bindings {
  const field = (read: (cells: BasisRow) => unknown): Binding =>
    rowsOf((rows) => {
      const cells = row(rows);
      return cells === undefined ? undefined : read(cells);
    });
  const out: Bindings = {
    [names.units]: field((cells) =>
      unitsAs === "text" ? quantityText(cells.quantity) : cells.quantity,
    ),
    [names.perUnit]: field((cells) => cells.perUnit),
    [names.total]: field((cells) => cells.total),
  };
  if (names.unit !== undefined) out[names.unit] = field((cells) => cells.unit);
  if (names.description !== undefined) out[names.description] = field((cells) => cells.description);
  return out;
}

/* The text of line `index` of some lines, blank past the last. */
export const lineAt = (lines: ReadonlyArray<string>, index: number): string | undefined =>
  lines[index] === "" ? undefined : lines[index];

/* A list of bindings, each from a field name and its index. */
export function each(count: number, make: (index: number) => Bindings): Bindings {
  return Object.assign({}, ...Array.from({ length: count }, (_, index) => make(index))) as Bindings;
}

/* A quantity box printed as text: blank when the quantity is not stated. */
export const quantityOrBlank = (value: number | undefined): string | undefined =>
  value === undefined ? undefined : quantityText(value);
