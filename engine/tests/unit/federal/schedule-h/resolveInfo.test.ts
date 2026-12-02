/* Source: 2025 Schedule H instructions, "Who Must File". */

import { describe, expect, it } from "vitest";
import {
  HOUSEHOLD_EMPLOYMENT_KEYS,
  HOUSEHOLD_FUTA_EMPLOYEE_KIND,
  STATE_UNEMPLOYMENT_KIND,
  makeHouseholdEmployeeFactKey,
  makeHouseholdFutaEmployeeFactKey,
  makeStateUnemploymentFactKey,
  type HouseholdEmployeeFactValue,
  type StateUnemploymentFactValue,
} from "../../../../src/facts/index.js";
import { lineA, lineB, lineC } from "../../../../src/federal/schedule-h/lines.js";
import { futaTax, line25, line26, partIIOf } from "../../../../src/federal/schedule-h/partIII.js";
import { resolveScheduleHInfo } from "../../../../src/federal/schedule-h/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const PAID_KEY = HOUSEHOLD_EMPLOYMENT_KEYS.paid1000InAQuarter;

function resolve(w2: Partial<HouseholdEmployeeFactValue> | null, paid1000?: boolean) {
  const facts = [
    ...(w2
      ? [
          {
            key: makeHouseholdEmployeeFactKey("test-employee"),
            category: "household_employment",
            value: { employeeName: "Test Employee", employerEin: "00-0000000", ...w2 },
          },
        ]
      : []),
    ...(paid1000 === undefined
      ? []
      : [{ key: PAID_KEY, category: "household_employment", value: paid1000 }]),
  ];
  const info = resolveScheduleHInfo(makeResolverInputs({ facts, decisions: [] }));
  return {
    mustFile: info.mustFile?.["schedule-h"]?.value,
    missing: info.missingInputs?.["schedule-h"],
  };
}

describe("Schedule H must-file", () => {
  it.each([
    ["$2,800 in wages (line A)", { box3: 2800, box5: 2800 }, false, true],
    ["$2,000 with $150 withheld (line B)", { box2: 150, box3: 2000, box5: 2000 }, false, true],
    ["$2,000 and a $1,000 quarter (line C)", { box3: 2000, box5: 2000 }, true, true],
    ["$2,000, nothing withheld, no $1,000 quarter", { box3: 2000, box5: 2000 }, false, false],
  ] as const)("%s", (_, w2, paid1000, mustFile) => {
    expect(resolve(w2, paid1000).mustFile).toBe(mustFile);
  });

  it("asks for the $1,000-quarter answer when there is a household employee", () => {
    expect(resolve({ box3: 2000, box5: 2000 }).missing).toEqual([PAID_KEY]);
    expect(resolve({ box3: 2000, box5: 2000 }, false).missing).toEqual([]);
  });

  it("does not file or ask without a household employee", () => {
    expect(resolve(null)).toEqual({ mustFile: false, missing: [] });
  });
});

describe("Schedule H Part II answers (lines 10 to 23)", () => {
  const w2Key = makeHouseholdEmployeeFactKey("test-employee");
  const futaKey = makeHouseholdFutaEmployeeFactKey("test-employee");
  const caKey = makeStateUnemploymentFactKey("california");
  const row = (key: string, value: unknown) => ({ key, category: "household_employment", value });
  const base = [
    row(w2Key, {
      employeeName: "Test Employee",
      employerEin: "00-0000000",
      box3: 9000,
      box5: 9000,
    }),
    row(PAID_KEY, true),
  ];
  const california: StateUnemploymentFactValue = {
    state: "CA",
    taxableWages: 7000,
    contributionsPaid: 238,
  };
  const missingOf = (facts: ReturnType<typeof row>[]) =>
    resolveScheduleHInfo(makeResolverInputs({ facts, decisions: [] })).missingInputs?.[
      "schedule-h"
    ];

  it("asks for lines 11 and 12, the employee's FUTA wages, and a credit reduction state's FUTA wages", () => {
    expect(missingOf([...base, row(caKey, california)])).toEqual([
      HOUSEHOLD_EMPLOYMENT_KEYS.stateContributionsPaidOnTime,
      HOUSEHOLD_EMPLOYMENT_KEYS.futaWagesAllStateTaxable,
      caKey,
      futaKey,
    ]);
  });

  it("does not ask line 11 when a contribution was paid late: it is No", () => {
    const late = row(caKey, { ...california, contributionsPaidLate: 20, futaWagesInState: 7000 });
    const futa = row(futaKey, {
      employeeName: "Test Employee",
      cashWages: 9000,
      familyMemberExempt: false,
    });
    const facts = [
      ...base,
      late,
      futa,
      row(HOUSEHOLD_EMPLOYMENT_KEYS.futaWagesAllStateTaxable, true),
    ];
    expect(missingOf(facts)).toEqual([]);
  });

  it("asks nothing for Part II when line 9 is No", () => {
    expect(missingOf([base[0]!, row(PAID_KEY, false)])).toEqual([]);
  });
});

describe("Schedule H Part II after the tax review", () => {
  const row = (key: string, value: unknown) => ({ key, category: "household_employment", value });
  const futa = (slug: string, cashWages: number) =>
    row(makeHouseholdFutaEmployeeFactKey(slug), {
      employeeName: slug,
      cashWages,
      familyMemberExempt: false,
    });
  const texas: StateUnemploymentFactValue = {
    state: "TX",
    taxableWages: 5000,
    experienceRate: { rate: 0.027, from: "2025-01-01", to: "2025-12-31" },
    contributionsPaid: 135,
  };
  const answers = [
    row(HOUSEHOLD_EMPLOYMENT_KEYS.stateContributionsPaidOnTime, true),
    row(HOUSEHOLD_EMPLOYMENT_KEYS.futaWagesAllStateTaxable, true),
  ];
  const resolveFacts = (facts: ReturnType<typeof row>[]) =>
    resolveScheduleHInfo(makeResolverInputs({ facts, decisions: [] }));
  const total = (info: ReturnType<typeof resolveFacts>) =>
    line26(futaTax(partIIOf(info)), line25(info, undefined));

  // Two babysitters paid $2,500 each in one quarter: no W-2 (who-needs-to-file-form-w-2-and::b02).
  const lineCFacts = [
    row(PAID_KEY, true),
    futa("sitter-one", 2500),
    futa("sitter-two", 2500),
    row(makeStateUnemploymentFactKey("texas"), texas),
    ...answers,
  ];

  it("line C with no household W-2: lines A and B No, Section A, line 26 = 5,000 x 0.6% = 30", () => {
    const info = resolveFacts(lineCFacts);
    expect(info.mustFile?.["schedule-h"]?.value).toBe(true);
    expect(info.missingInputs?.["schedule-h"]).toEqual([]);
    expect([lineA(info), lineB(info), lineC(info)]).toEqual([false, false, true]);
    expect(partIIOf(info)?.sectionA).toEqual({
      line13: "TX",
      line14: 135,
      line15: 5000,
      line16: 30,
    });
    expect(total(info)).toBe(30);
  });

  it("line C with no FUTA wages fact asks for the kind and waits", () => {
    const info = resolveFacts([
      row(PAID_KEY, true),
      row(makeStateUnemploymentFactKey("texas"), texas),
      ...answers,
    ]);
    expect(info.missingInputs?.["schedule-h"]).toEqual([HOUSEHOLD_FUTA_EMPLOYEE_KIND]);
    expect(total(info)).toBeUndefined();
  });

  // A $30,000 nanny with no state account recorded: the credit is not assumed away.
  const nanny = [
    row(makeHouseholdEmployeeFactKey("nanny"), {
      employeeName: "Nanny",
      employerEin: "00-0000000",
      box3: 30000,
      box5: 30000,
    }),
    row(PAID_KEY, true),
    futa("nanny", 30000),
    ...answers,
  ];
  const paidState = (paid: boolean) => row(HOUSEHOLD_EMPLOYMENT_KEYS.paidStateUnemployment, paid);

  it("with no state account, asks whether any state was paid, and line 10 waits", () => {
    const info = resolveFacts(nanny);
    expect(info.missingInputs?.["schedule-h"]).toEqual([
      HOUSEHOLD_EMPLOYMENT_KEYS.paidStateUnemployment,
    ]);
    expect(partIIOf(info)?.line10).toBeUndefined();
    expect(futaTax(partIIOf(info))).toBeUndefined();
  });

  it("a Yes with no account asks for the account", () => {
    const info = resolveFacts([...nanny, paidState(true)]);
    expect(info.missingInputs?.["schedule-h"]).toEqual([STATE_UNEMPLOYMENT_KIND]);
    expect(futaTax(partIIOf(info))).toBeUndefined();
  });

  it("a No: Section B with no row, no credit, line 24 = 7,000 x 6.0% = 420", () => {
    const info = resolveFacts([...nanny, paidState(false)]);
    expect(info.missingInputs?.["schedule-h"]).toEqual([]);
    expect(partIIOf(info)?.section).toBe("B");
    expect(futaTax(partIIOf(info))).toBe(420);
  });

  it("with the Texas account recorded, Section A: line 16 = 7,000 x 0.6% = 42", () => {
    const info = resolveFacts([...nanny, row(makeStateUnemploymentFactKey("texas"), texas)]);
    expect(info.missingInputs?.["schedule-h"]).toEqual([]);
    expect(futaTax(partIIOf(info))).toBe(42);
  });
});
