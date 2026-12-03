/*
 * Law audit 1040-F20: a separate return with Form 8958 reports the filer's
 * share, column B (irs-pub-555-2025::sec::separate-return-preparation::b01;
 * cfr-26-2025::sec::s1.66-1::a). The synthetic careane scenario is the base:
 * Texas, married filing separately, her W-2 $72,000 with $19,000 withheld.
 */

import { describe, expect, it } from "vitest";
import {
  makeCommunityPropertyItemFactKey,
  type CommunityPropertyItemFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { careaneScenario as base } from "../../../scenarios/synthetic/careane/index.js";

const itemKey = makeCommunityPropertyItemFactKey;

/* The base facts with each item replaced (undefined drops it). */
function factsWith(changes: Record<string, CommunityPropertyItemFactValue | undefined>) {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-1040-community-property", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-1040")?.fields.find((each) => each.fieldId === `form-1040.${id}`)
      ?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value };
}

const davramWages = (amount: number, federalWithholding: number) => ({
  line: "wages" as const,
  description: "Franklin Freight Lines (Davram)",
  amount,
  basis: "community" as const,
  owner: "spouse" as const,
  federalWithholding,
});

describe("1040-F20: Form 1040 reads Form 8958", () => {
  it("balanced items: lines 1a, 2b and 25a are the documents' amounts", () => {
    const run = evaluate(base.facts);
    expect([run.value("line.1a"), run.value("line.2b"), run.value("line.25a")]).toEqual([
      72000, 1200, 19000,
    ]);
  });

  it("line 1a and line 25a take column B: $72,000 of her wages and $40,000 of his", () => {
    const run = evaluate(
      factsWith({
        [itemKey("davram-freight-wages")]: davramWages(40000, 8000),
        [itemKey("davram-hardware-wages")]: undefined,
      }),
    );
    // Half of $72,000 plus half of $40,000; half of $19,000 plus half of $8,000.
    expect(run.value("line.1a")).toBe(56000);
    expect(run.value("line.25a")).toBe(13500);
  });

  it("a split the schedules do not carry makes line 2b a named gap", () => {
    const run = evaluate(
      factsWith({
        [itemKey("davram-savings")]: {
          line: "interest",
          description: "Paso del Norte Bank (Davram)",
          amount: 2000,
          basis: "community",
          owner: "spouse",
        },
      }),
    );
    expect(run.field("line.2b")).toMatchObject({ unsupported: true });
    expect(String((run.field("line.2b") as { reason?: string }).reason)).toContain("$1,800");
    expect(run.value("line.1a")).toBe(72000);
  });

  it("a community wage item with no owner makes line 1a a named gap", () => {
    const { owner: _owner, ...noOwner } = davramWages(48000, 19000);
    const run = evaluate(factsWith({ [itemKey("davram-freight-wages")]: noOwner }));
    expect(run.field("line.1a")).toMatchObject({ unsupported: true });
  });
});
