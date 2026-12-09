/*
 * Form 8994's own credit as Form 3800 sources: "All others, report this amount
 * on Form 3800, Part III, line 4j" (irs-8994-face-2025::sec::face-page-1::b01,
 * line 3). Line 3 is line 1 (the taxpayer's own employees) plus line 2 (the
 * K-1 credits, code BB). The K-1 credits already are Form 3800 sources of
 * their own (3800/sources.ts), with the entity's EIN and passive answer, so
 * this adds line 1 only, one source for each business or farm that paid the
 * wages, passive when the owner did not materially participate, as Form 8844
 * does for line 3 (8844/sources.ts). So Part III line 4j adds to line 3.
 */

import { FORM_8994, getGeneralBusinessCreditFacts } from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { gap, isGap } from "../3800/cells.js";
import type { CreditSource } from "../3800/filingInfo.js";
import type { Form8994Figures } from "./filingInfo.js";
import { leaveFiguresOf, resolve8994Info } from "./resolveInfo.js";

/* Part III line 4j, Form 8994 (3800/rows.ts). */
export const FORM_3800_LINE = "4j";

const STATED_TWICE_GAP =
  "A paid family and medical leave credit is stated as a Form 3800 line 4j amount with no pass-through entity, and Form 8994 figures one from the employee facts: the engine cannot tell whether they are the same credit.";

/*
 * The decision decisions.scope.must_file_8994 = false takes Form 8994 off the
 * return, but the business's wages are reduced from the employee facts alone
 * (facts/kinds/activitiesOnReturn.ts reads no decision). "You can claim or
 * elect not to claim the employer credit" (irs-8994-inst-2025::sec::general-instructions::b01),
 * and with no credit nothing reduces the deduction. Until the two agree, line
 * 4j is a gap, so the return never loses the deduction and the credit together.
 */
const DECISION_CONFLICT_GAP =
  "The decision decisions.scope.must_file_8994 is false, but the paid leave employee facts claim the credit, and the business's wages deduction is reduced by it (irs-8994-inst-2025::sec::line-1::b01). To not claim the credit, remove the employee facts; to claim it, remove the decision.";

const gapSource = (key: string, reason: string): CreditSource => ({
  credit: { line: FORM_3800_LINE, key, amount: gap(reason), passive: false },
});

/* A pass-through credit: a K-1 item, or a stated credit that names its entity (Form 8994 line 2). */
export const isPassThroughLeaveCredit = (source: CreditSource) =>
  source.credit.line === FORM_3800_LINE &&
  (source.fromK1 !== undefined || source.credit.ein !== undefined);

/* Line 1 as one source for each business or farm that paid the wages. */
function ownSources(figures: Form8994Figures): CreditSource[] {
  return figures.employers
    .filter((employer) => employer.credit > 0)
    .map((employer) => ({
      credit: {
        line: FORM_3800_LINE,
        key: employer.key,
        amount: employer.credit,
        passive: employer.passive,
        activity: employer.passive ? { name: employer.name, rentalRealEstate: false } : undefined,
      },
    }));
}

const statedOwnCredit = (inputs: ResolverInputs) =>
  getGeneralBusinessCreditFacts(inputs.facts).some(
    ({ value }) =>
      value.sourceForm === FORM_8994 &&
      value.line === FORM_3800_LINE &&
      value.passThroughEin === undefined,
  );

/*
 * The line 4j sources of the taxpayer's own employees while Form 8994 files,
 * and the answers they wait on (no source while one waits).
 */
export function paidLeaveCreditSourcesOf(inputs: ResolverInputs): {
  sources: CreditSource[];
  missing: string[];
} {
  const info = resolve8994Info(inputs);
  const leave = leaveFiguresOf(inputs);
  // The source's key is a fact it came from: the first employee on the return.
  const key = leave.employees[0]?.key ?? leave.unknownEmployerKeys[0] ?? "";
  if (info.mustFile?.["form-8994"]?.value !== true) {
    const reduced = [...leave.creditByEmployer.values()].some((credit) => credit > 0);
    return { sources: reduced ? [gapSource(key, DECISION_CONFLICT_GAP)] : [], missing: [] };
  }
  const figures = info.form8994;
  const missing = [...(info.missingInputs?.["form-8994"] ?? [])];
  const line1 = figures?.line1;
  if (figures === undefined || line1 === undefined) return { sources: [], missing };
  if (isGap(line1)) return { sources: [gapSource(key, line1.reason)], missing };
  if (line1 > 0 && statedOwnCredit(inputs)) {
    return { sources: [gapSource(key, STATED_TWICE_GAP)], missing };
  }
  return { sources: ownSources(figures), missing };
}
