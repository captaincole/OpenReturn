/*
 * Form 926 on a whole return: who files, line 11 and Form 8838, the gaps,
 * the copies, the fields of the catalog, and that a return with no transfer
 * is unchanged. The synthetic couladin scenario is the base.
 */

import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isForeignCorporationTransferFactKey,
  isGainRecognitionAgreementFactKey,
  makeForeignCorporationTransferFactKey,
  type ForeignCorporationTransferFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import {
  BLANK_FOR_AN_INDIVIDUAL,
  CONTENT_FIELDS,
  HEADER_FIELDS,
} from "../../../../src/federal/926/fields.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { couladinScenario as base } from "../../../scenarios/synthetic/couladin/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const isTransfer = (fact: TaxFactRow) => isForeignCorporationTransferFactKey(fact.key);
const otherFacts = base.facts.filter((fact) => !isTransfer(fact));
const template = base.facts.find(isTransfer)!;
const baseValue = template.value as ForeignCorporationTransferFactValue;

const transfer = (slug: string, value: Partial<ForeignCorporationTransferFactValue> = {}) => ({
  ...template,
  id: `f-${slug}`,
  key: makeForeignCorporationTransferFactKey(slug),
  value: { ...baseValue, ...value },
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-926-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = "form-926") =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-926") => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  return { result, files, field, value, pending: pendingInputs(result).pendingFacts };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const CASH = { transferDate: "2025-03-18", amount: 40000 };
const SMALL_CASH = { cash: CASH, property: [], intangibles: [], interestAfterPercent: 3 };

describe("Form 926 who files", () => {
  it("files for a reported transfer; not without one", () => {
    expect(evaluate(base.facts).files("form-926")).toBe(true);
    expect(evaluate(otherFacts).files("form-926")).toBe(false);
  });

  it("cash under $100,000 and under 10% after files nothing; over $100,000 in 12 months files", () => {
    expect(evaluate([...otherFacts, transfer("c", SMALL_CASH)]).files("form-926")).toBe(false);
    const total = { ...SMALL_CASH, cash: { ...CASH, twelveMonthTotal: 140000 } };
    expect(evaluate([...otherFacts, transfer("c", total)]).files("form-926")).toBe(true);
  });

  it("an explicit decision false wins; true with no transfer makes the content lines a gap", () => {
    const off = evaluate(base.facts, withDecision("decisions.scope.must_file_926", false));
    expect(off.files("form-926")).toBe(false);
    const on = evaluate(otherFacts, withDecision("decisions.scope.must_file_926", true));
    expect(on.files("form-926")).toBe(true);
    expect(on.field("0.part2.4_transferee_name")).toMatchObject(UNSUPPORTED);
    expect(on.value("0.header.name_of_transferor")).toBe("Couladin Varrowmere");
  });

  it("a spouse's transfer files on a joint return only", () => {
    const spouse = transfer("s", { owner: "spouse" });
    expect(evaluate([...otherFacts, spouse]).files("form-926")).toBe(false);
  });

  it("a joint transfer on a return that is not joint files with its content a gap", () => {
    const run = evaluate([...otherFacts, transfer("j", { owner: "joint" })]);
    expect(run.files("form-926")).toBe(true);
    expect(run.field("1.part3_section_b.total_col_e")).toMatchObject(UNSUPPORTED);
  });

  it("a transfer with an answer missing files, waits and is listed until it is answered", () => {
    const run = evaluate([...otherFacts, transfer("p", { interestAfterPercent: undefined })]);
    expect(run.files("form-926")).toBe(true);
    expect(run.pending).toContain(makeForeignCorporationTransferFactKey("p"));
    expect(run.value("1.part3_section_b.total_col_e")).toBeUndefined();
    expect(evaluate(base.facts).pending.filter((key) => key.startsWith("foreign_"))).toEqual([]);
  });
});

describe("Form 926 lines", () => {
  it("prints the scenario's totals and questions", () => {
    const run = evaluate(base.facts);
    expect(run.value("1.part3_section_b.total_col_e")).toBe(72000);
    expect(run.value("1.part3_section_c.total_col_f")).toBe(32000);
    expect(run.value("1.part3_section_a.10_cash_only_property_no")).toBe(true);
    expect(run.value("2.part4.18c_recapture_1503d_no")).toBe(true);
  });

  it("line 11 reads Form 8838's agreement for the same transfer; with none it is No", () => {
    expect(evaluate(base.facts).value("1.part3_section_b.11_gain_recognition_agreement_yes")).toBe(
      true,
    );
    const noAgreement = base.facts.filter((fact) => !isGainRecognitionAgreementFactKey(fact.key));
    const run = evaluate(noAgreement);
    expect(run.value("1.part3_section_b.11_gain_recognition_agreement_no")).toBe(true);
    expect(run.value("2.part3.supplemental_row_3")).toMatch(/^Section C, column \(d\)/);
  });

  it("an agreement for another transferee does not count", () => {
    const value = { ...baseValue, transferee: { ...baseValue.transferee, name: "Other AG" } };
    const run = evaluate([...otherFacts, transfer("o", value)]);
    expect(run.value("1.part3_section_b.11_gain_recognition_agreement_no")).toBe(true);
  });

  it("cash alone: line 10 Yes skips the rest of Part III", () => {
    const run = evaluate([
      ...otherFacts,
      transfer("c", { ...SMALL_CASH, interestAfterPercent: 12 }),
    ]);
    expect(run.value("1.part3_section_a.10_cash_only_property_yes")).toBe(true);
    expect(run.value("1.part3_section_a.cash_col_c")).toBe(40000);
    expect(run.value("1.part3_section_b.11_gain_recognition_agreement_yes")).toBeUndefined();
    expect(run.value("2.part3.supplemental_row_1")).toBeUndefined();
    expect(run.value("2.part4.16b_interest_after")).toBe("12");
  });

  it("Supplemental text over nine rows fills rows 1 to 8; row 9 is a gap for the sheet (specific-instructions::b01)", () => {
    const intangibles = baseValue.intangibles ?? [];
    const third = {
      ...intangibles[0],
      description: "Coating line software",
      incomeInclusion: 5000,
    };
    const run = evaluate([...otherFacts, transfer("l", { intangibles: [...intangibles, third] })]);
    expect(run.value("2.part3.supplemental_row_1")).toMatch(/^Description of the transfer: /);
    expect(run.value("2.part3.supplemental_row_2")).toMatch(/^Consideration received: /);
    expect(run.value("2.part3.supplemental_row_8")).toMatch(
      /^Section C, column \(d\), Coating line software/,
    );
    expect(run.field("2.part3.supplemental_row_9")).toMatchObject(UNSUPPORTED);
    expect(run.value("1.part3_section_c.total_col_f")).toBe(37000);
  });

  it("one long entry fills the first eight rows before the gap", () => {
    const long = { transferDescription: "word ".repeat(400) };
    const run = evaluate([...otherFacts, transfer("w", long)]);
    expect(run.value("2.part3.supplemental_row_1")).toMatch(/^Description of the transfer: word/);
    expect(run.value("2.part3.supplemental_row_8")).toMatch(/^word/);
    expect(run.field("2.part3.supplemental_row_9")).toMatchObject(UNSUPPORTED);
    expect(run.value("1.part3_section_b.total_col_e")).toBe(72000);
  });

  it("line 3 prints a transferring partnership; line 12b is No after a Yes on line 12a", () => {
    const partnership = {
      name: "Ridgeback Partners LP",
      ein: "00-0000927",
      partnerPickedUpProRataGain: true,
      disposingEntireInterest: false,
      disposingTradedLimitedPartnershipInterest: false,
    };
    const run = evaluate([
      ...otherFacts,
      transfer("p", { partnership, foreignBranchAssetsTransferred: true }),
    ]);
    expect(run.value("0.part1.3a_partnership_name")).toBe("Ridgeback Partners LP");
    expect(run.value("0.part1.3b_partner_pro_rata_gain_yes")).toBe(true);
    expect(run.value("0.part1.3c_disposing_entire_interest_no")).toBe(true);
    expect(run.value("1.part3_section_b.12b_domestic_corp_branch_transfer_no")).toBe(true);
  });
});

describe("Form 926 fields and copies", () => {
  const spec = getFormSpec("form-926");
  let catalog: Catalog;

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  it("the three field lists hold every catalog field once", () => {
    const raw = JSON.parse(readFileSync(catalogPath(spec), "utf8")) as {
      fields: Array<{ fieldId: string }>;
    };
    const catalogIds = raw.fields.map((each) => each.fieldId.replace("form-926.", "")).sort();
    const listed = [...HEADER_FIELDS, ...BLANK_FOR_AN_INDIVIDUAL, ...CONTENT_FIELDS].sort();
    expect(listed).toEqual(catalogIds);
  });

  it("one copy for each transferee corporation, in the order recorded", () => {
    const second = transfer("second", {
      ...SMALL_CASH,
      interestAfterPercent: 15,
      transferee: { ...baseValue.transferee, name: "Kestrelmark Holdings N.V." },
    });
    const facts = [...base.facts, second];
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    const count = spec.copies?.count(filingInfo) ?? 1;
    const names = Array.from({ length: count }, (_, index) => {
      const form = evaluateForm(
        spec.formId,
        {
          taxYear: base.taxYear,
          facts: makeFactsView(facts),
          decisions: makeDecisionsView(base.decisions),
          filingInfo: spec.copies?.select(filingInfo, index),
        },
        catalog,
      );
      const name = form.fields.find((each) => each.fieldId.endsWith("4_transferee_name"))?.result;
      return name?.ok ? name.value : undefined;
    });
    expect(names).toEqual(["Brightwater Optik GmbH", "Kestrelmark Holdings N.V."]);
  });
});

describe("Form 926 changes nothing else", () => {
  it("removing the transfer leaves every other form's values as they were", () => {
    const withTransfer = evaluate(base.facts).result;
    const without = evaluate(otherFacts).result;
    for (const [formId, form] of without.forms) {
      if (formId === "form-926") continue;
      const other = withTransfer.forms.get(formId);
      expect(other?.fields.map((each) => each.result)).toEqual(
        form.fields.map((each) => each.result),
      );
    }
  });
});
