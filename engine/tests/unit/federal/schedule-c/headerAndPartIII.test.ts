/*
 * Schedule C as the engine evaluates it: line F (3), line J, line 1's
 * statutory-employee box, line 4 and Part III, and the net profit of a
 * business that sells goods on Schedule 1 line 3 and Schedule SE line 2. The
 * tcb-us-008 consultant with one change to the business.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { tcbUs008Scenario as base } from "../../../scenarios/tcb-us-008/index.js";

const KEY = makeBusinessFactKey("consulting");
const W2_KEY = makeW2FactKey("employer-name");

type Change = (value: BusinessFactValue) => BusinessFactValue;

function evaluate(change: Change, w2Change: (w2: W2FactValue) => W2FactValue = (w2) => w2) {
  const facts: TaxFactRow[] = base.facts.map((fact) => {
    if (fact.key === KEY) return { ...fact, value: change(fact.value as BusinessFactValue) };
    if (fact.key === W2_KEY) return { ...fact, value: w2Change(fact.value as W2FactValue) };
    return fact;
  });
  const result = evaluateScenario({
    filing: { id: "schedule-c-header-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const resultOf = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = resultOf(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return {
    value: (id: string) => value("schedule-c", id),
    valueOf: value,
    unsupported: (id: string) => {
      const found = resultOf("schedule-c", id);
      return found && !found.ok && found.unsupported === true ? found.reason : undefined;
    },
    missing: result.forms.get("schedule-c")!.missingInputs,
  };
}

/* Goods sold from a shop: $12,000 of receipts and every Part III line, with the consultant's expenses and home office. */
const shop: Change = (value) => ({
  ...value,
  sellsGoods: true,
  grossReceipts: 12000,
  costOfGoodsSold: {
    inventoryMethods: ["cost", "lower_of_cost_or_market"],
    inventoryChange: false,
    beginningInventory: 1500,
    purchases: 6200,
    personalWithdrawals: 200,
    costOfLabor: 800,
    materialsAndSupplies: 300,
    otherCosts: 100,
    endingInventory: 1700,
  },
});

describe("line F (3), the other accounting method", () => {
  it("prints the method's name", () => {
    const form = evaluate((value) => ({
      ...value,
      accountingMethod: "other",
      otherAccountingMethod: "Hybrid",
    }));
    expect(form.value("0.line.f_other")).toBe(true);
    expect(form.value("0.line.f_other_specify")).toBe("Hybrid");
    expect(form.missing).toEqual([]);
  });

  it("asks for the name when it is missing", () => {
    const form = evaluate((value) => ({ ...value, accountingMethod: "other" }));
    expect(form.value("0.line.f_other_specify")).toBeUndefined();
    expect(form.missing).toEqual([KEY]);
  });

  it("is blank for the cash method, even with a stated name", () => {
    const form = evaluate((value) => ({ ...value, otherAccountingMethod: "Hybrid" }));
    expect(form.value("0.line.f_other_specify")).toBeUndefined();
  });
});

describe("line J, the required Forms 1099", () => {
  it.each([
    [
      "line I Yes, filed",
      { paymentsRequire1099: true, filedRequired1099: true },
      [true, false],
      [],
    ],
    [
      "line I Yes, not filed",
      { paymentsRequire1099: true, filedRequired1099: false },
      [false, true],
      [],
    ],
    ["line I Yes, no answer", { paymentsRequire1099: true }, [undefined, undefined], [KEY]],
    ["line I No: both boxes unchecked", { paymentsRequire1099: false }, [false, false], []],
    ["line I open", { paymentsRequire1099: undefined }, [undefined, undefined], []],
  ] as Array<[string, Partial<BusinessFactValue>, unknown[], string[]]>)(
    "%s",
    (_, change, boxes, missing) => {
      const form = evaluate((value) => ({ ...value, ...change }));
      expect([form.value("0.line.j_yes"), form.value("0.line.j_no")]).toEqual(boxes);
      expect(form.missing).toEqual(missing);
    },
  );
});

describe("line 1's statutory-employee box", () => {
  it("is unchecked for a business: a business fact is self-employment income", () => {
    expect(evaluate((value) => value).value("0.line.1_statutory_employee")).toBe(false);
  });

  it("is a gap when a W-2 on the return is a statutory employee's", () => {
    const form = evaluate(
      (value) => value,
      (w2) => ({ ...w2, box13: { ...w2.box13, statutoryEmployee: true } }),
    );
    expect(form.unsupported("0.line.1_statutory_employee")).toMatch(/Statutory employee/);
  });

  it("files Schedule C with the gap for a statutory W-2 and no business (schedule-c-F1)", () => {
    const facts = base.facts
      .filter((fact) => fact.category !== "self_employment" && !fact.key.includes("1099"))
      .map((fact) =>
        fact.key === W2_KEY
          ? {
              ...fact,
              value: {
                ...(fact.value as W2FactValue),
                box13: { ...(fact.value as W2FactValue).box13, statutoryEmployee: true },
              },
            }
          : fact,
      );
    const result = evaluateScenario({
      filing: { id: "statutory-only", taxYear: base.taxYear },
      facts,
      decisions: base.decisions,
      authEmail: null,
    });
    const form = result.forms.get("schedule-c");
    const box = form?.fields.find(
      (each) => each.fieldId === "schedule-c.0.line.1_statutory_employee",
    )?.result;
    expect(box && !box.ok && box.unsupported).toBe(true);
  });
});

describe("Part III and line 4", () => {
  it("fills lines 33 to 42 and line 4 for a business that sells goods", () => {
    const form = evaluate(shop);
    expect(form.value("1.line.33a_cost")).toBe(true);
    expect(form.value("1.line.33b_lower_of_cost_or_market")).toBe(true);
    expect(form.value("1.line.33c_other")).toBe(false);
    expect(form.value("1.line.34_inventory_change_yes")).toBe(false);
    expect(form.value("1.line.34_inventory_change_no")).toBe(true);
    const lines = ["35", "36", "37", "38", "39", "40", "41", "42"].map((line) =>
      form.value(`1.line.${line}`),
    );
    expect(lines).toEqual([1500, 6000, 800, 300, 100, 8700, 1700, 7000]);
    expect(form.value("0.line.4")).toBe(7000);
    expect(form.value("0.line.5")).toBe(5000);
    expect(form.missing).toEqual([]);
  });

  it("fills Part II for a business that sells goods", () => {
    const form = evaluate(shop);
    expect(form.value("0.line.18")).toBe(250);
    expect(form.value("0.line.9")).toBe(196);
    expect(form.value("1.line.48_amount_1")).toBe(982);
  });

  it("sends the net profit to Schedule 1 line 3 and Schedule SE line 2", () => {
    const form = evaluate(shop);
    const line31 = form.value("0.line.31");
    expect(typeof line31).toBe("number");
    expect(form.valueOf("schedule-1", "0.line.3")).toBe(line31);
    expect(form.valueOf("schedule-se", "0.line.2")).toBe(line31);
  });

  it("waits for the Part III answers, with line 5", () => {
    const form = evaluate((value) => ({ ...value, sellsGoods: true }));
    expect(form.missing).toEqual([KEY]);
    expect(form.value("0.line.4")).toBeUndefined();
    expect(form.value("0.line.5")).toBeUndefined();
    expect(form.value("1.line.42")).toBeUndefined();
  });

  it("makes a checked 33c and a line 34 Yes gaps: each needs an attached explanation", () => {
    const form = evaluate((value) => {
      const goods = shop(value);
      return {
        ...goods,
        costOfGoodsSold: {
          ...goods.costOfGoodsSold,
          inventoryMethods: ["other" as const],
          inventoryChange: true,
        },
      };
    });
    expect(form.unsupported("1.line.33c_other")).toMatch(/attached explanation/);
    expect(form.unsupported("1.line.34_inventory_change_yes")).toMatch(/attached explanation/);
    expect(form.value("1.line.34_inventory_change_no")).toBe(false);
    expect(form.value("1.line.33a_cost")).toBe(false);
    // The amounts do not wait for the explanations.
    expect(form.value("0.line.4")).toBe(7000);
  });

  it("is blank for a business that sells no goods", () => {
    const form = evaluate((value) => value);
    const partIII = ["33a_cost", "34_inventory_change_no", "35", "40", "42"].map((id) =>
      form.value(`1.line.${id}`),
    );
    expect(partIII).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect(form.value("0.line.4")).toBeUndefined();
  });
});
