/*
 * Form 7211 and Form 7220: a facility that claims the alternative amount by
 * box 7c alone waits for a Form 7220 that covers it (federal/7211/form7220.ts).
 * The synthetic tad scenario (one facility) is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeCleanElectricityFacilityFactKey,
  makePwaFacilityFactKey,
  type CleanElectricityFacilityFactValue,
  type PwaFacilityFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { claimsPwaIncrease } from "../../../../src/federal/7211/form7220.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { CAPROCK_SOLAR } from "../../../scenarios/synthetic/tad/facts.js";
import { tadScenario as tad } from "../../../scenarios/synthetic/tad/index.js";

const FACILITY_KEY = makeCleanElectricityFacilityFactKey("caprock-solar");
const PWA_KEY = makePwaFacilityFactKey("caprock-solar");
const LINE_11 = "1.part2.11_add_lines_9_10";
/* tad's line 11 at the alternative amount (form.test.ts). */
const ALTERNATIVE_LINE_11 = 40_462;

/* Box 7c alone: 1 MW or more, construction from January 29, 2023. */
const BY_7C: Partial<CleanElectricityFacilityFactValue> = {
  netOutputUnder1Mw: false,
  prevailingWageAndApprenticeship: true,
};

const base = tad.facts[0]!;
const withFacility = (value: Partial<CleanElectricityFacilityFactValue>) =>
  tad.facts.map((fact) =>
    fact.key === FACILITY_KEY ? { ...fact, value: { ...CAPROCK_SOLAR, ...value } } : fact,
  );

const pwaFact = (value: Partial<PwaFacilityFactValue> = {}): TaxFactRow => ({
  ...base,
  id: "f-pwa",
  category: "other",
  key: PWA_KEY,
  value: {
    claimedOn: "7211",
    description: CAPROCK_SOLAR.description,
    address: CAPROCK_SOLAR.address,
    constructionBegan: CAPROCK_SOLAR.constructionBegan,
    placedInService: CAPROCK_SOLAR.placedInService,
    projectLaborAgreement: false,
    alterationsOrRepairs: false,
    ...value,
  } satisfies Partial<PwaFacilityFactValue>,
});

const declined: AIDecisionRow = decisionRow({
  userId: tad.userId,
  taxYear: tad.taxYear,
  key: "decisions.scope.must_file_7220",
  decision: false,
  rationale: "test",
});

function run(facts: TaxFactRow[], decisions: AIDecisionRow[] = tad.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-7211-7220-test", taxYear: 2025 },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-7211");
  const line11 = form?.fields.find((each) => each.fieldId === `form-7211.${LINE_11}`)?.result;
  return { line11, missing: form?.missingInputs ?? [] };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const valueOf = (result: unknown) => {
  const found = result as { ok?: boolean; value?: unknown } | undefined;
  return found?.ok ? found.value : undefined;
};

describe("Form 7211 and Form 7220", () => {
  it("box 7c alone with no Form 7220: the facility waits and names the Form 7220 fact", () => {
    const { line11, missing } = run(withFacility(BY_7C));
    expect(missing).toContain(PWA_KEY);
    expect(missing).not.toContain(FACILITY_KEY);
    expect(valueOf(line11)).toBeUndefined();
    expect(isGap(line11)).toBe(false);
  });

  it("with a Form 7220 that checks line 6 Form 7211: the alternative amount", () => {
    const { line11, missing } = run([...withFacility(BY_7C), pwaFact()]);
    expect(missing).not.toContain(PWA_KEY);
    expect(valueOf(line11)).toBe(ALTERNATIVE_LINE_11);
  });

  it("a Form 7220 that names the facility by creditFactKey covers it under another key", () => {
    const named = { ...pwaFact({ creditFactKey: FACILITY_KEY }), key: "pwa.facility.other" };
    expect(valueOf(run([...withFacility(BY_7C), named]).line11)).toBe(ALTERNATIVE_LINE_11);
  });

  it("the return files no Form 7220 by decision: line 11 is a gap", () => {
    const { line11 } = run([...withFacility(BY_7C), pwaFact()], [...tad.decisions, declined]);
    expect(isGap(line11)).toBe(true);
  });

  it("a Form 7220 that checks another form on line 6: line 11 is a gap", () => {
    expect(isGap(run([...withFacility(BY_7C), pwaFact({ claimedOn: "8835" })]).line11)).toBe(true);
  });

  it("the One Megawatt exception (box 7a): no Form 7220 needed", () => {
    const { line11, missing } = run(withFacility({ ...BY_7C, netOutputUnder1Mw: true }));
    expect(missing).not.toContain(PWA_KEY);
    expect(valueOf(line11)).toBe(ALTERNATIVE_LINE_11);
  });

  it("the beginning of construction exception (box 7b): no Form 7220 needed", () => {
    const { line11, missing } = run(withFacility({ ...BY_7C, constructionBegan: "2023-01-28" }));
    expect(missing).not.toContain(PWA_KEY);
    expect(valueOf(line11)).toBe(ALTERNATIVE_LINE_11);
  });

  it("construction on January 29, 2023 is not excepted", () => {
    const fact = { key: FACILITY_KEY, value: { ...CAPROCK_SOLAR, ...BY_7C } };
    expect(
      claimsPwaIncrease({ ...fact, value: { ...fact.value, constructionBegan: "2023-01-29" } }),
    ).toBe(true);
    expect(
      claimsPwaIncrease({ ...fact, value: { ...fact.value, constructionBegan: "2023-01-28" } }),
    ).toBe(false);
  });

  it("a No on 7c is unchanged: the base amount, no Form 7220", () => {
    const { line11, missing } = run(
      withFacility({ netOutputUnder1Mw: false, prevailingWageAndApprenticeship: false }),
    );
    expect(missing).not.toContain(PWA_KEY);
    expect(valueOf(line11)).toBeLessThan(ALTERNATIVE_LINE_11);
  });

  it("a gap of the facility comes first: no wait for Form 7220", () => {
    const { line11, missing } = run(withFacility({ ...BY_7C, otherCreditClaimed: true }));
    expect(missing).not.toContain(PWA_KEY);
    expect(isGap(line11)).toBe(true);
  });
});
