/*
 * The helpers every Form 7203 binding shares: the K-1 of this copy, and its
 * lines from the one computation, figureBasis in passThrough/basis.ts, which
 * the basis stage of the loss limits reads too.
 */

import { unsupported } from "../../types.js";
import { figureBasis, figureDisposalBasis, type BasisFigures } from "../passThrough/basis.js";
import type { PassThroughEntity } from "../passThrough/items.js";
import type { Form7203Copy, Form7203FilingInfo } from "./filingInfo.js";

export type Info = Form7203FilingInfo;
export type Fn = (form: unknown, info: Info) => unknown;

/* This copy: the K-1 and the period it covers. */
export const copyOf = (info: Info): Form7203Copy | undefined =>
  info.form7203Copies?.[info.form7203CopyIndex ?? 0];

/* The K-1 of this copy. */
export const entityOf = (info: Info): PassThroughEntity | undefined => copyOf(info)?.entity;

/*
 * A line from the figures of this copy (the year's, or the shares disposed of
 * to the date of the disposal): blank while they wait, the reason when they
 * cannot be figured.
 */
export function fromFigures(
  read: (figures: BasisFigures, entity: PassThroughEntity) => unknown,
): Fn {
  return (_, info) => {
    const copy = copyOf(info);
    if (!copy) return undefined;
    const { entity } = copy;
    const outcome =
      copy.period === "to_disposal" ? figureDisposalBasis(entity) : figureBasis(entity);
    if (outcome.kind === "waiting") return undefined;
    if (outcome.kind === "unsupported") return unsupported(outcome.reason);
    return read(outcome.figures, entity);
  };
}

/* An amount the form prints only when it is more than 0 (a row with nothing to enter). */
export const aboveZero = (amount: number | undefined) =>
  amount !== undefined && amount > 0 ? amount : undefined;
