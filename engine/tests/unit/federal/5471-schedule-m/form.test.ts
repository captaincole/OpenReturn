/*
 * Schedule M (Form 5471) on a whole return: who files, one copy per Form 5471
 * of a Category 4 filer, the answers it waits for, the gaps, and nothing else
 * on the return changes. The synthetic bornhald scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignCorporationFactKey,
  makeForeignCorporationTransactionsFactKey,
  makeForeignDisregardedEntityFactKey,
  type ForeignCorporationFactValue,
  type ForeignDisregardedEntityFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5471ScheduleMFilingInfo } from "../../../../src/federal/5471-schedule-m/filingInfo.js";
import { form5471ScheduleMSpec } from "../../../../src/federal/5471-schedule-m/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { CASCADIA_SLUG, HONG_KONG_SLUG } from "../../../scenarios/synthetic/bornhald/facts.js";
import { bornhaldScenario as base } from "../../../scenarios/synthetic/bornhald/index.js";

const FORM = "form-5471-schedule-m";
const CASCADIA = makeForeignCorporationFactKey(CASCADIA_SLUG);
const HONG_KONG = makeForeignCorporationFactKey(HONG_KONG_SLUG);
const CASCADIA_M = makeForeignCorporationTransactionsFactKey(CASCADIA_SLUG);
const HONG_KONG_M = makeForeignCorporationTransactionsFactKey(HONG_KONG_SLUG);

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* The base facts with each fact for a key replaced or merged (undefined drops it). */
function factsWith(changes: Record<string, object | undefined>): TaxFactRow[] {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) =>
      fact.key in changes
        ? { ...fact, value: { ...(fact.value as object), ...changes[fact.key] } }
        : fact,
    );
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-5471-schedule-m-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string, formId = FORM) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = FORM) => {
    const found = field(id, formId);
    return found?.ok ? found.value : undefined;
  };
  const info = result.filingInfo as Form5471ScheduleMFilingInfo;
  const missing = result.forms.get(FORM)?.missingInputs ?? [];
  return { files, field, value, info, missing, result };
}

describe("who files", () => {
  it("a Category 4 filer files one Schedule M for each Form 5471", () => {
    const { files, info } = evaluate(base.facts);
    expect(files(FORM)).toBe(true);
    expect(form5471ScheduleMSpec.copies?.count(info)).toBe(2);
  });

  it("no foreign corporation fact: no Schedule M", () => {
    const { files } = evaluate(factsWith({ [CASCADIA]: undefined, [HONG_KONG]: undefined }));
    expect(files(FORM)).toBe(false);
  });

  it("a Category 5a filer alone files none for that corporation", () => {
    const { info } = evaluate(factsWith({ [CASCADIA]: { categories: ["5a"] } }));
    expect(info.form5471ScheduleM?.map((copy) => copy.corporation.slug)).toEqual([HONG_KONG_SLUG]);
  });

  it("a dormant corporation's summary filing has no Schedule M", () => {
    const { info } = evaluate(factsWith({ [HONG_KONG]: { dormantSummaryFiling: true } }));
    expect(info.form5471ScheduleM?.map((copy) => copy.corporation.slug)).toEqual([CASCADIA_SLUG]);
  });

  it("the spouse's corporation is not on a return that is not joint", () => {
    const { files } = evaluate(
      factsWith({ [CASCADIA]: { owner: "spouse" }, [HONG_KONG]: { owner: "spouse" } }),
    );
    expect(files(FORM)).toBe(false);
  });

  it("the explicit decision wins", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_5471_schedule_m", false),
    ];
    expect(evaluate(base.facts, decisions).files(FORM)).toBe(false);
  });
});

describe("the copies", () => {
  const { info } = evaluate(base.facts);
  const second = form5471ScheduleMSpec.copies!.select(info, 1)!;

  it("the second copy is the Hong Kong company, whose books are in U.S. dollars", () => {
    expect(second.form5471ScheduleMCopyIndex).toBe(1);
    expect(second.form5471ScheduleM?.[1]?.corporation.fact.name).toBe(
      "Ashcombe Trading (Hong Kong) Limited",
    );
  });

  it("the first copy prints Cascadia's header and the H.10 Canadian average rate", () => {
    const { value } = evaluate(base.facts);
    expect(value("0.header.foreign_corporation_name")).toBe("Cascadia Rigging Ltd.");
    expect(value("0.header.reference_id_number")).toBe("CASCADIA2016");
    expect(value("0.header.functional_currency_exchange_rate")).toBe("CAD 1.3973");
    expect(value("0.header.filer_name")).toBe("Bornhald Ashcombe");
    expect(value("1.header.filer_identifying_number")).toBe("400-00-6038");
  });

  it("Cascadia's amounts are its Canadian dollars at the H.10 average 1.3973", () => {
    const { value } = evaluate(base.facts);
    // 1,860,000 / 1.3973 = 1,331,138.62.
    expect(value("0.line.1_col_c")).toBe(1331139);
    // 300,000 / 1.3973 = 214,699.78.
    expect(value("1.line.34_col_d")).toBe(214700);
  });
});

describe("the answers it waits for", () => {
  it("a required copy with no Schedule M fact lists the fact and leaves its lines blank", () => {
    const { files, value, missing } = evaluate(factsWith({ [CASCADIA_M]: undefined }));
    expect(files(FORM)).toBe(true);
    expect(missing).toEqual([CASCADIA_M]);
    expect(value("0.line.1_col_c")).toBeUndefined();
    expect(value("0.line.15_col_b")).toBeUndefined();
    expect(value("0.header.foreign_corporation_name")).toBe("Cascadia Rigging Ltd.");
  });

  it("a stated fact with no amount prints 0 on lines 15 and 30 of column (b)", () => {
    const facts = base.facts.map((fact) =>
      fact.key === CASCADIA_M ? { ...fact, value: {} } : fact,
    );
    const { value } = evaluate(facts);
    expect(value("0.line.15_col_b")).toBe(0);
    expect(value("0.line.30_col_b")).toBe(0);
    expect(value("0.line.1_col_c")).toBeUndefined();
  });
});

describe("the gaps", () => {
  it("a fiscal tax year covered by H.10 computes its business-day average rate and translates amounts", () => {
    const { field, value } = evaluate(
      factsWith({ [CASCADIA]: { periodBeginning: "2024-10-01", periodEnding: "2025-09-30" } }),
    );
    expect(isGap(field("0.header.functional_currency_exchange_rate"))).toBe(false);
    expect(typeof value("0.header.functional_currency_exchange_rate")).toBe("string");
    expect(typeof value("0.line.1_col_c")).toBe("number");
  });

  it("a tax year outside the H.10 table: each stated box and the rate are gaps, the empty boxes stay blank", () => {
    const { field, value } = evaluate(
      factsWith({ [CASCADIA]: { periodBeginning: "1960-01-01", periodEnding: "1960-12-31" } }),
    );
    expect(isGap(field("0.header.functional_currency_exchange_rate"))).toBe(true);
    expect(isGap(field("0.line.1_col_c"))).toBe(true);
    expect(isGap(field("0.line.15_col_c"))).toBe(true);
    expect(value("0.line.1_col_f")).toBeUndefined();
    expect(isGap(field("0.line.1_col_f"))).toBe(false);
  });

  it("a currency the engine lacks is a gap", () => {
    const { field } = evaluate(factsWith({ [CASCADIA]: { functionalCurrency: "CZK" } }));
    expect(isGap(field("0.line.1_col_c"))).toBe(true);
  });

  describe("a corporation that owns a disregarded entity, branch or partnership interest (::foreign-disregarded-entities-and-branches::b01; 5471-schedule-m-F7)", () => {
    const cascadia = base.facts.find((fact) => fact.key === CASCADIA)!
      .value as ForeignCorporationFactValue;
    const owning = (flags: Partial<NonNullable<ForeignCorporationFactValue["otherInformation"]>>) =>
      factsWith({ [CASCADIA]: { otherInformation: { ...cascadia.otherInformation!, ...flags } } });
    const confirmed = (facts: TaxFactRow[]) =>
      facts.map((fact) =>
        fact.key === CASCADIA_M
          ? { ...fact, value: { ...(fact.value as object), includesOwnedEntities: true } }
          : fact,
      );

    it("Schedule G line 3a: Schedule M waits until its amounts include the entities'", () => {
      const { value, missing } = evaluate(owning({ ownsDisregardedEntitiesOrBranches: true }));
      expect(missing).toContain(CASCADIA_M);
      expect(value("0.line.1_col_c")).toBeUndefined();
      expect(value("0.line.15_col_c")).toBeUndefined();
    });

    it("Schedule G line 1: a partnership interest waits the same way", () => {
      const { missing } = evaluate(owning({ ownsForeignPartnershipInterest: true }));
      expect(missing).toContain(CASCADIA_M);
    });

    it("with the amounts stated to include them, the lines print as stated", () => {
      const plain = evaluate(base.facts);
      const owned = evaluate(confirmed(owning({ ownsDisregardedEntitiesOrBranches: true })));
      expect(owned.missing).toEqual([]);
      expect(owned.value("0.line.1_col_c")).toBe(plain.value("0.line.1_col_c"));
      expect(owned.value("0.line.15_col_c")).toBe(plain.value("0.line.15_col_c"));
    });
  });

  it("a Form 8858 entity whose tax owner is the corporation: Schedule M waits even if Schedule G line 3a is false", () => {
    const fdeValue: ForeignDisregardedEntityFactValue = {
      unit: "disregarded_entity",
      owner: "taxpayer",
      nameAndAddress: "Cascadia Branch GmbH, Hamburg, Germany",
      referenceId: "CASCADIA-FDE-1",
      principalBusinessCountry: "GM",
      activityCode: "332510",
      activity: "Marine hardware",
      functionalCurrency: "EUR",
      booksCustodian: "Cascadia Branch GmbH, Hamburg, Germany",
      taxOwner: {
        kind: "cfc",
        form5471Category: 4,
        accountingPeriod: { begin: "2025-01-01", end: "2025-12-31" },
        party: {
          nameAndAddress: "Cascadia Rigging Ltd., Vancouver, BC, Canada",
          referenceId: "CASCADIA2016",
          countryOrganized: "Canada",
          functionalCurrency: "CAD",
        },
      },
    };
    const fdeRow: TaxFactRow = {
      ...base.facts.find((fact) => fact.key === CASCADIA)!,
      id: "f-cascadia-fde",
      key: makeForeignDisregardedEntityFactKey("cascadia-branch-gmbh"),
      value: fdeValue,
    };
    const { value, missing } = evaluate([...base.facts, fdeRow]);
    expect(missing).toContain(CASCADIA_M);
    expect(value("0.line.1_col_c")).toBeUndefined();
  });
});

describe("no Schedule M facts, nothing else changes", () => {
  it("Form 1040 and Form 5471 print the same values without the Schedule M facts", () => {
    const withM = evaluate(base.facts).result;
    const withoutM = evaluate(
      factsWith({ [CASCADIA_M]: undefined, [HONG_KONG_M]: undefined }),
    ).result;
    for (const formId of ["form-1040", "form-5471"]) {
      const values = (result: typeof withM) =>
        result.forms
          .get(formId)
          ?.fields.map((each) => JSON.stringify(each.result.ok && each.result.value));
      expect(values(withoutM)).toEqual(values(withM));
    }
  });
});
