/*
 * Law audit 1040-F64: "You can't have your refund deposited into more than one
 * account if you file Form 8379, Injured Spouse Allocation"
 * (irs-1040-inst-2025::sec::benefits-of-direct-deposit::b03). The synthetic
 * erian couple files Form 8379 and has a refund.
 */

import { describe, expect, it } from "vitest";
import { makeRefundDepositFactKey } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { erianScenario as base } from "../../../scenarios/synthetic/erian/index.js";

const account = (position: number, routingNumber: string, amount?: number): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-account-${position}`,
  category: "other",
  key: makeRefundDepositFactKey(position),
  value: { routingNumber, accountNumber: `1000${position}`, accountType: "checking", amount },
});

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8888-injured-spouse", taxYear: base.taxYear },
    facts: [...base.facts, ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (id: string) => {
    const found = result.forms
      .get("form-1040")
      ?.fields.find((each) => each.fieldId === `form-1040.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { files, value };
}

describe("1040-F64: Form 8379 stops a split direct deposit", () => {
  it("files no Form 8888 and deposits the refund to account 1 on lines 35b to 35d", () => {
    const run = evaluate([account(1, "250250025", 100), account(2, "021000021")]);
    expect(run.files("form-8379")).toBe(true);
    expect(run.files("form-8888")).toBe(false);
    expect(run.value("line.35a_form_8888_attached")).toBeUndefined();
    expect(run.value("line.35b_routing_number")).toBe("250250025");
    expect(run.value("line.35c_checking")).toBe(true);
  });
});
