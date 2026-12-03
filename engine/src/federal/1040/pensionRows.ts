/*
 * Form 1040 lines 5a–5c: each employer-plan 1099-R's taxable amount, and the
 * rollover box. Block ids are in irs-1040-inst-2025::sec:: unless named.
 */

import {
  hasDistributionCode,
  makeAnnuityCostRecoveryKey,
  parseRetirementDistributionFact,
  readAnnuityCostRecovery,
  readPlanRollover,
  type RetirementDistributionFactValue,
} from "../../facts/index.js";
import { isUnsupported, sumWhenAllKnown, type LineAmount } from "../../lineAmount.js";
import { atLeast, sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import { simplifiedMethod } from "../../worksheets/simplifiedMethod.js";
import type { RetirementLine } from "./filingInfo.js";
import { rowTaxable } from "./rowTaxable.js";

const ROLLOVER_CODES = ["G", "H"];

const GENERAL_RULE_GAP =
  "A pension whose 1099-R does not show the taxable amount, and the Simplified Method does not apply: the General Rule of Pub. 939 (irs-1040-inst-2025::sec::partially-taxable-pensions-and::b01) needs the IRS actuarial tables, which the engine does not have.";
const NO_ANSWER_KEY_GAP =
  "A pension whose 1099-R does not show the taxable amount, and whose 1099-R fact has no key to ask the Simplified Method answers under.";

interface RowIds {
  payerSlug: string;
  distributionId: string;
}

/* Each 1099-R fact's payer and distribution ids, by its value. */
function idsByRow(inputs: ResolverInputs): Map<RetirementDistributionFactValue, RowIds> {
  return new Map(
    inputs.facts.flatMap((row) => {
      const fact = parseRetirementDistributionFact(row);
      return fact === null ? [] : [[fact.distribution, fact] as const];
    }),
  );
}

interface RowRead {
  amount: LineAmount;
  /* The answer the amount waits for, with its stated value (undefined or incomplete). */
  question?: [string, unknown];
  rolledOver: boolean;
}

/*
 * Rollovers: "Enter on line 5a the distribution from Form 1099-R, box 1. From
 * this amount, subtract any contributions (usually shown in box 5) that were
 * taxable to you when made. From that result, subtract the amount of the
 * rollover. Enter the remaining amount on line 5b" (age-or-combined-ages-at::b02).
 */
const afterRollover = (row: RetirementDistributionFactValue, rolledOver: number) =>
  atLeast(0, row.box1 - sum(row.box5) - rolledOver);

/*
 * The Simplified Method: "If your Form 1099-R doesn't show the taxable amount,
 * you must use the General Rule explained in Pub. 939 ... But if your annuity
 * starting date ... was after July 1, 1986, see Simplified Method"
 * (partially-taxable-pensions-and::b01). With its answers, line 9 of the
 * worksheet, also when box 2a shows more: "If your Form 1099-R shows a larger
 * taxable amount, use the amount figured on this line instead"
 * (irs-pub-575-2025::sec::simplified-methodworksheet-a-keep-for-your-records::b03).
 * Without them, box 2a when shown; otherwise the answers are asked.
 */
function annuityTaxable(
  inputs: ResolverInputs,
  row: RetirementDistributionFactValue,
  ids: RowIds | undefined,
): Pick<RowRead, "amount" | "question"> {
  const shown = rowTaxable(row);
  if (ids === undefined) return { amount: shown ?? unsupported(NO_ANSWER_KEY_GAP) };
  const key = makeAnnuityCostRecoveryKey(ids.payerSlug, ids.distributionId);
  const answers = readAnnuityCostRecovery(inputs.factByKey, ids.payerSlug, ids.distributionId);
  if (answers === undefined) {
    return shown === undefined
      ? { amount: undefined, question: [key, undefined] }
      : { amount: shown };
  }
  if (!answers.simplifiedMethod) return { amount: shown ?? unsupported(GENERAL_RULE_GAP) };
  const lines = simplifiedMethod(row.box1, answers);
  if (lines === undefined) return { amount: undefined, question: [key, undefined] };
  return { amount: lines.line9 };
}

function readRow(
  inputs: ResolverInputs,
  row: RetirementDistributionFactValue,
  ids: RowIds | undefined,
): RowRead {
  const rolledOver =
    ids === undefined
      ? undefined
      : readPlanRollover(inputs.factByKey, ids.payerSlug, ids.distributionId);
  if (rolledOver !== undefined && rolledOver > 0) {
    return { amount: afterRollover(row, rolledOver), rolledOver: true };
  }
  return {
    ...annuityTaxable(inputs, row, ids),
    rolledOver: hasDistributionCode(row, ROLLOVER_CODES),
  };
}

export interface PensionLine {
  line: RetirementLine;
  questions: Record<string, unknown>;
}

/*
 * Lines 5a–5c from the rows that stay on line 5. Line 5b is the sum of each
 * row's taxable amount: a row that waits makes it wait, and a row the engine
 * cannot figure makes it a gap (`taxableGap`). Box 1 on line 5c: "If you have
 * a rollover, including a direct rollover, from one qualified employer's plan
 * to another or to an IRA, check box 1 on line 5c" (line-5c::b01, ::b02).
 */
export function pensionLine(
  inputs: ResolverInputs,
  rows: RetirementDistributionFactValue[],
): PensionLine {
  const ids = idsByRow(inputs);
  const reads = rows.map((row) => readRow(inputs, row, ids.get(row)));
  const taxable = sumWhenAllKnown(...reads.map((read) => read.amount));
  return {
    line: {
      gross: sum(...rows.map((row) => row.box1)),
      taxable: typeof taxable === "number" ? taxable : undefined,
      taxableGap: isUnsupported(taxable) ? taxable.reason : undefined,
      rollover: reads.some((read) => read.rolledOver),
    },
    questions: Object.fromEntries(reads.flatMap((read) => (read.question ? [read.question] : []))),
  };
}
