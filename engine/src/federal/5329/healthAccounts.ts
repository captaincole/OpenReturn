/*
 * The Form 8889 and Form 8853 lines that Form 5329 Parts VI and VII take
 * (lines 35, 36, 39, 43, 44 and 47), figured from those forms' filing info so
 * the resolver can decide who files and Schedule 2 can add the tax.
 *
 * Form 8889 keeps its lines in its bindings, not in pure functions, so
 * form8889Lines repeats their arithmetic: line 2 (own contributions), line 3
 * (the 2025 limit by months of coverage), line 4 (Form 8853 lines 1 and 2),
 * line 8 (line 3 less line 4; line 7 is not figured), line 9 (employer
 * contributions), line 12 (line 8 less lines 9 and 10, at least 0; line 10 is
 * not figured) and line 16 (line 14c less line 15). A unit test checks these
 * values against the evaluated Form 8889, so the two cannot drift apart.
 */

import { atLeast, roundDollars, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import type { Form8853FilingInfo, Form8853Lines } from "../8853/filingInfo.js";
import { archerSpouseSelfOnly, files8853, form8853Total } from "../8853/results.js";
import type { Form8889FilingInfo } from "../8889/filingInfo.js";

/* Form 8889 line 3: the 2025 annual limits and the age-55 amount (the 8889 bindings' constants). */
const SELF_ONLY_LIMIT = 4300;
const FAMILY_LIMIT = 8550;
const AGE_55_AMOUNT = 1000;
const MONTHS = 12;

export interface Form8889Lines {
  line2: number;
  line8: number;
  line9: number;
  line12: number;
  line16: number;
}

const isMarried = (status: string | undefined) =>
  status === "married_filing_jointly" || status === "married_filing_separately";

/* Line 3, as the 8889 binding figures it; undefined while an answer waits. */
function line3(info: Form8889FilingInfo): number | undefined {
  if (!info.hsaCoverageType || info.hsaCoverageMonths === undefined) return undefined;
  if (info.taxpayerAge55AtYearEnd === undefined) return undefined;
  const family = info.hsaCoverageType === "family";
  const additional =
    info.taxpayerAge55AtYearEnd && !(isMarried(info.filingStatus) && family) ? AGE_55_AMOUNT : 0;
  const annual = (family ? FAMILY_LIMIT : SELF_ONLY_LIMIT) + additional;
  return roundDollars((annual * info.hsaCoverageMonths) / MONTHS);
}

/* Line 4: a gap or a blank line counts as 0, as line 5 reads it. */
function line4(info: Form8889FilingInfo & Form8853FilingInfo): number {
  if (!files8853(info)) return 0;
  if (archerSpouseSelfOnly(info) && info.hsaCoverageType === "self-only") return 0;
  const total = form8853Total(info, [
    "0.line.1_employer_contributions",
    "0.line.2_archer_msa_contributions",
  ]);
  return typeof total === "number" ? total : 0;
}

/* The taxpayer's Form 8889 lines; undefined while line 2 or line 3 waits for an answer. */
export function form8889Lines(
  info: Form8889FilingInfo & Form8853FilingInfo,
): Form8889Lines | undefined {
  const limit = line3(info);
  const own = roundDollars(info.hsaOwnContributions);
  if (limit === undefined || own === undefined) return undefined;
  const line8 = limit - line4(info);
  const line9 = roundDollars(info.hsaEmployerContributions) ?? 0;
  const line14c = sum(
    roundDollars(info.hsaDistributionsTotal),
    -sum(roundDollars(info.hsaRolledOverOrExcessWithdrawn)),
  );
  const line15 = info.hsaDistributionsAllQualified === true ? line14c : 0;
  return {
    line2: own,
    line8,
    line9,
    line12: atLeast(0, line8 - line9),
    line16: atLeast(0, line14c - line15),
  };
}

/* The Form 8853 Section A lines Part VI takes; a gap or a waiting line stops the part. */
export interface Form8853PartALines {
  line1: number;
  line2: number;
  limit: number;
  line5: number;
  line8: number;
}

type Line = number | Unsupported | undefined;
const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && (value as Unsupported).unsupported === true;

/* Form 8853 lines 1, 2, 3, 4, 5 and 8, or the gap of the first that has one, or "waits". */
export function form8853PartALines(
  info: Form8853FilingInfo,
): Form8853PartALines | Unsupported | "waits" {
  const lines: Form8853Lines = info.form8853Lines ?? {};
  const read = (field: keyof Form8853Lines): Line => lines[field] as Line;
  const values = [
    read("0.line.1_employer_contributions"),
    read("0.line.2_archer_msa_contributions"),
    read("0.line.3_limitation"),
    read("0.line.4_compensation"),
    read("0.line.5_archer_msa_deduction"),
    read("0.line.8_taxable_archer_msa_distributions"),
  ];
  const gap = values.find(isGap);
  if (gap !== undefined) return gap;
  const expected = info.form8853Expected ?? [];
  const waits = (
    ["0.line.2_archer_msa_contributions", "0.line.5_archer_msa_deduction"] as const
  ).some((field) => expected.includes(field) && lines[field] === undefined);
  if (waits) return "waits";
  const [line1, line2, line3, line4, line5, line8] = values.map((value) => sum(value));
  return { line1, line2, limit: Math.min(line3, line4), line5, line8 };
}
