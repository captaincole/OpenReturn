/*
 * The Form 7220 penalties Form 4255 takes, by its Part I line. "Report column
 * (f), line 18, on the corresponding line of Form 4255, Part I, columns
 * (o)(1), (o)(2), and/or (o)(3)" and column (i), line 18, on columns (p)
 * (irs-7220-inst-2025::sec::column-a-3::b02, ::column-a-2::b02); Form 4255:
 * "Enter penalty amounts ... from Form 7220, Part IV, column (f)" and "...
 * Part III, column (i)" (irs-4255-inst-2025::sec::excessive-payments-eps-excessive-credit::b01,
 * ::b02). The two texts name the same amount, so Form 4255 reads it here.
 */

import { getPwaFacilityFacts, type Form4255Line, type PwaCreditForm } from "../../facts/index.js";
import { facilityPenalties } from "./plan.js";

/*
 * DECISION (2026-12-16, by the author, 7220-5): the corresponding Form 4255
 * line is the line that names the same form and part; Form 7205 and Form 8908
 * have none, so their penalties stay stated answers on the Form 4255 line fact.
 * - Form 7220: "Report column (f), line 18, on the corresponding line of Form
 *   4255, Part I" (irs-7220-inst-2025::sec::column-a-3::b02).
 * - Form 4255 lists lines 1a to 1m, 2a and 2b by form and part, and "Other"
 *   lines 1z and 2z (irs-4255-face-2025::sec::face-part-i::b01); no line names
 *   Form 7205 or Form 8908.
 * A deduction (Form 7205) and the 45L credit (Form 8908) could go on line 1z,
 * but no text says so, and line 1z needs the name of the form, which the
 * taxpayer states with the line.
 */
export const FORM_4255_LINE_OF: Readonly<Partial<Record<PwaCreditForm, Form4255Line>>> = {
  "3468_part_iii": "1b",
  "7210": "1c",
  "7218": "1e",
  "7213_part_ii": "1f",
  "3468_part_v": "1g",
  "7211": "1i",
  "3468_part_vi": "1j",
  "8835": "1k",
  "8933": "2a",
  "8911_schedule_a_part_ii": "2b",
};

export interface LinePenalties {
  prevailingWage: number;
  apprenticeship: number;
  /* The facility facts on the line. */
  factKeys: string[];
}

export interface Form7220Penalties {
  /* The lines with a penalty above 0, each the sum of its facilities. */
  byLine: Map<Form4255Line, LinePenalties>;
  /* The facilities whose penalties wait for an answer. */
  waiting: string[];
}

export function form7220Penalties(
  facts: ReadonlyArray<{ key: string; value: unknown; category: string }>,
): Form7220Penalties {
  const byLine = new Map<Form4255Line, LinePenalties>();
  const waiting: string[] = [];
  for (const { key, value } of getPwaFacilityFacts(facts)) {
    const penalties = facilityPenalties(value);
    if (penalties === "waiting") {
      waiting.push(key);
      continue;
    }
    const line = FORM_4255_LINE_OF[value.claimedOn];
    if (line === undefined || penalties.prevailingWage + penalties.apprenticeship <= 0) continue;
    const before = byLine.get(line) ?? { prevailingWage: 0, apprenticeship: 0, factKeys: [] };
    byLine.set(line, {
      prevailingWage: before.prevailingWage + penalties.prevailingWage,
      apprenticeship: before.apprenticeship + penalties.apprenticeship,
      factKeys: [...before.factKeys, key],
    });
  }
  return { byLine, waiting };
}
