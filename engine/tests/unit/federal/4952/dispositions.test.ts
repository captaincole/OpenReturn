/*
 * Lines 4d and 4e count only property held for investment: "Net gain from the
 * disposition of property held for investment is the excess, if any, of your
 * total gains over your total losses from the disposition of property held for
 * investment" (irs-4952-form-2025::sec::line-4d::b01; 26 U.S.C. 163(d)(4)(B)).
 * Schedule D also holds Form 4797's section 1231 gain (business or rental
 * property), Form 4684's personal-use casualty gains and Form 6252's sales of
 * personal-use property; they come out.
 */

import { describe, expect, it } from "vitest";
import {
  INVESTMENT_INTEREST_KEYS,
  makeInstallmentSaleFactKey,
  makeInterestFactKey,
  type InstallmentSaleFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { notHeldForInvestment, type DispositionsInfo } from "../../../../src/federal/4952/lines.js";
import { resolve4952Info } from "../../../../src/federal/4952/resolveInfo.js";
import { form6252Totals } from "../../../../src/federal/6252/totals.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { adineScenario as base } from "../../../scenarios/synthetic/adine/index.js";

const files = (formId: string) => ({ [formId]: { value: true } });

/* An installment sale of a capital asset in 2023: a 40% gross profit ratio on $10,000 received in 2025. */
const lotSale = (
  propertyCode: 1 | 2 | 4,
  heldForInvestment?: boolean,
): InstallmentSaleFactValue => ({
  description: "Lake lot, Possum Kingdom TX",
  propertyCode,
  dateAcquired: "2010-01-04",
  dateSold: "2023-06-01",
  use: "capital_asset",
  heldForInvestment,
  sellingPriceDeterminable: true,
  sellingPrice: 100000,
  costOrOtherBasis: 60000,
  paymentsThisYear: 10000,
  paymentsPriorYears: 20000,
});

const withSale = (sale: InstallmentSaleFactValue): DispositionsInfo =>
  ({
    mustFile: files("form-6252"),
    form6252Totals: form6252Totals(
      [{ key: makeInstallmentSaleFactKey("lake-lot"), value: sale }],
      false,
      undefined,
    ),
  }) as unknown as DispositionsInfo;

describe("the amounts that come out of Schedule D", () => {
  it("Form 4797's section 1231 gain on line 11 is long-term and comes out", () => {
    const info = {
      mustFile: files("form-4797"),
      form4797: { scheduleDGain: 10000, waitsForLine8: false },
    } as unknown as DispositionsInfo;
    expect(notHeldForInvestment(info)).toEqual({ shortTerm: 0, longTerm: 10000 });
  });

  it("Form 4684's personal-use casualty gains and losses come out by period", () => {
    const info = {
      mustFile: files("form-4684"),
      form4684CapitalGains: { shortTerm: -500, longTerm: 3000, gap: undefined, waits: false },
    } as unknown as DispositionsInfo;
    expect(notHeldForInvestment(info)).toEqual({ shortTerm: -500, longTerm: 3000 });
  });

  it("a Form 6252 sale of personal-use property (code 2) comes out; code 4 stays", () => {
    expect(notHeldForInvestment(withSale(lotSale(2)))).toEqual({ shortTerm: 0, longTerm: 4000 });
    expect(notHeldForInvestment(withSale(lotSale(4)))).toEqual({ shortTerm: 0, longTerm: 0 });
  });

  it("a timeshare or lot (code 1) waits for its answer, then follows it", () => {
    expect(notHeldForInvestment(withSale(lotSale(1)))).toBeUndefined();
    expect(notHeldForInvestment(withSale(lotSale(1, false)))).toEqual({
      shortTerm: 0,
      longTerm: 4000,
    });
    expect(notHeldForInvestment(withSale(lotSale(1, true)))).toEqual({
      shortTerm: 0,
      longTerm: 0,
    });
  });

  it("Form 4952 asks for a code 1 sale's answer while it files", () => {
    const facts = [
      { key: INVESTMENT_INTEREST_KEYS.expensePaid, category: "investment_income", value: 800 },
      {
        key: makeInstallmentSaleFactKey("lake-lot"),
        category: "capital_gains",
        value: lotSale(1),
      },
    ];
    const info = resolve4952Info(makeResolverInputs({ facts, decisions: [] }));
    expect(info.missingInputs?.["form-4952"]).toContain(makeInstallmentSaleFactKey("lake-lot"));
  });
});

/*
 * The audit's example on the adine return: a $24,000 section 1231 gain on
 * raised breeding cows (Schedule D line 11) and no other sale, $1,100 of
 * interest, $8,000 of margin interest and an election of $6,000.
 */
describe("adine with margin interest", () => {
  const row = (key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0],
    id: `f-${key}`,
    category: "investment_income",
    key,
    value,
  });
  const result = evaluateScenario({
    filing: { id: "form-4952-dispositions", taxYear: base.taxYear },
    facts: [
      ...base.facts,
      row(INVESTMENT_INTEREST_KEYS.expensePaid, 8000),
      row(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 0),
      row(INVESTMENT_INTEREST_KEYS.electedQualifiedDividendsAndGain, 6000),
      row(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
    ],
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (id: string) => {
    const found = result.forms
      .get("form-4952")
      ?.fields.find((each) => each.fieldId === `form-4952.0.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };

  it("Schedule D line 16 is the cows' gain alone", () => {
    const line16 = result.forms
      .get("schedule-d")
      ?.fields.find((each) => each.fieldId === "schedule-d.1.line.16_combined_gain_loss")?.result;
    expect(line16).toMatchObject({ ok: true, value: 24000 });
    expect(base.facts.some((fact) => fact.key === makeInterestFactKey("xit-ranch-country"))).toBe(
      true,
    );
  });

  it("lines 4d, 4e and 4g are 0, and line 8 is the interest income", () => {
    expect(value("line.4d_net_gain_investment_property")).toBe(0);
    expect(value("line.4e_smaller_net_gain_or_capital_gain")).toBe(0);
    expect(value("line.4g_elected_investment_income")).toBe(0);
    expect(value("line.6_net_investment_income")).toBe(1100);
    expect(value("line.8_investment_interest_deduction")).toBe(1100);
  });
});
