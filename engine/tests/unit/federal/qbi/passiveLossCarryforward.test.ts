/*
 * QBI passive-loss edge cases:
 * 1. A QBI rental with priorYearUnallowedLoss > 0 whose current-year passive
 *    loss is 100% disallowed by Form 8582 (Schedule E line 22 = $0) has QBI = $0
 *    (IRC 199A(c)(3)(A)(ii); Treas. Reg. 1.199A-3(b)(1)(iv)).
 * 2. A K-1 holding with carriedPassiveQualifiedBusinessLoss stated resolves
 *    prior-year passive/at-risk QBI loss carryforwards on Form 8995 line 3 /
 *    Form 8995-A Schedule C line 2 instead of emitting a gap.
 */

import { describe, expect, it } from "vitest";
import {
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  type K1HoldingFactValue,
  type PartnershipK1FactValue,
} from "../../../../src/facts/index.js";
import type { QbiFilingInfo } from "../../../../src/federal/qbi/filingInfo.js";
import { rentalQbi } from "../../../../src/federal/qbi/lines.js";
import { resolveQbiInfo } from "../../../../src/federal/qbi/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

describe("rentalQbi with priorYearUnallowedLoss", () => {
  const rentalInfo = (
    priorYearUnallowedLoss: number,
    passive: boolean,
  ): Pick<QbiFilingInfo, "rentalProperties"> => ({
    rentalProperties: [
      {
        column: "a",
        factKey: "rental.property.maple",
        passive,
        value: {
          propertyType: "single_family",
          fairRentalDays: 365,
          personalUseDays: 0,
          rentsReceived: 12_000,
          priorYearUnallowedLoss,
          qualifiedBusiness: true,
        },
      },
    ],
  });

  it("returns 0 when Form 8582 allows $0 of a passive rental loss", () => {
    const form = {
      "schedule-e.0.line.21_income_or_loss_a": -4_500,
      "schedule-e.0.line.22_deductible_loss_a": 0,
    };
    expect(rentalQbi(form, rentalInfo(8_000, true), "a")).toBe(0);
  });

  it("still waits when Form 8582 allows a positive loss with priorYearUnallowedLoss > 0", () => {
    const form = {
      "schedule-e.0.line.21_income_or_loss_a": -4_500,
      "schedule-e.0.line.22_deductible_loss_a": 2_000,
    };
    expect(rentalQbi(form, rentalInfo(8_000, true), "a")).toBeUndefined();
  });

  it("still waits when a rental with priorYearUnallowedLoss > 0 has current-year net income", () => {
    const form = {
      "schedule-e.0.line.21_income_or_loss_a": 3_000,
      "schedule-e.0.line.22_deductible_loss_a": 3_000,
    };
    expect(rentalQbi(form, rentalInfo(8_000, true), "a")).toBeUndefined();
  });
});

describe("K-1 carriedPassiveQualifiedBusinessLoss", () => {
  const k1: PartnershipK1FactValue = {
    form: "1065",
    entityName: "Cedar Creek Ventures LP",
    entityEin: "00-0008995",
    boxes: [{ box: "1", amount: -100 }],
    section199A: {
      businessName: "Cedar Creek Ventures LP",
      qualifiedBusinessIncome: -100,
      specifiedService: false,
      w2Wages: 0,
      qualifiedPropertyUbia: 0,
    },
  };

  const baseHolding: K1HoldingFactValue = {
    materiallyParticipated: false,
    allInvestmentAtRisk: true,
    partnershipBasisAtStart: 50_000,
    carriedLosses: { passive: 1_200 },
    disposedOfEntirely: true,
    gainOnDisposition: 0,
  };

  const resolve = (holding: K1HoldingFactValue) =>
    resolveQbiInfo(
      makeResolverInputs({
        facts: [
          { key: makePartnershipK1FactKey("cedar-creek"), category: "k1", value: k1 },
          { key: makeK1HoldingFactKey("cedar-creek"), category: "k1", value: holding },
        ],
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
      }),
    );

  it("computes priorYearQbiLoss with no gap when carriedPassiveQualifiedBusinessLoss is stated", () => {
    const info = resolve({ ...baseHolding, carriedPassiveQualifiedBusinessLoss: 1_200 });
    const biz = info.qbiBusinesses?.[0];
    expect(biz?.qbiGap).toBeUndefined();
    expect(biz?.priorYearQbiLoss).toBe(1_200);
  });

  it("supports $0 carriedPassiveQualifiedBusinessLoss (e.g. pre-2018 or non-qualified passive loss)", () => {
    const info = resolve({ ...baseHolding, carriedPassiveQualifiedBusinessLoss: 0 });
    const biz = info.qbiBusinesses?.[0];
    expect(biz?.qbiGap).toBeUndefined();
    expect(biz?.priorYearQbiLoss).toBe(0);
  });

  it("keeps the gap when carriedPassiveQualifiedBusinessLoss is omitted", () => {
    const info = resolve(baseHolding);
    const biz = info.qbiBusinesses?.[0];
    expect(biz?.qbiGap).toContain("passive or at-risk loss carried from an earlier year");
  });
});
