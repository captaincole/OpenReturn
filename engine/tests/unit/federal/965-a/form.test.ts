/*
 * Form 965-A on a whole return: who files, the missing answers, the gaps,
 * Schedule 2 line 20, and "no facts, nothing changes". The synthetic ferane
 * scenario is the base; wren has no section 965 facts.
 */

import { describe, expect, it } from "vitest";
import {
  DATE_OF_DEATH_KEYS,
  makeSection965DeferredFactKey,
  makeSection965InclusionFactKey,
  makeSection965OtherLiabilityFactKey,
  makeSection965SCorporationFactKey,
  type Section965InclusionValue,
  type Section965OtherLiabilityValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import {
  AMBIGUOUS_DEATH_ACCELERATION,
  PAST_SCHEDULE,
  UNPAID_WITHOUT_ELECTION,
} from "../../../../src/federal/965-a/lines.js";
import { MORE_THAN_ONE_FORM } from "../../../../src/federal/965-a/resolveInfo.js";
import { partIVRow, partIVTotal } from "../../../../src/federal/965-a/sCorporations.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { bainScenario as bain } from "../../../scenarios/synthetic/bain/index.js";
import { feraneScenario as ferane } from "../../../scenarios/synthetic/ferane/index.js";
import { wrenScenario as wren } from "../../../scenarios/synthetic/wren/index.js";

type Base = typeof ferane;

const LINE_20 = "1.line.20_section_965_net_tax_liability_installment";
const KEY_2018 = makeSection965InclusionFactKey(2018);
const KEY_2017 = makeSection965InclusionFactKey(2017);
const KEY_2020 = makeSection965InclusionFactKey(2020);
const TRIGGERED = makeSection965OtherLiabilityFactKey("tillicum-triggered");

const valueOf = <T>(key: string): T => ferane.facts.find((fact) => fact.key === key)!.value as T;

function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = ferane.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const row = (key: string, value: unknown): TaxFactRow => ({
  ...ferane.facts[0]!,
  id: `f-${key}`,
  category: "foreign",
  key,
  value,
});

function evaluate(
  base: Pick<Base, "taxYear" | "facts" | "decisions">,
  facts: TaxFactRow[] = base.facts,
  decisions: AIDecisionRow[] = base.decisions,
) {
  const result = evaluateScenario({
    filing: { id: "form-965-a-test", taxYear: base.taxYear },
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
  const line = (id: string) => value("form-965-a", id);
  const missing = result.forms.get("form-965-a")?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason;

describe("Form 965-A: no facts, nothing changes", () => {
  it("a return with no section 965 facts files no Form 965-A, and Schedule 2 line 20 is blank", () => {
    expect(evaluate(wren).files("form-965-a")).toBe(false);
    // bain files Schedule 2 for other taxes and has no section 965 fact.
    const { files, field, value } = evaluate(bain);
    expect(files("form-965-a")).toBe(false);
    expect(files("schedule-2")).toBe(true);
    expect(isGap(field("schedule-2", LINE_20))).toBe(false);
    expect(value("schedule-2", LINE_20)).toBeUndefined();
  });

  it("the decision false keeps the form off, and Schedule 2 with it", () => {
    const decisions = [
      ...ferane.decisions,
      decisionRow({
        userId: ferane.userId,
        taxYear: ferane.taxYear,
        key: "decisions.scope.must_file_965_a",
        decision: false,
        rationale: "test",
      }),
    ];
    const { files } = evaluate(ferane, ferane.facts, decisions);
    expect(files("form-965-a")).toBe(false);
    expect(files("schedule-2")).toBe(false);
  });
});

describe("Form 965-A: who files (irs-965a-inst-2025::sec::who-must-file::b01)", () => {
  it("any section 965 fact files the form", () => {
    expect(evaluate(ferane).files("form-965-a")).toBe(true);
    const onlyDeferred = [
      ...wren.facts,
      row(makeSection965DeferredFactKey("one"), {
        electionOrTransferYear: 2018,
        name: "Example S Corp",
        ein: "00-0000001",
        beginningDeferred: 5000,
      }),
    ];
    const { files, line, value } = evaluate(wren, onlyDeferred);
    expect(files("form-965-a")).toBe(true);
    expect(line("2.part4.1_s_corp_liability_col_i")).toBe(5000);
    // A deferred liability alone has no installment: Schedule 2 does not file for it.
    expect(value("form-1040", "line.23")).toBeUndefined();
  });

  it("a fully paid liability with nothing due still reports, and Schedule 2 does not file for it", () => {
    // 2020, no installment election: paid in full with the 2020 return.
    const facts = [...wren.facts, row(KEY_2020, valueOf(KEY_2020))];
    const { files, line } = evaluate(wren, facts);
    expect(files("form-965-a")).toBe(true);
    expect(line("0.part2.4_liability_paid_col_b")).toBe(2225);
    expect(line("1.part2.4_net_965_tax_liability_col_j")).toBe(0);
    expect(line("1.part2.totals_net_965_tax_liability_col_k")).toBeUndefined();
    expect(files("schedule-2")).toBe(false);
  });
});

describe("Form 965-A: the made-up return (ferane)", () => {
  it("Schedule 2 line 20 is Part II Totals column (k), the sum of the lines' 2025 payments", () => {
    const { line, value, files } = evaluate(ferane);
    const paid = [2, 3, 5, 6].map((each) => line(`1.part2.${each}_net_965_tax_liability_col_k`));
    expect(paid).toEqual([9512, 1350, 25000, 992]);
    expect(line("1.part2.totals_net_965_tax_liability_col_k")).toBe(36854);
    expect(value("schedule-2", LINE_20)).toBe(36854);
    expect(files("schedule-2")).toBe(true);
    // Line 20 is not part of line 21, so the total tax is the line 16 tax alone.
    expect(value("form-1040", "line.24")).toBe(value("form-1040", "line.16"));
  });

  it("Part I column (e) is the year's Part III column (g) total", () => {
    const { line } = evaluate(ferane);
    expect(line("0.part1.1_net_965_liability_col_e")).toBe(line("1.part3.1_total_col_g"));
    expect(line("0.part1.2_net_965_liability_col_e")).toBe(line("1.part3.2_total_col_g"));
  });

  it("Part III column (d) prints Part I column (c) of the year, in whole dollars (lines-1-through-4::b02)", () => {
    const value2017 = valueOf<Section965InclusionValue>(KEY_2017);
    const facts = factsWith({ [KEY_2017]: { ...value2017, netTaxWithout965: 318400.4 } });
    const { line } = evaluate(ferane, facts);
    expect(line("0.part1.1_net_965_liability_col_c")).toBe(318400);
    expect(line("1.part3.1_row1_col_d")).toBe(318400);
    expect(line("1.part3.1_row2_col_d")).toBe(318400);
    expect(line("1.part3.1_row1_col_e")).toBe(18500);
  });

  it("a stated payment for 2025 replaces the scheduled one", () => {
    const value2019 = valueOf<Section965InclusionValue>(makeSection965InclusionFactKey(2019));
    const facts = factsWith({
      [makeSection965InclusionFactKey(2019)]: { ...value2019, paidThisYear: 2700 },
    });
    const { line } = evaluate(ferane, facts);
    expect(line("1.part2.3_net_965_tax_liability_col_h")).toBe(2700);
    expect(line("1.part2.3_net_965_tax_liability_col_j")).toBe(6750 - 2700 - 1013 - 2700);
  });
});

describe("Form 965-A: missing answers and gaps", () => {
  it("a Part III row waits for its year's Part I line (column (d) is Part I column (c))", () => {
    const { missing, line } = evaluate(ferane, factsWith({ [KEY_2018]: undefined }));
    expect(missing).toContain(KEY_2018);
    expect(line("1.part3.2_row1_col_c")).toBe(254300);
    expect(line("1.part3.2_row1_col_d")).toBeUndefined();
    expect(line("1.part3.2_total_col_g")).toBeUndefined();
  });

  it("a triggered liability without its amount waits, and the totals with it", () => {
    const triggered = valueOf<Section965OtherLiabilityValue>(TRIGGERED);
    const facts = factsWith({ [TRIGGERED]: { ...triggered, triggeredLiability: undefined } });
    const { missing, line } = evaluate(ferane, facts);
    expect(missing).toContain(TRIGGERED);
    expect(line("1.part2.totals_net_965_tax_liability_col_k")).toBeUndefined();
  });

  it("a 2025 triggering event is installment year 1: 8% is paid, and Schedule 2 line 20 adds it", () => {
    const triggered = valueOf<Section965OtherLiabilityValue>(TRIGGERED);
    const facts = factsWith({
      [TRIGGERED]: { ...triggered, year: 2025, paidByInstallmentYear: undefined },
    });
    const { field, line } = evaluate(ferane, facts);
    expect(line("0.part1.6_net_965_liability_col_i")).toBe(12400);
    expect(line("0.part2.6_liability_paid_col_b")).toBe(992);
    expect(line("1.part2.6_net_965_tax_liability_col_j")).toBe(11408);
    expect(isGap(field("schedule-2", LINE_20))).toBe(false);
  });

  it("a Part IV amount triggered in 2025 prints as a negative in column (f) and leaves column (i)", () => {
    const key = makeSection965DeferredFactKey("halvard-ridge");
    const facts = factsWith({ [key]: { ...valueOf<object>(key), triggeredThisYear: 3000 } });
    const { line } = evaluate(ferane, facts);
    expect(line("2.part4.1_s_corp_liability_col_f")).toBe(-3000);
    // 18,500 − 3,000 − 6,000 transferred out.
    expect(line("2.part4.1_s_corp_liability_col_i")).toBe(9500);
  });

  it("last year's payments that name 2025 are a gap on that line", () => {
    const value2019 = valueOf<Section965InclusionValue>(makeSection965InclusionFactKey(2019));
    const paid = { ...value2019.paidByInstallmentYear, 7: 1350 };
    const facts = factsWith({
      [makeSection965InclusionFactKey(2019)]: { ...value2019, paidByInstallmentYear: paid },
    });
    expect(
      isGap(evaluate(ferane, facts).field("form-965-a", "1.part2.3_net_965_tax_liability_col_j")),
    ).toBe(true);
  });

  it("a balance still unpaid after year 8 is a gap: 2017 without its Part III deferral", () => {
    const facts = [...wren.facts, row(KEY_2017, valueOf(KEY_2017))];
    const { field, files } = evaluate(wren, facts);
    expect(reasonOf(field("form-965-a", "1.part2.1_net_965_tax_liability_col_j"))).toBe(
      PAST_SCHEDULE,
    );
    expect(files("schedule-2")).toBe(true);
    expect(isGap(field("schedule-2", LINE_20))).toBe(true);
  });

  it("five S corporations in one year need a second form: every line is a gap", () => {
    const extra = [1, 2, 3, 4, 5].map((each) =>
      row(makeSection965SCorporationFactKey(`extra-${each}`), {
        inclusionYear: 2019,
        name: `Extra ${each} Inc`,
        ein: "00-0000002",
        netTaxWithThisSCorporation: 91000,
        deferralElection: false,
      }),
    );
    const { field } = evaluate(ferane, factsWith({}, extra));
    const cell = field("form-965-a", "0.part1.1_net_965_liability_col_b");
    expect(reasonOf(cell)).toBe(MORE_THAN_ONE_FORM);
    expect(isGap(field("schedule-2", LINE_20))).toBe(true);
  });
});

describe("Form 965-A: law-audit Class 1 fixes", () => {
  const inclusion2020 = (overrides: Partial<Section965InclusionValue> = {}): TaxFactRow =>
    row(KEY_2020, {
      netTaxWithAll965: 200000,
      netTaxWithout965: 100000,
      installmentElection: true,
      paidByInstallmentYear: { 1: 8000, 2: 8000, 3: 8000, 4: 8000, 5: 8000 },
      ...overrides,
    });

  const identityRow = (key: string, value: string): TaxFactRow => ({
    ...wren.facts[0]!,
    id: `f-${key}`,
    category: "identity",
    key,
    value,
  });

  const withFilingStatus = (base: Base, status: string): AIDecisionRow[] =>
    base.decisions.map((decision) =>
      decision.decisionKey === "decisions.scope.filing_status"
        ? { ...decision, decision: status }
        : decision,
    );

  it("965-a-F1: a negligence/fraud deficiency is scheduled immediately rather than prorated", () => {
    const facts = [
      ...wren.facts,
      inclusion2020({ transfersAndAdjustments: 50000, nonProratableDeficiency: 50000 }),
    ];
    const { line, value } = evaluate(wren, facts);
    expect(line("1.part2.4_net_965_tax_liability_col_g")).toBe(65000);
    expect(line("1.part2.4_net_965_tax_liability_col_k")).toBe(65000);
    expect(line("1.part2.4_net_965_tax_liability_col_j")).toBe(45000);
    expect(value("schedule-2", LINE_20)).toBe(65000);
  });

  it("965-a-F2: single taxpayer death in 2025 accelerates all remaining unpaid installments", () => {
    const facts = [
      ...wren.facts,
      inclusion2020(),
      identityRow(DATE_OF_DEATH_KEYS.taxpayer, "06/15/2025"),
    ];
    const { line, value } = evaluate(wren, facts, withFilingStatus(wren, "single"));
    expect(line("1.part2.4_net_965_tax_liability_col_g")).toBe(60000);
    expect(line("1.part2.4_net_965_tax_liability_col_k")).toBe(60000);
    expect(line("1.part2.4_net_965_tax_liability_col_j")).toBe(0);
    expect(value("schedule-2", LINE_20)).toBe(60000);
  });

  it("965-a-F2: taxpayer death in 2026 does not accelerate the 2025 installment", () => {
    const facts = [
      ...wren.facts,
      inclusion2020(),
      identityRow(DATE_OF_DEATH_KEYS.taxpayer, "02/10/2026"),
    ];
    const { line, value } = evaluate(wren, facts, withFilingStatus(wren, "single"));
    expect(line("1.part2.4_net_965_tax_liability_col_g")).toBe(15000);
    expect(line("1.part2.4_net_965_tax_liability_col_j")).toBe(45000);
    expect(value("schedule-2", LINE_20)).toBe(15000);
  });

  it("965-a-F2: MFJ single-spouse 2025 death gaps when owner is unstated, and follows owner when stated", () => {
    const decisions = withFilingStatus(wren, "married_filing_jointly");
    const death = identityRow(DATE_OF_DEATH_KEYS.taxpayer, "08/01/2025");

    const unstated = evaluate(wren, [...wren.facts, inclusion2020(), death], decisions);
    expect(reasonOf(unstated.field("form-965-a", "1.part2.4_net_965_tax_liability_col_g"))).toBe(
      AMBIGUOUS_DEATH_ACCELERATION,
    );
    expect(reasonOf(unstated.field("schedule-2", LINE_20))).toBe(AMBIGUOUS_DEATH_ACCELERATION);

    const decedentOwned = evaluate(
      wren,
      [...wren.facts, inclusion2020({ owner: "taxpayer" }), death],
      decisions,
    );
    expect(decedentOwned.line("1.part2.4_net_965_tax_liability_col_g")).toBe(60000);
    expect(decedentOwned.line("1.part2.4_net_965_tax_liability_col_j")).toBe(0);

    const survivorOwned = evaluate(
      wren,
      [...wren.facts, inclusion2020({ owner: "spouse" }), death],
      decisions,
    );
    expect(survivorOwned.line("1.part2.4_net_965_tax_liability_col_g")).toBe(15000);
    expect(survivorOwned.line("1.part2.4_net_965_tax_liability_col_j")).toBe(45000);

    const bothDied = evaluate(
      wren,
      [...wren.facts, inclusion2020(), death, identityRow(DATE_OF_DEATH_KEYS.spouse, "09/15/2025")],
      decisions,
    );
    expect(bothDied.line("1.part2.4_net_965_tax_liability_col_g")).toBe(60000);
    expect(bothDied.line("1.part2.4_net_965_tax_liability_col_j")).toBe(0);
  });

  it("965-a-F3: stating paidThisYear in Years 2-8 without an installment election returns UNPAID_WITHOUT_ELECTION", () => {
    const unpaid = row(KEY_2020, {
      netTaxWithAll965: 110000,
      netTaxWithout965: 100000,
      installmentElection: false,
      paidByInstallmentYear: {},
      paidThisYear: 5000,
    });
    const run = evaluate(wren, [...wren.facts, unpaid]);
    expect(reasonOf(run.field("form-965-a", "1.part2.4_net_965_tax_liability_col_g"))).toBe(
      UNPAID_WITHOUT_ELECTION,
    );
    expect(reasonOf(run.field("form-965-a", "1.part2.4_net_965_tax_liability_col_k"))).toBe(
      UNPAID_WITHOUT_ELECTION,
    );
    expect(reasonOf(run.field("schedule-2", LINE_20))).toBe(UNPAID_WITHOUT_ELECTION);

    // Unpaid balance with paidThisYear: 0 still returns UNPAID_WITHOUT_ELECTION.
    const zeroStated = row(KEY_2020, {
      netTaxWithAll965: 110000,
      netTaxWithout965: 100000,
      installmentElection: false,
      paidByInstallmentYear: {},
      paidThisYear: 0,
    });
    expect(
      reasonOf(
        evaluate(wren, [...wren.facts, zeroStated]).field(
          "form-965-a",
          "1.part2.4_net_965_tax_liability_col_j",
        ),
      ),
    ).toBe(UNPAID_WITHOUT_ELECTION);

    // Fully paid in Year 1 with a non-zero paidThisYear in Year 6 also gaps.
    const extraPayment = row(KEY_2020, {
      netTaxWithAll965: 110000,
      netTaxWithout965: 100000,
      installmentElection: false,
      paidByInstallmentYear: { 1: 10000 },
      paidThisYear: 500,
    });
    expect(
      reasonOf(
        evaluate(wren, [...wren.facts, extraPayment]).field(
          "form-965-a",
          "1.part2.4_net_965_tax_liability_col_g",
        ),
      ),
    ).toBe(UNPAID_WITHOUT_ELECTION);

    // Fully paid in Year 1 with paidThisYear: 0 leaves columns (c)-(i) blank and col (j) = 0.
    const paidFullZero = row(KEY_2020, {
      netTaxWithAll965: 110000,
      netTaxWithout965: 100000,
      installmentElection: false,
      paidByInstallmentYear: { 1: 10000 },
      paidThisYear: 0,
    });
    const okRun = evaluate(wren, [...wren.facts, paidFullZero]);
    expect(okRun.line("0.part2.4_liability_paid_col_b")).toBe(10000);
    expect(okRun.line("1.part2.4_net_965_tax_liability_col_g")).toBeUndefined();
    expect(okRun.line("1.part2.4_net_965_tax_liability_col_j")).toBe(0);
    expect(okRun.files("schedule-2")).toBe(false);
  });

  it("965-a-F5: IRC § 965(i)(2)(A)(ii) triggered event requires Commissioner consent for installment election", () => {
    const triggered = valueOf<Section965OtherLiabilityValue>(TRIGGERED);

    // Without consent: forces column (g) No and column (h) = eligible, full Year 1 payment.
    const noConsent = evaluate(
      ferane,
      factsWith({
        [TRIGGERED]: {
          ...triggered,
          year: 2025,
          triggeredLiability: 100000,
          installmentElection: true,
          triggeringEvent: "liquidation_or_asset_sale",
          commissionerConsent: false,
          paidByInstallmentYear: undefined,
        },
      }),
    );
    expect(noConsent.line("0.part1.6_net_965_liability_col_g_yes")).toBeUndefined();
    expect(noConsent.line("0.part1.6_net_965_liability_col_g_no")).toBe(true);
    expect(noConsent.line("0.part1.6_net_965_liability_col_h")).toBe(100000);
    expect(noConsent.line("0.part1.6_net_965_liability_col_i")).toBeUndefined();
    expect(noConsent.line("0.part2.6_liability_paid_col_b")).toBe(100000);
    expect(noConsent.line("1.part2.6_net_965_tax_liability_col_j")).toBe(0);

    // With consent: honors column (g) Yes and column (i) = eligible, 8% Year 1 payment.
    const withConsent = evaluate(
      ferane,
      factsWith({
        [TRIGGERED]: {
          ...triggered,
          year: 2025,
          triggeredLiability: 100000,
          installmentElection: true,
          triggeringEvent: "liquidation_or_asset_sale",
          commissionerConsent: true,
          paidByInstallmentYear: undefined,
        },
      }),
    );
    expect(withConsent.line("0.part1.6_net_965_liability_col_g_yes")).toBe(true);
    expect(withConsent.line("0.part1.6_net_965_liability_col_i")).toBe(100000);
    expect(withConsent.line("0.part2.6_liability_paid_col_b")).toBe(8000);

    // Unstated consent on liquidation/asset sale with election: reports missing input and waits.
    const unstatedConsent = evaluate(
      ferane,
      factsWith({
        [TRIGGERED]: {
          ...triggered,
          year: 2025,
          triggeredLiability: 100000,
          installmentElection: true,
          triggeringEvent: "liquidation_or_asset_sale",
          paidByInstallmentYear: undefined,
        },
      }),
    );
    expect(unstatedConsent.missing).toContain(TRIGGERED);
    expect(unstatedConsent.line("1.part2.totals_net_965_tax_liability_col_k")).toBeUndefined();

    // Non-(ii) triggering event (e.g., ceased_s_corp) does not require Commissioner consent.
    const ceasedSCorp = evaluate(
      ferane,
      factsWith({
        [TRIGGERED]: {
          ...triggered,
          year: 2025,
          triggeredLiability: 100000,
          installmentElection: true,
          triggeringEvent: "ceased_s_corp",
          paidByInstallmentYear: undefined,
        },
      }),
    );
    expect(ceasedSCorp.missing).not.toContain(TRIGGERED);
    expect(ceasedSCorp.line("0.part1.6_net_965_liability_col_g_yes")).toBe(true);
    expect(ceasedSCorp.line("0.part2.6_liability_paid_col_b")).toBe(8000);
  });

  it("965-a-F9: Part IV rows and total compute numeric endings with no dead gap property", () => {
    const rowOut = partIVRow({
      electionOrTransferYear: 2018,
      name: "Example S Corp",
      ein: "00-0000001",
      beginningDeferred: 10000,
      triggeredThisYear: 4000,
    });
    expect(rowOut.triggered).toBe(-4000);
    expect(rowOut.ending).toBe(6000);
    expect("gap" in rowOut).toBe(false);
    expect(partIVTotal([rowOut])).toBe(6000);
    expect(partIVTotal([])).toBeUndefined();
  });
});
