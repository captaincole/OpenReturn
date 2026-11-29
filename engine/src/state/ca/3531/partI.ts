/*
 * FTB 3531 Part I lines 1a and 1b (the agreement number, the credit earned
 * and the milestones question of each agreement of the taxpayer's own) and
 * Part II line 4b (the K-1 credit's agreement number).
 */

import type { BindingFn } from "../../../defineForm.js";
import { isGap } from "../../../federal/3800/cells.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { competesLines, type Info } from "./creditUsed.js";
import type { CompetesAgreement } from "./filingInfo.js";
import type { Form3531 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form3531]: BindingFn<Form3531, Info, K> }>;

const SEVERAL_PASS_THROUGH_AGREEMENTS = unsupported(
  'The K-1 credits come from more than one agreement; line 4b holds one agreement number, and the instructions only say to "Attach a schedule of the pass-through entities showing their names, identification numbers, agreement numbers, and credit amounts" (ca-3531-inst-2025::sec::line-4a-pass-through-california-competes-tax-credit::b01).',
);

/* Agreement `index` (0 for line 1a, 1 for line 1b), or the gap of the lines; undefined when there is none. */
function agreementAt(info: Info, index: number): CompetesAgreement | Unsupported | undefined {
  const lines = competesLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  return info.competes?.agreements[index];
}

const agreementField =
  <T>(index: number, pick: (agreement: CompetesAgreement) => T | undefined) =>
  (_: unknown, info: Info): T | Unsupported | undefined => {
    const agreement = agreementAt(info, index);
    if (agreement === undefined || isGap(agreement)) return agreement;
    return pick(agreement);
  };

/* "Yes" or "No" to "Does the credit earned ... include the achievement of milestones from more than one year?" (the form). */
const milestonesAnswer = (agreement: CompetesAgreement) =>
  agreement.milestonesFromMoreThanOneYear === undefined
    ? undefined
    : agreement.milestonesFromMoreThanOneYear
      ? "yes"
      : "no";

/*
 * Line 1a: "Enter the agreement number that was approved by the California
 * Competes Tax Credit Committee. Credit earned – Enter the amount of credit
 * earned this year" (ca-3531-inst-2025::sec::line-1a::b01); line 1b the same
 * for "a second agreement" (::line-1b::b01). The credit is in whole dollars
 * (creditUsed.ts, competesLines).
 */
export function part1Agreements(): Bindings {
  const lineOf = (index: number) => (index === 0 ? "1a" : "1b");
  const bindings: Record<string, unknown> = {};
  for (const index of [0, 1]) {
    const line = lineOf(index);
    bindings[`0.line.${line}_agreement_number`] = agreementField(
      index,
      (agreement) => agreement.agreementNumber,
    );
    bindings[`0.line.${line}_credit_earned`] = (_: unknown, info: Info) => {
      const lines = competesLines(info);
      if (lines === undefined || isGap(lines)) return lines;
      return index === 0 ? lines.line1a : lines.line1b;
    };
    bindings[`0.line.${line}_milestones_more_than_one_year`] = agreementField(
      index,
      milestonesAnswer,
    );
  }
  return bindings as Bindings;
}

/*
 * Line 4b: the agreement number of the K-1 credit. With several K-1 credits
 * of one agreement, that number; with several agreements, a gap (the box
 * holds one). Blank with no K-1 credit.
 */
export function passThroughAgreementNumber(info: Info): string | Unsupported | undefined {
  const rows = info.competes?.passThroughRows ?? [];
  if (rows.length === 0) return undefined;
  const numbers = rows.map((row) => row.agreementNumber);
  if (numbers.some((number) => number === undefined)) return undefined;
  const distinct = [...new Set(numbers)];
  return distinct.length === 1 ? distinct[0] : SEVERAL_PASS_THROUGH_AGREEMENTS;
}
