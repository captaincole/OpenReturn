/*
 * resolveFilingInfo merges every resolver's slots, and a later resolver's slot
 * replaces an earlier one's. Two forms that pick one slot name for different
 * things compile when the types fit, and only scenario values show the harm.
 * This test runs every resolver over the facts and decisions of every
 * scenario, with no form evaluation, and fails when a slot comes from two
 * resolvers that SHARED_SLOTS does not list. A resolver counts for a slot
 * when its result has the key, even with the value undefined: the merge
 * copies an undefined value over an earlier one too.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { RESOLVERS, SHARED_SLOTS } from "../../src/filingInfo.js";
import { makeResolverInputs } from "../../src/resolverInputs.js";
import { loadScenarios, type Scenario } from "../scenarios/index.js";

/* Merged by key on purpose: each form adds its own entry. */
const MERGED_BY_KEY = new Set(["mustFile", "missingInputs"]);

function inputsOf(scenario: Scenario) {
  return makeResolverInputs({
    facts: scenario.facts.map((fact) => ({
      key: fact.key,
      value: fact.value,
      category: fact.category,
    })),
    decisions: scenario.decisions.map((decision) => ({
      decisionKey: decision.decisionKey,
      decision: decision.decision,
    })),
  });
}

/* For each slot, the names of the resolvers whose result has it, over every scenario. */
function slotSources(scenarios: ReadonlyArray<Scenario>): Map<string, Set<string>> {
  const sources = new Map<string, Set<string>>();
  for (const scenario of scenarios) {
    const inputs = inputsOf(scenario);
    for (const resolver of RESOLVERS) {
      const slots = Object.keys(resolver.resolve(inputs)).filter((key) => !MERGED_BY_KEY.has(key));
      for (const slot of slots) {
        sources.set(slot, (sources.get(slot) ?? new Set()).add(resolver.name));
      }
    }
  }
  return sources;
}

const listedPair = (slot: string): string[] =>
  SHARED_SLOTS.filter((shared) => shared.slot === slot).flatMap((shared) => [
    shared.earlier,
    shared.later,
  ]);

const samePair = (names: ReadonlyArray<string>, pair: ReadonlyArray<string>): boolean =>
  names.length === pair.length && names.every((name) => pair.includes(name));

describe("filing info slots", () => {
  let sources = new Map<string, Set<string>>();

  beforeAll(async () => {
    sources = slotSources(await loadScenarios());
  }, 120_000);

  it("gives every slot one resolver, except the slots SHARED_SLOTS lists", () => {
    const clashes = [...sources.entries()]
      .map(([slot, names]) => ({ slot, names: [...names] }))
      .filter(({ slot, names }) => names.length > 1 && !samePair(names, listedPair(slot)))
      .map(
        ({ slot, names }) =>
          `slot "${slot}" comes from ${names.join(" and ")}: rename the newer form's slot, ` +
          `or list it in SHARED_SLOTS (engine/src/filingInfo.ts) when both always agree`,
      );
    expect(clashes).toEqual([]);
  });

  it("lists in SHARED_SLOTS only slots that both forms still return", () => {
    const stale = SHARED_SLOTS.filter(
      (shared) => !samePair([...(sources.get(shared.slot) ?? [])], listedPair(shared.slot)),
    ).map((shared) => `${shared.slot} (${shared.earlier}, ${shared.later})`);
    expect(stale).toEqual([]);
  });

  it("runs the later form of each shared slot after the earlier one", () => {
    const names = RESOLVERS.map((resolver) => resolver.name);
    const outOfOrder = SHARED_SLOTS.filter(
      (shared) => names.indexOf(shared.later) < names.indexOf(shared.earlier),
    ).map((shared) => shared.slot);
    expect(outOfOrder).toEqual([]);
  });
});
