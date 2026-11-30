import {
  HOUSEHOLD_EMPLOYMENT_KEYS,
  householdEmployeeSlugOf,
  isHouseholdEmployeeFactKey,
  isHouseholdFutaEmployeeFactKey,
  isStateUnemploymentFactKey,
  makeHouseholdFutaEmployeeFactKey,
  type HouseholdEmployeeFactValue,
  type HouseholdFutaEmployeeFactValue,
  type StateUnemploymentFactValue,
} from "../../facts/index.js";
import {
  factsInCategory,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import type { HouseholdEmployee, ScheduleHFilingInfo } from "./filingInfo.js";
import { futaApplies, paysLineA } from "./lines.js";
import { isCreditReductionState, lateContributions } from "./partII.js";

const answerOf = (inputs: ResolverInputs, key: string): boolean | undefined => {
  const value = inputs.factByKey.get(key);
  return typeof value === "boolean" ? value : undefined;
};

export function resolveScheduleHInfo(inputs: ResolverInputs): ScheduleHFilingInfo {
  const household = factsInCategory(inputs, "household_employment");
  const rows = household.filter((row) => isHouseholdEmployeeFactKey(row.key));
  const values = rows.map((row) => row.value as HouseholdEmployeeFactValue);
  const employees = values.map(toEmployee);
  const paidKey = HOUSEHOLD_EMPLOYMENT_KEYS.paid1000InAQuarter;
  const paid1000 = answerOf(inputs, paidKey);
  const factKeys = rows.map((row) => row.key);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_h",
    fallbacks: [
      {
        rule: "fallback: a household employee was paid $2,800 or more (line A) or had federal income tax withheld (line B)",
        value: employees.some((employee) => paysLineA(employee) || employee.federalTaxWithheld > 0),
        triggeredByFactKeys: factKeys,
      },
      {
        rule: "fallback: $1,000 or more in cash wages in a calendar quarter (line C)",
        value: paid1000 === true,
        triggeredByFactKeys: [paidKey],
      },
    ],
  });
  const partII = resolvePartII(inputs, household);
  const withoutFutaWages = futaKeysMissing(factKeys, household);
  const info: ScheduleHFilingInfo = {
    mustFile: { "schedule-h": resolution },
    householdEmployees: employees.length > 0 ? employees : undefined,
    householdEmployerEin: values.find((value) => value.employerEin)?.employerEin,
    householdPaid1000InAQuarter: paid1000,
    ...partII,
    householdFutaWagesWait: withoutFutaWages.length > 0,
  };
  const partIIMissing = futaApplies(info)
    ? [...missingForPartII(info, household), ...withoutFutaWages]
    : [];
  return {
    ...info,
    missingInputs: {
      "schedule-h": [
        ...missingInputs(rows.length > 0 ? { [paidKey]: paid1000 } : {}),
        ...partIIMissing,
      ],
    },
  };
}

type HouseholdRow = { key: string; value: unknown };

function resolvePartII(inputs: ResolverInputs, household: HouseholdRow[]) {
  const futa = household.filter((row) => isHouseholdFutaEmployeeFactKey(row.key));
  const states = household.filter((row) => isStateUnemploymentFactKey(row.key));
  return {
    householdFutaEmployees: futa.map((row) => row.value as HouseholdFutaEmployeeFactValue),
    householdStateUnemployment: states.map((row) => row.value as StateUnemploymentFactValue),
    householdStateContributionsPaidOnTime: answerOf(
      inputs,
      HOUSEHOLD_EMPLOYMENT_KEYS.stateContributionsPaidOnTime,
    ),
    householdFutaWagesAllStateTaxable: answerOf(
      inputs,
      HOUSEHOLD_EMPLOYMENT_KEYS.futaWagesAllStateTaxable,
    ),
  };
}

/* Lines 15 and 20: the FUTA wages fact of each employee with a household W-2 (same slug). */
function futaKeysMissing(w2Keys: readonly string[], household: HouseholdRow[]): string[] {
  const keys = new Set(household.map((row) => row.key));
  return w2Keys
    .map((key) => makeHouseholdFutaEmployeeFactKey(householdEmployeeSlugOf(key)))
    .filter((key) => !keys.has(key));
}

/*
 * Part II's other answers: lines 11 and 12, and Worksheet 2's FUTA wages for an
 * account in a credit reduction state (the account's key).
 */
function missingForPartII(info: ScheduleHFilingInfo, household: HouseholdRow[]): string[] {
  const accounts = info.householdStateUnemployment ?? [];
  const accountsWithoutWages = household
    .filter((row) => isStateUnemploymentFactKey(row.key))
    .filter((row) => {
      const account = row.value as StateUnemploymentFactValue;
      return isCreditReductionState(account.state) && account.futaWagesInState === undefined;
    })
    .map((row) => row.key);
  return [
    ...missingInputs({
      ...(lateContributions(accounts) > 0
        ? {}
        : {
            [HOUSEHOLD_EMPLOYMENT_KEYS.stateContributionsPaidOnTime]:
              info.householdStateContributionsPaidOnTime,
          }),
      [HOUSEHOLD_EMPLOYMENT_KEYS.futaWagesAllStateTaxable]: info.householdFutaWagesAllStateTaxable,
    }),
    ...accountsWithoutWages,
  ];
}

function toEmployee(employee: HouseholdEmployeeFactValue): HouseholdEmployee {
  return {
    name: employee.employeeName,
    socialSecurityWages: employee.box3 ?? 0,
    medicareWages: employee.box5 ?? 0,
    federalTaxWithheld: employee.box2 ?? 0,
  };
}
