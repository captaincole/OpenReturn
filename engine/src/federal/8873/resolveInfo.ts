import {
  hasEligibleEtiTransactionDates,
  makeExtraterritorialIncomeFactKey,
} from "../../facts/kinds/extraterritorialIncome.js";
import {
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { exclusionsByActivity, form8873Copies, type Form8873Copy } from "./figures.js";
import type { Form8873FilingInfo } from "./filingInfo.js";

type MustFileResolution = ReturnType<typeof resolveMustFile>;

export const MUST_FILE_8873_KEY = "decisions.scope.must_file_8873";
/* What Cade records when the decision files the form and no fact holds its amounts. */
export const FORM_8873_PENDING_KEY = makeExtraterritorialIncomeFactKey("product_line");

/* Line 5b waits for the product line, except under the leasing method: "complete only lines 5a and 5c(1)" (irs-8873-face-2025::sec::face-part-i::b02). */
function waitsForProductLine(copy: Form8873Copy): boolean {
  return copy.part4 !== undefined && !copy.part4.leasingMethod && !copy.fact.productLine;
}

/*
 * The decision false while a fact puts an exclusion on a schedule: the
 * activities place it from the facts alone (facts/kinds/activitiesOnReturn.ts
 * reads no decision), so the decision stays open until the two agree. To not
 * claim the exclusion, remove the fact; to claim it, record the decision true.
 */
function conflict(): MustFileResolution {
  return { decisionKey: MUST_FILE_8873_KEY, value: undefined, derivation: undefined };
}

/*
 * Who files: "Attach the form to your income tax return" to exclude
 * extraterritorial income (irs-8873-inst-2025::sec::general-instructions::b01).
 * In 2025 only transactions after September 30, 2000 (eligible-transactions::b01)
 * and before 2005 (transition-rule::b01; binding-contract-exception::b01: that
 * exception ended for tax years beginning after May 17, 2006) can still qualify,
 * so a fact files the form only when it certifies both cutoffs. The explicit
 * decision still wins.
 */
export function resolve8873Info(inputs: ResolverInputs): Form8873FilingInfo {
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  const { copies, malformedKeys } = form8873Copies(inputs.facts, joint);
  const claiming = copies.filter((copy) => hasEligibleEtiTransactionDates(copy.fact));
  const declined = inputs.decisionByKey.get(MUST_FILE_8873_KEY) === false;
  const mustFile =
    declined && exclusionsByActivity(inputs.facts, joint).size > 0
      ? conflict()
      : resolveMustFile(inputs.decisionByKey, {
          explicitKey: MUST_FILE_8873_KEY,
          fallbacks: [
            {
              rule: `fallback: ${claiming.length} Form 8873 fact(s) certifying transactions after September 30, 2000 and before 2005`,
              value: claiming.length > 0,
              triggeredByFactKeys: claiming.map((copy) => copy.key),
            },
          ],
        });
  const filed = { mustFile: { "form-8873": mustFile } };
  if (mustFile.value !== true) return filed;
  const waiting = copies.filter((copy) => copy.waits || waitsForProductLine(copy));
  return {
    ...filed,
    missingInputs: {
      "form-8873": missingInputs(
        Object.fromEntries([
          ...(copies.length === 0 && malformedKeys.length === 0
            ? [[FORM_8873_PENDING_KEY, undefined]]
            : []),
          ...malformedKeys.map((key) => [key, undefined]),
          ...waiting.map((copy) => [copy.key, undefined]),
        ]),
      ),
    },
    form8873Copies: copies,
  };
}
