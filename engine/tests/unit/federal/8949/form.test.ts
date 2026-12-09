/*
 * Form 8949 columns (f) and (g) on a whole return: the made-up jonan
 * scenario is the base. Each case changes the sales and reads Form 8949's
 * first copy and Schedule D. Also: "no adjustment, nothing changes", the
 * cases where column (g) cannot print, the digital asset description, the
 * pages over 11 rows, and the qualified opportunity fund rows.
 */

import { describe, expect, it } from "vitest";
import {
  makeForm8949BoxDecisionKey,
  makeReportedBasisFactKey,
  makeTradeFactKey,
  type Form8949Box,
  type TradeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form8949Spec } from "../../../../src/federal/8949/spec.js";
import type { FilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { jonanScenario as base } from "../../../scenarios/synthetic/jonan/index.js";
import { larelleScenario } from "../../../scenarios/synthetic/larelle/index.js";

const UNSUPPORTED = { ok: false, unsupported: true };
const isTrade = (fact: TaxFactRow) => fact.category === "investment_income";
const otherFacts = base.facts.filter((fact) => !isTrade(fact));
const template = base.facts.find(isTrade)!;
const isBoxDecision = (row: AIDecisionRow) => row.decisionKey.endsWith(".form_8949_box");
const otherDecisions = base.decisions.filter((row) => !isBoxDecision(row));

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const tradeFact = (trade: TradeFactValue): TaxFactRow => ({
  ...template,
  id: `f-${trade.tradeId}`,
  key: makeTradeFactKey("test-broker", trade.tradeId),
  value: trade,
});

const SALE: TradeFactValue = {
  tradeId: "s-1",
  description: "TEST CORP",
  quantity: 10,
  dateAcquired: "01/02/25",
  dateSold: "06/02/25",
  proceeds: 5000,
  costBasis: 6000,
};

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8949-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { result, field, value };
}

/* One sale in one box, with its box decision. */
function oneSale(trade: Partial<TradeFactValue>, box: Form8949Box = "partI.boxA") {
  const sale = { ...SALE, ...trade };
  return evaluate(
    [...otherFacts, tradeFact(sale)],
    [...otherDecisions, decision(makeForm8949BoxDecisionKey(sale.tradeId), box)],
  );
}

describe("the jonan return", () => {
  const run = evaluate(base.facts, base.decisions);

  it("prints seven copies: box A over two pages, one page for each other box", () => {
    const info = run.result.filingInfo as FilingInfo;
    expect(form8949Spec.copies?.count(info)).toBe(7);
    const second = info.form8949Copies?.[1];
    expect(second?.partI?.box).toBe("partI.boxA");
    expect(second?.partI?.rows.map((row) => row.trade.tradeId)).toEqual(["trb-a-12"]);
    expect(second?.partI?.rows[0].adjustment).toEqual({ code: "E", amount: -35.2 });
    expect(second?.partII?.box).toBe("partII.boxE");
    expect(info.form8949Copies?.[6]?.partII).toBeUndefined();
  });

  it("the box totals keep the cents for Schedule D", () => {
    const totals = (run.result.filingInfo as FilingInfo).form8949BoxTotals?.["partI.boxA"];
    expect(totals?.proceeds).toBeCloseTo(16700.4);
    expect(totals?.adjustment).toBeCloseTo(764.8);
    expect(totals?.adjusted).toBe(true);
  });

  it("Schedule D column (g) takes each box pair's total", () => {
    expect(run.value("schedule-d", "0.line.1b_adjustments")).toBe(765);
    expect(run.value("schedule-d", "0.line.2_adjustments")).toBe(-12);
    // No box C or I row has an adjustment: the box C and I sales print net proceeds.
    expect(run.value("schedule-d", "0.line.3_adjustments")).toBeUndefined();
    expect(run.value("schedule-d", "0.line.3_proceeds")).toBe(6350);
    expect(run.value("schedule-d", "0.line.8b_adjustments")).toBe(260);
    expect(run.value("schedule-d", "0.line.9_adjustments")).toBe(-2000);
    expect(run.value("schedule-d", "0.line.10_adjustments")).toBe(-5000);
    expect(run.value("schedule-d", "0.line.10_proceeds")).toBe(29450);
  });

  it("each Schedule D line's (h) is (d) − (e) + (g) (irs-8949-inst-2025::sec::line-2::b01)", () => {
    for (const line of ["1b", "2", "3", "8b", "9", "10"]) {
      const amount = (column: string) =>
        (run.value("schedule-d", `0.line.${line}_${column}`) as number | undefined) ?? 0;
      expect(amount("gain_loss")).toBe(amount("proceeds") - amount("cost") + amount("adjustments"));
    }
  });
});

describe("no adjustment, nothing changes", () => {
  const plain = base.facts.map((fact) => {
    if (!isTrade(fact)) return fact;
    const {
      adjustmentCode: _code,
      adjustmentAmount: _amount,
      ...trade
    } = fact.value as TradeFactValue;
    return { ...fact, value: trade };
  });
  const run = evaluate(plain, base.decisions);

  it("columns (f) and (g) are blank, and the totals of (g) are 0", () => {
    expect(run.value("form-8949", "0.part1.row11_adjustment_code")).toBeUndefined();
    expect(run.value("form-8949", "0.part1.row11_adjustment_amount")).toBeUndefined();
    expect(run.value("form-8949", "0.part1.row11_gain_loss")).toBe(-800);
    expect(run.value("form-8949", "0.part1.totals_adjustment_amount")).toBe(0);
    expect(run.value("form-8949", "0.part1.totals_gain_loss")).toBe(200);
  });

  it("Schedule D lines 1b, 2, 8b and 9 hold 0; lines 3 and 10 stay blank", () => {
    for (const line of ["1b", "2", "8b", "9"]) {
      expect(run.value("schedule-d", `0.line.${line}_adjustments`)).toBe(0);
    }
    expect(run.value("schedule-d", "0.line.3_adjustments")).toBeUndefined();
    expect(run.value("schedule-d", "0.line.10_adjustments")).toBeUndefined();
    /*
     * 19,613 less every adjustment, 765 − 12 + 260 − 2,000 − 5,000 = −5,987, and less the
     * box L fee the engine nets into proceeds (−50): with no code E, (d) is 9,500.
     */
    expect(run.value("schedule-d", "1.line.16_combined_gain_loss")).toBe(19613 + 5987 + 50);
  });
});

describe("column (g) that cannot print", () => {
  it("a code that needs an amount and has none holds the row, the page and the Schedule D line", () => {
    const run = oneSale({ adjustmentCode: "H" }, "partII.boxF");
    expect(run.value("form-8949", "1.part2.row1_adjustment_code")).toBe("H");
    expect(run.field("form-8949", "1.part2.row1_adjustment_amount")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-8949", "1.part2.row1_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-8949", "1.part2.totals_adjustment_amount")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-8949", "1.part2.totals_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", "0.line.10_adjustments")).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", "0.line.10_gain_loss")).toMatchObject(UNSUPPORTED);
  });

  it("an amount with no code prints the amount; only column (f) is a gap", () => {
    const run = oneSale({ adjustmentAmount: 1000 });
    expect(run.field("form-8949", "0.part1.row1_adjustment_code")).toMatchObject(UNSUPPORTED);
    expect(run.value("form-8949", "0.part1.row1_adjustment_amount")).toBe(1000);
    expect(run.value("form-8949", "0.part1.row1_gain_loss")).toBe(0);
    expect(run.value("schedule-d", "0.line.1b_adjustments")).toBe(1000);
  });

  it("code B with box E holds -0-; with box D it needs the worksheet's amount", () => {
    const boxE = oneSale({ adjustmentCode: "B" }, "partII.boxE");
    expect(boxE.value("form-8949", "1.part2.row1_adjustment_amount")).toBe(0);
    expect(boxE.value("schedule-d", "0.line.9_adjustments")).toBe(0);
    const boxD = oneSale({ adjustmentCode: "B" }, "partII.boxD");
    expect(boxD.field("form-8949", "1.part2.row1_adjustment_amount")).toMatchObject(UNSUPPORTED);
  });

  /*
   * A bond sold with accrued market discount: the worksheet's $500 is negative in column (g)
   * and "Also, report it as interest income" (irs-8949-inst-2025::sec::part-ii::b44). The
   * engine does not carry it to interest, so the capital gain line is a gap, not $500 less.
   */
  it("code D with an amount holds the row and Schedule D line 8b; with -0- it prints", () => {
    const bond = { proceeds: 10000, costBasis: 9000, adjustmentCode: "D" };
    const gap = oneSale({ ...bond, adjustmentAmount: -500 }, "partII.boxD");
    expect(gap.value("form-8949", "1.part2.row1_adjustment_code")).toBe("D");
    expect(gap.field("form-8949", "1.part2.row1_adjustment_amount")).toMatchObject(UNSUPPORTED);
    expect(gap.field("schedule-d", "0.line.8b_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(gap.field("form-8949", "1.part2.row1_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(gap.field("form-8949", "1.part2.totals_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(gap.field("schedule-d", "0.line.8b_adjustments")).toMatchObject(UNSUPPORTED);
    const included = oneSale({ ...bond, adjustmentAmount: 0 }, "partII.boxD");
    expect(included.value("form-8949", "1.part2.row1_adjustment_amount")).toBe(0);
    expect(included.value("schedule-d", "0.line.8b_gain_loss")).toBe(1000);
  });

  /*
   * Code O is "You have an adjustment not explained earlier in this column"
   * (irs-8949-inst-2025::sec::part-ii::b40), which prints in column (g) and
   * flows into column (h) and Schedule D. Only a contingent payment debt
   * instrument (b12, b38; contingentPaymentDebt: true) stays a gap.
   */
  it("code O general adjustment flows to Form 8949 and Schedule D; CPDI stays a gap", () => {
    const general = oneSale(
      { proceeds: 12000, costBasis: 4000, adjustmentCode: "O", adjustmentAmount: -7500 },
      "partI.boxA",
    );
    expect(general.value("form-8949", "0.part1.row1_adjustment_code")).toBe("O");
    expect(general.value("form-8949", "0.part1.row1_adjustment_amount")).toBe(-7500);
    expect(general.value("form-8949", "0.part1.row1_gain_loss")).toBe(500);
    expect(general.value("form-8949", "0.part1.totals_adjustment_amount")).toBe(-7500);
    expect(general.value("form-8949", "0.part1.totals_gain_loss")).toBe(500);
    expect(general.value("schedule-d", "0.line.1b_adjustments")).toBe(-7500);
    expect(general.value("schedule-d", "0.line.1b_gain_loss")).toBe(500);

    const cpdi = oneSale(
      {
        proceeds: 10000,
        costBasis: 9000,
        adjustmentCode: "O",
        adjustmentAmount: -1000,
        contingentPaymentDebt: true,
      },
      "partII.boxD",
    );
    expect(cpdi.value("form-8949", "1.part2.row1_adjustment_code")).toBe("O");
    expect(cpdi.field("form-8949", "1.part2.row1_adjustment_amount")).toMatchObject(UNSUPPORTED);
    expect(cpdi.field("form-8949", "1.part2.row1_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(cpdi.field("schedule-d", "0.line.8b_adjustments")).toMatchObject(UNSUPPORTED);
    expect(cpdi.field("schedule-d", "0.line.8b_gain_loss")).toMatchObject(UNSUPPORTED);
  });
});

describe("column (a) of a digital asset (irs-8949-inst-2025::sec::part-ii::b15)", () => {
  it("prints the units and the name, with no share count", () => {
    const run = oneSale({ description: "ETH (Ether)", quantity: 0.25 }, "partI.boxG");
    expect(run.value("form-8949", "0.part1.row1_description")).toBe("0.25 ETH (Ether)");
    expect(run.value("form-8949", "0.part1.box_g_short_term_1099da_basis_reported")).toBe(true);
    expect(run.value("form-8949", "0.part1.box_a_short_term_basis_reported")).toBeUndefined();
    expect(run.value("schedule-d", "0.line.1b_proceeds")).toBe(5000);
  });
});

/* Law audit 8949-F11: no "sh" on property that is not stock, nor on a digital asset's units. */
describe("column (a) of property that is not stock (irs-8949-inst-2025::sec::part-ii::b15)", () => {
  it("prints the description alone, and the sale asks for no count", () => {
    const run = oneSale(
      { description: "US TREASURY NOTE 4.25% 2027", quantity: 10000, noShareCount: true },
      "partI.boxA",
    );
    expect(run.value("form-8949", "0.part1.row1_description")).toBe("US TREASURY NOTE 4.25% 2027");
    expect(
      pendingInputs(run.result).pendingFacts.filter((key) => key.endsWith(".quantity")),
    ).toEqual([]);
  });

  it("prints a digital asset's description that starts with its units as it is", () => {
    const run = oneSale({ description: "0.5 BTC", quantity: undefined }, "partI.boxG");
    expect(run.value("form-8949", "0.part1.row1_description")).toBe("0.5 BTC");
    expect(run.value("form-8949", "0.part1.row1_gain_loss")).toBe(-1000);
  });
});

describe("a digital asset sale with no Form 1099-DA (irs-8949-inst-2025::sec::part-ii::b17)", () => {
  it("prints its net proceeds in (d), (f) and (g) blank, and Schedule D line 3 the same", () => {
    const run = oneSale(
      {
        description: "DOT (Polkadot)",
        quantity: 30,
        proceeds: 1500,
        costBasis: 1800,
        adjustmentCode: "E",
        adjustmentAmount: -25,
      },
      "partI.boxI",
    );
    expect(run.value("form-8949", "0.part1.row1_proceeds")).toBe(1475);
    expect(run.value("form-8949", "0.part1.row1_adjustment_code")).toBeUndefined();
    expect(run.value("form-8949", "0.part1.row1_adjustment_amount")).toBeUndefined();
    expect(run.value("form-8949", "0.part1.row1_gain_loss")).toBe(-325);
    expect(run.value("form-8949", "0.part1.totals_proceeds")).toBe(1475);
    expect(run.value("schedule-d", "0.line.3_proceeds")).toBe(1475);
    expect(run.value("schedule-d", "0.line.3_gain_loss")).toBe(-325);
  });
});

describe("qualified opportunity fund rows (Form 8997) that Form 8949 does not print", () => {
  const shortSale = (fact: TaxFactRow) => fact.key.endsWith(".trades.mesa-short");

  it("with no box C or I page, the box A page's column (g) names the rows and (h) stays", () => {
    const run = evaluate(larelleScenario.facts, larelleScenario.decisions);
    expect(run.field("form-8949", "0.part1.totals_adjustment_amount")).toMatchObject(UNSUPPORTED);
    expect(run.value("form-8949", "0.part1.totals_gain_loss")).toBe(20000);
  });

  it("a box C page holds the rows: its (g) and (h) totals are gaps", () => {
    const tradeId = (larelleScenario.facts.find(shortSale)!.value as TradeFactValue).tradeId;
    const run = evaluate(larelleScenario.facts, [
      ...larelleScenario.decisions,
      decision(makeForm8949BoxDecisionKey(tradeId), "partI.boxC"),
    ]);
    expect(run.value("form-8949", "0.part1.box_c_short_term_not_on_1099b")).toBe(true);
    expect(run.field("form-8949", "0.part1.totals_adjustment_amount")).toMatchObject(UNSUPPORTED);
    expect(run.field("form-8949", "0.part1.totals_gain_loss")).toMatchObject(UNSUPPORTED);
    // Schedule D line 3 adds the box C sale and the QOF rows: 32,000 − 12,000 + 0.
    expect(run.value("schedule-d", "0.line.3_adjustments")).toBe(0);
    expect(run.value("schedule-d", "0.line.3_gain_loss")).toBe(20000);
  });
});

/*
 * Column (g) reaches column (h) and Schedule D (law audit 8949-F1): "First,
 * subtract the cost or other basis in column (e) from the proceeds (sales
 * price) in column (d). Then take into account any adjustments in column (g)"
 * (irs-8949-inst-2025::sec::part-ii::b40).
 */
describe("column (g) changes column (h) and Schedule D", () => {
  it("a $2,000 wash sale loss disallowed (code W) leaves no loss", () => {
    const run = oneSale({
      proceeds: 5000,
      costBasis: 7000,
      adjustmentCode: "W",
      adjustmentAmount: 2000,
    });
    expect(run.value("form-8949", "0.part1.row1_gain_loss")).toBe(0);
    expect(run.value("form-8949", "0.part1.totals_gain_loss")).toBe(0);
    expect(run.value("schedule-d", "0.line.1b_adjustments")).toBe(2000);
    expect(run.value("schedule-d", "0.line.1b_gain_loss")).toBe(0);
  });

  it("a +$800 basis correction (code B, box A) on $1,000 proceeds and $900 basis gives $900", () => {
    const run = oneSale({
      proceeds: 1000,
      costBasis: 900,
      adjustmentCode: "B",
      adjustmentAmount: 800,
    });
    expect(run.value("form-8949", "0.part1.row1_gain_loss")).toBe(900);
    expect(run.value("schedule-d", "0.line.1b_gain_loss")).toBe(900);
  });
});

/*
 * A sale whose term or basis is not known waits (law audit 8949-F5, 8949-F6):
 * its row and its box's totals are blank, Schedule D's line for the box is
 * blank, and the engine asks for the answer.
 */
describe("a sale that waits for its term or its basis", () => {
  const unboxed = (trade: Partial<TradeFactValue>) =>
    evaluate([...otherFacts, tradeFact({ ...SALE, ...trade })], otherDecisions);

  it("a VARIOUS acquisition date with no box asks for the box", () => {
    const run = unboxed({ dateAcquired: "VARIOUS" });
    const pending = pendingInputs(run.result);
    expect(pending.pendingDecisions).toContain(makeForm8949BoxDecisionKey("s-1"));
    expect(run.value("form-8949", "0.part1.row1_gain_loss")).toBeUndefined();
    expect(run.value("form-8949", "0.part1.totals_gain_loss")).toBeUndefined();
    expect(run.value("schedule-d", "0.line.1b_gain_loss")).toBeUndefined();
  });

  it("a sale with no basis asks for it; with the stated basis it prints", () => {
    const noBasis = oneSale({ costBasis: undefined }, "partII.boxE");
    const basisKey = makeReportedBasisFactKey("test-broker", "s-1");
    expect(pendingInputs(noBasis.result).pendingFacts).toContain(basisKey);
    expect(noBasis.value("form-8949", "1.part2.row1_cost_basis")).toBeUndefined();
    expect(noBasis.value("form-8949", "1.part2.row1_gain_loss")).toBeUndefined();
    expect(noBasis.value("schedule-d", "0.line.9_gain_loss")).toBeUndefined();
    const reported: TaxFactRow = {
      ...template,
      id: "f-basis",
      key: basisKey,
      category: "capital_gains",
      value: 4000,
    };
    const stated = evaluate(
      [...otherFacts, tradeFact({ ...SALE, costBasis: undefined }), reported],
      [...otherDecisions, decision(makeForm8949BoxDecisionKey("s-1"), "partII.boxE")],
    );
    expect(pendingInputs(stated.result).pendingFacts).not.toContain(basisKey);
    expect(stated.value("form-8949", "1.part2.row1_gain_loss")).toBe(1000);
    expect(stated.value("schedule-d", "0.line.9_gain_loss")).toBe(1000);
  });
});
