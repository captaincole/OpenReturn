/*
 * The filer's own Schedule K-1 (Form 8865). The engine does not print it: the
 * filer's share of the partnership's items reaches Form 1040 through a
 * Schedule K-1 fact and the pass-through layers (federal/passThrough/README.md).
 * A partner's Schedule K-1 (Form 8865) is recorded as a Form 1065 K-1 fact
 * with foreignPartnership: true, because its boxes are the Form 1065 K-1's:
 * "Information concerning each of the boxes and codes is available in the
 * Partner's Instructions for Schedule K-1 (Form 1065)"
 * (irs-8865-inst-2025::sec::item-a2::b02). The partnership fact names that
 * K-1 fact by its key (k1Key), as a contested foreign tax names its stated
 * foreign taxes (Form 7204).
 */

import { k1FormOfKey, readK1Facts, type ForeignPartnershipFact } from "../../facts/index.js";
import type { SchedulesCompleted } from "./categories.js";

type FactRow = { key: string; value: unknown; category: string };

/* A key that names a Form 1065 K-1 fact: the form a Schedule K-1 (Form 8865) is recorded as. */
const isPartnershipK1Key = (key: unknown): key is string =>
  typeof key === "string" && k1FormOfKey(key) === "1065";

/*
 * The key Form 8865 waits on for the filer's own K-1, or undefined when the
 * K-1 is on the return or the filer completes none (schedulesCompleted's
 * ownScheduleK1). While the partnership fact names no Form 1065 K-1, it waits
 * on the partnership fact itself, whose k1Key answer is missing; while the
 * named K-1 fact is not recorded, malformed, or lacks foreignPartnership: true,
 * it waits on that key.
 */
export function ownK1WaitsOn(
  fact: ForeignPartnershipFact,
  completes: SchedulesCompleted,
  facts: ReadonlyArray<FactRow>,
): string | undefined {
  if (!completes.ownScheduleK1) return undefined;
  const named = fact.value.k1Key;
  if (!isPartnershipK1Key(named)) return fact.key;
  const { k1s } = readK1Facts(facts);
  const recorded = k1s.some(
    (row) =>
      row.key === named && row.value.form === "1065" && row.value.foreignPartnership === true,
  );
  return recorded ? undefined : named;
}
