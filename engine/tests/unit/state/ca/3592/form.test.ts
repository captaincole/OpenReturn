/*
 * FTB 3592 on a whole return: who files, what it asks, line 6a with and
 * without Schedule P (540), the gaps, the credit owner line, Schedule CA (540)
 * line 11 column B, and "no facts, nothing changes". The synthetic narg
 * scenario is the base; odrin is the second.
 */

import { describe, expect, it } from "vitest";
import {
  CA_COLLEGE_ACCESS_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  isCaCollegeAccessPassThroughFactKey,
  makeCaCollegeAccessPassThroughFactKey,
  type CaCollegeAccessPassThroughFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { annouraScenario } from "../../../../scenarios/synthetic/annoura/index.js";
import { nargScenario as base } from "../../../../scenarios/synthetic/narg/index.js";
import { odrinScenario } from "../../../../scenarios/synthetic/odrin/index.js";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withDecision = (decisions: AIDecisionRow[], key: string, value: unknown) => [
  ...decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const COLLEGE_KEYS: string[] = Object.values(CA_COLLEGE_ACCESS_KEYS);
const isCollegeKey = (key: string) =>
  COLLEGE_KEYS.includes(key) || isCaCollegeAccessPassThroughFactKey(key);
const withoutCollege = (facts: TaxFactRow[]) => facts.filter((fact) => !isCollegeKey(fact.key));

const certificate = (value: unknown) =>
  row("state_local_tax", CA_COLLEGE_ACCESS_KEYS.certificate, value);
const carryover = (value: number) => row("other", CA_COLLEGE_ACCESS_KEYS.carryover, value);
const deducted = (value: number) =>
  row("charitable", CA_COLLEGE_ACCESS_KEYS.federalCashGiftDeducted, value);
const passThrough = (slug: string, value: Partial<CaCollegeAccessPassThroughFactValue>) =>
  row("state_local_tax", makeCaCollegeAccessPassThroughFactKey(slug), value);

/* The base facts with one key replaced. */
const replacing = (facts: TaxFactRow[], replacement: TaxFactRow) => [
  ...facts.filter((fact) => fact.key !== replacement.key),
  replacement,
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3592-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("form-3592", `0.line.${id}`);
  const form540 = (id: string) => value("form-540", `line.${id}`);
  const missing = result.forms.get("form-3592")?.missingInputs ?? [];
  return { files, field, value, line, form540, missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

const K1 = {
  entityName: "Point Loma Coatings, Inc.",
  entityIdType: "ca_corporation_number" as const,
  entityId: "4783592",
};

describe("FTB 3592 who files", () => {
  it("files with narg's certificate, K-1 credit and carryover and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3592")).toBe(true);
    expect(run.files("schedule-p")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("files with a certificate alone, a K-1 credit alone, a carryover alone", () => {
    const facts = withoutCollege(base.facts);
    const cert = evaluate([
      ...facts,
      certificate({ credit: 4000, certificateNumber: "C-1" }),
      carryover(0),
      deducted(4000),
    ]);
    expect(cert.files("form-3592")).toBe(true);
    expect(cert.line("1a_credit_issued_by_cefa")).toBe(4000);
    const k1 = evaluate([...facts, passThrough("p", { ...K1, credit: 900 }), carryover(0)]);
    expect(k1.files("form-3592")).toBe(true);
    expect(k1.line("1a_credit_issued_by_cefa")).toBeUndefined();
    expect(k1.line("2_pass_through_credit_k1")).toBe(900);
    const carried = evaluate([...facts, carryover(700)]);
    expect(carried.files("form-3592")).toBe(true);
    expect(carried.line("5_total_available_credit")).toBe(700);
    expect(carried.missing).toEqual([]);
  });

  it("does not file with no College Access facts, or a certificate and carryover of 0", () => {
    const facts = withoutCollege(base.facts);
    expect(evaluate(facts).files("form-3592")).toBe(false);
    const zero = evaluate([
      ...facts,
      certificate({ credit: 0, certificateNumber: "C" }),
      carryover(0),
    ]);
    expect(zero.files("form-3592")).toBe(false);
  });

  it("does not file without a California return, and the explicit decision wins", () => {
    const noCa = withDecision(base.decisions, "decisions.scope.must_file_ca_540", false);
    expect(evaluate(base.facts, noCa).files("form-3592")).toBe(false);
    const off = withDecision(base.decisions, "decisions.scope.must_file_3592", false);
    expect(evaluate(base.facts, off).files("form-3592")).toBe(false);
  });
});

describe("FTB 3592 asks for what it reads", () => {
  it("asks for the carryover whenever it files", () => {
    const facts = base.facts.filter((fact) => fact.key !== CA_COLLEGE_ACCESS_KEYS.carryover);
    const run = evaluate(facts);
    expect(run.missing).toEqual([CA_COLLEGE_ACCESS_KEYS.carryover]);
    expect(run.line("5_total_available_credit")).toBeUndefined();
  });

  it("asks again for a certificate with no number, and a K-1 row with no number type", () => {
    const run = evaluate(
      replacing(
        replacing(base.facts, certificate({ credit: 10000 })),
        passThrough("point-loma", {
          entityName: K1.entityName,
          entityId: K1.entityId,
          credit: 1500,
        }),
      ),
    );
    expect(run.missing).toEqual([
      CA_COLLEGE_ACCESS_KEYS.certificate,
      makeCaCollegeAccessPassThroughFactKey("point-loma"),
    ]);
  });

  it("asks for the deducted contribution only with a current credit and cash gifts", () => {
    const facts = base.facts.filter(
      (fact) => fact.key !== CA_COLLEGE_ACCESS_KEYS.federalCashGiftDeducted,
    );
    const run = evaluate(facts);
    expect(run.missing).toEqual([CA_COLLEGE_ACCESS_KEYS.federalCashGiftDeducted]);
    expect(run.value("schedule-ca", "5.page2.charity_11_subtractions")).toBeUndefined();
    const carriedOnly = evaluate([...withoutCollege(base.facts), carryover(700)]);
    expect(carriedOnly.missing).toEqual([]);
  });
});

describe("FTB 3592 line 6a", () => {
  it("is Schedule P (540) line 16 column (b) in narg", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-p", "3.part3.16_credit_code")).toBe("235");
    expect(run.value("schedule-p", "3.part3.16_credit_amount_col_a")).toBe(14000);
    expect(run.line("6a_credit_claimed")).toBe(
      run.value("schedule-p", "3.part3.16_credit_used_col_b"),
    );
    expect(run.line("7_credit_carryover_future_years")).toBe(0);
  });

  it("takes the tax without Schedule P (540) and carries the rest (odrin)", () => {
    const run = evaluate(odrinScenario.facts, odrinScenario.decisions);
    expect(run.files("schedule-p")).toBe(false);
    expect(run.line("6a_credit_claimed")).toBe(run.form540("35_total_tax_after_credits"));
    expect(run.line("7_credit_carryover_future_years")).toBe(6400 - 4591);
    expect(run.form540("43_credit_code")).toBe("235");
    expect(run.form540("43_credit_amount")).toBe(4591);
    expect(run.form540("48_tax_after_credits")).toBe(0);
  });

  it("is 0 with a line 5 of 0", () => {
    const facts = withoutCollege(base.facts);
    const decisions = withDecision(base.decisions, "decisions.scope.must_file_3592", true);
    const run = evaluate([...facts, carryover(0)], decisions);
    expect(run.line("5_total_available_credit")).toBe(0);
    expect(run.line("6a_credit_claimed")).toBe(0);
    expect(run.line("7_credit_carryover_future_years")).toBe(0);
  });
});

describe("FTB 3592 gaps", () => {
  it("is a gap on a Form 540NR return", () => {
    const decisions = withDecision(
      withDecision(odrinScenario.decisions, "decisions.scope.must_file_ca_540", false),
      "decisions.scope.must_file_540nr",
      true,
    );
    const run = evaluate(odrinScenario.facts, decisions);
    expect(run.files("form-3592")).toBe(true);
    expect(reasonOf(run.field("form-3592", "0.line.6a_credit_claimed"))).toContain("540NR");
  });
});

describe("FTB 3592 header", () => {
  it("names both partners on a joint California return of registered domestic partners (3592-F3)", () => {
    const run = evaluate(
      [
        ...annouraScenario.facts,
        {
          ...carryover(1000),
          userId: annouraScenario.userId,
          taxYear: annouraScenario.taxYear,
        },
      ],
      annouraScenario.decisions,
    );
    expect(run.files("form-3592")).toBe(true);
    expect(run.value("form-3592", "0.header.name_on_return")).toBe(
      "Annoura Selwyn & Alliandre Tremaine",
    );
  });
});

describe("FTB 3592 credit owner", () => {
  it("is 'same' with a certificate of the taxpayer's own", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-3592", "0.header.credit_owner_name")).toBe("same");
    expect(run.value("form-3592", "0.header.credit_owner_id_number")).toBeUndefined();
  });

  it("is the entity when one entity passed the whole credit through", () => {
    const run = evaluate(odrinScenario.facts, odrinScenario.decisions);
    expect(run.value("form-3592", "0.header.credit_owner_name")).toBe("Kings River Orchards LP");
    expect(run.value("form-3592", "0.header.credit_owner_id_number_type")).toBe("fein");
    expect(run.value("form-3592", "0.header.credit_owner_id_number")).toBe("77-0483592");
  });

  it("puts a Secretary of State file number on its own line", () => {
    const facts = [
      ...withoutCollege(base.facts),
      passThrough("llc", {
        entityName: "Mission Bay LLC",
        entityIdType: "sos_file_number",
        entityId: "202312345678",
        credit: 800,
      }),
      carryover(0),
      deducted(0),
    ];
    const run = evaluate(facts);
    expect(run.value("form-3592", "0.header.credit_owner_sos_file_number")).toBe("202312345678");
    expect(run.value("form-3592", "0.header.credit_owner_id_number_type")).toBeUndefined();
  });
});

describe("Schedule CA (540) line 11 column B", () => {
  it("takes the College Access part of the federal cash gifts off in narg", () => {
    const run = evaluate(base.facts);
    expect(run.value("schedule-ca", "5.page2.charity_11_federal")).toBe(13000);
    expect(run.value("schedule-ca", "5.page2.charity_11_subtractions")).toBe(10000);
    expect(run.value("schedule-ca", "5.page2.charity_14_subtractions")).toBe(10000);
  });

  it("never takes off more than the federal line holds", () => {
    const run = evaluate(replacing(base.facts, deducted(20000)));
    expect(run.value("schedule-ca", "5.page2.charity_11_subtractions")).toBe(13000);
  });

  it("keeps main's reason with nothing deducted, or with the 50% limit able to bind", () => {
    const none = evaluate(replacing(base.facts, deducted(0)));
    const reason = reasonOf(none.field("schedule-ca", "5.page2.charity_11_subtractions"));
    expect(reason).toContain("50%-of-AGI");
    const large = evaluate(replacing(base.facts, row("charitable", "charitable.cash", 160000)));
    expect(isGap(large.field("schedule-ca", "5.page2.charity_11_subtractions"))).toBe(true);
  });
});

describe("no College Access facts, nothing changes", () => {
  it("leaves Schedule CA line 11 column B with main's reason and no credit on Form 540", () => {
    const run = evaluate(withoutCollege(base.facts));
    expect(run.files("form-3592")).toBe(false);
    expect(reasonOf(run.field("schedule-ca", "5.page2.charity_11_subtractions"))).toBe(
      "Line 11 col B (the CA 50%-of-AGI contribution limit, College Access Tax Credit) needs the contribution limitation worksheet with CA percentages; not modeled.",
    );
    expect(run.form540("43_credit_code")).not.toBe("235");
    expect(run.form540("44_credit_code")).not.toBe("235");
  });
});

/*
 * The limit on a credit through a disregarded single member LLC
 * (ca-3592-form-2025::sec::d-limitations::b01; ca-rtc-2025::sec::s17039::g-2):
 * the stated tax on the LLC's income caps line 6a, and the rest carries over
 * on line 7 (::g-3). 3592-F1.
 */
describe("FTB 3592 credit through a disregarded single member LLC", () => {
  const LLC_KEY = CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome;
  const llcTax = (...taxes: number[]) =>
    row(
      "state_local_tax",
      LLC_KEY,
      taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
    );
  const carryoverFromLlc = (...extra: TaxFactRow[]) =>
    evaluate([
      ...withoutCollege(base.facts),
      carryover(10_000),
      row("other", CA_COLLEGE_ACCESS_KEYS.carryoverDisregardedSmllc, true),
      ...extra,
    ]);

  it("waits for the tax on the LLC's income and asks for it", () => {
    const run = carryoverFromLlc();
    expect(run.missing).toEqual([LLC_KEY]);
    expect(run.line("5_total_available_credit")).toBe(10_000);
    expect(isGap(run.field("form-3592", "0.line.6a_credit_claimed"))).toBe(false);
    expect(run.line("6a_credit_claimed")).toBeUndefined();
    expect(run.line("7_credit_carryover_future_years")).toBeUndefined();
  });

  it("takes only the tax on the LLC's income when it is below the credit", () => {
    const run = carryoverFromLlc(llcTax(2_500));
    expect(run.missing).toEqual([]);
    expect(run.line("6a_credit_claimed")).toBe(2_500);
    expect(run.line("7_credit_carryover_future_years")).toBe(7_500);
  });

  it("takes the whole credit when the tax on the LLC's income is above it", () => {
    const run = carryoverFromLlc(llcTax(20_000));
    expect(run.line("6a_credit_claimed")).toBe(10_000);
    expect(run.line("7_credit_carryover_future_years")).toBe(0);
  });

  it("takes none of the LLC's credit when the LLC has a loss (0)", () => {
    const run = carryoverFromLlc(llcTax(0));
    expect(run.line("6a_credit_claimed")).toBe(0);
    expect(run.line("7_credit_carryover_future_years")).toBe(10_000);
  });

  it("limits only the certificate's credit through the LLC, not the K-1 credit", () => {
    const facts = [
      ...withoutCollege(base.facts),
      certificate({ credit: 4_000, certificateNumber: "C", throughDisregardedSmllc: true }),
      passThrough("k1", { ...K1, credit: 3_000 }),
      carryover(0),
      llcTax(1_000),
    ];
    const run = evaluate(facts);
    expect(run.line("5_total_available_credit")).toBe(7_000);
    expect(run.line("6a_credit_claimed")).toBe(4_000);
  });

  it("is a gap when the credits came through more than one LLC", () => {
    const run = carryoverFromLlc(llcTax(2_500, 3_000));
    expect(reasonOf(run.field("form-3592", "0.line.6a_credit_claimed"))).toContain(
      "more than one disregarded single member LLC",
    );
  });

  it("asks nothing and changes nothing with no LLC", () => {
    const run = evaluate([
      ...withoutCollege(base.facts),
      carryover(10_000),
      row("other", CA_COLLEGE_ACCESS_KEYS.carryoverDisregardedSmllc, false),
      llcTax(2_500),
    ]);
    expect(run.missing).toEqual([]);
    expect(run.line("6a_credit_claimed")).toBe(10_000);
  });
});
