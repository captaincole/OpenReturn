/*
 * The loss bound of a business's Form 4797 sales, for the home office's gross
 * income limit (law audit schedule-c-F19): adjusted basis plus selling expenses.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeBusinessPropertySaleFactKey,
  type BusinessFactValue,
  type BusinessPropertySaleFactValue,
} from "../../../../src/facts/index.js";
import { withForm4797Sales } from "../../../../src/federal/schedule-c/homeOfficeSales.js";

const business = { key: makeBusinessFactKey("consulting"), value: {} as BusinessFactValue };

const sale = (value: Partial<BusinessPropertySaleFactValue>) => ({
  key: makeBusinessPropertySaleFactKey(value.description ?? "desk"),
  category: "other",
  value: {
    description: "desk",
    kind: "section_1245",
    dateAcquired: "2022-01-10",
    dateSold: "2025-06-01",
    costOrOtherBasis: 3000,
    depreciationAllowed: 2200,
    expenseOfSale: 200,
    ...value,
  },
});

describe("withForm4797Sales", () => {
  it("adds adjusted basis and selling expenses of each sale that names the business", () => {
    const [marked] = withForm4797Sales(
      [business],
      [sale({ businessId: "consulting" }), sale({ description: "lathe", businessId: "other" })],
    );
    expect(marked!.value.form4797Sales).toEqual({ lossBound: 1000, homeGainPossible: false });
  });

  it("marks a sale of real property as one that can be of the home", () => {
    const [marked] = withForm4797Sales(
      [business],
      [sale({ kind: "section_1250", businessId: "consulting" })],
    );
    expect(marked!.value.form4797Sales?.homeGainPossible).toBe(true);
  });

  it("leaves a business no sale names unmarked", () => {
    const [marked] = withForm4797Sales([business], [sale({ businessId: "other" })]);
    expect(marked!.value.form4797Sales).toBeUndefined();
  });
});
