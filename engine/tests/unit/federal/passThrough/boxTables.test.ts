import { describe, expect, it } from "vitest";
import type {
  K1FactValue,
  K1Form,
  K1HoldingFactValue,
  Section199AStatement,
  StockBasisAnswers,
} from "../../../../src/facts/index.js";
import { rowFor, type BoxRow } from "../../../../src/federal/passThrough/boxTable.js";
import { labelOf } from "../../../../src/federal/passThrough/itemTypes.js";
import {
  BOX_TABLES,
  itemsOf,
  type PassThroughEntity,
} from "../../../../src/federal/passThrough/items.js";
import { routeEntities, routeOf } from "../../../../src/federal/passThrough/routing.js";
import { passThroughGaps } from "../../../../src/federal/schedule-e/partII.js";

const FORMS: K1Form[] = ["1120-S", "1065", "8865", "1041"];

const STATEMENT: Section199AStatement = {
  qualifiedBusinessIncome: 1000,
  w2Wages: 0,
  qualifiedPropertyUbia: 0,
  specifiedService: false,
};

/* A K-1 holding one box of the row, its owner a material participant. */
function entityFor(form: K1Form, row: BoxRow, amount: number): PassThroughEntity {
  const k1 = {
    form,
    entityName: `Row ${row.box} ${row.code ?? ""} Co.`,
    entityEin: "00-0000000",
    boxes: [{ box: row.box, code: row.code, amount }],
    ...(row.type === "section_199a_information" ? { section199A: STATEMENT } : {}),
  } as K1FactValue;
  const holding: K1HoldingFactValue = {
    owner: "taxpayer",
    materiallyParticipated: true,
    realEstateProfessional: false,
    netIncomeSource: "none",
    activelyParticipated: false,
    stockBasisAtStart: 50000,
    partnershipBasisAtStart: 50000,
    foreignLiabilitiesAtStart: {},
    foreignLiabilitiesAtEnd: {},
    allInvestmentAtRisk: true,
  };
  /* The Form 7203 answers: one loan at full basis, and no basis effect of a credit. */
  const stockBasis: StockBasisAnswers = {
    loans: [{ kind: "formal_note", balanceAtStart: 5000, debtBasisAtStart: 5000 }],
    adjustments: { businessCreditReduction: 0, creditRecapture: 0 },
  };
  const key = `k1.test.${row.box}${row.code ?? ""}`;
  return {
    key,
    holdingKey: "k1.holding.test",
    form,
    name: k1.entityName,
    ein: k1.entityEin,
    k1,
    holding,
    stockBasis,
    items: itemsOf(key, k1),
    priorYearItems: [],
  };
}

const CONTEXT = {
  filingStatus: "single" as const,
  otherBusinessLosses: { scheduleCLosses: 0, rentalLosses: 0, unknownKeys: [] },
  passiveRentals: { part4: [], part5: [], waitingKeys: [] },
};

const gapInfo = (entity: PassThroughEntity) => ({
  passThroughEntities: [entity],
  passThroughLimitContext: CONTEXT,
});

const rowName = (form: K1Form, row: BoxRow) =>
  `${form} box ${row.box}${row.code ? ` code ${row.code}` : ""} (${row.type})`;

const cases = FORMS.flatMap((form) =>
  BOX_TABLES[form].map((row) => ({ form, row, name: rowName(form, row) })),
);

describe("every row of the three K-1 box tables is routed or reported", () => {
  it.each(cases)("$name", ({ form, row }) => {
    for (const amount of [1000, -1000]) {
      const entity = entityFor(form, row, amount);
      const [routed] = routeEntities([entity], CONTEXT);
      // A full holding never leaves a single box waiting.
      expect(routed.kind).not.toBe("waiting");
      if (routed.kind === "routed") {
        // Only a row with a route, and only an amount the limits let through.
        expect(routeOf(form, row.type)).toBeDefined();
        expect(passThroughGaps(gapInfo(entity))).toEqual([]);
        continue;
      }
      // Reported: line 41's reason names the entity and the item type.
      const gaps = passThroughGaps(gapInfo(entity));
      expect(gaps.length).toBeGreaterThan(0);
      expect(gaps.join(" ")).toContain(entity.name);
      expect(gaps.join(" ")).toContain(labelOf(row.type));
    }
  });
});

describe("the box tables", () => {
  it.each(FORMS)("%s lists each box and code once, with a caption", (form) => {
    const seen = new Set<string>();
    for (const row of BOX_TABLES[form]) {
      const id = `${row.box}/${row.code ?? ""}`;
      expect(seen.has(id), id).toBe(false);
      seen.add(id);
      expect(row.label.length).toBeGreaterThan(0);
      expect(row.type).not.toBe("not_modeled");
    }
  });

  it("reads Schedule K-1 (Form 8865) with the Form 1065 K-1's rows, less the codes its own list leaves out (passThrough-2)", () => {
    const left = ["19/D", "19/F", "19/G", "20/W", "20/X", "20/AZ"];
    const id = (row: BoxRow) => `${row.box}/${row.code ?? ""}`;
    const kept = BOX_TABLES["1065"].filter((row) => !left.includes(id(row)));
    expect(BOX_TABLES["8865"]).toEqual(kept);
    for (const code of ["D", "F", "G"]) {
      expect(rowFor(BOX_TABLES["8865"], "19", code).type).toBe("not_modeled");
    }
    expect(rowFor(BOX_TABLES["8865"], "20", "AZ").type).toBe("not_modeled");
    expect(rowFor(BOX_TABLES["8865"], "20", "Z").type).toBe("section_199a_information");
  });

  it("maps a box or code the table does not know to not_modeled, never to nothing", () => {
    expect(rowFor(BOX_TABLES["1120-S"], "17", "W").type).toBe("not_modeled");
    expect(rowFor(BOX_TABLES["1041"], "14", "A").type).toBe("not_modeled");
    expect(rowFor(BOX_TABLES["1065"], "99", undefined).label).toBe("box 99");
  });

  it("knows a box number only through the tables: the same box means different items", () => {
    expect(rowFor(BOX_TABLES["1120-S"], "1", undefined).type).toBe("ordinary_business_income");
    expect(rowFor(BOX_TABLES["1041"], "1", undefined).type).toBe("interest");
    expect(rowFor(BOX_TABLES["1120-S"], "13", "A").type).toBe("business_credit");
    expect(rowFor(BOX_TABLES["1065"], "13", "A").type).toBe("charitable_contribution");
  });

  it("routes every partnership and S corporation general business credit to Form 3800, and no other credit", () => {
    const credits = cases.filter(({ row }) => row.type === "business_credit");
    expect(credits.map(({ form }) => form).filter((form) => form === "1120-S")).toHaveLength(45);
    expect(credits.map(({ form }) => form).filter((form) => form === "1065")).toHaveLength(45);
    for (const { form, row } of credits) expect(routeOf(form, row.type)).toBe("form_3800");
    const other = cases.filter(({ row }) => row.type === "credit");
    expect(other.every(({ form, row }) => routeOf(form, row.type) === undefined)).toBe(true);
    expect(rowFor(BOX_TABLES["1065"], "15", "H").type).toBe("undistributed_capital_gains_credit");
    expect(routeOf("1065", "undistributed_capital_gains_credit")).toBe("schedule_3_line_13a");
    expect(routeOf("1120-S", "undistributed_capital_gains_credit")).toBe("schedule_3_line_13a");
    expect(rowFor(BOX_TABLES["1065"], "15", "AP").type).toBe("credit");
    expect(rowFor(BOX_TABLES["1120-S"], "13", "ZZ").type).toBe("credit");
  });

  it("routes an S corporation's, a partnership's and a trust's income, portfolio and basis items", () => {
    const routed = cases.filter(
      ({ form, row }) => routeOf(form, row.type) !== undefined && row.type !== "business_credit",
    );
    // Schedule K-1 (Form 8865) routes as the Form 1065 K-1 does, row for row.
    const as1065 = (name: string) => name.replace("1065 ", "8865 ");
    const foreignRows = routed.filter(({ form }) => form === "8865").map(({ name }) => name);
    const partnershipRows = routed.filter(({ form }) => form === "1065").map(({ name }) => name);
    const left = ["box 19 code D", "box 19 code F", "box 19 code G"];
    const listed = partnershipRows.filter((name) => !left.some((code) => name.includes(code)));
    expect(foreignRows).toEqual(listed.map(as1065));
    const routedRows = routed.filter(({ form }) => form !== "8865");
    expect(routedRows.map(({ name }) => name)).toEqual([
      "1120-S box 1 (ordinary_business_income)",
      "1120-S box 4 (interest)",
      "1120-S box 5a (ordinary_dividends)",
      "1120-S box 5b (qualified_dividends)",
      "1120-S box 7 (net_short_term_capital_gain)",
      "1120-S box 8a (net_long_term_capital_gain)",
      "1120-S box 8b (collectibles_gain)",
      "1120-S box 8c (unrecaptured_section_1250_gain)",
      "1120-S box 12 code A (charitable_contribution)",
      "1120-S box 12 code B (charitable_contribution)",
      "1120-S box 12 code C (charitable_contribution)",
      "1120-S box 12 code D (charitable_contribution)",
      "1120-S box 12 code E (charitable_contribution)",
      "1120-S box 12 code F (charitable_contribution)",
      "1120-S box 12 code G (charitable_contribution)",
      "1120-S box 13 code H (undistributed_capital_gains_credit)",
      "1120-S box 16 code A (tax_exempt_interest)",
      "1120-S box 16 code B (other_tax_exempt_income)",
      "1120-S box 16 code C (nondeductible_expenses)",
      "1120-S box 16 code D (distribution)",
      "1120-S box 16 code E (loan_repayment)",
      "1120-S box 16 code F (foreign_tax_paid)",
      "1120-S box 17 code E (low_income_housing_recapture_42j5)",
      "1120-S box 17 code F (low_income_housing_recapture)",
      "1120-S box 17 code V (section_199a_information)",
      "1120-S box 17 code AA (excess_taxable_income)",
      "1120-S box 17 code AB (excess_business_interest_income)",
      "1120-S box 17 code AC (gross_receipts_448c)",
      "1065 box 1 (ordinary_business_income)",
      "1065 box 2 (net_rental_real_estate_income)",
      "1065 box 3 (other_net_rental_income)",
      "1065 box 4a (guaranteed_payment_services)",
      "1065 box 4b (guaranteed_payment_capital)",
      "1065 box 4c (guaranteed_payments_total)",
      "1065 box 5 (interest)",
      "1065 box 6a (ordinary_dividends)",
      "1065 box 6b (qualified_dividends)",
      "1065 box 8 (net_short_term_capital_gain)",
      "1065 box 9a (net_long_term_capital_gain)",
      "1065 box 9b (collectibles_gain)",
      "1065 box 9c (unrecaptured_section_1250_gain)",
      "1065 box 13 code A (charitable_contribution)",
      "1065 box 13 code B (charitable_contribution)",
      "1065 box 13 code C (charitable_contribution)",
      "1065 box 13 code D (charitable_contribution)",
      "1065 box 13 code E (charitable_contribution)",
      "1065 box 13 code F (charitable_contribution)",
      "1065 box 13 code G (charitable_contribution)",
      "1065 box 13 code K (excess_business_interest_expense)",
      "1065 box 14 code A (self_employment_earnings)",
      "1065 box 14 code B (gross_farming_fishing_income)",
      "1065 box 14 code C (gross_nonfarm_income)",
      "1065 box 15 code H (undistributed_capital_gains_credit)",
      "1065 box 18 code A (tax_exempt_interest)",
      "1065 box 18 code B (other_tax_exempt_income)",
      "1065 box 18 code C (nondeductible_expenses)",
      "1065 box 19 code A (distribution)",
      "1065 box 19 code B (distribution)",
      "1065 box 19 code C (distribution)",
      "1065 box 19 code D (distribution)",
      "1065 box 19 code F (distribution)",
      "1065 box 19 code G (distribution)",
      "1065 box 20 code F (low_income_housing_recapture_42j5)",
      "1065 box 20 code G (low_income_housing_recapture)",
      "1065 box 20 code Z (section_199a_information)",
      "1065 box 20 code AE (excess_taxable_income)",
      "1065 box 20 code AF (excess_business_interest_income)",
      "1065 box 20 code AG (gross_receipts_448c)",
      "1065 box 21 (foreign_tax_paid)",
      "1041 box 1 (interest)",
      "1041 box 2a (ordinary_dividends)",
      "1041 box 2b (qualified_dividends)",
      "1041 box 3 (net_short_term_capital_gain)",
      "1041 box 4a (net_long_term_capital_gain)",
      "1041 box 4b (collectibles_gain)",
      "1041 box 4c (unrecaptured_section_1250_gain)",
      "1041 box 5 (other_portfolio_income)",
      "1041 box 6 (ordinary_business_income)",
      "1041 box 7 (net_rental_real_estate_income)",
      "1041 box 8 (other_net_rental_income)",
      "1041 box 11 code A (section_67e_termination_deduction)",
      ..."ABCDEFGHIJ".split("").map((code) => `1041 box 12 code ${code} (amt_item)`),
      "1041 box 14 code B (foreign_tax_paid)",
      "1041 box 14 code H (net_investment_income)",
      "1041 box 14 code I (section_199a_information)",
    ]);
  });

  it("reports an unknown box by its box and code", () => {
    const row = rowFor(BOX_TABLES["1120-S"], "17", "W");
    const gaps = passThroughGaps(gapInfo(entityFor("1120-S", row, 500)));
    expect(gaps.join(" ")).toContain("box 17 code W");
  });
});
