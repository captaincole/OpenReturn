/*
 * Law-audit findings of Form 982 (docs/law-audit/fixes/982.md): exempt
 * property in a title 11 case (F1), and the line 10a limit on the basis held
 * immediately after the discharge (F2). The synthetic berowyn scenario is the
 * base: an insolvent car loan of $2,900 excluded, line 10a $2,900.
 */

import { describe, expect, it } from "vitest";
import { DEBT_RELIEF_KEYS, type CanceledDebtFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { berowynScenario as base } from "../../../scenarios/synthetic/berowyn/index.js";

const LINE_10A = "0.line.10a_property_basis";

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-982-law-audit", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const pending = pendingInputs(result);
  return { value, pending: [...pending.pendingDecisions, ...pending.pendingFacts] };
}

const attributesFact = base.facts.find((fact) => fact.key === DEBT_RELIEF_KEYS.taxAttributes)!;
const withAttributes = (facts: TaxFactRow[], extra: object) =>
  facts.map((fact) =>
    fact.key === DEBT_RELIEF_KEYS.taxAttributes
      ? { ...fact, value: { ...(attributesFact.value as object), ...extra } }
      : fact,
  );

/* The car loan discharged in a Chapter 7 case instead of by insolvency. */
const inTitle11 = base.facts.map((fact) => {
  const value = fact.value as CanceledDebtFactValue;
  return fact.key.startsWith("canceled_debt.") && value.insolventBefore
    ? { ...fact, value: { ...value, title11Case: true, insolventBefore: false } }
    : fact;
});

describe("982-F1: no basis reduction for exempt property in a title 11 case", () => {
  it("the title 11 case asks for the exempt property's basis", () => {
    expect(evaluate(inTitle11).pending).toContain(DEBT_RELIEF_KEYS.taxAttributes);
  });

  it("all property exempt: line 10a is blank, not $3,800 (the whole debt in a title 11 case)", () => {
    const run = evaluate(withAttributes(inTitle11, { exemptPropertyBasis: 528000 }));
    expect(run.value("form-982", LINE_10A)).toBeUndefined();
  });

  it("no property exempt: line 10a is $3,800", () => {
    const run = evaluate(withAttributes(inTitle11, { exemptPropertyBasis: 0 }));
    expect(run.value("form-982", LINE_10A)).toBe(3800);
  });
});

describe("982-F2: the line 10a limit uses the basis held immediately after the discharge", () => {
  it("$508,000 of basis after the discharge: the limit is $2,400, not $22,400", () => {
    const run = evaluate(withAttributes(base.facts, { propertyBasisAfterDischarge: 508000 }));
    expect(run.value("form-982", LINE_10A)).toBe(2400);
  });
});
