/*
 * An applicable CFC's own Form 8990 (law audit 8990-F4). "A taxpayer that is
 * a U.S. shareholder of an applicable controlled foreign corporation (CFC)
 * that has business interest expense, disallowed business interest expense
 * carryforward, or is part of a CFC group, must generally apply section
 * 163(j) to the applicable CFC and attach a Form 8990 with each Form 5471"
 * (irs-8990-inst-2025::sec::who-must-file::b01; cfr-26-2025::sec::s1.163(j)-7::b),
 * and line A names the foreign entity (::specific-instructions::b01). The CFC's
 * Form 8990 is its own computation, in its functional currency, from its
 * books; the engine files one Form 8990, the taxpayer's, so each such CFC is
 * a named gap on line A.
 */

import { getForeignCorporationFacts } from "../../facts/kinds/foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

/* Categories 4 and 5: a U.S. shareholder of a CFC (irs-5471-inst-2025, item B). */
const CFC_CATEGORIES = ["4", "5a", "5b", "5c"];

const positive = (amount: { functionalCurrency?: number; usDollars?: number } | undefined) =>
  (amount?.functionalCurrency ?? 0) > 0 || (amount?.usDollars ?? 0) > 0;

/* The Form 5471 corporations on this return that are applicable CFCs with interest expense or a carryforward. */
export function cfcsWithInterest(facts: ReadonlyArray<FactRow>, joint: boolean): string[] {
  return getForeignCorporationFacts(facts)
    .filter(({ value }) => joint || value.owner !== "spouse")
    .filter(({ value }) => (value.categories ?? []).some((each) => CFC_CATEGORIES.includes(each)))
    .filter(({ value }) => value.ownsSection958aStock !== false)
    .filter(
      ({ value }) =>
        positive(value.incomeStatement?.interestPaid) ||
        value.otherInformation?.section163jCarryforward === true ||
        value.otherInformation?.section163jDisallowed === true,
    )
    .map(({ value, key }) => value.name ?? key);
}

export const cfcReason = (names: string[]) =>
  `An applicable CFC with business interest expense or a carryforward (${names.join(", ")}) applies section 163(j) itself, on a Form 8990 attached to its Form 5471 (irs-8990-inst-2025::sec::who-must-file::b01); the engine does not figure the CFC's Form 8990.`;
