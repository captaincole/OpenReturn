/*
 * An applicable CFC's own Form 8990, attached to its Form 5471: "A taxpayer
 * that is a U.S. shareholder of an applicable controlled foreign corporation
 * (CFC) that has business interest expense, disallowed business interest
 * expense carryforward, or is part of a CFC group, must generally apply
 * section 163(j) to the applicable CFC and attach a Form 8990 with each Form
 * 5471" (irs-8990-inst-2025::sec::who-must-file::b01). One fact per
 * corporation, attached to its foreign_corporation.<slug> fact as the part
 * "form_8990" (makeForeignCorporationPartFactKey). It never restates the
 * corporation; line A comes from the main fact.
 *
 * The CFC figures its limit from its own books, as a domestic corporation
 * would (cfr-26-2025::sec::s1.163(j)-7::b). The engine never computes an
 * entity's own return, so the lines that come from the books are the filer's
 * stated answers, as the CFC's Form 8990 prints them, and the engine adds the
 * totals and the limit itself (lines 5, 16, 21, 22 and 25 to 31). A line left
 * out is blank on the CFC's form. Law audit 8990-F4.
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

export const FORM_8990_PART = "form_8990";

/* The Part I lines of the CFC's Form 8990 that come from its books. */
export const CFC_FORM_8990_STATED_LINES = [
  "1",
  "2",
  "3",
  "4",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "17",
  "18",
  "19",
  "20",
  "23",
  "24",
] as const;

export type CfcForm8990StatedLine = (typeof CFC_FORM_8990_STATED_LINES)[number];

export interface ForeignCorporationForm8990Value {
  /* Line B: the CFC is a member of a CFC group (26 CFR 1.163(j)-7(c)). */
  cfcGroupMember: boolean;
  /* Line D: the CFC, or its CFC group, made a safe-harbor election (irs-8990-inst-2025::sec::specific-instructions::b01). */
  safeHarborElection: boolean;
  /*
   * The lines from the CFC's books, by line number. Line 6 (tentative
   * taxable income) may be below zero; every other line is 0 or more.
   */
  lines: Partial<Record<CfcForm8990StatedLine, number>>;
}

export interface ForeignCorporationForm8990Fact {
  key: string;
  slug: string;
  value: ForeignCorporationForm8990Value;
}

export function makeForeignCorporationForm8990FactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, FORM_8990_PART);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isLineAmount = (line: string, amount: unknown): boolean =>
  typeof amount === "number" && Number.isFinite(amount) && (line === "6" || amount >= 0);

/* The fact's value has every field with its type. */
export function isForeignCorporationForm8990(
  value: unknown,
): value is ForeignCorporationForm8990Value {
  if (!isRecord(value) || !isRecord(value.lines)) return false;
  const stated: ReadonlyArray<string> = CFC_FORM_8990_STATED_LINES;
  return (
    typeof value.cfcGroupMember === "boolean" &&
    typeof value.safeHarborElection === "boolean" &&
    Object.entries(value.lines).every(
      ([line, amount]) => stated.includes(line) && isLineAmount(line, amount),
    )
  );
}

/* Every corporation's Form 8990 answers, in the order recorded; a malformed one is left out. */
export function getForeignCorporationForm8990Facts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationForm8990Fact[] {
  return getForeignCorporationPartFacts(facts, FORM_8990_PART)
    .filter((fact) => isForeignCorporationForm8990(fact.value))
    .map((fact) => ({
      key: fact.key,
      slug: fact.slug,
      value: fact.value as ForeignCorporationForm8990Value,
    }));
}
