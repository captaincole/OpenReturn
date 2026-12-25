/*
 * One evaluation of the forms: the filing info from facts and decisions, then every
 * registered form. evaluateScenario runs it once for the return; the
 * deductions comparison runs it again as if the return itemizes. Each runs
 * first without NOL carryovers when the 80% limit applies. A form whose
 * spec declares `filesWhenItsLines` and that its lines file adds one further
 * pass (filesWhenItsLines.ts). Last, each form that files names the documents
 * it needs (requiredAttachments.ts).
 */

import { evaluateAllForms } from "./engine.js";
import { getNolCarryoverRows, NOL_KEYS } from "./facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "./facts/rows.js";
import { carryoverTotals } from "./federal/172/carryforward.js";
import { taxableIncomeBeforeNol } from "./federal/172/limitIncome.js";
import type { Amount } from "./federal/172/lines.js";
import { askForAtnolCarryover } from "./federal/6251/statedInputs.js";
import { probeDecisions, withFormsFiledByTheirLines } from "./filesWhenItsLines.js";
import { resolveFilingInfo, type FilingInfo } from "./filingInfo.js";
import { catalog as bundledCatalog, FORMS, registerAllForms } from "./registry.js";
import { withRequiredAttachments, type RequiredAttachment } from "./requiredAttachments.js";
import {
  makeDecisionsView,
  makeFactsView,
  type AnyFormField,
  type DerivationContext,
  type EvaluatedForm,
} from "./types.js";

export interface FormsPass {
  filingInfo: FilingInfo;
  ctx: DerivationContext;
  forms: Map<string, EvaluatedForm<AnyFormField>>;
  /* The documents the return must include that are not a form (requiredAttachments.ts). */
  attachments: RequiredAttachment[];
}

/*
 * Catalog-only forms (no `register`) are not in the bundled catalog.
 * Evaluating them throws and fails the case-state build.
 */
const SCENARIO_FORM_IDS = FORMS.filter((spec) => spec.register).map((spec) => spec.formId);

/* Facts and decisions are superseded: one row per key. */
export function evaluateForms(
  taxYear: number,
  facts: TaxFactRow[],
  decisions: AIDecisionRow[],
): FormsPass {
  // Idempotent and cheap: run per call, not as a module-load side effect.
  registerAllForms();
  /*
   * Each deductions comparison uses its own facts and election. Settle only
   * forms here, never another comparison or another call to evaluateForms.
   */
  const settle = (rows: TaxFactRow[], limitIncome?: Amount) =>
    withFormsFiledByTheirLines(
      (added) => formsPass(taxYear, rows, decisions, added, limitIncome),
      bundledCatalog,
      FORMS,
    );
  const losses = getNolCarryoverRows(facts);
  const totals = losses && carryoverTotals(losses);
  const limitIncome =
    totals && typeof totals !== "string" && totals.from2018 > 0
      ? taxableIncomeBeforeNol(settle(facts.filter((row) => row.key !== NOL_KEYS.carryovers)).forms)
      : undefined;
  const settled = settle(facts, limitIncome);
  askForAtnolCarryover(settled.forms.get("form-6251"), settled.filingInfo.amtAdjustments);
  return withRequiredAttachments(settled, FORMS);
}

function formsPass(
  taxYear: number,
  facts: TaxFactRow[],
  decisions: AIDecisionRow[],
  added: readonly string[],
  limitIncome?: Amount,
): Omit<FormsPass, "attachments"> {
  const filingInfo = resolveFilingInfo({
    facts: facts.map((fact) => ({ key: fact.key, value: fact.value, category: fact.category })),
    decisions: [
      ...decisions.map((decision) => ({
        decisionKey: decision.decisionKey,
        decision: decision.decision,
      })),
      ...probeDecisions(added),
    ],
  });

  if (limitIncome !== undefined) filingInfo.nolLimitIncome = limitIncome;
  const ctx: DerivationContext = {
    taxYear,
    facts: makeFactsView(facts),
    decisions: makeDecisionsView(decisions),
    // Without it, every binding blocks with "filingInfo missing".
    filingInfo,
  };

  const { forms } = evaluateAllForms(SCENARIO_FORM_IDS, ctx, bundledCatalog);
  return { filingInfo, ctx, forms };
}
