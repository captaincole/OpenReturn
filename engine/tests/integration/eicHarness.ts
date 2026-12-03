/*
 * The harness of the line 27a integration tests: a return built from the
 * tcb-us-002 filer, evaluated through the product path, answering what line
 * 27a's inputs ask until it decides.
 */

import { expect } from "vitest";
import { evaluateScenario, pendingInputs } from "../../src";
import {
  EIC_KEYS,
  FILER_ITIN_KEYS,
  RENTAL_KEYS,
  SPOUSE_KEYS,
  makeDependentFactKey,
  type DependentFactValue,
} from "../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../src/facts/rows";
import type { EicOutcome } from "../../src/federal/schedule-eic/credit.js";
import { eicOutcome } from "../../src/federal/schedule-eic/outcome.js";
import { decisionRow } from "../helpers/fixtureBuilders.js";
import { tcbUs002Scenario as base } from "../scenarios/tcb-us-002/index.js";

/*
 * The tcb-us-002 filer (born 1981, one W-2) with every EIC answer removed, so
 * each shape starts with nothing asked: a filing status, a dependent or none,
 * and low or high wages. Line 27a may wait only on an answer something asks.
 */
export type Status =
  "single" | "head_of_household" | "married_filing_separately" | "married_filing_jointly";
type Dependent = "none" | "nephew" | "parent" | "student_unknown";
export interface Shape {
  status: Status;
  dependent: Dependent;
  wages: number;
  dob?: string;
  extra?: Record<string, unknown>;
}

export const DEPENDENT_KEY = makeDependentFactKey("kept");
const NEPHEW: DependentFactValue = {
  firstName: "Kiddo",
  lastName: "Ben",
  ssn: "900-45-6780",
  relationship: "Nephew",
  dob: "02/28/2021",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
};
const PARENT: DependentFactValue = {
  ...NEPHEW,
  firstName: "Pat",
  relationship: "Parent",
  dob: "03/01/1955",
};
// Age 20: the EIC age test needs the student answer, which Schedule 8812 does not.
const STUDENT_UNKNOWN: DependentFactValue = {
  ...NEPHEW,
  dob: "03/01/2005",
  fullTimeStudent: undefined,
  permanentlyDisabled: undefined,
};
const DEPENDENTS: Record<Exclude<Dependent, "none">, DependentFactValue> = {
  nephew: NEPHEW,
  parent: PARENT,
  student_unknown: STUDENT_UNKNOWN,
};

/* The answer recorded when line 27a's inputs ask for a key. */
export const ANSWERS: Record<string, unknown> = {
  [EIC_KEYS.nonresidentAlien]: false,
  [EIC_KEYS.mainHomeInUs]: true,
  [EIC_KEYS.qualifyingChildOfAnother]: false,
  [EIC_KEYS.claimableAsDependent]: false,
  [EIC_KEYS.deniedInEarlierYear]: false,
  [EIC_KEYS.barredByIrs]: false,
  [FILER_ITIN_KEYS.taxpayer]: false,
  [FILER_ITIN_KEYS.spouse]: false,
  [RENTAL_KEYS.realEstateProfessional]: false,
  [SPOUSE_KEYS.firstName]: "Sam",
  [SPOUSE_KEYS.lastName]: "Ben",
  [SPOUSE_KEYS.ssn]: "900-45-6781",
  [SPOUSE_KEYS.dob]: "01/01/1982",
  [SPOUSE_KEYS.itemizesSeparately]: false,
  [SPOUSE_KEYS.livedApartAllYear]: false,
  [SPOUSE_KEYS.livedApartLastSixMonths]: true,
  [DEPENDENT_KEY]: { ...STUDENT_UNKNOWN, fullTimeStudent: true, permanentlyDisabled: false },
};

export const fact = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: key.startsWith("identity.")
    ? "identity"
    : key.startsWith("filing_status.")
      ? "filing_status"
      : key === DEPENDENT_KEY
        ? "dependents"
        : key.startsWith("rental.") || key.startsWith("farm_rental.")
          ? "rental"
          : key.startsWith("farm.") || key.startsWith("business.")
            ? "self_employment"
            : "other",
  key,
  value,
});

function startingFacts(shape: Shape): Map<string, TaxFactRow> {
  const kept = base.facts.flatMap((row): TaxFactRow[] => {
    if (row.category === "identity") {
      return [row.key === "identity.dob" && shape.dob ? { ...row, value: shape.dob } : row];
    }
    if (row.category !== "wages") return [];
    const w2 = row.value as Record<string, unknown>;
    const wages = shape.wages;
    return [{ ...row, value: { ...w2, box1: wages, box3: wages, box5: wages, box16: wages } }];
  });
  const dependent =
    shape.dependent === "none" ? [] : [fact(DEPENDENT_KEY, DEPENDENTS[shape.dependent])];
  const extra = Object.entries(shape.extra ?? {}).map(([key, value]) => fact(key, value));
  return new Map([...kept, ...dependent, ...extra].map((row) => [row.key, row]));
}

const DECISIONS: Array<[string, unknown]> = [
  ["decisions.scope.must_file_federal", true],
  ["decisions.scope.has_digital_assets", false],
  ["decisions.itemize_vs_standard", "standard"],
  ["decisions.scope.must_file_ca_540", false],
  ["decisions.scope.ca_residency", "non_resident"],
  ["decisions.refund.refund_full_overpayment_federal", true],
];

function decisions(status: Status): AIDecisionRow[] {
  return [...DECISIONS, ["decisions.scope.filing_status", status] as const].map(([key, decision]) =>
    decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision, rationale: "test" }),
  );
}

export function evaluate(shape: Shape, facts: Map<string, TaxFactRow>) {
  const scenario = evaluateScenario({
    filing: { id: "eic-line-27a-test", taxYear: base.taxYear },
    facts: [...facts.values()],
    decisions: decisions(shape.status),
    authEmail: null,
  });
  const lines = Object.fromEntries(
    [...scenario.forms.values()].flatMap((form) =>
      form.fields.map((field) => [field.fieldId, field.result.ok ? field.result.value : undefined]),
    ),
  );
  const pending = pendingInputs(scenario);
  return {
    outcome: eicOutcome(lines as Parameters<typeof eicOutcome>[0], scenario.filingInfo),
    asked: [...pending.pendingFacts, ...pending.pendingDecisions],
  };
}

const MAX_ROUNDS = 6;

/* Answer what line 27a's inputs ask until it decides; fails when it waits with nothing asked. */
export function settle(shape: Shape): { outcome: EicOutcome; askedEic: string[] } {
  const facts = startingFacts(shape);
  const askedEic: string[] = [];
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { outcome, asked } = evaluate(shape, facts);
    if (outcome.kind !== "waiting") return { outcome, askedEic };
    const answerable = asked.filter((key) => key in ANSWERS && !askedEic.includes(key));
    expect(answerable, `${JSON.stringify(shape)} waits with nothing asked`).not.toEqual([]);
    for (const key of answerable) {
      askedEic.push(key);
      facts.set(key, fact(key, ANSWERS[key]));
    }
  }
  throw new Error(`${JSON.stringify(shape)} still waits after ${MAX_ROUNDS} rounds`);
}
