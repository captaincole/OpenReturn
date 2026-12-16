/*
 * The Form 7220 penalties Form 4255 takes, by its Part I line. "Report column
 * (f), line 18, on the corresponding line of Form 4255, Part I, columns
 * (o)(1), (o)(2), and/or (o)(3)" and column (i), line 18, on columns (p)
 * (irs-7220-inst-2025::sec::column-a-3::b02, ::column-a-2::b02); Form 4255:
 * "Enter penalty amounts ... from Form 7220, Part IV, column (f)" and "...
 * Part III, column (i)" (irs-4255-inst-2025::sec::excessive-payments-eps-excessive-credit::b01,
 * ::b02). The two texts name the same amount, so Form 4255 reads it here. No
 * facility's penalty is dropped: one that cannot be placed is a gap.
 */

import {
  getInvestmentCreditPropertyFacts,
  getPwaFacilityFacts,
  PWA_CLAIM_OF_INVESTMENT_PART,
  pwaCovers,
  type Form4255Line,
  type PwaCreditForm,
  type PwaFacilityFact,
} from "../../facts/index.js";
import { isUnsupported } from "../../lineAmount.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { LINE_COLUMNS } from "../4255/columns.js";
import { form7220Copies } from "./copies.js";
import { facilityPenalties } from "./plan.js";
import { form7220MustFile } from "./resolveInfo.js";

/*
 * DECISION (2026-12-16, by the author, 7220-5): the corresponding Form 4255
 * line is the line that names the same form and part, lines 1b to 1o, 2a and
 * 2b; every form of line 6 has one.
 * - Form 7220: "Report column (f), line 18, on the corresponding line of Form
 *   4255, Part I" (irs-7220-inst-2025::sec::column-a-3::b02).
 * - Form 4255 names the forms line by line: line 1j "Form 3468, Part VI"
 *   (irs-4255-face-2025::sec::face-part-v-2::b01), line 1n "Form 8908" and
 *   line 1o "Form 7205" (irs-4255-face-2025::sec::face-part-vii::b01).
 * Line 1n has no column (p): the 45L credit has no apprenticeship requirements
 * (irs-7220-inst-2025::sec::apprenticeship-requirements::b01) and Part III is
 * not completed for Form 8908 (::line-5::b01), so its apprenticeship penalty is
 * always 0. An amount with no column on its line is a gap, not dropped.
 */
export const FORM_4255_LINE_OF: Readonly<Record<PwaCreditForm, Form4255Line>> = {
  "3468_part_iii": "1b",
  "7210": "1c",
  "7218": "1e",
  "7213_part_ii": "1f",
  "3468_part_v": "1g",
  "7211": "1i",
  "3468_part_vi": "1j",
  "8835": "1k",
  "8908": "1n",
  "7205": "1o",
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
  /* Every line a filed Form 7220 reaches, 0 included, each the sum of its facilities. */
  byLine: Map<Form4255Line, LinePenalties>;
  /* The facilities whose penalties wait for an answer. */
  waiting: string[];
  /* The facilities whose penalties cannot be placed or figured, with the reason. */
  gaps: Array<{ key: string; reason: string }>;
}

const NONE: Form7220Penalties = { byLine: new Map(), waiting: [], gaps: [] };

/* A Form 3468 property the facility covers, with another form on line 6. */
function lineSixMismatch(facility: PwaFacilityFact, inputs: ResolverInputs): string | undefined {
  const property = getInvestmentCreditPropertyFacts(inputs.facts).find((each) =>
    pwaCovers(facility, each.key),
  );
  const expected = property && PWA_CLAIM_OF_INVESTMENT_PART[property.value.credit.part];
  if (expected === undefined || expected === facility.value.claimedOn) return undefined;
  return `The Form 7220 ${facility.key} checks line 6 "${facility.value.claimedOn}" but covers the Form 3468 property ${property!.key}, whose credit is on "${expected}": its penalties have no certain Form 4255 line.`;
}

/* Why a figured penalty cannot go on its line, or undefined. */
function placementGap(
  facility: PwaFacilityFact,
  line: Form4255Line | undefined,
  apprenticeship: number,
  inputs: ResolverInputs,
): string | undefined {
  if (line === undefined)
    return `The Form 7220 ${facility.key} names no form of line 6 that Form 4255 has a line for.`;
  if (apprenticeship > 0 && !LINE_COLUMNS[line].includes("p3"))
    return `Form 4255 line ${line} has no column (p) for the apprenticeship penalty of ${facility.key}.`;
  return lineSixMismatch(facility, inputs);
}

/* The penalties of the Forms 7220 the return files; none when the form does not file. */
export function form7220Penalties(inputs: ResolverInputs): Form7220Penalties {
  if (form7220MustFile(inputs, form7220Copies(inputs)).value !== true) return NONE;
  const byLine = new Map<Form4255Line, LinePenalties>();
  const waiting: string[] = [];
  const gaps: Form7220Penalties["gaps"] = [];
  for (const facility of getPwaFacilityFacts(inputs.facts)) {
    const penalties = facilityPenalties(facility.value);
    if (penalties === "waiting") {
      waiting.push(facility.key);
      continue;
    }
    if (isUnsupported(penalties)) {
      gaps.push({ key: facility.key, reason: penalties.reason });
      continue;
    }
    const line = FORM_4255_LINE_OF[facility.value.claimedOn];
    const owed = penalties.prevailingWage + penalties.apprenticeship > 0;
    const gap = owed ? placementGap(facility, line, penalties.apprenticeship, inputs) : undefined;
    if (gap !== undefined) {
      gaps.push({ key: facility.key, reason: gap });
      continue;
    }
    // No penalty and no line (a line 6 value the map lacks): nothing to send.
    if (line === undefined) continue;
    const before = byLine.get(line) ?? { prevailingWage: 0, apprenticeship: 0, factKeys: [] };
    byLine.set(line, {
      prevailingWage: before.prevailingWage + penalties.prevailingWage,
      apprenticeship: before.apprenticeship + penalties.apprenticeship,
      factKeys: [...before.factKeys, facility.key],
    });
  }
  return { byLine, waiting, gaps };
}
