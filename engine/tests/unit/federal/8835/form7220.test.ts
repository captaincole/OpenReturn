/*
 * Form 8835 and Form 7220: a facility that claims the increased credit by box
 * 8c alone waits for a Form 7220 that covers it (federal/8835/form7220.ts).
 * The synthetic wit scenario is the base, with one facility in its place.
 */

import { describe, expect, it } from "vitest";
import {
  makePwaFacilityFactKey,
  makeRenewableElectricityFacilityFactKey,
  type PwaFacilityFactValue,
  type RenewableElectricityFacilityFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { claimsPwaIncrease } from "../../../../src/federal/8835/form7220.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { CAPROCK } from "../../../scenarios/synthetic/wit/facts.js";
import { witScenario as wit } from "../../../scenarios/synthetic/wit/index.js";

const FACILITY_KEY = makeRenewableElectricityFacilityFactKey("caprock-ridge");
const PWA_KEY = makePwaFacilityFactKey("caprock-ridge");
const LINE_8 = "1.part2.8_line6_less_line7g";
const LINE_9 = "1.part2.9_increased_credit_amount";
const LINE_12 = "1.part2.12_add_lines_9_10_11";
const LINE_15 = "2.part2.15_add_lines_13_14";

/*
 * Box 8c alone: 1 MW or more, construction from January 29, 2023, placed in
 * service in 2024 (an earlier year: decision 8835-1). No bond, no bonus.
 */
const BY_8C: RenewableElectricityFacilityFactValue = {
  ...CAPROCK,
  constructionBegan: "2023-06-05",
  placedInService: "2024-05-01",
  netOutputUnder1Mw: false,
  meetsPrevailingWageAndApprenticeship: true,
  domesticContent: false,
  energyCommunity: "no",
  capacity: { windAcKw: 1500 },
  taxExemptBondFinancing: undefined,
};

const isFacility = (fact: TaxFactRow) => fact.key.startsWith("renewable_electricity.");
const base = wit.facts[0]!;
const row = (key: string, value: unknown): TaxFactRow => ({
  ...base,
  id: `f-${key}`,
  category: "other",
  key,
  value,
});
const only = (value: Partial<RenewableElectricityFacilityFactValue>) => [
  ...wit.facts.filter((fact) => !isFacility(fact)),
  row(FACILITY_KEY, { ...BY_8C, ...value }),
];

const pwaFact = (value: Partial<PwaFacilityFactValue> = {}): TaxFactRow =>
  row(PWA_KEY, {
    claimedOn: "8835",
    description: BY_8C.description,
    address: BY_8C.address,
    constructionBegan: BY_8C.constructionBegan,
    placedInService: BY_8C.placedInService,
    projectLaborAgreement: false,
    alterationsOrRepairs: false,
    ...value,
  } satisfies Partial<PwaFacilityFactValue>);

const declined: AIDecisionRow = decisionRow({
  userId: wit.userId,
  taxYear: 2025,
  key: "decisions.scope.must_file_7220",
  decision: false,
  rationale: "test",
});

function run(facts: TaxFactRow[], decisions: AIDecisionRow[] = wit.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8835-7220-test", taxYear: 2025 },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-8835");
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `form-8835.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id) as { ok?: boolean; value?: unknown } | undefined;
    return found?.ok ? found.value : undefined;
  };
  return { field, value, missing: form?.missingInputs ?? [] };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

describe("Form 8835 and Form 7220", () => {
  it("box 8c alone with no Form 7220: the facility waits and names the Form 7220 fact", () => {
    const { value, missing } = run(only({}));
    expect(missing).toContain(PWA_KEY);
    expect(missing).not.toContain(FACILITY_KEY);
    expect(value(LINE_15)).toBeUndefined();
  });

  it("with a Form 7220 that checks line 6 Form 8835: line 9 is five times line 8", () => {
    const { value, missing } = run([...only({}), pwaFact()]);
    expect(missing).not.toContain(PWA_KEY);
    const line8 = value(LINE_8) as number;
    expect(line8).toBeGreaterThan(0);
    expect(value(LINE_9)).toBe(line8 * 5);
    expect(value(LINE_15)).toBe(line8 * 5);
  });

  it("the return files no Form 7220 by decision: lines 9 to 15 are gaps, line 8 stays", () => {
    const { field, value } = run([...only({}), pwaFact()], [...wit.decisions, declined]);
    expect(value(LINE_8)).toBeGreaterThan(0);
    expect(isGap(field(LINE_9))).toBe(true);
    expect(isGap(field(LINE_12))).toBe(true);
    expect(isGap(field(LINE_15))).toBe(true);
  });

  it("a Form 7220 that checks another form on line 6: line 15 is a gap", () => {
    const { field, value } = run([...only({}), pwaFact({ claimedOn: "7211" })]);
    expect(value(LINE_8)).toBeGreaterThan(0);
    expect(isGap(field(LINE_9))).toBe(true);
    expect(isGap(field(LINE_15))).toBe(true);
  });

  it("the One Megawatt exception (box 8a): no Form 7220 needed", () => {
    const { value, missing } = run(only({ netOutputUnder1Mw: true }));
    expect(missing).not.toContain(PWA_KEY);
    expect(value(LINE_9)).toBe((value(LINE_8) as number) * 5);
  });

  it("the beginning of construction exception (box 8b): no Form 7220 needed", () => {
    const { value, missing } = run(only({ constructionBegan: "2023-01-28" }));
    expect(missing).not.toContain(PWA_KEY);
    expect(value(LINE_9)).toBe((value(LINE_8) as number) * 5);
  });

  it("construction on January 29, 2023 is not excepted; a facility placed in service before 2022 never claims", () => {
    expect(claimsPwaIncrease({ ...BY_8C, constructionBegan: "2023-01-29" })).toBe(true);
    expect(claimsPwaIncrease({ ...BY_8C, constructionBegan: "2023-01-28" })).toBe(false);
    expect(claimsPwaIncrease({ ...BY_8C, placedInService: "2021-12-31" })).toBe(false);
  });

  it("a No on 8c is unchanged: line 9 is line 8, no Form 7220", () => {
    const { value, missing } = run(only({ meetsPrevailingWageAndApprenticeship: false }));
    expect(missing).not.toContain(PWA_KEY);
    expect(value(LINE_9)).toBe(value(LINE_8));
  });

  it("a gap of the facility comes first: no wait for Form 7220", () => {
    const { field, missing } = run(only({ usesSection48Biogas: true }));
    expect(missing).not.toContain(PWA_KEY);
    expect(isGap(field(LINE_15))).toBe(true);
  });
});
