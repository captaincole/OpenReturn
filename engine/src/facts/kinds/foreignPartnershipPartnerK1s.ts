/*
 * The Schedules K-1 (Form 8865) a Form 8865 filer completes for other
 * partners: "Category 1 filers must also complete Schedule K-1 (Form 8865)
 * for each U.S. person that directly owns a 10% or greater direct interest in
 * the partnership" (irs-8865-inst-2025::sec::schedule-k-1::b01), and a U.S.
 * transferor that applies the gain deferral method to a partnership with no
 * Form 1065 to file "must obtain a Schedule K-1 (Form 8865) for each direct or
 * indirect partner that is related to the U.S. transferor ... and that isn't a
 * U.S. person" (::b03).
 *
 * One fact per partnership, category foreign, key
 * foreign_partnership.<slug>.partner_k1s. Each entry is another partner's
 * share, from the partnership's books: stated answers, in U.S. dollars, the
 * K-1's own items and boxes as the filer completes them. These K-1s are not
 * the filer's income: the pass-through layers read only k1.* facts
 * (scheduleK1.ts), never this one.
 */

import { makeForeignPartnershipPartKey } from "./foreignPartnership.js";
import type { ForeignPartnershipK1FactValue } from "./scheduleK1.js";

type FactRow = { key: string; value: unknown; category: string };

/* The K-1's items and boxes; the partnership's name, EIN and reference ID come from its own fact. */
export type PartnerK1Share = Omit<
  ForeignPartnershipK1FactValue,
  "form" | "entityName" | "entityEin" | "referenceId"
>;

/* One other partner's Schedule K-1 (Form 8865). */
export interface ForeignPartnershipPartnerK1 {
  /* Items C and D1: the partner as Schedule A-1 or A-2 names them. */
  name: string;
  address: string;
  identificationNumber?: string;
  k1: PartnerK1Share;
}

export interface ForeignPartnershipPartnerK1sFactValue {
  partners: ForeignPartnershipPartnerK1[];
}

export const FOREIGN_PARTNERSHIP_PARTNER_K1S_PART = "partner_k1s";
const FOREIGN_PARTNERSHIP_CATEGORY = "foreign";

export function makeForeignPartnershipPartnerK1sKey(slug: string): string {
  return makeForeignPartnershipPartKey(slug, FOREIGN_PARTNERSHIP_PARTNER_K1S_PART);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isBox = (value: unknown): boolean =>
  isRecord(value) &&
  typeof value.box === "string" &&
  (value.code === undefined || typeof value.code === "string") &&
  (value.amount === undefined ||
    (typeof value.amount === "number" && Number.isFinite(value.amount)));

const isPartner = (value: unknown): boolean =>
  isRecord(value) &&
  typeof value.name === "string" &&
  typeof value.address === "string" &&
  isRecord(value.k1) &&
  Array.isArray(value.k1.boxes) &&
  value.k1.boxes.every(isBox);

/*
 * The partnership's other partners' K-1s, or undefined when the fact is not
 * recorded or malformed (it is then asked again).
 */
export function foreignPartnershipPartnerK1sOf(
  facts: ReadonlyArray<FactRow>,
  slug: string,
): ForeignPartnershipPartnerK1sFactValue | undefined {
  const key = makeForeignPartnershipPartnerK1sKey(slug);
  const row = facts.find(
    (fact) => fact.category === FOREIGN_PARTNERSHIP_CATEGORY && fact.key === key,
  );
  const value = row?.value;
  if (!isRecord(value) || !Array.isArray(value.partners) || !value.partners.every(isPartner)) {
    return undefined;
  }
  return value as unknown as ForeignPartnershipPartnerK1sFactValue;
}
