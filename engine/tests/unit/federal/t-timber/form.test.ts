/*
 * Form T (Timber) on a whole return: who files, the line Schedule 1 receives
 * (line 24d), the copies, and the cases the engine does not print. The
 * synthetic fager scenario is the base.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  ADJUSTMENT_KEYS,
  makeTimberAccountFactKey,
  makeTimberStandFactKey,
  TIMBER_SECTION_631A_KEY,
  type TimberAccountFactValue,
  type TimberAcquisitionFactValue,
  type TimberSaleFactValue,
  type TimberSection631a,
  type TimberStandFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { fagerScenario as base } from "../../../scenarios/synthetic/fager/index.js";

const isTimber = (fact: TaxFactRow) => fact.key.startsWith("timber.");
const isStumpageSale = (fact: TaxFactRow) => fact.key.startsWith("business_property_sale.cascade");
const otherFacts = base.facts.filter((fact) => !isTimber(fact) && !isStumpageSale(fact));
const timberFact = (prefix: string) => base.facts.find((fact) => fact.key.startsWith(prefix))!;
const acquisitionFact = timberFact("timber.acquisition.");
const accountFact = timberFact("timber.account.");
const saleFact = timberFact("timber.sale.");
const standFact = timberFact("timber.stand.");

const withValue = <T>(row: TaxFactRow, value: Partial<T>, key = row.key): TaxFactRow => ({
  ...row,
  id: `f-${key}`,
  key,
  value: { ...(row.value as T), ...value },
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withStatus = (status: string) =>
  base.decisions
    .filter((row) => row.decisionKey !== "decisions.scope.filing_status")
    .concat(decision("decisions.scope.filing_status", status));

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-t-timber-test", taxYear: base.taxYear },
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
    const result = field(formId, id);
    return result?.ok ? result.value : result;
  };
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, missing, pending: pendingInputs(result) };
}

const LINE_24D = "1.line.24d";

describe("Form T on the fager return", () => {
  const run = evaluate(base.facts);

  it("files for a section 631(b) outright sale that is not occasional", () => {
    expect(run.files("form-t-timber")).toBe(true);
  });

  it("sends the section 194(b) deduction of the investment properties to Schedule 1 line 24d and Form 1040 line 10", () => {
    expect(run.value("form-t-timber", "3.part4.4a_expensed_194b")).toBe(9600);
    expect(run.value("schedule-1", LINE_24D)).toBe(9600);
    expect(run.value("form-1040", "line.10")).toBe(9600);
  });
});

describe("no timber facts, nothing changes", () => {
  it("Form T does not file and Schedule 1 line 24d keeps the stated answer", () => {
    const stated: TaxFactRow = {
      ...otherFacts[0]!,
      id: "f-ref",
      category: "other",
      key: ADJUSTMENT_KEYS.reforestation,
      value: 750,
    };
    const run = evaluate([...otherFacts, stated]);
    expect(run.files("form-t-timber")).toBe(false);
    expect(run.value("schedule-1", LINE_24D)).toBe(750);
  });

  it("without the stated answer line 24d is blank", () => {
    const run = evaluate(otherFacts);
    expect(run.files("form-t-timber")).toBe(false);
    expect(run.files("schedule-1")).toBe(false);
  });
});

describe("who files (irs-t-timber-inst-2025::sec::who-must-file::b01)", () => {
  const withoutSale = base.facts.filter((fact) => fact !== saleFact && !isStumpageSale(fact));

  it("an occasional sale alone files no Form T", () => {
    const occasional = withValue<TimberSaleFactValue>(saleFact, { occasionalSale: true });
    const facts = base.facts.map((fact) => (fact === saleFact ? occasional : fact));
    expect(evaluate(facts).files("form-t-timber")).toBe(false);
  });

  it("timber cut from an account files it (depletion or section 631(a))", () => {
    const cut = withValue<TimberAccountFactValue>(accountFact, { quantityCut: 100 });
    const facts = withoutSale.map((fact) => (fact === accountFact ? cut : fact));
    const run = evaluate(facts);
    expect(run.files("form-t-timber")).toBe(true);
    // Line 10: 100 MBF × $115.
    expect(run.value("form-t-timber", "1.part2.10_depletion_current_year_col_b")).toBe(11500);
  });

  it("reforestation alone files no Form T, and its deduction still reaches line 24d", () => {
    const facts = withoutSale.filter((fact) => !fact.key.startsWith("timber.account."));
    const run = evaluate(facts);
    expect(run.files("form-t-timber")).toBe(false);
    expect(run.value("schedule-1", LINE_24D)).toBe(9600);
  });

  it("the explicit decision wins", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_t_timber", false)];
    expect(evaluate(base.facts, decisions).files("form-t-timber")).toBe(false);
  });
});

describe("Schedule 1 line 24d", () => {
  const replaceStand = (value: Partial<TimberStandFactValue>) =>
    base.facts.map((fact) =>
      fact === standFact ? withValue<TimberStandFactValue>(standFact, value) : fact,
    );

  it("a stated amount next to Form T's investment deduction is a gap", () => {
    const stated: TaxFactRow = {
      ...standFact,
      id: "f-ref",
      key: ADJUSTMENT_KEYS.reforestation,
      value: 500,
    };
    const run = evaluate([...base.facts, stated]);
    expect(run.field("schedule-1", LINE_24D)).toMatchObject({ ok: false, unsupported: true });
  });

  it("an investment property that amortizes is a gap (Form 4562 Part VI)", () => {
    const bigger = replaceStand({
      activities: [{ kind: "Planting", acres: 40, expenditures: 14000, reforestation: true }],
    });
    const run = evaluate(bigger);
    expect(run.value("form-t-timber", "3.part4.4b_amortized_194a")).toBe(4000);
    expect(run.field("schedule-1", LINE_24D)).toMatchObject({ ok: false, unsupported: true });
  });

  it("a property of a trade or business sends nothing to line 24d", () => {
    const facts = base.facts
      .filter((fact) => !fact.key.startsWith("timber.stand.") || fact === standFact)
      .map((fact) =>
        fact === standFact
          ? withValue<TimberStandFactValue>(standFact, { heldFor: "trade_or_business" })
          : fact,
      );
    const run = evaluate(facts);
    expect(run.value("form-t-timber", "3.part4.4a_expensed_194b")).toBe(8100);
    expect(run.value("schedule-1", LINE_24D)).toBeUndefined();
  });

  it("married filing separately caps each property at $5,000", () => {
    const run = evaluate(base.facts, withStatus("married_filing_separately"));
    // 8,100 → 5,000 and 1,500 → 1,500; the 3,100 over the limit is amortized.
    expect(run.value("form-t-timber", "3.part4.4a_expensed_194b")).toBe(6500);
    expect(run.value("form-t-timber", "3.part4.4b_amortized_194a")).toBe(3100);
  });

  it("waits for the filing status, which sets the limit", () => {
    const decisions = base.decisions.filter(
      (row) => row.decisionKey !== "decisions.scope.filing_status",
    );
    const run = evaluate(base.facts, decisions);
    expect(run.field("form-t-timber", "3.part4.4a_expensed_194b")).toMatchObject({ ok: false });
    expect(run.field("form-t-timber", "3.part4.4a_expensed_194b")).not.toHaveProperty(
      "unsupported",
    );
    expect(run.field("form-t-timber", "3.part4.3_total_reforestation_expenses")).toMatchObject({
      value: 9600,
    });
    expect(run.pending.pendingDecisions).toContain("decisions.scope.filing_status");
  });

  it("unknown filing status with a 194(a)-only investment stand prints line 4b and marks line 24d unsupported", () => {
    const decisions = base.decisions.filter(
      (row) => row.decisionKey !== "decisions.scope.filing_status",
    );
    const facts = base.facts
      .filter((fact) => !fact.key.startsWith("timber.stand.") || fact === standFact)
      .map((fact) =>
        fact === standFact
          ? withValue<TimberStandFactValue>(standFact, {
              activities: [
                { kind: "Planting", acres: 40, expenditures: 15000, reforestation: true },
              ],
              elects194bDeduction: false,
              elects194aAmortization: true,
            })
          : fact,
      );
    const run = evaluate(facts, decisions);
    expect(run.value("form-t-timber", "3.part4.4a_expensed_194b")).toBe(0);
    expect(run.value("form-t-timber", "3.part4.4b_amortized_194a")).toBe(15000);
    expect(run.field("schedule-1", LINE_24D)).toMatchObject({ ok: false, unsupported: true });
    expect(run.missing("form-t-timber")).not.toContain("decisions.scope.filing_status");
  });

  it("unknown filing status with a capitalized-only investment stand prints 0 on lines 4a-4b and does not file Schedule 1", () => {
    const decisions = base.decisions.filter(
      (row) => row.decisionKey !== "decisions.scope.filing_status",
    );
    const facts = base.facts
      .filter((fact) => !fact.key.startsWith("timber.stand.") || fact === standFact)
      .map((fact) =>
        fact === standFact
          ? withValue<TimberStandFactValue>(standFact, {
              activities: [
                { kind: "Planting", acres: 40, expenditures: 15000, reforestation: true },
              ],
              elects194bDeduction: false,
              elects194aAmortization: false,
            })
          : fact,
      );
    const run = evaluate(facts, decisions);
    expect(run.value("form-t-timber", "3.part4.4a_expensed_194b")).toBe(0);
    expect(run.value("form-t-timber", "3.part4.4b_amortized_194a")).toBe(0);
    expect(run.files("schedule-1")).toBe(false);
    expect(run.missing("form-t-timber")).not.toContain("decisions.scope.filing_status");
  });
});

describe("gaps", () => {
  it("a malformed timber fact makes the form's lines gaps", () => {
    const broken = { ...accountFact, value: { name: "Home block" } };
    const facts = base.facts.map((fact) => (fact === accountFact ? broken : fact));
    const run = evaluate(facts);
    expect(run.files("form-t-timber")).toBe(true);
    expect(run.field("form-t-timber", "1.part2.7_total_before_depletion_col_b")).toMatchObject({
      unsupported: true,
    });
  });

  it("a sale row that names an account with no fact is a gap on Part III", () => {
    const facts = base.facts.filter((fact) => fact !== accountFact);
    const run = evaluate(facts);
    expect(run.field("form-t-timber", "2.part3.8_profit_or_loss")).toMatchObject({
      unsupported: true,
    });
  });

  it("an account with lost timber and no casualty FMV decrease waits on lines 14 to 16 and asks for it", () => {
    const noFmv = withValue<TimberAccountFactValue>(accountFact, {
      casualtyFmvDecrease: undefined,
    });
    const facts = base.facts.map((fact) => (fact === accountFact ? noFmv : fact));
    const run = evaluate(facts);
    for (const id of [
      "1.part2.14_basis_of_loss_col_b",
      "1.part2.15b_total_reductions_col_b",
      "1.part2.16_net_quantity_and_value_col_b",
    ]) {
      expect(run.field("form-t-timber", id)).toMatchObject({ ok: false });
      expect(run.field("form-t-timber", id)).not.toMatchObject({ unsupported: true });
    }
    expect(run.value("form-t-timber", "1.part2.13_timber_lost_col_a")).toBe("40");
    expect(run.missing("form-t-timber")).toContain(accountFact.key);
  });

  it("a failed Part I acquisition makes the linked Part II account a gap, leaving unlinked accounts intact", () => {
    const badAcq = withValue<TimberAcquisitionFactValue>(acquisitionFact, {
      legalExpenses: 9999,
    });
    const second = withValue<TimberAccountFactValue>(
      accountFact,
      {
        name: "Ridge block",
        priorYearEnd: { quantity: 500, basis: 40000 },
        quantityLost: undefined,
        casualtyFmvDecrease: undefined,
      },
      makeTimberAccountFactKey("ridge-block"),
    );
    const facts = [...base.facts.map((fact) => (fact === acquisitionFact ? badAcq : fact)), second];
    const run = evaluate(facts);
    expect(run.field("form-t-timber", "0.part1.8_total_cost_or_basis")).toMatchObject({
      unsupported: true,
    });
    expect(run.field("form-t-timber", "1.part2.5_timber_acquired_col_b")).toMatchObject({
      unsupported: true,
    });
    expect(run.field("form-t-timber", "2.part3.8_profit_or_loss")).toMatchObject({
      unsupported: true,
    });
    const spec = getFormSpec("form-t-timber");
    spec.register?.();
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    expect(typeof filingInfo.formT?.accounts[0]).toBe("string");
    expect(typeof filingInfo.formT?.accounts[1]).toBe("object");
  });

  it("a failed Part III sale makes the linked Part II account a gap, leaving unlinked accounts intact", () => {
    const badSale = withValue<TimberSaleFactValue>(saleFact, {
      purchaser: undefined,
    });
    const second = withValue<TimberAccountFactValue>(
      accountFact,
      {
        name: "Ridge block",
        priorYearEnd: { quantity: 500, basis: 40000 },
        quantityLost: undefined,
        casualtyFmvDecrease: undefined,
      },
      makeTimberAccountFactKey("ridge-block"),
    );
    const facts = [...base.facts.map((fact) => (fact === saleFact ? badSale : fact)), second];
    const run = evaluate(facts);
    expect(run.field("form-t-timber", "2.part3.8_profit_or_loss")).toMatchObject({
      unsupported: true,
    });
    expect(run.field("form-t-timber", "1.part2.11_timber_sold_col_a")).toMatchObject({
      unsupported: true,
    });
    const filingInfo = resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    });
    expect(typeof filingInfo.formT?.accounts[0]).toBe("string");
    expect(typeof filingInfo.formT?.accounts[1]).toBe("object");
  });

  it("a malformed timber.account.* fact leaves Form T unsupported while keeping a valid investment stand on Schedule 1 line 24d", () => {
    const broken = { ...accountFact, value: { name: "Home block" } };
    const facts = base.facts
      .filter((fact) => !fact.key.startsWith("timber.stand.") || fact === standFact)
      .map((fact) => (fact === accountFact ? broken : fact));
    const run = evaluate(facts);
    expect(run.files("form-t-timber")).toBe(true);
    expect(run.field("form-t-timber", "1.part2.7_total_before_depletion_col_b")).toMatchObject({
      unsupported: true,
    });
    expect(run.files("schedule-1")).toBe(true);
    expect(run.value("schedule-1", LINE_24D)).toBe(8100);
    expect(run.value("form-1040", "line.10")).toBe(8100);
  });

  it("contradictory section 631(a) elections across timber accounts wait for the return's one answer (t-timber-F5)", async () => {
    const spec = getFormSpec("form-t-timber");
    spec.register?.();
    const catalog = await loadFromFixtures([catalogPath(spec)]);
    const evalMulti = (
      firstOverrides: Partial<TimberAccountFactValue>,
      secondOverrides: Partial<TimberAccountFactValue>,
      returnAnswer?: TimberSection631a,
    ) => {
      const first = withValue<TimberAccountFactValue>(accountFact, firstOverrides);
      const second = withValue<TimberAccountFactValue>(
        accountFact,
        {
          name: "Ridge block",
          priorYearEnd: { quantity: 500, basis: 40000 },
          quantityLost: undefined,
          casualtyFmvDecrease: undefined,
          ...secondOverrides,
        },
        makeTimberAccountFactKey("ridge-block"),
      );
      const answer =
        returnAnswer === undefined
          ? []
          : [{ ...accountFact, id: "f-631a", key: TIMBER_SECTION_631A_KEY, value: returnAnswer }];
      const facts = [
        ...base.facts.map((fact) => (fact === accountFact ? first : fact)),
        second,
        ...answer,
      ];
      const filingInfo = resolveFilingInfo({
        facts: facts.map(({ key, value, category }) => ({ key, value, category })),
        decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
      });
      const ctx = {
        taxYear: base.taxYear,
        facts: makeFactsView(facts),
        decisions: makeDecisionsView(base.decisions),
        filingInfo,
      };
      missing = filingInfo.missingInputs?.["form-t-timber"] ?? [];
      return [0, 1].map((copyIndex) => {
        const form = evaluateForm(
          spec.formId,
          { ...ctx, filingInfo: spec.copies?.select(ctx.filingInfo, copyIndex) },
          catalog,
        );
        return (id: string) =>
          form.fields.find((field) => field.fieldId === `form-t-timber.${id}`)?.result;
      });
    };

    let missing: readonly string[] = [];
    const line18Fields = [
      "1.part2.18a_631a_election_yes",
      "1.part2.18a_631a_election_no",
      "1.part2.18b_631a_revoke_yes",
      "1.part2.18b_631a_revoke_no",
      "1.part2.18b_revocation_effective_date",
    ];

    // Contradictory section631aElection (false vs true)
    for (const byId of evalMulti(
      { section631aElection: false },
      { section631aElection: true, revokesSection631a: false },
    )) {
      expect(byId("1.part2.7_total_before_depletion_col_b")).toMatchObject({ ok: true });
      for (const id of line18Fields) {
        expect(byId(id)).toMatchObject({ ok: false });
        expect(byId(id)).not.toHaveProperty("unsupported");
      }
    }

    // Contradictory revokesSection631a (false vs true)
    for (const byId of evalMulti(
      { section631aElection: true, revokesSection631a: false },
      {
        section631aElection: true,
        revokesSection631a: true,
        revocationEffectiveDate: "2025-06-01",
      },
    )) {
      expect(byId("1.part2.7_total_before_depletion_col_b")).toMatchObject({ ok: true });
      for (const id of line18Fields) {
        expect(byId(id)).toMatchObject({ ok: false });
        expect(byId(id)).not.toHaveProperty("unsupported");
      }
    }

    // Contradictory revocationEffectiveDate
    for (const byId of evalMulti(
      {
        section631aElection: true,
        revokesSection631a: true,
        revocationEffectiveDate: "2025-01-01",
      },
      {
        section631aElection: true,
        revokesSection631a: true,
        revocationEffectiveDate: "2025-06-01",
      },
    )) {
      expect(byId("1.part2.7_total_before_depletion_col_b")).toMatchObject({ ok: true });
      for (const id of line18Fields) {
        expect(byId(id)).toMatchObject({ ok: false });
        expect(byId(id)).not.toHaveProperty("unsupported");
      }
    }

    expect(missing).toContain(TIMBER_SECTION_631A_KEY);

    // The return's answer prints on every copy and is no longer asked.
    for (const byId of evalMulti(
      { section631aElection: false },
      { section631aElection: true, revokesSection631a: false },
      { section631aElection: true, revokesSection631a: false },
    )) {
      expect(byId("1.part2.18a_631a_election_yes")).toMatchObject({ ok: true, value: true });
      expect(byId("1.part2.18b_631a_revoke_no")).toMatchObject({ ok: true, value: true });
    }
    expect(missing).not.toContain(TIMBER_SECTION_631A_KEY);

    // Consistent section631aElection + revocation across accounts stays valid
    for (const byId of evalMulti(
      { section631aElection: true, revokesSection631a: false },
      { section631aElection: true, revokesSection631a: false },
    )) {
      expect(byId("1.part2.18a_631a_election_yes")).toMatchObject({ ok: true, value: true });
      expect(byId("1.part2.18b_631a_revoke_no")).toMatchObject({ ok: true, value: true });
    }
  });
});

describe("copies (t-timber/copies.ts)", () => {
  const spec = getFormSpec("form-t-timber");
  const second = withValue<TimberAccountFactValue>(
    accountFact,
    {
      name: "Ridge block",
      priorYearEnd: { quantity: 500, basis: 40000 },
      quantityLost: undefined,
      casualtyFmvDecrease: undefined,
    },
    makeTimberAccountFactKey("ridge-block"),
  );
  const moreStands = Array.from({ length: 3 }, (_, index) =>
    withValue<TimberStandFactValue>(
      standFact,
      { standId: `EXTRA-${index}` },
      makeTimberStandFactKey(`extra-${index}`),
    ),
  );
  const facts = [...base.facts, second, ...moreStands];
  let catalog: Catalog;
  const ctx = {
    taxYear: base.taxYear,
    facts: makeFactsView(facts),
    decisions: makeDecisionsView(base.decisions),
    filingInfo: resolveFilingInfo({
      facts: facts.map(({ key, value, category }) => ({ key, value, category })),
      decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
    }),
  };

  beforeAll(async () => {
    spec.register?.();
    catalog = await loadFromFixtures([catalogPath(spec)]);
  });

  const copyValue = (index: number, id: string) => {
    const form = evaluateForm(
      spec.formId,
      { ...ctx, filingInfo: spec.copies?.select(ctx.filingInfo, index) },
      catalog,
    );
    const result = form.fields.find((field) => field.fieldId === `form-t-timber.${id}`)?.result;
    return result?.ok ? result.value : undefined;
  };

  it("two accounts and ten Part IV rows need two copies", () => {
    expect(spec.copies?.count(ctx.filingInfo)).toBe(2);
  });

  it("the second copy prints the second account and Part IV rows 8 to 10, and no totals", () => {
    expect(copyValue(1, "1.part2.1_block_and_account_name")).toBe("Ridge block");
    // (40,000 + 2,500 + 3,000 + 1,500) ÷ (500 + 60 + 90 + 50 + 20): no Part I timber joins it.
    expect(copyValue(1, "1.part2.8_unit_rate_col_b")).toBe("65.2778");
    expect(copyValue(1, "3.part4.1_row1_stand_id")).toBe("EXTRA-1");
    expect(copyValue(1, "3.part4.1_row4_stand_id")).toBeUndefined();
    expect(copyValue(1, "3.part4.2_total_expenditures")).toBeUndefined();
    expect(copyValue(1, "0.part1.1_block_and_account")).toBeUndefined();
  });

  it("the first copy's totals add every row", () => {
    // 12,900 on the fager return plus three more stands of 8,100.
    expect(copyValue(0, "3.part4.2_total_expenditures")).toBe(12900 + 3 * 8100);
  });
});
