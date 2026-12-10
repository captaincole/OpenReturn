/*
 * BusinessFactValue.qualifiedBusiness: absent or true includes a Schedule C
 * business in QBI; false excludes a non-qualified activity (e.g., ex-officio
 * public-official board stipends or employee services under IRC § 199A(d)(1)(B),
 * § 3401(c), Treas. Reg. § 1.199A-5(d)).
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeDividendFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import { resolve8995AInfo } from "../../../../src/federal/8995-a/resolveInfo.js";
import { resolve8995Info } from "../../../../src/federal/8995/resolveInfo.js";
import { qbiBusinesses } from "../../../../src/federal/qbi/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const business = (
  id: string,
  grossReceipts: number,
  extra: Record<string, unknown> = {},
): Fact => ({
  key: makeBusinessFactKey(id),
  category: "self_employment",
  value: {
    activity: id,
    grossReceipts,
    sellsGoods: false,
    materiallyParticipated: true,
    ...extra,
  },
});

const w2 = (box1: number): Fact => ({
  key: makeW2FactKey("emp"),
  category: "wages",
  value: { employerName: "Employer", employerEin: "00-0000001", box1, box2: 0, box3: box1 },
});

const inputs = (facts: Fact[]) =>
  makeResolverInputs({
    facts,
    decisions: [
      { decisionKey: "decisions.scope.filing_status", decision: "single" },
      { decisionKey: "decisions.itemize_vs_standard", decision: "standard" },
    ],
  });

describe("BusinessFactValue.qualifiedBusiness", () => {
  it("excludes a Schedule C marked qualifiedBusiness: false from qbiBusinesses and QBI filing", () => {
    const resolverInputs = inputs([
      w2(100000),
      business("board_stipends", 4400, { qualifiedBusiness: false }),
    ]);
    expect(qbiBusinesses(resolverInputs).businesses).toEqual([]);
    expect(resolve8995Info(resolverInputs).mustFile?.["form-8995"]?.value).toBe(false);
    expect(resolve8995AInfo(resolverInputs).mustFile?.["form-8995-a"]?.value).toBe(false);
  });

  it("keeps qualified Schedule C businesses while excluding non-qualified ones", () => {
    const resolverInputs = inputs([
      w2(100000),
      business("board_stipends", 4400, { qualifiedBusiness: false }),
      business("design_studio", 20000, { specifiedService: false }),
    ]);
    const list = qbiBusinesses(resolverInputs).businesses;
    expect(list.map((item) => item.factKey)).toEqual([makeBusinessFactKey("design_studio")]);
    expect(resolve8995Info(resolverInputs).mustFile?.["form-8995"]?.value).toBe(true);
  });

  it("still files Form 8995-A for REIT dividends when the only Schedule C is non-qualified", () => {
    const resolverInputs = inputs([
      w2(300000),
      business("board_stipends", 4400, { qualifiedBusiness: false }),
      {
        key: makeDividendFactKey("broker"),
        category: "investment_income",
        value: { payerName: "Broker", box1a: 500, box5: 108 },
      },
    ]);
    expect(qbiBusinesses(resolverInputs).businesses).toEqual([]);
    expect(resolve8995AInfo(resolverInputs).mustFile?.["form-8995-a"]?.value).toBe(true);
  });
});
