import {
  HOUSEHOLD_EMPLOYMENT_KEYS,
  HOUSEHOLD_FUTA_EMPLOYEE_KIND,
  STATE_UNEMPLOYMENT_KIND,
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
  const futaMissing = futaWagesMissing(factKeys, household);
  const accountMissing = stateAccountMissing(inputs, partII.householdStateUnemployment);
  const stated = rows.length > 0 || partII.householdFutaEmployees.length > 0;
  const info: ScheduleHFilingInfo = {
    mustFile: { "schedule-h": resolution },
    householdEmployees: householdEmployeesOf(employees, stated || paid1000 !== undefined),
    householdEmployerEin: values.find((value) => value.employerEin)?.employerEin,
    householdPaid1000InAQuarter: paid1000,
    ...partII,
    householdFutaWagesWait: futaMissing.length > 0,
    householdStateAccountWait: accountMissing.length > 0,
  };
  const partIIMissing = futaApplies(info)
    ? [...accountMissing, ...missingForPartII(info, household), ...futaMissing]
    : [];
  return {
    ...info,
    missingInputs: {
      "schedule-h": [...missingInputs(stated ? { [paidKey]: paid1000 } : {}), ...partIIMissing],
    },
  };
}

/*
 * Lines A and B read the household W-2s. With none recorded but the household
 * answers stated, both are No: a W-2 is required for an employee paid $2,800 or
 * more, or with income tax withheld, and "If the wages are below $2,800 for 2025
 * and you complete boxes 3, 4, 5, and 6 on Form W-2, the SSA will reject your
 * Form W-2" (irs-1040sh-inst-2025::sec::who-needs-to-file-form-w-2-and::b02). So
 * an employer on line C ("Yes. Skip lines 1–9 and go to line 10",
 * irs-1040sh-face-2025::sec::face-header::b02) has no household W-2 to record.
 */
function householdEmployeesOf(
  employees: HouseholdEmployee[],
  answersStated: boolean,
): HouseholdEmployee[] | undefined {
  if (employees.length > 0) return employees;
  return answersStated ? [] : undefined;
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

/*
 * Lines 15 and 20: the FUTA wages fact of each employee with a household W-2 (same
 * slug). With no W-2 and no FUTA wages fact, the kind of fact is asked: line C Yes
 * means an employee was paid, and "including employees paid less than $1,000"
 * (irs-1040sh-inst-2025::sec::line-15::b01) they all count.
 */
function futaWagesMissing(w2Keys: readonly string[], household: HouseholdRow[]): string[] {
  const keys = new Set(household.map((row) => row.key));
  const anyFuta = household.some((row) => isHouseholdFutaEmployeeFactKey(row.key));
  if (w2Keys.length === 0) return anyFuta ? [] : [HOUSEHOLD_FUTA_EMPLOYEE_KIND];
  return w2Keys
    .map((key) => makeHouseholdFutaEmployeeFactKey(householdEmployeeSlugOf(key)))
    .filter((key) => !keys.has(key));
}

/*
 * Line 10 and the credit read the state accounts. "You may be able to take a
 * credit of up to 5.4% against the FUTA tax ... you must pay all the required
 * contributions for 2025 to your state unemployment fund by April 15, 2026"
 * (irs-1040sh-inst-2025::sec::part-ii::b01). With no account recorded the engine
 * asks whether any was paid; a Yes with no account asks for the account.
 */
function stateAccountMissing(
  inputs: ResolverInputs,
  accounts: readonly StateUnemploymentFactValue[],
): string[] {
  if (accounts.length > 0) return [];
  const paid = answerOf(inputs, HOUSEHOLD_EMPLOYMENT_KEYS.paidStateUnemployment);
  if (paid === false) return [];
  return paid === true
    ? [STATE_UNEMPLOYMENT_KIND]
    : [HOUSEHOLD_EMPLOYMENT_KEYS.paidStateUnemployment];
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
