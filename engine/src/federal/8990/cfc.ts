/*
 * An applicable CFC's own Form 8990 (law audit 8990-F4). "A taxpayer that is
 * a U.S. shareholder of an applicable controlled foreign corporation (CFC)
 * that has business interest expense, disallowed business interest expense
 * carryforward, or is part of a CFC group, must generally apply section
 * 163(j) to the applicable CFC and attach a Form 8990 with each Form 5471"
 * (irs-8990-inst-2025::sec::who-must-file::b01; cfr-26-2025::sec::s1.163(j)-7::b),
 * and line A names the foreign entity (::specific-instructions::b01). The
 * CFC's Form 8990 is its own computation from its books: the engine takes
 * the lines that come from the books as the filer's stated answers (the fact
 * foreign_corporation.<slug>.form_8990) and files one copy of Form 8990 for
 * each such CFC, after the taxpayer's own (copies.ts).
 */

import { getForeignCorporationFacts } from "../../facts/kinds/foreignCorporation.js";
import {
  getForeignCorporationForm8990Facts,
  makeForeignCorporationForm8990FactKey,
  type ForeignCorporationForm8990Value,
} from "../../facts/kinds/foreignCorporationForm8990.js";

type FactRow = { key: string; value: unknown; category: string };

/* Categories 4 and 5: a U.S. shareholder of a CFC (irs-5471-inst-2025, item B). */
const CFC_CATEGORIES = ["4", "5a", "5b", "5c"];

const positive = (amount: { functionalCurrency?: number; usDollars?: number } | undefined) =>
  (amount?.functionalCurrency ?? 0) > 0 || (amount?.usDollars ?? 0) > 0;

/* One applicable CFC's Form 8990: line A from its Form 5471 fact, and its stated lines once recorded. */
export interface CfcForm8990 {
  /* The key of its form_8990 part fact: the form asks for it while statement is undefined. */
  factKey: string;
  name: string;
  ein?: string;
  referenceId?: string;
  statement?: ForeignCorporationForm8990Value;
}

/* The Form 5471 corporations on this return that are applicable CFCs with interest expense or a carryforward. */
export function cfcsWithInterest(facts: ReadonlyArray<FactRow>, joint: boolean): CfcForm8990[] {
  const statements = getForeignCorporationForm8990Facts(facts);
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
    .map(({ value, key, slug }) => ({
      factKey: makeForeignCorporationForm8990FactKey(slug),
      name: value.name ?? key,
      ein: value.ein,
      referenceId: value.referenceId,
      statement: statements.find((statement) => statement.slug === slug)?.value,
    }));
}

/* The CFCs whose Form 8990 lines are not stated yet: the form asks for each. */
export const unstatedCfcKeys = (cfcs: readonly CfcForm8990[]): string[] =>
  cfcs.filter((cfc) => cfc.statement === undefined).map((cfc) => cfc.factKey);
