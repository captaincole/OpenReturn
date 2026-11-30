/* Source: 2025 Schedule H instructions, "Who Must File". */

import { describe, expect, it } from "vitest";
import {
  HOUSEHOLD_EMPLOYMENT_KEYS,
  makeHouseholdEmployeeFactKey,
  makeHouseholdFutaEmployeeFactKey,
  makeStateUnemploymentFactKey,
  type HouseholdEmployeeFactValue,
  type StateUnemploymentFactValue,
} from "../../../../src/facts/index.js";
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
