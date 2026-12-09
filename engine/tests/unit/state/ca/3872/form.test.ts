/*
 * FTB 3872 on a whole return: who files, the answers it waits for, the
 * header, the boxes and the signature area. The synthetic saerin scenario is
 * the base. No other form reads FTB 3872, so its facts change no other line.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DISASTER_RELIEF_KEY,
  RETURN_HEADER_KEYS,
  makeCaDisasterReliefFactKey,
  type CaDisasterReliefFactValue,
  type ForeignAddressFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { getFormSpec } from "../../../../../src/registry.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { SAERIN_DISASTER_RELIEF } from "../../../../scenarios/synthetic/saerin/facts.js";
import { saerinScenario as base } from "../../../../scenarios/synthetic/saerin/index.js";

const FORM = "form-3872";

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3872-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId = FORM) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (id: string, formId = FORM) =>
    form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = FORM) => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { result, form, files, field, value, pending: pendingInputs(result) };
}

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withDecision = (key: string, value: unknown) => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

const withoutRequest = base.facts.filter((fact) => fact.key !== CA_DISASTER_RELIEF_KEY);

const withRequest = (request: Partial<CaDisasterReliefFactValue>): TaxFactRow[] =>
  base.facts.map((fact) =>
    fact.key === CA_DISASTER_RELIEF_KEY ? { ...fact, value: request } : fact,
  );

const withFacts = (rows: TaxFactRow[], key: string, value: unknown): TaxFactRow[] => [
  ...rows.filter((fact) => fact.key !== key),
  { ...rows[0]!, id: `f-${key}`, category: "identity", key, value },
];

const isGap = (result: unknown) =>
  typeof result === "object" &&
  result !== null &&
  (result as { ok: boolean }).ok === false &&
  String((result as { reason: string }).reason).includes("dated when it is signed");

describe("FTB 3872 who files", () => {
  it("a stated request with an additional relief period files, attached to Form 540", () => {
    const run = evaluate(base.facts);
    expect(run.files()).toBe(true);
    expect(run.pending.pendingFacts).not.toContain(CA_DISASTER_RELIEF_KEY);
    expect(run.value("0.signing.taxpayer_phone")).toBeUndefined();
    expect(run.value("0.signing.taxpayer_date_signed")).toBeUndefined();
  });

  it("no request: the form does not file", () => {
    expect(evaluate(withoutRequest).files()).toBe(false);
  });

  it("the explicit decision wins both ways", () => {
    const off = evaluate(base.facts, withDecision("decisions.scope.must_file_3872", false));
    expect(off.files()).toBe(false);
    const on = evaluate(withoutRequest, withDecision("decisions.scope.must_file_3872", true));
    expect(on.files()).toBe(true);
    expect(on.pending.pendingFacts).toContain(CA_DISASTER_RELIEF_KEY);
    expect(on.value("0.part1.1_disaster_name_fema_number")).toBeUndefined();
    expect(on.value("0.header.names_on_return")).toBe("Saerin Halloway & Teodor Halloway");
  });

  it("the state postponement ending last: no additional relief period, no form", () => {
    const run = evaluate(
      withRequest({ ...SAERIN_DISASTER_RELIEF, statePostponementEnds: "2026-10-15" }),
    );
    expect(run.files()).toBe(false);
  });

  it("a disaster before June 27, 2024: no form", () => {
    const run = evaluate(withRequest({ ...SAERIN_DISASTER_RELIEF, dateBegan: "2024-03-01" }));
    expect(run.files()).toBe(false);
  });

  it("two disasters: one copy for each request that files; copy 0 is the first", () => {
    const secondKey = makeCaDisasterReliefFactKey("winter-storm");
    const second: CaDisasterReliefFactValue = {
      ...SAERIN_DISASTER_RELIEF,
      disasterName: "Sierra Winter Storms 2026",
      femaNumber: undefined,
      dateBegan: "2026-02-03",
      documentation: ["insurance_claim"],
    };
    const noPeriod = makeCaDisasterReliefFactKey("flood");
    const facts = [
      ...withFacts(base.facts, secondKey, second),
      {
        ...base.facts[0]!,
        id: "f-flood",
        key: noPeriod,
        value: { ...second, federalPostponementEnds: null },
      },
    ];
    const run = evaluate(facts);
    expect(run.value("0.part1.1_disaster_name_fema_number")).toBe(
      "Ridgeview Complex Fire 2026, FEMA-4921-DR",
    );
    const spec = getFormSpec(FORM);
    const info = run.result.filingInfo;
    // The flood has no federal postponement, so no relief period and no copy.
    expect(spec.copies?.count(info)).toBe(2);
    const copy = spec.copies?.select(info, 1)?.disasterReliefRequest;
    expect(copy?.disaster).toBe("Sierra Winter Storms 2026");
    expect(copy?.dateBegan).toBe("02/03/2026");
    expect([...(copy?.documentation ?? [])]).toEqual(["insurance_claim"]);
    expect(run.pending.pendingFacts).not.toContain(secondKey);
  });

  it("a second request that waits is asked for by its own key", () => {
    const secondKey = makeCaDisasterReliefFactKey("winter-storm");
    const { location: _unused, ...second } = SAERIN_DISASTER_RELIEF;
    const run = evaluate(withFacts(base.facts, secondKey, second));
    expect(run.pending.pendingFacts).toContain(secondKey);
    expect(run.pending.pendingFacts).not.toContain(CA_DISASTER_RELIEF_KEY);
  });

  it("an answer missing inside the request: the form asks for the request again", () => {
    const { explanation: _unused, ...rest } = SAERIN_DISASTER_RELIEF;
    const run = evaluate(withRequest({ ...rest, documentation: ["other"] }));
    expect(run.files()).toBe(true);
    expect(run.pending.pendingFacts).toContain(CA_DISASTER_RELIEF_KEY);
    expect(run.value("0.part2.1g_other_documentation")).toBe(true);
    expect(run.value("0.part2.2_relief_entitlement_explanation")).toBeUndefined();
  });
});

describe("FTB 3872 lines", () => {
  it("box g stays unchecked when boxes a to f are stated with it (g-other::b01)", () => {
    const run = evaluate(withRequest(SAERIN_DISASTER_RELIEF));
    expect(run.value("0.part2.1f_law_enforcement_report")).toBe(true);
    expect(run.value("0.part2.1g_other_documentation")).toBe(false);
    expect(run.pending.pendingFacts).not.toContain(CA_DISASTER_RELIEF_KEY);
  });

  it("a kind not stated leaves its box unchecked", () => {
    const run = evaluate(
      withRequest({ ...SAERIN_DISASTER_RELIEF, documentation: ["records_in_disaster_area"] }),
    );
    expect(run.value("0.part2.1d_records_in_disaster_area")).toBe(true);
    expect(run.value("0.part2.1a_fema_approval_letter")).toBe(false);
    expect(run.value("0.part2.1g_other_documentation")).toBe(false);
    // The explanation still prints when stated without box g.
    expect(run.value("0.part2.2_relief_entitlement_explanation")).toBe(
      SAERIN_DISASTER_RELIEF.explanation,
    );
  });

  it("a single filer: no spouse SSN", () => {
    const decisions = withDecision("decisions.scope.filing_status", "single");
    const run = evaluate(base.facts, decisions);
    expect(run.value("0.header.names_on_return")).toBe("Saerin Halloway");
    expect(run.value("0.header.spouse_ssn")).toBeUndefined();
  });

  it("filed separately (no California return): Part III is completed", () => {
    const facts = withRequest({ ...SAERIN_DISASTER_RELIEF, spousePhone: "530-555-0188" });
    const run = evaluate(facts, withDecision("decisions.scope.must_file_ca_540", false));
    expect(run.files()).toBe(true);
    expect(run.value("0.signing.taxpayer_phone")).toBe("5305550187");
    expect(run.value("0.signing.spouse_phone")).toBe("5305550188");
    expect(isGap(run.field("0.signing.taxpayer_date_signed"))).toBe(true);
    expect(isGap(run.field("0.signing.spouse_date_signed"))).toBe(true);
    expect(run.value("0.signing.representative_title")).toBeUndefined();
    expect(run.value("0.signing.firm_name")).toBeUndefined();
  });

  it("filed separately by a single filer: no spouse lines", () => {
    const decisions = withDecision("decisions.scope.must_file_ca_540", false).filter(
      (each) => each.decisionKey !== "decisions.scope.filing_status",
    );
    const run = evaluate(base.facts, [
      ...decisions,
      decision("decisions.scope.filing_status", "single"),
    ]);
    expect(isGap(run.field("0.signing.taxpayer_date_signed"))).toBe(true);
    expect(run.value("0.signing.spouse_date_signed")).toBeUndefined();
    expect(run.value("0.signing.spouse_phone")).toBeUndefined();
  });

  it("attached to Form 540 2EZ: Part III stays blank instead of being treated as filed separately (3872-F1)", () => {
    const facts = withRequest({ ...SAERIN_DISASTER_RELIEF, spousePhone: "530-555-0188" });
    const decisions = [
      ...base.decisions.filter(
        (each) =>
          each.decisionKey !== "decisions.scope.must_file_ca_540" &&
          each.decisionKey !== "decisions.scope.must_file_540nr" &&
          each.decisionKey !== "decisions.scope.must_file_540_2ez",
      ),
      decision("decisions.scope.must_file_540_2ez", true),
    ];
    const run = evaluate(facts, decisions);
    expect(run.files()).toBe(true);
    expect(run.files("form-540-2ez")).toBe(true);
    expect(run.value("0.signing.taxpayer_phone")).toBeUndefined();
    expect(run.value("0.signing.spouse_phone")).toBeUndefined();
    expect(run.value("0.signing.taxpayer_date_signed")).toBeUndefined();
    expect(run.value("0.signing.spouse_date_signed")).toBeUndefined();
    expect(isGap(run.field("0.signing.taxpayer_date_signed"))).toBe(false);
    expect(isGap(run.field("0.signing.spouse_date_signed"))).toBe(false);
  });

  it("prints additional address info, PMB, and foreign mailing address when stated (3872-F2)", () => {
    const foreign: ForeignAddressFactValue = {
      country: "Canada",
      provinceStateCounty: "British Columbia",
      postalCode: "V6B 1A1",
    };
    let facts = withFacts(
      base.facts,
      RETURN_HEADER_KEYS.additionalAddressInformation,
      "c/o North Valley CPA",
    );
    facts = withFacts(facts, RETURN_HEADER_KEYS.privateMailbox, "PMB 412");
    facts = withFacts(facts, RETURN_HEADER_KEYS.foreignAddress, foreign);
    // Test both attached to Form 540 and filed separately (no California return).
    for (const decisions of [
      base.decisions,
      withDecision("decisions.scope.must_file_ca_540", false),
    ]) {
      const run = evaluate(facts, decisions);
      expect(run.value("0.header.additional_information")).toBe("c/o North Valley CPA");
      expect(run.value("0.header.private_mailbox")).toBe("PMB 412");
      expect(run.value("0.header.foreign_country_name")).toBe("Canada");
      expect(run.value("0.header.foreign_province_state_county")).toBe("British Columbia");
      expect(run.value("0.header.foreign_postal_code")).toBe("V6B 1A1");
    }
  });

  it("the street address joins the apartment, and the entity numbers stay blank", () => {
    const run = evaluate(withFacts(base.facts, "identity.address.apt", ""));
    expect(run.value("0.header.street_address")).toBe("2245 Larkspur Ave");
    expect(evaluate(base.facts).value("0.header.fein")).toBeUndefined();
    expect(evaluate(base.facts).value("0.header.ca_corporation_number")).toBeUndefined();
  });
});

describe("FTB 3872 changes no other form", () => {
  it("Form 1040, Schedule CA and Form 540 are the same with and without the request", () => {
    const withIt = evaluate(base.facts);
    const without = evaluate(withoutRequest);
    for (const formId of ["form-1040", "schedule-ca", "form-540"]) {
      const values = (run: typeof withIt) =>
        (run.form(formId)?.fields ?? []).map((each) => [each.fieldId, JSON.stringify(each.result)]);
      expect(values(withIt)).toEqual(values(without));
    }
  });
});
