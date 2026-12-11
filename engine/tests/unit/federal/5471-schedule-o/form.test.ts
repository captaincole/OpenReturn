/*
 * Schedule O (Form 5471) on a whole return: who files, the copies, the
 * answers it waits for, the rows past the form's space, and the published
 * Section D example. The synthetic tallanvor scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignCorporationFactKey,
  makeForeignCorporationScheduleOFactKey,
  type ForeignCorporationFactValue,
  type ForeignCorporationScheduleOValue,
  type ScheduleOStockDisposition,
  type ScheduleOTransfer,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5471ScheduleOFilingInfo } from "../../../../src/federal/5471-schedule-o/filingInfo.js";
import { form5471ScheduleOSpec } from "../../../../src/federal/5471-schedule-o/spec.js";
import { amountFormatters } from "../../../../src/federal/5471-schedule-o/stockBindings.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { aeldraScenario } from "../../../scenarios/synthetic/aeldra/index.js";
import { tallanvorScenario as base } from "../../../scenarios/synthetic/tallanvor/index.js";

const FORM = "form-5471-schedule-o";
const SLUG = "ribeira-azulejaria";
const MAIN = makeForeignCorporationFactKey(SLUG);
const PART = makeForeignCorporationScheduleOFactKey(SLUG);
const corporation = base.facts.find((fact) => fact.key === MAIN)!
  .value as ForeignCorporationFactValue;
const answers = base.facts.find((fact) => fact.key === PART)!
  .value as ForeignCorporationScheduleOValue;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "foreign",
  key,
  value,
});

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* The base facts with the main and part facts replaced (null drops one) and extra facts added. */
function factsWith(
  main: Partial<ForeignCorporationFactValue> | null,
  part: Partial<ForeignCorporationScheduleOValue> | null,
  extra: TaxFactRow[] = [],
) {
  const kept = base.facts.flatMap((fact) => {
    if (fact.key === MAIN)
      return main === null ? [] : [{ ...fact, value: { ...corporation, ...main } }];
    if (fact.key === PART)
      return part === null ? [] : [{ ...fact, value: { ...answers, ...part } }];
    return [fact];
  });
  return [...kept, ...extra];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-o-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return { files, field, value, missing: form?.missingInputs ?? [], info: result.filingInfo };
}

describe("who files", () => {
  it("a Category 2 and 3 filer files one Schedule O with both parts", () => {
    const { files, value, missing } = evaluate(base.facts);
    expect(files).toBe(true);
    expect(missing).toEqual([]);
    expect(value("0.part1.row_1_col_d")).toBe("03/14/2025");
    expect(value("0.part2_section_a.row_1_col_b_3")).toBe("e-filed");
  });

  it("Categories 4 and 5a alone file no Schedule O (aeldra)", () => {
    const result = evaluateScenario({
      filing: { id: "aeldra", taxYear: aeldraScenario.taxYear },
      facts: aeldraScenario.facts,
      decisions: aeldraScenario.decisions,
      authEmail: null,
    });
    const form = result.forms.get(FORM);
    expect(form?.mustFile.ok && form.mustFile.value).toBe(false);
  });

  it("no foreign corporation files no Schedule O", () => {
    expect(evaluate(factsWith(null, null)).files).toBe(false);
  });

  it("a dormant corporation's summary filing files no Schedule O", () => {
    expect(evaluate(factsWith({ dormantSummaryFiling: true }, {})).files).toBe(false);
  });

  it("the explicit decision wins", () => {
    const off = [...base.decisions, decision("decisions.scope.must_file_5471_schedule_o", false)];
    expect(evaluate(base.facts, off).files).toBe(false);
  });

  it("a non-dormant final return (Item D checked) triggers Schedule O Part II even for Category 4/5a (5471-F1)", () => {
    const finalCat4 = evaluate(factsWith({ categories: ["4", "5a"], finalReturn: true }, null));
    expect(finalCat4.files).toBe(true);
    expect(finalCat4.missing).toEqual([PART]);
    const finalDormant = evaluate(
      factsWith({ categories: ["4", "5a"], finalReturn: true, dormantSummaryFiling: true }, null),
    );
    expect(finalDormant.files).toBe(false);
  });

  it("Form 5471 decided off takes its Schedule O with it", () => {
    const off = [...base.decisions, decision("decisions.scope.must_file_5471", false)];
    expect(evaluate(base.facts, off).files).toBe(false);
  });
});

describe("which part prints", () => {
  it("Category 2 alone: Part I prints, Part II is blank", () => {
    const { value, missing } = evaluate(factsWith({ categories: ["2"] }, {}));
    expect(value("0.part1.row_2_col_e")).toBe("10/01/2025");
    expect(value("0.part2_section_a.row_1_col_a")).toBeUndefined();
    expect(value("1.part2_section_f.b_reorganization_date")).toBeUndefined();
    expect(missing).toEqual([]);
  });

  it("Category 3 alone: Part II prints, Part I is blank", () => {
    const { value } = evaluate(factsWith({ categories: ["3"] }, {}));
    expect(value("0.part1.row_1_col_a")).toBeUndefined();
    expect(value("1.part2_section_c.row_1_col_f")).toBe(91325);
  });
});

describe("the answers it waits for", () => {
  it("no Schedule O fact: every line but the header is blank and the part key is missing", () => {
    const { files, value, missing } = evaluate(factsWith({}, null));
    expect(files).toBe(true);
    expect(missing).toEqual([PART]);
    expect(value("0.header.foreign_corporation_name")).toBe("Ribeira Azulejaria Lda");
    expect(value("0.part1.row_1_col_a")).toBeUndefined();
    expect(value("1.part2_section_e.row_1_col_d_2")).toBeUndefined();
  });

  it("a Part II section not stated keeps the key missing", () => {
    expect(evaluate(factsWith({}, { transfers: undefined })).missing).toEqual([PART]);
  });

  it("Part I not stated keeps the key missing for a Category 2 filer only", () => {
    expect(evaluate(factsWith({}, { officerReports: undefined })).missing).toEqual([PART]);
    expect(
      evaluate(factsWith({ categories: ["3"] }, { officerReports: undefined })).missing,
    ).toEqual([]);
  });

  it("an empty list states that nothing applies", () => {
    const { value, missing } = evaluate(factsWith({}, { dispositions: [] }));
    expect(missing).toEqual([]);
    expect(value("1.part2_section_d.row_1_col_a")).toBeUndefined();
  });
});

describe("the header (irs-5471-inst-2025::sec::schedule-o::b01)", () => {
  it("names the filer and the corporation from Form 5471's fact", () => {
    const { value } = evaluate(factsWith({ ein: "98-0000471" }, {}));
    expect(value("0.header.filer_name")).toBe("Tallanvor Brenwick");
    expect(value("0.header.filer_identifying_number")).toBe("400-00-6046");
    expect(value("0.header.foreign_corporation_ein")).toBe("98-0000471");
    expect(value("0.header.reference_id_number")).toBe("RIBEIRA2019");
  });
});

describe("Section D, the instructions' example (::section-d-disposition-of-stock::b01, ::b02)", () => {
  const ALEX_GIFT: ScheduleOStockDisposition = {
    shareholder: "filer",
    stockClass: "common",
    date: "2025-07-01",
    method: "gift",
    shares: { direct: 5000 },
    amountReceived: 0,
    disposedTo: "Robin Brenwick, 318 Palm Cove Dr, Tampa, FL 33606",
  };
  const { value } = evaluate(factsWith({}, { dispositions: [ALEX_GIFT] }));
  it("columns (a) to (g) as the example enters them", () => {
    expect(value("1.part2_section_d.row_1_col_a")).toBe("Tallanvor Brenwick");
    expect(value("1.part2_section_d.row_1_col_b")).toBe("common");
    expect(value("1.part2_section_d.row_1_col_c")).toBe("07/01/2025");
    expect(value("1.part2_section_d.row_1_col_d")).toBe("gift");
    expect(value("1.part2_section_d.row_1_col_e_1")).toBe(5000);
    expect(value("1.part2_section_d.row_1_col_e_2")).toBeUndefined();
    expect(value("1.part2_section_d.row_1_col_f")).toBe(0);
    expect(value("1.part2_section_d.row_1_col_g")).toBe(ALEX_GIFT.disposedTo);
  });
  it("column (f) prints a zero as '-0-'", () => {
    expect(amountFormatters["1.part2_section_d.row_1_col_f"](0)).toBe("-0-");
    expect(amountFormatters["1.part2_section_c.row_2_col_f"](61500)).toBe("61,500");
  });
});

describe("more rows than the form prints (::specific-instructions::b01)", () => {
  it("a fourth transfer makes the last Section E row a gap; the rows above print", () => {
    const transfer: ScheduleOTransfer = answers.transfers![1]!;
    const { field, value } = evaluate(
      factsWith({}, { transfers: [...answers.transfers!, transfer, transfer] }),
    );
    expect(value("1.part2_section_e.row_2_col_d_2")).toBe(14000);
    expect(isGap(field("1.part2_section_e.row_3_col_a"))).toBe(true);
    expect(isGap(field("1.part2_section_e.row_3_col_d_2"))).toBe(true);
  });

  it("a fifth Part I shareholder makes row 4 a gap", () => {
    const report = answers.officerReports![1]!;
    const reports = [report, report, report, report, report];
    const { field, value } = evaluate(factsWith({}, { officerReports: reports }));
    expect(value("0.part1.row_3_col_a")).toBe("Ingtar Valcourt");
    expect(isGap(field("0.part1.row_4_col_a"))).toBe(true);
  });

  it("exactly three rows print with no gap", () => {
    const { field } = evaluate(base.facts);
    expect(isGap(field("1.part2_section_c.row_3_col_f"))).toBe(false);
  });
});

describe("Section F item (b)", () => {
  it("prints the reorganization before the one in Section E", () => {
    expect(evaluate(base.facts).value("1.part2_section_f.b_reorganization_date")).toBe(
      "02/01/2023",
    );
  });
  it("is blank with no reorganization dates", () => {
    const { value } = evaluate(factsWith({}, { reorganizationDates: undefined }));
    expect(value("1.part2_section_f.b_reorganization_date")).toBeUndefined();
  });
});

describe("required Part II attachments (irs-5471-scho-face-2025::sec::face-part-ii::b01, ::b03; 5471-schedule-o-F1)", () => {
  const attachmentKey = (id: string) => `attachment.form-5471-schedule-o.${id}.${SLUG}`;
  const supplied = (id: string): TaxFactRow => row(attachmentKey(id), { documentId: `doc-${id}` });

  it("shareholders who became U.S. persons: the return waits for their list, and the lines still print", () => {
    const outcome = evaluate(factsWith({}, { becameUsPerson: true }));
    expect(outcome.missing).toContain(attachmentKey("became-us-persons"));
    expect(isGap(outcome.field("0.part2_section_a.row_1_col_a"))).toBe(false);
    const listed = evaluate([
      ...factsWith({}, { becameUsPerson: true }),
      supplied("became-us-persons"),
    ]);
    expect(listed.missing).not.toContain(attachmentKey("became-us-persons"));
    // Category 2 only (Part I) needs no Part II attachment.
    const cat2Only = evaluate(factsWith({ categories: ["2"] }, { becameUsPerson: true }));
    expect(cat2Only.missing).not.toContain(attachmentKey("became-us-persons"));
  });

  it("Section F(a): a U.S. return in the last 3 years, by the answer or by Form 5471 line 2b, needs the statement", () => {
    const byFlag = evaluate(factsWith({}, { filedUsReturnLast3Years: true }));
    expect(byFlag.missing).toContain(attachmentKey("us-income-tax-returns"));
    expect(isGap(byFlag.field("1.part2_section_f.b_reorganization_date"))).toBe(false);
    const byMainFact = evaluate(
      factsWith({ usIncomeTaxReturn: { taxableIncomeOrLoss: 12000, incomeTaxPaid: 2520 } }, {}),
    );
    expect(byMainFact.missing).toContain(attachmentKey("us-income-tax-returns"));
  });

  it("Section F(c): a member of a chain of ownership needs the chart", () => {
    const { missing } = evaluate(factsWith({}, { memberOfOwnershipChain: true }));
    expect(missing).toContain(attachmentKey("ownership-chain-chart"));
  });
});

describe("copies", () => {
  it("one copy for each corporation that completes a part, in order", () => {
    const second = row(makeForeignCorporationFactKey("second"), {
      ...corporation,
      name: "Second Co",
      categories: ["4"],
    });
    const third = row(makeForeignCorporationFactKey("third"), {
      ...corporation,
      name: "Third Co",
      categories: ["3"],
    });
    const { info } = evaluate([...base.facts, second, third]);
    const scheduleInfo = info as Form5471ScheduleOFilingInfo;
    expect(form5471ScheduleOSpec.copies!.count(scheduleInfo)).toBe(2);
    const later = form5471ScheduleOSpec.copies!.select(scheduleInfo, 1)!;
    const copy = later.form5471ScheduleO!.copies[later.form5471ScheduleOCopyIndex!]!;
    expect(copy.corporation.fact.name).toBe("Third Co");
    expect(copy.key).toBe(makeForeignCorporationScheduleOFactKey("third"));
  });

  it("the second copy's missing part fact is listed", () => {
    const third = row(makeForeignCorporationFactKey("third"), {
      ...corporation,
      categories: ["3"],
    });
    expect(evaluate([...base.facts, third]).missing).toEqual([
      makeForeignCorporationScheduleOFactKey("third"),
    ]);
  });
});

describe("no Schedule O answers, nothing changes", () => {
  it("Form 1040 is the same with and without the Schedule O fact", () => {
    const tax = (facts: TaxFactRow[]) => {
      const result = evaluateScenario({
        filing: { id: "schedule-o-test", taxYear: base.taxYear },
        facts,
        decisions: base.decisions,
        authEmail: null,
      });
      return result.forms
        .get("form-1040")
        ?.fields.map((each) => [each.fieldId, JSON.stringify(each.result)]);
    };
    expect(tax(factsWith({}, null))).toEqual(tax(base.facts));
  });
});
