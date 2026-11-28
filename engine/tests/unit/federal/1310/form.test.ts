/*
 * Form 1310 on a whole return: who files, the refund gate, each Part I line,
 * the second copy, the waits, and the Form 1040 "Deceased" spaces. The
 * synthetic demira scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  DATE_OF_DEATH_KEYS,
  makeDeceasedRefundClaimFactKey,
  makeW2FactKey,
  type DeceasedRefundClaimFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve1310Info } from "../../../../src/federal/1310/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { demiraScenario as base } from "../../../scenarios/synthetic/demira/index.js";

const FORM = "form-1310";
const TAXPAYER_CLAIM = makeDeceasedRefundClaimFactKey("taxpayer");
const SPOUSE_CLAIM = makeDeceasedRefundClaimFactKey("spouse");
const DEMIRA_W2 = makeW2FactKey("riverpoint-library");
const OREN_W2 = makeW2FactKey("latah-creek-hardware");

const valueOf = (key: string) => base.facts.find((fact) => fact.key === key)!.value as object;
const baseClaim = valueOf(TAXPAYER_CLAIM) as DeceasedRefundClaimFactValue;

/* The base facts with each fact for a key replaced (undefined drops it). */
function factsWith(changes: Record<string, unknown>): TaxFactRow[] {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withStatus = (status: string) =>
  base.decisions.map((each) =>
    each.decisionKey === "decisions.scope.filing_status" ? { ...each, decision: status } : each,
  );

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-1310-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`);
    return found?.result.ok ? found.result.value : undefined;
  };
  const line = (id: string) => value(FORM, id);
  const values = (formId: string) =>
    Object.fromEntries(
      (result.forms.get(formId)?.fields ?? []).map((each) => [
        each.fieldId,
        each.result.ok ? each.result.value : "(blank)",
      ]),
    );
  return { files, line, value, values, missing: form?.missingInputs ?? [] };
}

const partOne = (run: ReturnType<typeof evaluate>) => [
  run.line("0.part1.line_a_surviving_spouse_reissue"),
  run.line("0.part1.line_b_personal_representative"),
  run.line("0.part1.line_c_other_person_for_estate"),
];

/* Only Demira died; Oren files the joint return as her surviving spouse. */
const onlyDemiraDied = (claim: DeceasedRefundClaimFactValue | undefined) =>
  factsWith({
    [DATE_OF_DEATH_KEYS.spouse]: undefined,
    [SPOUSE_CLAIM]: undefined,
    [TAXPAYER_CLAIM]: claim,
  });

describe("Form 1310 who files (irs-1310-form-2025::sec::who-must-file::b01)", () => {
  it("files line C for the daughter, with every answer", () => {
    const run = evaluate(base.facts);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
    expect(partOne(run)).toEqual([false, false, true]);
  });

  it("does not file without a refund on Form 1040 line 35a", () => {
    const facts = factsWith({
      [DEMIRA_W2]: { ...valueOf(DEMIRA_W2), box2: 0 },
      [OREN_W2]: { ...valueOf(OREN_W2), box2: 0 },
    });
    const run = evaluate(facts);
    expect(run.value("form-1040", "line.35a")).toBeUndefined();
    expect(run.files).toBe(false);
  });

  it("line B files with no refund on the original return: the claim is on Form 1040-X (line-b::b01)", () => {
    const representative: DeceasedRefundClaimFactValue = {
      claimantRole: "personal_representative",
      claimOn: "form_1040x",
      claimant: baseClaim.claimant,
    };
    const facts = factsWith({
      [DEMIRA_W2]: { ...valueOf(DEMIRA_W2), box2: 0 },
      [OREN_W2]: { ...valueOf(OREN_W2), box2: 0 },
      [DATE_OF_DEATH_KEYS.spouse]: undefined,
      [SPOUSE_CLAIM]: undefined,
      [TAXPAYER_CLAIM]: representative,
    });
    const run = evaluate(facts);
    expect(run.files).toBe(true);
    expect(partOne(run)).toEqual([false, true, false]);
    expect(run.line("0.part2.1_decedent_left_will_yes")).toBeUndefined();
    expect(run.missing).toEqual([]);
  });

  it("Mr. Green example: a representative on the original return with the certificate files none", () => {
    const representative: DeceasedRefundClaimFactValue = {
      claimantRole: "personal_representative",
      claimant: baseClaim.claimant,
    };
    expect(evaluate(onlyDemiraDied(representative)).files).toBe(false);
  });

  it("a surviving spouse on the joint return files none", () => {
    expect(evaluate(onlyDemiraDied({ claimantRole: "surviving_spouse" })).files).toBe(false);
  });

  it("line A: the surviving spouse's name, SSN and home address come from the return (line-a::b01)", () => {
    const run = evaluate(
      onlyDemiraDied({ claimantRole: "surviving_spouse", jointNameCheckReceived: true }),
    );
    expect(run.files).toBe(true);
    expect(partOne(run)).toEqual([true, false, false]);
    expect(run.line("0.header.decedent_name")).toBe("Demira Talvane");
    expect(run.line("0.header.claimant_name")).toBe("Oren Talvane");
    expect(run.line("0.header.claimant_ssn")).toBe("400001311");
    expect(run.line("0.header.claimant_city_state_zip")).toBe("Spokane, WA 99201");
    expect(run.line("0.part2.3_pay_refund_per_state_law_yes")).toBeUndefined();
    expect(run.line("0.signing.claimant_phone")).toBeUndefined();
    expect(run.missing).toEqual([]);
  });

  it("a claim for the spouse on a return that is not joint is not this return's form", () => {
    const facts = factsWith({
      [TAXPAYER_CLAIM]: undefined,
      [DATE_OF_DEATH_KEYS.taxpayer]: undefined,
    });
    expect(evaluate(facts, withStatus("married_filing_separately")).files).toBe(false);
  });

  it("the explicit decision false keeps it off; true with no claim asks for one", () => {
    const off = [...base.decisions, decision("decisions.scope.must_file_1310", false)];
    expect(evaluate(base.facts, off).files).toBe(false);
    const on = [...base.decisions, decision("decisions.scope.must_file_1310", true)];
    const run = evaluate(factsWith({ [TAXPAYER_CLAIM]: undefined, [SPOUSE_CLAIM]: undefined }), on);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([TAXPAYER_CLAIM]);
    expect(partOne(run)).toEqual([undefined, undefined, undefined]);
  });
});

describe("Form 1310 waits", () => {
  it("a missing Part II answer lists the claim and leaves the pair blank", () => {
    const claim = { ...baseClaim, payOutUnderStateLaw: undefined };
    const run = evaluate(factsWith({ [TAXPAYER_CLAIM]: claim, [SPOUSE_CLAIM]: undefined }));
    expect(run.missing).toEqual([TAXPAYER_CLAIM]);
    expect(run.line("0.part2.3_pay_refund_per_state_law_yes")).toBeUndefined();
    expect(run.line("0.part2.3_pay_refund_per_state_law_no")).toBeUndefined();
  });

  it("line 2a Yes leaves line 2b blank", () => {
    const claim = {
      ...baseClaim,
      courtAppointedRepresentative: true,
      representativeWillBeAppointed: undefined,
    };
    const run = evaluate(factsWith({ [TAXPAYER_CLAIM]: claim, [SPOUSE_CLAIM]: undefined }));
    expect(run.missing).toEqual([]);
    expect(run.line("0.part2.2a_court_appointed_representative_yes")).toBe(true);
    expect(run.line("0.part2.2b_representative_will_be_appointed_yes")).toBeUndefined();
    expect(run.line("0.part2.2b_representative_will_be_appointed_no")).toBeUndefined();
  });

  it("a claimant with no SSN, and a missing date of death, are listed", () => {
    const claim = { ...baseClaim, claimant: { ...baseClaim.claimant!, ssn: "" } };
    const facts = factsWith({
      [TAXPAYER_CLAIM]: claim,
      [SPOUSE_CLAIM]: undefined,
      [DATE_OF_DEATH_KEYS.taxpayer]: undefined,
    });
    const run = evaluate(facts);
    expect(run.missing).toEqual([DATE_OF_DEATH_KEYS.taxpayer, TAXPAYER_CLAIM]);
    expect(run.line("0.header.date_of_death")).toBeUndefined();
  });
});

describe("Form 1310 copies (specific-instructions::b01: one form for each spouse)", () => {
  it("prints Oren's form second, with the same claimant", () => {
    const info = resolve1310Info(
      makeResolverInputs({ facts: base.facts, decisions: base.decisions }),
    );
    const copies = info.form1310Copies ?? [];
    expect(copies.map((copy) => copy.decedent)).toEqual(["taxpayer", "spouse"]);
    expect(copies[1]).toMatchObject({
      line: "C",
      decedentName: "Oren Talvane",
      decedentSsn: "400001311",
      dateOfDeath: { month: 10, day: 3, year: 2025 },
      claimant: { name: "Saria J Pike", phone: "509-555-0131" },
      partTwo: { line1: true, line2a: false, line2b: false, line3: true },
    });
  });
});

describe("Form 1040 Deceased spaces (irs-1040-inst-2025::sec::death-of-a-taxpayer::b01, b02)", () => {
  it("prints the spouse's date only on a joint return", () => {
    const run = evaluate(base.facts, withStatus("married_filing_separately"));
    expect(run.value("form-1040", "header.taxpayer_deceased_checkbox")).toBe(true);
    expect(run.value("form-1040", "header.taxpayer_deceased_month")).toBe("06");
    expect(run.value("form-1040", "header.spouse_deceased_month")).toBeUndefined();
  });

  it("checks the box when only the spouse died", () => {
    const run = evaluate(
      onlyDemiraDied(undefined).map((fact) =>
        fact.key === DATE_OF_DEATH_KEYS.taxpayer
          ? { ...fact, key: DATE_OF_DEATH_KEYS.spouse }
          : fact,
      ),
    );
    expect(run.value("form-1040", "header.taxpayer_deceased_checkbox")).toBe(true);
    expect(run.value("form-1040", "header.taxpayer_deceased_year")).toBeUndefined();
    expect(run.value("form-1040", "header.spouse_deceased_day")).toBe("14");
  });
});

describe("no death facts, nothing changes", () => {
  it("leaves Form 1310 off and every other Form 1040 value as it was", () => {
    const deathKeys = [
      DATE_OF_DEATH_KEYS.taxpayer,
      DATE_OF_DEATH_KEYS.spouse,
      TAXPAYER_CLAIM,
      SPOUSE_CLAIM,
    ];
    const without = evaluate(base.facts.filter((fact) => !deathKeys.includes(fact.key)));
    const withDeaths = evaluate(base.facts);
    expect(without.files).toBe(false);
    const deceased = (id: string) => id.includes("_deceased_");
    const strip = (values: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(values).filter(([id]) => !deceased(id)));
    expect(strip(without.values("form-1040"))).toEqual(strip(withDeaths.values("form-1040")));
    const blankHeader = Object.entries(without.values("form-1040")).filter(([id]) => deceased(id));
    expect(blankHeader.every(([, value]) => value === "(blank)")).toBe(true);
  });
});
