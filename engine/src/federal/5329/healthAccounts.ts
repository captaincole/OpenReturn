/*
 * The Form 8889 and Form 8853 lines that Form 5329 Parts VI and VII take
 * (lines 35, 36, 39, 43, 44 and 47), figured from those forms' filing info so
 * the resolver can decide who files and Schedule 2 can add the tax.
 *
 * Form 8889's lines come from its own pure functions (8889/results.ts), for
 * the person's own copy (one Form 8889 and one Form 5329 for each spouse):
 * line 2 (own contributions), line 8 (the limit), line 9 (employer
 * contributions), line 10 (a funding distribution), line 12 (line 8 less line
 * 11, at least 0) and line 16 (the taxable distributions). A unit test checks these values against the
 * evaluated Form 8889.
 */

import type { HsaOwner } from "../../facts/index.js";
import { isUnsupported, type LineAmount } from "../../lineAmount.js";
import { atLeast, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import type { Form8853FilingInfo, Form8853Lines } from "../8853/filingInfo.js";
import type { Form8889FilingInfo } from "../8889/filingInfo.js";
import { form8889Lines as linesOfHolder } from "../8889/results.js";

export interface Form8889Lines {
  line2: number;
  line8: number;
  line9: number;
  line10: number;
  line12: number;
  line16: number;
}

/*
 * The person's Form 8889 lines; "none" when the person has no Form 8889 (only
 * the other spouse has an HSA), "waits" while line 2, 8 or 12 waits for an
 * answer, or the gap of the first line that has one. A blank line 9, 10 or 16 is 0.
 */
export function form8889Lines(
  info: Form8889FilingInfo & Form8853FilingInfo,
  owner: HsaOwner = "taxpayer",
): Form8889Lines | Unsupported | "waits" | "none" {
  const holder = info.hsaHolders?.find((each) => each.owner === owner);
  if (holder === undefined) return "none";
  const lines = linesOfHolder(info, holder);
  const values: LineAmount[] = [
    lines["0.line.2_hsa_contributions"],
    lines["0.line.8_add_lines_6_and_7"],
    lines["0.line.9_employer_contributions"],
    lines["0.line.10_qualified_hsa_funding_distributions"],
    lines["0.line.12_subtract_line11_from_line8"],
    lines["0.line.16_taxable_hsa_distributions"],
  ];
  const gap = values.find(isUnsupported);
  if (gap !== undefined) return gap;
  const [line2, line8, line9, line10, line12, line16] = values;
  if (line2 === undefined || line8 === undefined || line12 === undefined) return "waits";
  return {
    line2: sum(line2),
    line8: sum(line8),
    line9: sum(line9),
    line10: sum(line10),
    line12: sum(line12),
    line16: sum(line16),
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
  if (line1 > 0 && info.form8853EmployerLimit === undefined) return "waits";
  const limit = line1 > 0 ? info.form8853EmployerLimit! : atLeast(0, Math.min(line3, line4));
  return { line1, line2, limit, line5, line8 };
}
