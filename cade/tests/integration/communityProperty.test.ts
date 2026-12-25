import { evaluateScenario } from "@openreturn/engine";
import {
  COMMUNITY_PROPERTY_KEYS,
  COMMUNITY_PROPERTY_PAY_KEYS,
  isW2FactKey,
  makeCommunityPropertyItemFactKey,
  type CommunityPropertyItemFactValue,
  type W2FactValue,
} from "@openreturn/engine/facts";
import { loadScenario } from "@openreturn/engine/scenarios";
import { describe, expect, it } from "vitest";
import { buildCaseStateForScenario } from "../../src/mastra/tools/core/caseState";

/* Texas, filing separately. Only the filer's W-2 is a document on this return. */
const base = await loadScenario("careane");
const pay = COMMUNITY_PROPERTY_PAY_KEYS;
const own: CommunityPropertyItemFactValue = {
  line: "wages",
  description: "Test employer",
  amount: 80000,
  federalWithholding: 8000,
  owner: "taxpayer",
  basis: "community",
};
const spouse: CommunityPropertyItemFactValue = {
  ...own,
  description: "Other employer",
  owner: "spouse",
  amount: 40000,
  federalWithholding: 2000,
};

function state(items: Record<string, CommunityPropertyItemFactValue>) {
  const facts = base.facts
    .filter((fact) => !fact.key.startsWith("community_property.item."))
    .filter(
      (fact) =>
        !["investment_income", "capital_gains", "self_employment", "rental", "retirement"].includes(
          fact.category,
        ),
    )
    .map((fact) => {
      if (!isW2FactKey(fact.key)) return fact;
      const value: W2FactValue = { ...(fact.value as W2FactValue), box1: 80000, box2: 8000 };
      return { ...fact, value };
    });
  const template = facts.find((fact) => fact.key === COMMUNITY_PROPERTY_KEYS.splitsIncome)!;
  for (const [key, value] of Object.entries(items))
    facts.push({ ...template, id: key, key, value });
  return buildCaseStateForScenario(
    evaluateScenario({
      filing: { id: "split-pay", taxYear: 2025 },
      facts,
      decisions: base.decisions,
      authEmail: null,
    }),
  );
}

describe("Cade's case state on a separate return with shared wages", () => {
  it("keeps asking about pay when the spouse supplied only separate interest", () => {
    // A signed agreement covers this account alone (Texas Family Code §§4.103–4.104).
    const interest: CommunityPropertyItemFactValue = {
      line: "interest",
      description: "Separate account",
      owner: "spouse",
      basis: "separate",
      amount: 200,
    };
    const items = { [pay.taxpayer]: own, [makeCommunityPropertyItemFactKey("account")]: interest };
    const pending = state(items);
    expect(pending.pendingFacts).toEqual([pay.spouse]);
    expect(pending.readyToFile).toBe(false);
    expect(pending.money).toBeNull();
    const answered = state({ ...items, [pay.spouse]: spouse });
    expect(answered.readyToFile).toBe(true);
    expect(answered.money).toMatchObject({ totalWages: 60000, federalWithholding: 5000 });
  });

  it("distinguishes missing Box 2 from a stated zero on a spouse's W-2", () => {
    const { federalWithholding: _box2, ...partial } = spouse;
    const items = { [pay.taxpayer]: own, [pay.spouse]: partial };
    expect(state(items).pendingFacts).toEqual([pay.spouse]);
    const zero = state({ ...items, [pay.spouse]: { ...partial, federalWithholding: 0 } });
    expect(zero.money).toMatchObject({ totalWages: 60000, federalWithholding: 4000 });
  });
});
