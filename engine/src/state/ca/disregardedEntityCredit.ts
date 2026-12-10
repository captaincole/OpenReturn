/*
 * The limit on a California credit that came through a disregarded single
 * member LLC (R&TC 17039(g); facts/kinds/caDisregardedEntityCredit.ts). Every
 * credit form that marks such a credit reads the one stated answer here:
 * FTB 3503, 3521, 3531, 3540, 3547, 3548, 3554, 3592, 3804-CR and 3807.
 *
 * The limit caps the credit a return applies, Schedule P (540) column (b) or
 * the form's own credit-claimed line, never the credit available (column
 * (a)). So the part it holds back stays in column (d), the carryover, as
 * ca-rtc-2025::sec::s17039::g-3 says: "the excess amount may be carried over
 * to subsequent taxable years pursuant to subdivisions (c) and (d)", that is,
 * under each credit's own carryover rule (::c-2, ::d).
 */

import { CA_DISREGARDED_ENTITY_CREDIT_KEYS } from "../../facts/index.js";
import { atLeast, roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";

export const LLC_TAX_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;

const SEVERAL_LLCS = unsupported(
  "Credits on this return came through more than one disregarded single member LLC, and each LLC's credits are limited to the tax on that LLC's own income (ca-rtc-2025::sec::s17039::g-2); the credit facts do not say which LLC each credit came through, so the engine cannot pick the limit.",
);

const isEntry = (value: unknown): value is { taxOnIncome: number } => {
  if (typeof value !== "object" || value === null) return false;
  const tax = (value as { taxOnIncome?: unknown }).taxOnIncome;
  return typeof tax === "number" && Number.isFinite(tax) && tax >= 0;
};

/*
 * The stated answer as the forms read it: each LLC's tax on its income, in
 * whole dollars. Undefined when it is not stated, or is not a list of at
 * least one entry with an amount of 0 or more.
 */
export function llcTaxesOf(value: unknown): number[] | undefined {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  if (!value.every(isEntry)) return undefined;
  return value.map((entry) => roundDollars(entry.taxOnIncome));
}

/* The answer's key for a form's missing inputs: asked when a credit came through an LLC and the answer is not stated. */
export const llcTaxMissing = (throughLlc: boolean, taxes: number[] | undefined): string[] =>
  throughLlc && taxes === undefined ? [LLC_TAX_KEY] : [];

/*
 * The most of a credit the return may apply: the credit available less the
 * part of it from the LLC that the tax on the LLC's income cannot take. The
 * limit reaches only "the amount of any credit ... attributable to the
 * disregarded business entity" (ca-rtc-2025::sec::s17039::g-1); the rest of
 * the credit is limited only by the tax. `llcPart` is the LLC's part of
 * `available`, in whole dollars. The available amount itself with no LLC
 * part; undefined while the answer waits; a gap with more than one LLC.
 *
 * DECISION (2026-12-10, by the author, facts-6): each credit (each credit
 * code) is limited on its own to the full tax on the LLC's income; two
 * credits from the same LLC do not share one limit.
 * - R&TC 17039(g)(2): "The amount of any credit otherwise allowed ... shall be
 *   limited to an amount equal to the excess of the taxpayer's regular tax
 *   ... determined by including income attributable to the disregarded
 *   business entity that generated the credit ... over the taxpayer's regular
 *   tax ... determined by excluding" it (ca-rtc-2025::sec::s17039::g-2); each
 *   credit form says the same of its own credit ("the credit amount received
 *   from the disregarded entity that can be utilized is limited to the
 *   difference", ca-3531-inst-2025::sec::d-limitations::b01).
 * - The aim of the limit is that the LLC's credits offset only the tax its
 *   income adds; two credits that each take the whole difference offset it
 *   twice. Where the code means a total, it says so: "the total of all
 *   business credits" (ca-rtc-2025::sec::s17039.4::a).
 * The engine follows the words: "any credit" is each credit, and no text
 * splits one difference among several credits or gives an order for it.
 */
export function creditCapThroughLlc(
  available: number,
  llcPart: number,
  taxes: readonly number[] | undefined,
): number | Unsupported | undefined {
  if (llcPart <= 0) return available;
  if (taxes === undefined) return undefined;
  if (taxes.length > 1) return SEVERAL_LLCS;
  const held = atLeast(0, Math.min(llcPart, available) - taxes[0]);
  return available - held;
}

/* A credit used within its cap: the cap is undefined for a credit with no limit of its own. */
export const usedWithinCap = (used: number, cap: number | undefined): number =>
  cap === undefined ? used : Math.min(used, atLeast(0, cap));
