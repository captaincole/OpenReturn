/*
 * The Schedule P (540) Section A2 line of code 247 and of the credits after
 * it (the DECISION in state/ca/3821/creditUsed.ts, 3821-1), and the gaps of
 * the whole return, from a filing info built by hand.
 */

import { describe, expect, it } from "vitest";
import type { BaseFilingInfo } from "../../../../../src/filingInfo.js";
import { repealedCreditScheduleLine } from "../../../../../src/state/ca/3540/scheduleLine.js";
import { agTransportScheduleLine } from "../../../../../src/state/ca/3547/creditUsed.js";
import { disabledAccessScheduleLine } from "../../../../../src/state/ca/3548/creditUsed.js";
import {
  cannabisEquityA2Count,
  cannabisEquityCreditOffered,
  cannabisEquityDisallowedByLimit,
  cannabisEquityScheduleLine,
} from "../../../../../src/state/ca/3821/creditUsed.js";
import type { Form3821FilingInfo } from "../../../../../src/state/ca/3821/filingInfo.js";

const filed = (...formIds: string[]) =>
  Object.fromEntries(formIds.map((formId) => [formId, { value: true }]));

const OWN = {
  kind: "own" as const,
  factKey: "ca_cannabis_equity.licensee",
  licenseeName: "Test Licensee",
  licenseNumber: "C10-1",
  qualified: true,
  carryover: 0,
};

const infoWith = (forms: string[], tax = 12_000): [(id: string) => unknown, Form3821FilingInfo] => [
  (id) => (id === "form-540.line.35_total_tax_after_credits" ? tax : undefined),
  { mustFile: filed(...forms), cannabisEquityForms: [OWN] } as unknown as Form3821FilingInfo,
];

describe("Code 247 in Schedule P (540) Section A2 (decision 3821-1)", () => {
  it("takes line 6 when it is the only Section A2 credit", () => {
    const [read, info] = infoWith(["form-3821", "form-540", "schedule-p"]);
    expect(cannabisEquityCreditOffered(read, info)).toBe(10_000);
    expect(cannabisEquityA2Count(read, info)).toBe(1);
    expect(cannabisEquityScheduleLine(read, info as never)).toBe(6);
  });

  it("goes before the disabled access (205), transportation (204) and FTB 3540 credits", () => {
    const [read, info] = infoWith(["form-3821", "form-540", "schedule-p"]);
    expect(disabledAccessScheduleLine(read, info as never)).toBe(7);
    expect(agTransportScheduleLine(read, info as never)).toBe(7);
    expect(repealedCreditScheduleLine(read, info as BaseFilingInfo, "A2", 0)).toEqual({
      page: 2,
      line: 7,
    });
  });

  it("with no FTB 3821 the lines after it do not move", () => {
    const [read, info] = infoWith(["form-540", "schedule-p"]);
    expect(cannabisEquityA2Count(read, info)).toBe(0);
    expect(disabledAccessScheduleLine(read, info as never)).toBe(6);
    expect(repealedCreditScheduleLine(read, info as BaseFilingInfo, "A2", 0)).toEqual({
      page: 2,
      line: 6,
    });
  });

  it("takes line 9 when three Section A2 credits precede it, and stops after line 9", () => {
    const baseInfo = {
      mustFile: filed("form-3821", "form-540", "schedule-p", "form-3541", "form-3831"),
      cannabisEquityForms: [OWN],
      filmCertificates: [
        {
          factKey: "film-1",
          certificateNumber: 2500,
          yearIssued: 2023,
          copyrightRegistrationNumber: "PAu-2500",
          source: "generated",
          credit: 0,
          carryover: 100,
          appliedToSalesAndUseTax: 0,
          soldToOthers: 0,
          throughDisregardedEntity: false,
          refundableElection: false,
        },
        {
          factKey: "film-2",
          certificateNumber: 5500,
          yearIssued: 2023,
          copyrightRegistrationNumber: "PAu-5500",
          source: "generated",
          credit: 0,
          carryover: 200,
          appliedToSalesAndUseTax: 0,
          soldToOthers: 0,
          throughDisregardedEntity: false,
          refundableElection: false,
        },
      ],
      form3831: { businessStated: false, passThroughRows: [], carryover: 300 },
    };
    const [read] = infoWith([]);
    expect(cannabisEquityScheduleLine(read, baseInfo as never)).toBe(9);
    const fourBefore = {
      ...baseInfo,
      mustFile: filed("form-3821", "form-540", "schedule-p", "form-3541", "form-3814", "form-3831"),
      freshFruitDonations: [],
      freshFruitPassThroughRows: [],
      freshFruitCarryover: 400,
    };
    expect(cannabisEquityScheduleLine(read, fourBefore as never)).toMatchObject({
      unsupported: true,
    });
  });
});

describe("Code 247 offered", () => {
  it("is a gap on a Form 540NR return", () => {
    const [read, info] = infoWith(["form-3821", "form-540nr"]);
    expect(cannabisEquityCreditOffered(read, info)).toMatchObject({ unsupported: true });
  });

  it("still offers the credit above $5,000,000 of tax so Schedule P applies the aggregate cap", () => {
    const [read, info] = infoWith(["form-3821", "form-540", "schedule-p"], 5_000_001);
    expect(cannabisEquityCreditOffered(read, info)).toBe(10_000);
    const [atLimit, same] = infoWith(["form-3821", "form-540", "schedule-p"], 5_000_000);
    expect(cannabisEquityCreditOffered(atLimit, same)).toBe(10_000);
  });

  it("is 0 when the form does not file", () => {
    const [read, info] = infoWith(["form-540"]);
    expect(cannabisEquityCreditOffered(read, info)).toBe(0);
  });
});

describe("Code 247 disallowed by the $5,000,000 limit", () => {
  it("is 0 when Schedule P claims all of it or when tax balance col (c) is 0", () => {
    const [, info] = infoWith(["form-3821", "form-540", "schedule-p"], 6_000_000);
    const fullUse = (id: string) => {
      if (id === "schedule-p.2.part3.6_credit_used_col_b") return 10_000;
      if (id === "schedule-p.2.part3.6_tax_balance_col_c") return 4_990_000;
      return undefined;
    };
    expect(cannabisEquityDisallowedByLimit(fullUse, info as never)).toBe(0);

    const taxLimited = (id: string) => {
      if (id === "schedule-p.2.part3.6_credit_used_col_b") return 5_000;
      if (id === "schedule-p.2.part3.6_tax_balance_col_c") return 0;
      return undefined;
    };
    expect(cannabisEquityDisallowedByLimit(taxLimited, info as never)).toBe(0);
  });

  it("is positive when Schedule P leaves unused credit and positive tax balance col (c)", () => {
    const [, info] = infoWith(["form-3821", "form-540", "schedule-p"], 6_000_000);
    const capBinding = (id: string) => {
      if (id === "schedule-p.2.part3.6_credit_used_col_b") return 4_000;
      if (id === "schedule-p.2.part3.6_tax_balance_col_c") return 1_000_000;
      return undefined;
    };
    expect(cannabisEquityDisallowedByLimit(capBinding, info as never)).toBe(6_000);
  });
});
