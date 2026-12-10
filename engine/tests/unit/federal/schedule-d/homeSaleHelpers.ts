/*
 * The daerid couple (tests/scenarios/synthetic/daerid) with the home sale and
 * the filing status changed, for the main home sale tests.
 */

import {
  realEstateSaleKeyForForm,
  type Form1099SFactValue,
  type MainHomeExclusion,
  type RealEstateSaleFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionsWithPreparerStyle } from "../../../helpers/preparer.js";
import { DAERID_FORM_1099S_KEY } from "../../../scenarios/synthetic/daerid/facts.js";
import { daeridScenario as base } from "../../../scenarios/synthetic/daerid/index.js";

export const SALE_KEY = realEstateSaleKeyForForm(DAERID_FORM_1099S_KEY);
export const FORM_KEY = DAERID_FORM_1099S_KEY;

const saleFact = base.facts.find((fact) => fact.key === SALE_KEY)!;
const formFact = base.facts.find((fact) => fact.key === FORM_KEY)!;
export const BASE_SALE = saleFact.value as RealEstateSaleFactValue;
export const BASE_FORM = formFact.value as Form1099SFactValue;

/* The sale with its exclusion answers changed. */
export const homeSale = (
  answers: Partial<MainHomeExclusion>,
  sale: Partial<RealEstateSaleFactValue> = {},
): RealEstateSaleFactValue => ({
  ...BASE_SALE,
  ...sale,
  mainHome: { ...BASE_SALE.mainHome!, ...answers },
});

export interface Run {
  value: (formId: string, fieldId: string) => unknown;
  gapOf: (formId: string, fieldId: string) => string | undefined;
  /* The reason of the gap a blank line is behind (gapsOnRead.ts). */
  behindGap: (formId: string, fieldId: string) => string | undefined;
  files: (formId: string) => boolean | undefined;
  pendingFacts: string[];
}

/*
 * Evaluates the return. `sale` replaces the sale fact (undefined drops it),
 * `form` the Form 1099-S (undefined drops it), `status` the filing status.
 */
export function run(opts: {
  sale?: RealEstateSaleFactValue | undefined;
  form?: Form1099SFactValue | undefined;
  status?: string;
}): Run {
  const facts: TaxFactRow[] = base.facts
    .filter((fact) => fact.key !== SALE_KEY && fact.key !== FORM_KEY)
    .concat(
      "sale" in opts && opts.sale === undefined
        ? []
        : [{ ...saleFact, value: opts.sale ?? BASE_SALE }],
    )
    .concat(
      "form" in opts && opts.form === undefined
        ? []
        : [{ ...formFact, value: opts.form ?? BASE_FORM }],
    );
  const decisions = decisionsWithPreparerStyle(base).map((row) =>
    row.decisionKey === "decisions.scope.filing_status" && opts.status !== undefined
      ? { ...row, decision: opts.status }
      : row,
  );
  const result = evaluateScenario({
    filing: { id: "home-sale", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  return {
    value: (formId, id) => {
      const found = field(formId, id);
      return found?.ok ? found.value : undefined;
    },
    gapOf: (formId, id) => {
      const found = field(formId, id) as { unsupported?: boolean; reason?: string } | undefined;
      return found?.unsupported === true ? (found.reason ?? "") : undefined;
    },
    behindGap: (formId, id) => {
      const found = field(formId, id) as { behindGap?: { reason: string } } | undefined;
      return found?.behindGap?.reason;
    },
    files: (formId) => {
      const form = result.forms.get(formId);
      return form?.mustFile.ok ? form.mustFile.value : undefined;
    },
    pendingFacts: pendingInputs(result).pendingFacts,
  };
}

/* Form 8949 Part II row 1 and Schedule D line 16. */
export const ROW = {
  code: "1.part2.row1_adjustment_code",
  amount: "1.part2.row1_adjustment_amount",
  gain: "1.part2.row1_gain_loss",
  proceeds: "1.part2.row1_proceeds",
} as const;
export const LINE_16 = "1.line.16_combined_gain_loss";
