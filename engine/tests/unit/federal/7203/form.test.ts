/*
 * Form 7203 on a whole return, with the made-up coiren scenario as the base:
 * the header items, the loan columns, the cases the engine does not print,
 * and who files.
 */

import { describe, expect, it } from "vitest";
import {
  makeK1HoldingFactKey,
  makeSCorporationK1FactKey,
  makeStockBasisFactKey,
  type K1HoldingFactValue,
  type SCorporationK1FactValue,
  type StockBasisAnswers,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { BINDERY_ID } from "../../../scenarios/synthetic/coiren/facts.js";
import { coirenScenario as base } from "../../../scenarios/synthetic/coiren/index.js";

const HOLDING_KEY = makeK1HoldingFactKey(BINDERY_ID);
const K1_KEY = makeSCorporationK1FactKey(BINDERY_ID);
const ANSWERS_KEY = makeStockBasisFactKey(K1_KEY);
const factOf = (key: string) => base.facts.find((fact) => fact.key === key)!;
const baseHolding = factOf(HOLDING_KEY).value as K1HoldingFactValue;
const baseK1 = factOf(K1_KEY).value as SCorporationK1FactValue;
const baseAnswers = factOf(ANSWERS_KEY).value as StockBasisAnswers;

interface Changes {
  answers?: Partial<StockBasisAnswers>;
  k1?: Partial<SCorporationK1FactValue>;
  holding?: Partial<K1HoldingFactValue>;
}

function evaluate({ answers = {}, k1 = {}, holding = {} }: Changes = {}) {
  const replaced = (fact: TaxFactRow): TaxFactRow => {
    if (fact.key === HOLDING_KEY) return { ...fact, value: { ...baseHolding, ...holding } };
    if (fact.key === K1_KEY) return { ...fact, value: { ...baseK1, ...k1 } };
    if (fact.key === ANSWERS_KEY) return { ...fact, value: { ...baseAnswers, ...answers } };
    return fact;
  };
  const result = evaluateScenario({
    filing: { id: "form-7203-test", taxYear: base.taxYear },
    facts: base.facts.map(replaced),
    decisions: base.decisions,
    authEmail: null,
  });
  const result7203 = (id: string) =>
    result.forms.get("form-7203")?.fields.find((field) => field.fieldId === `form-7203.${id}`)
      ?.result;
  return {
    result,
    value: (id: string) => {
      const found = result7203(id);
      if (!found) return "(none)";
      if (found.ok) return found.value;
      return found.unsupported === true ? "(gap)" : undefined;
    },
    gap: (id: string) => {
      const found = result7203(id);
      return found !== undefined && !found.ok && found.unsupported === true;
    },
  };
}

describe("The header items (irs-7203-inst-2025::sec::item-c::b01 to ::item-e::b01)", () => {
  it("prints the other method, leaves item C blank and item E unchecked", () => {
    const run = evaluate();
    expect(run.value("0.header.d5_other")).toBe(true);
    expect(run.value("0.header.d5_other_description")).toBe("LLC interest converted to stock");
    expect(run.value("0.header.c_stock_block")).toBeUndefined();
    expect(run.value("0.header.e_section_1367_election")).toBe(false);
  });

  it("asks for the method when the stock came some other way and none is given", () => {
    const run = evaluate({ answers: { stockAcquiredDescription: undefined } });
    expect(run.value("0.header.d5_other_description")).toBeUndefined();
    expect(pendingInputs(run.result).pendingFacts).toContain(ANSWERS_KEY);
  });

  it("a sale of part of the stock asks for it, then files a first form for the shares sold", () => {
    const waiting = evaluate({ k1: { sharesAtEnd: 600 } });
    expect(pendingInputs(waiting.result).pendingFacts).toContain(HOLDING_KEY);
    const partialDisposal = { date: "2025-07-24", basisAtStart: 2000, distributions: 0 };
    const run = evaluate({ k1: { sharesAtEnd: 600 }, holding: { partialDisposal } });
    expect(run.value("0.header.c_stock_block")).toBe(
      "400 shares disposed of on 2025-07-24: from the start of the year to that day",
    );
    expect(run.value("0.line.1_stock_basis_beginning")).toBe(2000);
    expect(run.value("0.line.16_loan_balance_beginning_col_d")).toBeUndefined();
    expect(run.value("1.line.47_total_loss_col_e")).toBeUndefined();
  });
});

describe("The election (item E, line 13)", () => {
  it("checks item E, leaves line 8a blank and puts the nondeductible expenses on line 13", () => {
    const run = evaluate({ answers: { section1367Election: true } });
    expect(run.value("0.header.e_section_1367_election")).toBe(true);
    expect(run.value("0.line.8a_nondeductible_expenses")).toBeUndefined();
    expect(run.value("0.line.10_stock_basis_before_loss_items")).toBe(31450);
    expect(run.value("0.line.13_other_items_decrease_basis")).toBe(1100);
  });

  it("line 7 at 0 skips line 13, and the loan takes the loss before the expenses", () => {
    /*
     * "If the result is zero or less, enter -0-, skip lines 8 through 14"
     * (irs-7203-face-2025::sec::face-part-i::b01); the order is DECISIONS.md 7203-1.
     */
    const run = evaluate({
      answers: {
        section1367Election: true,
        adjustments: undefined,
        loans: [{ kind: "formal_note", balanceAtStart: 1000, debtBasisAtStart: 1000 }],
      },
      holding: { stockBasisAtStart: 0, capitalContributions: undefined, carriedLosses: undefined },
      k1: {
        boxes: [
          { box: "1", amount: -1000 },
          { box: "16", code: "C", amount: 800 },
        ],
        section199A: { ...baseK1.section199A!, qualifiedBusinessIncome: -1000 },
      },
    });
    expect(run.value("0.line.7_stock_basis_after_distributions")).toBe(0);
    expect(run.value("0.line.13_other_items_decrease_basis")).toBeUndefined();
    expect(run.value("0.line.15_stock_basis_end")).toBe(0);
    expect(run.value("1.line.28_nondeductible_expenses_excess_col_d")).toBeUndefined();
    expect(run.value("1.line.30_allowable_losses_excess_col_d")).toBe(1000);
    expect(run.value("1.line.47_total_loss_col_d")).toBe(1000);
  });
});

describe("The loan columns (irs-7203-inst-2025::sec::part-ii::b01)", () => {
  it("one column for each loan, the kind boxes checked, column (d) the total", () => {
    const run = evaluate();
    expect(run.value("0.line.section_a_formal_note_col_b")).toBe(true);
    expect(run.value("0.line.section_a_open_account_col_c")).toBe(true);
    expect(run.value("1.line.25_repayment_basis_ratio_col_a")).toBe("1.0000");
    expect(run.value("1.line.25_repayment_basis_ratio_col_b")).toBeUndefined();
    expect(run.value("1.line.30_allowable_losses_excess_col_d")).toBe(23000);
  });

  it("the holding's older one-total answers fill column (a) and leave the kind boxes blank", () => {
    const run = evaluate({
      answers: { loans: undefined },
      holding: { loanBalanceAtStart: 33000, newLoans: 2000, debtBasisAtStart: 27000 },
    });
    expect(run.value("0.line.16_loan_balance_beginning_col_a")).toBe(33000);
    expect(run.value("0.line.16_loan_balance_beginning_col_d")).toBe(33000);
    expect(run.value("0.line.19_principal_debt_repayment_col_a")).toBe(6000);
    expect(run.value("0.line.section_a_formal_note_col_a")).toBeUndefined();
    expect(run.value("0.line.16_loan_balance_beginning_col_b")).toBeUndefined();
  });

  it("more than three loans: the three columns are a gap, column (d) still adds every loan", () => {
    const fourth = { kind: "formal_note" as const, balanceAtStart: 1000, debtBasisAtStart: 1000 };
    const run = evaluate({ answers: { loans: [...(baseAnswers.loans ?? []), fourth] } });
    expect(run.gap("0.line.16_loan_balance_beginning_col_a")).toBe(true);
    expect(run.value("0.line.16_loan_balance_beginning_col_d")).toBe(34000);
  });

  it("a K-1 repayment with no loans stated waits for the Form 7203 answers", () => {
    const run = evaluate({ answers: { loans: undefined } });
    expect(run.value("0.line.16_loan_balance_beginning_col_d")).toBeUndefined();
    expect(pendingInputs(run.result).pendingFacts).toContain(ANSWERS_KEY);
  });
});

describe("Who files", () => {
  it("no S corporation K-1: the form does not file and the rest of the return keeps its values", () => {
    const withK1 = evaluate();
    const without = evaluateScenario({
      filing: { id: "form-7203-test", taxYear: base.taxYear },
      facts: base.facts.filter((fact) => ![K1_KEY, HOLDING_KEY, ANSWERS_KEY].includes(fact.key)),
      decisions: base.decisions,
      authEmail: null,
    });
    const form = without.forms.get("form-7203");
    expect(form?.mustFile.ok && form.mustFile.value).toBe(false);
    const wages = (run: typeof without) =>
      run.forms.get("form-1040")?.fields.find((field) => field.fieldId === "form-1040.line.1a")
        ?.result;
    expect(wages(without)).toEqual(wages(withK1.result));
  });
});
