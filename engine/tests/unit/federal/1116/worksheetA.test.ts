/*
 * Worksheet A of the Form 1116 instructions (law audit 1116-F7): a Schedule D
 * filer "must use Worksheet A, Worksheet B, or the instructions under Capital
 * Gains and Losses in Pub. 514 to determine the adjustments you must make to
 * your foreign capital gains" (irs-1116-inst-2025::sec::schedule-d-filers::b04).
 * Worksheet A applies with no rate adjustment (b05, b06): foreign source
 * capital gain net income above capital gain net income is a U.S. capital loss
 * adjustment that comes off line 1a (irs-1116-inst-2025::sec::specific-instructions::b06;
 * 26 U.S.C. 904(b)(2)(A)).
 */

import { describe, expect, it } from "vitest";
import type { Form1116FilingInfo } from "../../../../src/federal/1116/filingInfo.js";
import { limitationOf } from "../../../../src/federal/1116/limitation.js";
import { partIColumn } from "../../../../src/federal/1116/partI.js";
import type { ForeignTaxSource } from "../../../../src/federal/1116/sources.js";
import { worksheetA } from "../../../../src/federal/1116/worksheetA.js";
import { amtForm1116Set } from "../../../../src/federal/6251/amtForeignTaxCredit.js";

const fund: ForeignTaxSource = {
  factKey: "account.fund.dividends",
  payer: "International fund",
  country: "RIC",
  category: "passive",
  incomeKind: "dividends",
  grossIncome: 3500,
  capitalGainDistributions: 3000,
  foreignTaxPaid: 200,
  onPayeeStatement: true,
};

const info = {
  filingStatus: "single",
  useItemizedDeductions: false,
  mustFile: { "schedule-d": { value: true } },
} as unknown as Form1116FilingInfo;

/* Wages of $100,000, the fund's $500 of ordinary dividends and $3,000 of gain distributions, $11,000 of U.S. losses. */
const form = {
  "form-1040.line.1z": 100000,
  "form-1040.line.3b": 500,
  "form-1040.line.7a": -3000,
  "form-1040.line.11b": 97500,
  "form-1040.line.12e": 15750,
  "form-1040.line.14": 15750,
  "form-1040.line.15": 81750,
  "form-1040.line.16": 13000,
  "schedule-d.0.line.13_capital_gain_distributions": 3000,
  "schedule-d.0.line.15_net_long_term_gain_loss": -8000,
  "schedule-d.1.line.16_combined_gain_loss": -8000,
};

const shared = { line3a: 15750, line3b: 0, line3e: 103500, homeMortgageInterest: 0 };

describe("Worksheet A", () => {
  it("the audit's case: $3,000 of foreign gain and a Schedule D loss: line 1a takes none of the gain", () => {
    const limitation = limitationOf(form, info, [fund]);
    expect(limitation).toMatchObject({ capitalGainShares: { passive: 0 } });
    const column = partIColumn([{ ...fund, capitalGainShare: 0 }], shared, undefined);
    expect(column.line1a).toBe(500);
    expect(column.line3d).toBe(3500);
  });

  it("lines 2 to 5: one category, part of the gain left (line 16 of $1,000)", () => {
    // Line 2 3,000; line 3 1,000; line 4 2,000; line 5 3,000 − 2,000 = 1,000.
    expect(worksheetA({ passive: 3000 }, 1000)).toEqual({ passive: 1000 });
  });

  it("lines 6 to 8: both categories with a gain share the U.S. capital loss adjustment", () => {
    // Line 2 4,000; line 4 4,000 − 1,000 = 3,000; line 6 0.75 and 0.25; line 7 2,250 and 750.
    expect(worksheetA({ passive: 3000, general: 1000 }, 1000)).toEqual({
      passive: 750,
      general: 250,
    });
  });

  it("line 4 zero or less: the gains go on line 1a in full", () => {
    expect(worksheetA({ passive: 3000 }, 5000)).toEqual({ passive: 3000 });
  });
});

describe("Worksheet A on the AMT Form 1116 (Form 6251 line 8)", () => {
  const amtInfo = {
    ...info,
    foreignTax: {
      sources: [fund],
      election: false,
      claimAccrued: false,
      categories: [{ category: "passive", sources: [fund], carryover: 0 }],
    },
    amtForeignTaxCarryover: {},
  } as unknown as Parameters<typeof amtForm1116Set>[1];
  const amtForm = {
    ...form,
    "form-6251.0.line.4_alternative_minimum_taxable_income": 113250,
    "form-6251.0.line.7_tax_on_line_6": 6630,
  };

  it("line 1a takes none of the gain, as on the regular form", () => {
    const set = amtForm1116Set(amtForm, amtInfo) as {
      copies: Array<{ partI: Array<{ line1a: number }> }>;
    };
    expect(set.copies[0].partI[0].line1a).toBe(500);
  });

  it("an amount on line 2k: the AMT Schedule D differs, a gap", () => {
    const set = amtForm1116Set(
      { ...amtForm, "form-6251.0.line.2k_disposition_of_property": 1200 },
      amtInfo,
    ) as { copies: Array<{ partI: unknown }> };
    expect(set.copies[0].partI).toMatchObject({ unsupported: true });
  });
});
