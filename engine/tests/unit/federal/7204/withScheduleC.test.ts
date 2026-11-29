/*
 * Form 7204 and Schedule C (Form 1116) read one contested tax fact
 * (facts/kinds/foreignTaxRedetermination.ts). Form 7204 makes the election on
 * the return of the year in line 1; Schedule C Part V reports the contest on
 * each later return "up to and including the tax year in which the contest is
 * resolved" (irs-1116-schc-inst-2025::sec::purpose-of-schedule::b03;
 * irs-7204-inst-2025::sec::how-to-file::b01; 26 CFR 1.905-1(d)(4)(iv)).
 *
 * The taxpayer is weilin with one more fact. Japan's reinvestigation of the
 * Tokyo project covers tax for 2024 too. That part was elected on the 2024
 * return, with its own reference ID ("a separate reference ID number must be
 * selected for the separate amounts of contested foreign income taxes that
 * relate to each tax year", irs-7204-inst-2025::sec::line-6c::b03). So the
 * 2025 return files Form 7204 for the 2025 part and Schedule C Part V for the
 * 2024 part of the same contest.
 *
 * Hand check of the 2025 Japanese contested tax, stated once:
 * - Form 7204 line 1: 12/31/2025 (cash basis: the year remitted). Line 6b:
 *   Odalys Tamsworth. Line 6c: the stated 202512JA0001, which is also what
 *   line 6c's rule builds (2025, 12, JA, 0001). Line 6d: JA. Line 6e: the named
 *   stated foreign tax, JPY 500,000.00, remitted 11/20/2025.
 * - Form 1116 Part II claims that remittance as $3,380 (Japan: 8,100 + 3,380 =
 *   11,480), so the provisional credit is $3,380.
 * - The 2026 return's Part V row, from the same fact: column 1 12/31/2025 (line
 *   1), column 2 Odalys Tamsworth (6b), column 3 202512JA0001 (6c), column 4 JA
 *   (6d), column 5 3,380, column 6 checked (the contest is open).
 * Hand check of the 2024 part on the 2025 Schedule C Part V row 1: 12/31/2024,
 * Odalys Tamsworth, 202412JA0001, JA, 2,100 as stated, column 6 checked.
 */

import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  getContestedForeignTaxFacts,
  makeContestedForeignTaxKey,
  type ContestedForeignTaxValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import {
  hasPartVAnswers,
  partVRows,
  reportsContest,
  type PartVRow,
} from "../../../../src/federal/1116-schedule-c/plan.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { kaiselScenario } from "../../../scenarios/synthetic/kaisel/index.js";
import { JAPAN_CONTEST_SLUG, japanContest } from "../../../scenarios/synthetic/weilin/facts.js";
import { weilinScenario as base } from "../../../scenarios/synthetic/weilin/index.js";

/* Each case evaluates whole returns synchronously; yield to the event loop so the worker can report. */
beforeEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

const JAPAN_KEY = makeContestedForeignTaxKey(JAPAN_CONTEST_SLUG);
const JAPAN_2024_KEY = makeContestedForeignTaxKey("japan-2024-reassessment");

/* The 2025 part, with the answers Schedule C Part V needs on the later returns. */
const japan2025: ContestedForeignTaxValue = {
  ...japanContest,
  referenceId: "202512JA0001",
  category: "general",
  provisionalCredit: 3380,
  resolved: false,
};

/* The 2024 part, elected on the 2024 return: only Schedule C reads it now. */
const japan2024: ContestedForeignTaxValue = {
  relationBackYearEnd: "12/31/2024",
  payorName: "Odalys Tamsworth",
  country: "JA",
  referenceId: "202412JA0001",
  category: "general",
  provisionalCredit: 2100,
  resolved: false,
};

const template = base.facts.find((fact) => fact.key === JAPAN_KEY)!;
const facts: TaxFactRow[] = [
  ...base.facts.map((fact) => (fact.key === JAPAN_KEY ? { ...fact, value: japan2025 } : fact)),
  { ...template, id: `f-${JAPAN_2024_KEY}`, key: JAPAN_2024_KEY, value: japan2024 },
];

const result = evaluateScenario({
  filing: { id: "form-7204-schedule-c-test", taxYear: base.taxYear },
  facts,
  decisions: base.decisions,
  authEmail: null,
});
const files = (formId: string) => {
  const form = result.forms.get(formId);
  return form?.mustFile.ok ? form.mustFile.value : undefined;
};
const value = (formId: string, id: string) => {
  const found = result.forms
    .get(formId)
    ?.fields.find((field) => field.fieldId === `${formId}.${id}`)?.result;
  return found?.ok ? found.value : undefined;
};
const partV = (row: number, column: string) =>
  value("form-1116-schedule-c", `2.part5.row${row}_${column}`);

/* Each Form 7204 copy's values, evaluated as renderCopies does. */
const spec = getFormSpec("form-7204");
let catalog: Catalog;
beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
});
function form7204Copies() {
  const filingInfo = resolveFilingInfo({
    facts: facts.map(({ key, value: each, category }) => ({ key, value: each, category })),
    decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
  });
  const count = spec.copies?.count(filingInfo) ?? 1;
  return Array.from({ length: count }, (_, index) => {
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
    return (id: string) => {
      const found = form.fields.find((each) => each.fieldId === `form-7204.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
  });
}

describe("one contest, two tax years: Form 7204 and Schedule C (Form 1116) on the 2025 return", () => {
  it("both forms file and nothing is pending", () => {
    expect(files("form-7204")).toBe(true);
    expect(files("form-1116-schedule-c")).toBe(true);
    expect(pendingInputs(result).pendingFacts).toEqual([]);
  });

  it("Form 7204 prints the two contests of 2025 only, not the part elected in 2024", () => {
    const copies = form7204Copies();
    expect(copies).toHaveLength(2);
    const japan = copies[1];
    expect(japan("0.line.6c_contested_tax_reference_id")).toBe("202512JA0001");
    expect(japan("0.line.6b_payor_name")).toBe("Odalys Tamsworth");
    expect(japan("0.line.6d_country_code")).toBe("JA");
    expect(japan("0.line.6e_amount_remitted_local_currency")).toBe("JPY 500,000.00");
  });

  it("Schedule C Part V reports the 2024 part only: the 2025 part is on Form 7204", () => {
    expect(partV(1, "relation_back_year")).toBe("12/31/2024");
    expect(partV(1, "payor_name")).toBe("Odalys Tamsworth");
    expect(partV(1, "reference_id_number")).toBe("202412JA0001");
    expect(partV(1, "country_code")).toBe("JA");
    expect(partV(1, "provisional_credit_amount")).toBe(2100);
    expect(partV(1, "contest_ongoing")).toBe(true);
    expect(partV(2, "reference_id_number")).toBeUndefined();
  });

  it("the credit is the same as without the 2024 part: Schedule C changes no 2025 amount", () => {
    expect(value("form-1116", "1.line.35_foreign_tax_credit")).toBe(17276);
    expect(value("form-1040", "line.34")).toBe(11903);
  });
});

describe("the 2025 contested tax on the 2026 return's Part V, from the same fact", () => {
  const fact = getContestedForeignTaxFacts(facts).find((each) => each.key === JAPAN_KEY)!;

  it("is reported in 2026, and every column equals the 2025 Form 7204 line it repeats", () => {
    expect(reportsContest(fact, 2025)).toBe(false);
    expect(reportsContest(fact, 2026)).toBe(true);
    expect(hasPartVAnswers(fact)).toBe(true);
    if (!hasPartVAnswers(fact)) return;
    const [row] = partVRows([fact]) as PartVRow[];
    const japan = form7204Copies()[1];
    const line1 = [
      japan("0.line.1_tax_year_ended_month"),
      japan("0.line.1_tax_year_ended_day"),
      japan("0.line.1_tax_year_ended_year"),
    ].join("/");
    expect(row.relationBackYearEnd).toBe(line1);
    expect(row.payorName).toBe(japan("0.line.6b_payor_name"));
    expect(row.referenceId).toBe(japan("0.line.6c_contested_tax_reference_id"));
    expect(row.country).toBe(japan("0.line.6d_country_code"));
    // Column 5: the dollars Form 1116 Part II claims for the named remittance.
    const remittance = facts.find((each) => each.key === japan2025.foreignTaxKeys![0])!;
    expect(row.provisionalCredit).toBe(
      (remittance.value as { foreignTaxPaid: number }).foreignTaxPaid,
    );
    expect(row.provisionalCredit).toBe(3380);
    expect(row.resolved).toBe(false);
  });

  it("a stated reference ID that differs from the built one is the one both forms print", () => {
    const stated = { ...japan2025, referenceId: "202512JA0007" };
    const withStated = facts.map((each) =>
      each.key === JAPAN_KEY ? { ...each, value: stated } : each,
    );
    const filingInfo = resolveFilingInfo({
      facts: withStated.map(({ key, value: each, category }) => ({ key, value: each, category })),
      decisions: [],
    });
    const contests = (
      filingInfo as { form7204Contests?: Array<{ key: string; referenceId?: string }> }
    ).form7204Contests;
    expect(contests?.find((each) => each.key === JAPAN_KEY)?.referenceId).toBe("202512JA0007");
    const next = getContestedForeignTaxFacts(withStated).find((each) => each.key === JAPAN_KEY)!;
    if (!hasPartVAnswers(next)) throw new Error("Part V answers expected");
    expect((partVRows([next]) as PartVRow[])[0].referenceId).toBe("202512JA0007");
  });
});

describe("each scenario keeps its forms", () => {
  const filesOn = (scenario: typeof base, formId: string) => {
    const run = evaluateScenario({
      filing: { id: `${scenario.userId}-join`, taxYear: scenario.taxYear },
      facts: scenario.facts,
      decisions: scenario.decisions,
      authEmail: null,
    });
    const form = run.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };

  it("weilin's contests of 2025 file Form 7204 and no Schedule C", () => {
    expect(filesOn(base, "form-7204")).toBe(true);
    expect(filesOn(base, "form-1116-schedule-c")).toBe(false);
  });

  it("kaisel's contests of 2023 and 2024 file Schedule C and no Form 7204", () => {
    expect(filesOn(kaiselScenario, "form-1116-schedule-c")).toBe(true);
    expect(filesOn(kaiselScenario, "form-7204")).toBe(false);
  });
});
