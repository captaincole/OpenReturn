/*
 * The filer's own Schedule K-1 (Form 8865). The filer's share of the
 * partnership's items reaches Form 1040 through that K-1 fact and the
 * pass-through layers (federal/passThrough/README.md), and the K-1 is also
 * the form the filer completes and attaches (federal/8865-schedule-k-1). The
 * partnership fact names the K-1 fact by its key (k1Key).
 *
 * The K-1 is a Schedule K-1 (Form 8865) fact ("k1.foreign_partnership.<id>").
 * When the partnership files Form 1065 (item H2), the filer "may file with
 * Form 8865 the Schedules K-1 and K-3 (Form 1065) that it receives from the
 * partnership instead of Schedules K-1 and K-3 (Form 8865)"
 * (irs-8865-inst-2025::sec::relief-for-category-1-and-2-filers-when-the::b01,
 * ::b02): then a Form 1065 K-1 fact with foreignPartnership: true serves too.
 */

import { k1FormOfKey, readK1Facts, type ForeignPartnershipFact } from "../../facts/index.js";
import type { SchedulesCompleted } from "./categories.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * The filer may attach the Form 1065 schedules instead when the partnership
 * files Form 1065 (irs-8865-inst-2025::sec::relief-for-category-1-and-2-filers-when-the::b01,
 * ::b02). The filer uses it when his own K-1 is the Form 1065 one, or when he
 * names none: then every K-1 and K-3 he attaches is the partnership's own.
 */
export function usesForm1065Relief(fact: ForeignPartnershipFact): boolean {
  const named = fact.value.k1Key;
  return (
    fact.value.partnershipFiles.form1065 && (named === undefined || k1FormOfKey(named) !== "8865")
  );
}

/* The K-1 forms the named key may be: Form 8865, and Form 1065 when the partnership files Form 1065. */
function acceptedForms(fact: ForeignPartnershipFact): string[] {
  return fact.value.partnershipFiles.form1065 ? ["8865", "1065"] : ["8865"];
}

/* A key that names a K-1 fact of a form this partnership's K-1 may be. */
function namesAcceptedK1(fact: ForeignPartnershipFact, key: unknown): key is string {
  if (typeof key !== "string") return false;
  const form = k1FormOfKey(key);
  return form !== undefined && acceptedForms(fact).includes(form);
}

/*
 * The key Form 8865 waits on for the filer's own K-1, or undefined when the
 * K-1 is on the return or the filer completes none (schedulesCompleted's
 * ownScheduleK1). While the partnership fact names no K-1 of an accepted
 * form, it waits on the partnership fact itself, whose k1Key answer is
 * missing; while the named K-1 fact is not recorded or malformed, or a Form
 * 1065 K-1 lacks foreignPartnership: true, it waits on that key.
 */
export function ownK1WaitsOn(
  fact: ForeignPartnershipFact,
  completes: SchedulesCompleted,
  facts: ReadonlyArray<FactRow>,
): string | undefined {
  if (!completes.ownScheduleK1) return undefined;
  const named = fact.value.k1Key;
  if (!namesAcceptedK1(fact, named)) return fact.key;
  const { k1s } = readK1Facts(facts);
  const recorded = k1s.some(
    (row) =>
      row.key === named &&
      (row.value.form === "8865" ||
        (row.value.form === "1065" && row.value.foreignPartnership === true)),
  );
  return recorded ? undefined : named;
}
