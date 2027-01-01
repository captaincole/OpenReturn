/*
 * An answer typed in the Ledger counts, though its form starts with the category "identity".
 * Each of these made-up returns has answers that the engine reads under one category only.
 */
import { describe, expect, it } from "vitest";
import { evaluateScenario, type EvaluatedScenario } from "../../../../engine/src/index";
import { loadScenario } from "../../../../engine/tests/scenarios/index";
import { categoryFor } from "../../../src/core/factCategory";

const lines = ({ forms }: EvaluatedScenario) =>
  [...forms.values()].flatMap((form) =>
    form.fields.map(({ fieldId, result }) => [fieldId, result.ok ? result.value : null]),
  );

describe("the category of a typed answer", () => {
  it.each([
    ["additional_taxes. and self_employment.", "nesta"],
    ["ca_540.", "jisao"],
    ["ca_540nr. and the basis of a sale", "nildra"],
    ["ca_passive.", "noal"],
    ["ca_rdp.", "reanne"],
    ["international_boycott.", "mellar"],
  ])("comes from the key: %s", async (_, name) => {
    const { taxYear, facts, decisions } = await loadScenario(name);
    const linesWith = (category: (key: string) => string) =>
      lines(
        evaluateScenario({
          filing: { id: name, taxYear },
          facts: facts.map((fact) =>
            typeof fact.value === "object" ? fact : { ...fact, category: category(fact.key) },
          ),
          assumptions: [],
          decisions,
        }),
      );
    const filed = lines(
      evaluateScenario({ filing: { id: name, taxYear }, facts, assumptions: [], decisions }),
    );
    expect(linesWith((key) => categoryFor(key, "identity"))).toEqual(filed);
    expect(linesWith(() => "identity")).not.toEqual(filed);
  });

  it("is the typed one for any other key, and other when none is typed", () => {
    expect(categoryFor("mortgage.interest_form_1098", "mortgage")).toBe("mortgage");
    expect(categoryFor("identity.occupation", "")).toBe("other");
  });
});
