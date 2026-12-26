import { evaluateScenario } from "@openreturn/engine";
import {
  DEPENDENT_CARE_KEYS,
  makeDependentCareQualifyingPersonFactKey,
  type DependentCareQualifyingPersonFactValue,
} from "@openreturn/engine/facts";
import { loadScenario } from "@openreturn/engine/scenarios";
import { describe, expect, it } from "vitest";
import { buildCaseStateForScenario } from "../../src/mastra/tools/core/caseState";

const alexScenario = await loadScenario("alex");

const { facts: alexFacts, decisions: alexDecisions } = alexScenario;

/* generate-tax-documents renders only when nothing is pending, so these lists gate the hand-off. */
function caseStateFor(
  decisions = alexDecisions,
  facts = alexFacts,
  assumptions: typeof alexFacts = [],
) {
  const scenario = evaluateScenario({
    filing: { id: "alex", taxYear: 2025 },
    facts,
    assumptions,
    decisions,
    authEmail: "alex@example.com",
  });
  return buildCaseStateForScenario(scenario);
}

/* Alex's use tax as an assumption instead of a fact. */
const USE_TAX = "use_tax.owed_amount";
const useTax = alexFacts.find((fact) => fact.key === USE_TAX)!;
const withAssumedUseTax = () =>
  caseStateFor(
    alexDecisions,
    alexFacts.filter((fact) => fact.key !== USE_TAX),
    [{ ...useTax, id: "assumed-use-tax", sourceNote: "About nothing, verbal." }],
  );

const withoutFilingStatus = alexDecisions.filter(
  (decision) => decision.decisionKey !== "decisions.scope.filing_status",
);

describe("case-state pending lists", () => {
  it("are empty for a complete Alex return", () => {
    const { pendingDecisions, pendingFacts, pendingAssumptions, readyToFile } = caseStateFor();
    expect({ pendingDecisions, pendingFacts, pendingAssumptions }).toEqual({
      pendingDecisions: [],
      pendingFacts: [],
      pendingAssumptions: [],
    });
    expect(readyToFile).toBe(true);
  });

  it("list an assumption in use: the return is not ready to file", () => {
    const state = withAssumedUseTax();
    expect(state.pendingFacts).toEqual([]);
    expect(state.pendingAssumptions).toEqual([USE_TAX]);
    expect(state.assumptionsInUse).toEqual([
      { key: USE_TAX, value: useTax.value, sourceNote: "About nothing, verbal." },
    ]);
    expect(state.readyToFile).toBe(false);
  });

  it("withholds the balance until a conflicting care cost is corrected under the same key", async () => {
    const { facts, decisions } = await loadScenario("ottilie");
    const wholeCost = facts.find((fact) => fact.key === DEPENDENT_CARE_KEYS.expensesIncurred)!;
    // Two rounded payments can explain a dollar of difference, but not two.
    const rounded = { ...wholeCost, id: "rounded", value: 9499 };
    expect(caseStateFor(decisions, [rounded, ...facts]).readyToFile).toBe(true);
    const short = { ...wholeCost, id: "short", value: 9498 };
    const pending = caseStateFor(decisions, [short, ...facts]);
    expect(pending.pendingFacts).toEqual([
      wholeCost.key,
      makeDependentCareQualifyingPersonFactKey("ines-varela"),
      makeDependentCareQualifyingPersonFactKey("mateo-quintana"),
    ]);
    expect(pending.readyToFile).toBe(false);
    expect(pending.money).toBeNull();
    const corrected = caseStateFor(decisions, [{ ...wholeCost, id: "corrected" }, short, ...facts]);
    expect(corrected.pendingFacts).toEqual([]);
    expect(corrected.readyToFile).toBe(true);
    expect(corrected.money).not.toBeNull();
  });

  it("waits for each missing care cost once and accepts a stated zero", async () => {
    const { facts, decisions } = await loadScenario("ottilie");
    const ines = makeDependentCareQualifyingPersonFactKey("ines-varela");
    const mateo = makeDependentCareQualifyingPersonFactKey("mateo-quintana");
    const rows = facts.filter(({ key }) => key === ines || key === mateo);
    const costs = (expensesPaid?: number) =>
      rows.map((row) => ({
        ...row,
        value: { ...(row.value as DependentCareQualifyingPersonFactValue), expensesPaid },
      }));
    const pending = caseStateFor(decisions, [...costs(), ...facts]);
    expect(pending.pendingFacts).toEqual([ines, mateo]);
    expect(pending.readyToFile).toBe(false);
    expect(pending.money).toBeNull();
    const answered = caseStateFor(decisions, [...costs(0), ...facts]);
    expect(answered.pendingFacts).toEqual([]);
    expect(answered.readyToFile).toBe(true);
  });

  it("name the filing status when it is missing", () => {
    expect(caseStateFor(withoutFilingStatus).pendingDecisions).toEqual([
      "decisions.scope.filing_status",
    ]);
  });
});

describe("case-state money", () => {
  it("holds the return's values when nothing is pending", () => {
    expect(caseStateFor().money).toMatchObject({
      totalWages: 79000,
      federalAgi: 79000,
      federalRefund: 585,
      federalOwed: null,
    });
  });

  it("still holds the values while an assumption is in use", () => {
    expect(withAssumedUseTax().money).toMatchObject({ federalRefund: 585 });
  });

  it("is null while the filing status is pending", () => {
    expect(caseStateFor(withoutFilingStatus).money).toBeNull();
  });
});
