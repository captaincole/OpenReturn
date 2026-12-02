/*
 * The helpers every Form 7203 binding shares: the K-1 of this copy, and its
 * lines from the one computation, figureBasis in passThrough/basis.ts, which
 * the basis stage of the loss limits reads too.
 */

import { unsupported } from "../../types.js";
import { figureBasis, type BasisFigures } from "../passThrough/basis.js";
import type { PassThroughEntity } from "../passThrough/items.js";
import type { Form7203FilingInfo } from "./filingInfo.js";

export type Info = Form7203FilingInfo;
export type Fn = (form: unknown, info: Info) => unknown;

/* The K-1 of this copy: one copy for each S corporation K-1 that files the form. */
export const entityOf = (info: Info): PassThroughEntity | undefined =>
  info.form7203Entities?.[info.form7203CopyIndex ?? 0];

/* A line from the figures: blank while they wait, the reason when they cannot be figured. */
export function fromFigures(
  read: (figures: BasisFigures, entity: PassThroughEntity) => unknown,
): Fn {
  return (_, info) => {
    const entity = entityOf(info);
    if (!entity) return undefined;
    const outcome = figureBasis(entity);
    if (outcome.kind === "waiting") return undefined;
    if (outcome.kind === "unsupported") return unsupported(outcome.reason);
    return read(outcome.figures, entity);
  };
}

/* An amount the form prints only when it is more than 0 (a row with nothing to enter). */
export const aboveZero = (amount: number | undefined) =>
  amount !== undefined && amount > 0 ? amount : undefined;
