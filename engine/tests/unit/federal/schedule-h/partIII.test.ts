/*
 * Source: 2025 Schedule H, Parts II to IV, and its instructions
 * (irs-1040sh-inst-2025: line-25::b01, line-26::b01, line-27::b01, line-17::b01).
 */

import { describe, expect, it } from "vitest";
import type {
  HouseholdEmployee,
  ScheduleHFilingInfo,
  StateUnemploymentRow,
} from "../../../../src/federal/schedule-h/filingInfo.js";
import { page2Bindings } from "../../../../src/federal/schedule-h/page2Bindings.js";
import { futaTax, line25, line26, partIIOf } from "../../../../src/federal/schedule-h/partIII.js";
import {
  householdEmploymentTaxes,
  householdEmploymentTaxesWait,
} from "../../../../src/federal/schedule-h/results.js";

const w2 = (wages: number): HouseholdEmployee => ({
  name: "Test Employee",
  socialSecurityWages: wages,
  medicareWages: wages,
  federalTaxWithheld: 0,
});

const texas: StateUnemploymentRow = {
  state: "TX",
  taxableWages: 9000,
  experienceRate: { rate: 0.027, from: "2025-01-01", to: "2025-12-31" },
  contributionsPaid: 243,
};

/* A $9,000 nanny, a $1,000 quarter, Texas only, everything paid on time. */
const sectionAInfo: ScheduleHFilingInfo = {
  householdEmployees: [w2(9000)],
  householdPaid1000InAQuarter: true,
  householdFutaEmployees: [
    { employeeName: "Test Employee", cashWages: 9000, familyMemberExempt: false },
  ],
  householdStateUnemployment: [texas],
  householdStateContributionsPaidOnTime: true,
  householdFutaWagesAllStateTaxable: true,
};

type Binding = (form: unknown, info: ScheduleHFilingInfo) => unknown;
const field = (id: string, info: ScheduleHFilingInfo, form: Record<string, unknown> = {}) =>
  (page2Bindings[id as keyof typeof page2Bindings] as Binding)(form, info);

describe("Schedule H Part III", () => {
  it("Section A: line 26 adds line 16 and line 25", () => {
    const part = partIIOf(sectionAInfo);
    expect(part?.section).toBe("A");
    expect(futaTax(part)).toBe(42);
    expect(line26(futaTax(part), line25(sectionAInfo, 1377))).toBe(1419);
  });

  it("line C Yes: line 25 is 0 (form face) and line 26 is the FUTA tax alone", () => {
    const lineCInfo = {
      ...sectionAInfo,
      householdEmployees: [w2(2000)],
      householdFutaEmployees: [
        { employeeName: "Test", cashWages: 2000, familyMemberExempt: false },
      ],
    };
    expect(line25(lineCInfo, undefined)).toBe(0);
    expect(line26(futaTax(partIIOf(lineCInfo)), line25(lineCInfo, undefined))).toBe(12);
  });

  it("line 9 No: Parts II and III stay blank ('Stop')", () => {
    const stops = { ...sectionAInfo, householdPaid1000InAQuarter: false };
    expect(partIIOf(stops)).toBeUndefined();
    expect(line25(stops, 1377)).toBeUndefined();
    expect(field("1.line.27_yes", stops)).toBeUndefined();
  });

  it("waits while an employee's FUTA wages are not stated", () => {
    const part = partIIOf({ ...sectionAInfo, householdFutaWagesWait: true });
    expect(part?.section).toBe("A");
    expect(futaTax(part)).toBeUndefined();
  });
});

describe("Schedule H page 2 bindings", () => {
  it("Section A fills lines 13 to 16 and leaves Section B blank", () => {
    expect(field("1.line.13_state_name", sectionAInfo)).toBe("TX");
    expect(field("1.line.15", sectionAInfo)).toBe(7000);
    expect(field("1.line.17.row1.state_name", sectionAInfo)).toBeUndefined();
    expect(field("1.line.20", sectionAInfo)).toBeUndefined();
  });

  it("prints column (c) as dates and column (d) as a percent", () => {
    const info = { ...sectionAInfo, householdFutaWagesAllStateTaxable: false };
    expect(field("1.line.17.row1.experience_period_from", info)).toBe("01/01/2025");
    expect(field("1.line.17.row1.experience_rate", info)).toBe("2.7%");
    expect(field("1.line.13_state_name", info)).toBeUndefined();
  });

  it("a third row goes on a statement: the rows are a gap, the totals count every row", () => {
    const rows = [texas, { ...texas, state: "NV" as const }, { ...texas, state: "AZ" as const }];
    const info = { ...sectionAInfo, householdStateUnemployment: rows };
    expect(field("1.line.17.row1.state_name", info)).toMatchObject({ unsupported: true });
    expect(field("1.line.18.contributions_total", info)).toBe(729);
  });

  it("line 27 Yes: the engine prepares Form 1040, so Part IV stays blank", () => {
    expect(field("1.line.27_yes", sectionAInfo)).toBe(true);
    expect(field("1.line.27_no", sectionAInfo)).toBe(false);
    expect(field("1.header.employer_address", sectionAInfo)).toBeUndefined();
    expect(field("1.signing.preparer_name", sectionAInfo)).toBeUndefined();
  });

  it("no household employees: every page 2 field is blank", () => {
    const values = Object.keys(page2Bindings).map((id) => field(id, {}));
    expect(values.every((value) => value === undefined)).toBe(true);
  });
});

describe("Schedule 2 line 9 from Schedule H (line-27::b01)", () => {
  it.each([
    ["line 9 No: line 8", { "schedule-h.0.line.9_no": true, "schedule-h.0.line.8": 474 }, 474],
    [
      "Part III: line 26",
      {
        "schedule-h.0.line.9_no": false,
        "schedule-h.0.line.8": 474,
        "schedule-h.1.line.27_yes": true,
        "schedule-h.1.line.26": 516,
      },
      516,
    ],
    ["no Schedule H", {}, undefined],
  ] as const)("%s", (_, form, expected) => {
    expect(householdEmploymentTaxes(form)).toBe(expected);
  });

  it("waits only while Part III's line 26 is blank", () => {
    expect(householdEmploymentTaxesWait({ "schedule-h.1.line.27_yes": true })).toBe(true);
    expect(
      householdEmploymentTaxesWait({ "schedule-h.1.line.27_yes": true, "schedule-h.1.line.26": 0 }),
    ).toBe(false);
    expect(householdEmploymentTaxesWait({ "schedule-h.0.line.9_no": true })).toBe(false);
  });
});
