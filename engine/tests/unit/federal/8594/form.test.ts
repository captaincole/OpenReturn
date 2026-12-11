/*
 * Form 8594 on a whole return: who files, the answers it asks for, the
 * purchaser's Classes VI and VII on Form 4562 line 42, and the named gaps
 * where the engine cannot carry the allocation (the purchaser's Classes IV
 * and V, the seller's sale). The synthetic norine scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  isAssetAcquisitionFactKey,
  makeAssetAcquisitionFactKey,
  type AssetAcquisitionFactValue,
  type BusinessFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import {
  LEDGER_KEY,
  earnOut,
  ledger,
  purchase,
} from "../../../scenarios/synthetic/norine/facts.js";
import { norineScenario as base } from "../../../scenarios/synthetic/norine/index.js";

const isAcquisition = (fact: TaxFactRow) => isAssetAcquisitionFactKey(fact.key);
const otherFacts = base.facts.filter((fact) => !isAcquisition(fact) && fact.key !== LEDGER_KEY);
const template = base.facts.find(isAcquisition)!;

const acquisition = (slug: string, value: Partial<AssetAcquisitionFactValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeAssetAcquisitionFactKey(slug),
  value: { ...purchase, ...value },
});

const business = (value: Partial<BusinessFactValue> = {}): TaxFactRow => ({
  ...base.facts.find((fact) => fact.key === LEDGER_KEY)!,
  value: { ...ledger, ...value },
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(extra: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8594-test", taxYear: base.taxYear },
    facts: [...otherFacts, ...extra],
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
  const reason = (formId: string, id: string) => {
    const found = field(formId, id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  return { files, field, value, reason, pending: pendingInputs(result).pendingFacts };
}

const LINE_42 = "2.line.42_row1_amortization";
const LINE_13 = "0.line.13";
const LINE_31 = "0.line.31";

describe("Form 8594 who files", () => {
  it("files for an acquisition fact, as the purchaser", () => {
    const run = evaluate([business(), acquisition("buy")]);
    expect(run.files("form-8594")).toBe(true);
    expect(run.value("form-8594", "0.header.filer_is_purchaser")).toBe(true);
    expect(run.value("form-8594", "0.header.filer_is_seller")).toBeUndefined();
  });

  it("does not file with no fact, and the return is the business alone", () => {
    const run = evaluate([business()]);
    expect([run.files("form-8594"), run.files("form-4562"), run.files("form-4797")]).toEqual([
      false,
      false,
      false,
    ]);
    // 210,000 − 65,700 of stated expenses, no amortization.
    expect(run.value("schedule-c", LINE_31)).toBe(144300);
  });

  it("follows the explicit decision, and with no fact every line is a gap", () => {
    const off = evaluate(
      [business(), acquisition("buy")],
      [...base.decisions, decision("decisions.scope.must_file_8594", false)],
    );
    expect(off.files("form-8594")).toBe(false);
    const on = evaluate(
      [business()],
      [...base.decisions, decision("decisions.scope.must_file_8594", true)],
    );
    expect(on.files("form-8594")).toBe(true);
    expect(on.reason("form-8594", "0.line.3_total_sales_price")).toContain(
      "no asset acquisition fact",
    );
  });
});

describe("Form 8594 the purchaser's Classes VI and VII (Form 4562 line 42)", () => {
  it("amortizes the Class VI and VII allocation over 180 months from the month of the purchase", () => {
    const run = evaluate([business(), acquisition("buy")]);
    expect(run.value("form-4562", "2.line.42_row1_amortizable_amount")).toBe(90000);
    expect(run.value("form-4562", "2.line.42_row1_code_section")).toBe("197");
    // 90,000 ÷ 180 × 9 months (April to December).
    expect(run.value("form-4562", LINE_42)).toBe(4500);
    expect(run.value("schedule-c", "1.line.48")).toBe(4500);
    expect(run.value("schedule-c", LINE_31)).toBe(139800);
  });

  it("adds nothing when the price leaves Classes VI and VII at 0", () => {
    const run = evaluate([business(), acquisition("buy", { totalConsideration: 50000 })]);
    expect(run.files("form-4562")).toBe(false);
    expect(run.value("form-8594", "0.line.4_class_vi_vii_allocation")).toBe(0);
    expect(run.value("schedule-c", LINE_31)).toBe(144300);
  });

  it("is a gap when the business states its own section 197 amortization from the same date", () => {
    const stated = business({
      depreciation: {
        amortizedCosts: [
          {
            description: "Goodwill",
            beginsOn: "2025-04-01",
            amount: 90000,
            codeSection: "197",
            periodMonths: 180,
          },
        ],
      },
    });
    const run = evaluate([stated, acquisition("buy")]);
    expect(run.reason("schedule-c", LINE_13)).toContain("counted twice");
  });

  it("is a gap when the business states its depreciation as one amount", () => {
    const stated = business({ expenses: { ...ledger.expenses, depreciation: 1000 } });
    const run = evaluate([stated, acquisition("buy")]);
    expect(run.reason("schedule-c", LINE_13)).toContain("one amount");
  });
});

/*
 * Law audit 8594-F1: the anti-churning rules (usc-26-2025::sec::s197::f-9-A)
 * keep goodwill held by the purchaser or a related person from July 25, 1991
 * through August 10, 1993 from being amortized.
 */
describe("Form 8594 the anti-churning rules", () => {
  it("leaves the excluded part off line 42", () => {
    const run = evaluate([business(), acquisition("buy", { antiChurningExcluded: 30000 })]);
    expect(run.value("form-4562", "2.line.42_row1_amortizable_amount")).toBe(60000);
    // 60,000 ÷ 180 × 9 months.
    expect(run.value("form-4562", LINE_42)).toBe(3000);
  });

  it("all of it excluded: no line 42, and Schedule C line 31 keeps the amount", () => {
    const run = evaluate([business(), acquisition("buy", { antiChurningExcluded: 90000 })]);
    expect(run.files("form-4562")).toBe(false);
    expect(run.value("schedule-c", LINE_31)).toBe(144300);
  });

  it("asks the fact again while the answer is missing, and adds no cost", () => {
    const run = evaluate([business(), acquisition("buy", { antiChurningExcluded: undefined })]);
    expect(run.pending).toContain(makeAssetAcquisitionFactKey("buy"));
    expect(run.files("form-4562")).toBe(false);
  });

  it("asks again when the excluded part is more than Classes VI and VII", () => {
    const run = evaluate([business(), acquisition("buy", { antiChurningExcluded: 90001 })]);
    expect(run.pending).toContain(makeAssetAcquisitionFactKey("buy"));
    expect(run.reason("schedule-c", LINE_13)).toContain("anti-churning");
  });
});

/*
 * Law audit 8594-F2: amortization starts "with the later of (a) the month the
 * intangibles were acquired, or (b) the month the trade or business ... begins"
 * (irs-4562-inst-2025::sec::line-42::b07).
 */
describe("Form 8594 a business that begins after the purchase", () => {
  it("starts the 180 months in the month the business begins", () => {
    const run = evaluate([business(), acquisition("buy", { businessBeganOn: "2025-07-10" })]);
    expect(run.value("form-4562", "2.line.42_row1_date_begins")).toBe("07/10/2025");
    // 90,000 ÷ 180 × 6 months (July to December).
    expect(run.value("form-4562", LINE_42)).toBe(3000);
  });

  it("a start in the month of the purchase changes nothing", () => {
    const run = evaluate([business(), acquisition("buy", { businessBeganOn: "2025-04-20" })]);
    expect(run.value("form-4562", LINE_42)).toBe(4500);
  });
});

describe("Form 8594 gaps on the receiving lines", () => {
  it("the purchaser's Class V: Schedule C line 13 and what reads it are a named gap", () => {
    const run = evaluate([
      business(),
      acquisition("buy", { fairMarketValues: { ...purchase.fairMarketValues, V: 15000 } }),
    ]);
    expect(run.value("form-8594", "0.line.4_class_v_allocation")).toBe(15000);
    expect(run.reason("schedule-c", LINE_13)).toContain("Classes IV and V");
    expect(run.reason("schedule-c", LINE_31)).toContain("Classes IV and V");
  });

  it("the seller: Form 4797 files and carries the named gap", () => {
    const run = evaluate([
      business(),
      acquisition("sell", { role: "seller", businessId: undefined }),
    ]);
    expect(run.files("form-4797")).toBe(true);
    expect(run.value("form-8594", "0.header.filer_is_seller")).toBe(true);
    expect(run.reason("form-4797", "0.line.7_net_section_1231_gain_loss")).toContain("the seller");
  });

  it("a seller of cash alone (Class I) has no gain, and Form 4797 does not file", () => {
    const run = evaluate([
      business(),
      acquisition("cash", {
        role: "seller",
        totalConsideration: 5000,
        fairMarketValues: { I: 5000 },
        businessId: undefined,
      }),
    ]);
    expect(run.files("form-4797")).toBe(false);
  });
});

describe("Form 8594 answers it asks for", () => {
  it("asks the fact again for a line 5 or line 6 answer", () => {
    const key = makeAssetAcquisitionFactKey("buy");
    expect(
      evaluate([business(), acquisition("buy", { allocationInWrittenDocument: undefined })])
        .pending,
    ).toContain(key);
    expect(
      evaluate([business(), acquisition("buy", { fairMarketValuesAgreed: undefined })]).pending,
    ).toContain(key);
    expect(
      evaluate([business(), acquisition("buy", { licenseOrAgreementWithSeller: undefined })])
        .pending,
    ).toContain(key);
    // The second line 5 question waits only after a Yes to the first.
    const no = evaluate([
      business(),
      acquisition("buy", { allocationInWrittenDocument: false, fairMarketValuesAgreed: undefined }),
    ]);
    expect(no.pending).not.toContain(key);
    expect(no.value("form-8594", "0.line.5_allocation_in_written_contract_no")).toBe(true);
    expect(no.value("form-8594", "0.line.5_fmv_agreed_in_contract_yes")).toBeUndefined();
  });

  it("asks for the purchaser's business when Classes VI and VII hold an amount", () => {
    const run = evaluate([business(), acquisition("buy", { businessId: undefined })]);
    expect(run.pending).toContain(makeAssetAcquisitionFactKey("buy"));
    expect(run.files("form-4562")).toBe(false);
  });

  it("line 6 Yes needs an attached statement: the box is a named gap", () => {
    const run = evaluate([business(), acquisition("buy", { licenseOrAgreementWithSeller: true })]);
    expect(run.reason("form-8594", "0.line.6_license_covenant_or_agreement_yes")).toContain(
      "attached statement",
    );
    expect(run.value("form-8594", "0.line.6_license_covenant_or_agreement_no")).toBeUndefined();
  });
});

/*
 * Law audit 8594-F3: "If an asset has been disposed of ... by the purchaser
 * before the increase occurs, any amount allocated to that asset ... must be
 * properly taken into account under principles of tax law applicable when
 * part of the cost of an asset ... is paid after the asset has been disposed
 * of" (irs-8594-inst-2025::sec::when-to-file::b10; 26 CFR 1.338-7(d)).
 */
describe("Form 8594 a purchaser's later change to Classes II and III", () => {
  const withAnswer = (
    disposedBeforeChange: boolean | undefined,
    disposedChangeReportedIn?: string[],
  ) => ({
    ...acquisition("later"),
    value: {
      ...earnOut,
      supplemental: { ...earnOut.supplemental!, disposedBeforeChange, disposedChangeReportedIn },
    },
  });

  it("asks whether an asset it reaches was disposed of before the change", () => {
    const run = evaluate([business(), withAnswer(undefined)]);
    expect(run.pending).toContain(makeAssetAcquisitionFactKey("later"));
  });

  it("assets still held: the change is basis, and no 2025 line changes", () => {
    const run = evaluate([business(), withAnswer(false)]);
    expect(run.pending).not.toContain(makeAssetAcquisitionFactKey("later"));
    expect(run.files("form-4797")).toBe(false);
    expect(run.value("schedule-c", LINE_31)).toBe(144300);
  });

  it("an asset disposed of before the change: asks for the facts that report it, and Form 4797 carries the named gap", () => {
    const run = evaluate([business(), withAnswer(true)]);
    expect(run.pending).toContain(makeAssetAcquisitionFactKey("later"));
    expect(run.files("form-4797")).toBe(true);
    expect(run.reason("form-4797", "0.line.7_net_section_1231_gain_loss")).toContain(
      "disposed of before it",
    );
  });

  it("the change reported on the line of the earlier disposition: no gap (8594-F3)", () => {
    /*
     * The $5,000 increase reaches installment notes already collected: an ordinary
     * loss of the business (26 CFR 1.338-7(d)), stated as its other expense.
     */
    const run = evaluate([business(), withAnswer(true, [LEDGER_KEY])]);
    expect(run.pending).not.toContain(makeAssetAcquisitionFactKey("later"));
    expect(run.files("form-4797")).toBe(false);
  });

  it("a named fact that does not exist is asked again and keeps the gap", () => {
    const run = evaluate([business(), withAnswer(true, ["business.missing"])]);
    expect(run.pending).toContain(makeAssetAcquisitionFactKey("later"));
    expect(run.files("form-4797")).toBe(true);
  });
});

describe("Form 8594 Part III and the year of the sale", () => {
  it("a supplemental statement fills Part III and leaves Part II blank", () => {
    const run = evaluate([business(), { ...acquisition("later"), value: earnOut }]);
    expect(run.value("form-8594", "1.line.7_original_tax_year_and_form")).toBe("2023 Form 1040");
    expect(run.value("form-8594", "1.line.8_class_iii_increase_decrease")).toBe(5000);
    expect(run.value("form-8594", "1.line.8_class_iii_redetermined")).toBe(38000);
    expect(run.value("form-8594", "1.line.8_total_redetermined")).toBe(50000);
    expect(run.value("form-8594", "0.line.3_total_sales_price")).toBe(50000);
    expect(run.value("form-8594", "0.line.4_class_i_fmv")).toBeUndefined();
    expect(run.value("form-8594", "1.line.9_reason_row_1")).toContain(
      "The 2023 purchase agreement",
    );
    // Class III only: no 2025 line changes.
    expect(run.value("schedule-c", LINE_31)).toBe(144300);
  });

  it("a purchaser's later change to Classes IV to VII is a named gap on line 13", () => {
    const decrease = {
      ...earnOut,
      businessId: "halloway-ledger",
      supplemental: {
        ...earnOut.supplemental!,
        previouslyReported: { I: 2000, II: 10000, III: 33000, VII: 3000 },
        considerationChange: -2000,
      },
    };
    const run = evaluate([business(), { ...acquisition("later"), value: decrease }]);
    expect(run.value("form-8594", "1.line.8_class_vi_vii_increase_decrease")).toBe(-2000);
    expect(run.reason("schedule-c", LINE_13)).toContain("later change");
  });

  it("an original statement belongs to the year of the sale; a 2025 change belongs in it", () => {
    const old = evaluate([business(), acquisition("old", { dateOfSale: "2024-06-01" })]);
    expect(old.reason("form-8594", "0.line.4_total_allocation")).toContain("year of the sale");
    const sameYear = { ...earnOut, dateOfSale: "2025-02-01" };
    const run = evaluate([business(), { ...acquisition("same"), value: sameYear }]);
    expect(run.reason("form-8594", "1.line.8_total_redetermined")).toContain("purchase date");
  });

  it("files one statement per fact: the second copy is the second fact", () => {
    const run = evaluate([
      business(),
      acquisition("buy"),
      { ...acquisition("later"), value: earnOut },
    ]);
    expect(run.files("form-8594")).toBe(true);
    // The first copy is the first fact; Part III of the second copy is covered above.
    expect(run.value("form-8594", "0.line.1_other_party_name")).toBe("Brightwater Bookkeeping LLC");
  });
});
