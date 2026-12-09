import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  checkSupport,
  maskKey,
  SIMPLE_FACT_KEYS,
} from "../../../../scripts/compareFiled/support.js";
import {
  makeEducationCreditStudentFactKey,
  makeForm1098TFactKey,
} from "../../../../src/facts/index.js";
import { jordanScenario } from "../../../scenarios/jordan/index.js";
import type { Scenario } from "../../../types.js";

/* The shared resolvers and every form's own resolveInfo.ts (Schedule A, FTB 3526, …). */
const RESOLVERS = [
  "src/filingInfoResolvers.ts",
  "src/californiaFilingInfoResolvers.ts",
  "src/resolverInputs.ts",
  ...globSync("src/**/resolveInfo.ts"),
];

const MODELED = new Set(jordanScenario.forms.map((form) => form.formId));

describe("checkSupport", () => {
  it("passes jordan", () => {
    expect(checkSupport(jordanScenario, MODELED)).toEqual([]);
  });

  it("flags unknown facts with a masked key, and out-of-scope answers", () => {
    const scenario: Scenario = {
      ...jordanScenario,
      facts: [
        ...jordanScenario.facts,
        { ...jordanScenario.facts[0], key: "account.some-partnership.k1" },
      ],
      decisions: jordanScenario.decisions.map((decision) =>
        decision.decisionKey === "decisions.scope.ca_residency"
          ? { ...decision, decision: "part_year" }
          : decision,
      ),
    };
    const issues = checkSupport(scenario, MODELED).map((i) => `${i.kind} ${i.subject}`);
    expect(issues).toEqual([
      "unknown_fact account.<name>.k1",
      "out_of_scope decisions.scope.ca_residency",
    ]);
  });

  it("accepts Form 1098-T and Form 8863 student facts without flagging unknown_fact", () => {
    const scenario: Scenario = {
      ...jordanScenario,
      facts: [
        ...jordanScenario.facts,
        {
          ...jordanScenario.facts[0],
          category: "education",
          key: makeForm1098TFactKey("state-university", "alex"),
          value: { institutionName: "State University", box1: 4500 },
        },
        {
          ...jordanScenario.facts[0],
          category: "education",
          key: makeEducationCreditStudentFactKey("alex"),
          value: { credit: "aotc", studentName: "Alex Example", form1098TKeys: [] },
        },
      ],
    };
    expect(checkSupport(scenario, MODELED)).toEqual([]);
  });

  it("masks names in keys", () => {
    expect(maskKey("account.big-broker.trades.bb-d-01")).toBe("account.<name>.trades.<id>");
    expect(maskKey("decisions.trade.bb-d-01.form_8949_box")).toBe(
      "decisions.trade.<id>.form_8949_box",
    );
  });
});

describe("SIMPLE_FACT_KEYS", () => {
  it("lists every single-value fact key the resolvers read", () => {
    const read = RESOLVERS.flatMap((path) =>
      [...readFileSync(path, "utf8").matchAll(/\b(?:num|text)\(inputs, "([a-z0-9_.]+)"/g)].map(
        (match) => match[1],
      ),
    ).filter((key) => !key.startsWith("identity."));
    expect(read.length).toBeGreaterThan(5);
    expect(read.filter((key) => !SIMPLE_FACT_KEYS.has(key))).toEqual([]);
  });
});
