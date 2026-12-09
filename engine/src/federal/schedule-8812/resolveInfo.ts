import {
  FORM_8862_KEYS,
  RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY,
  claimantMissingKeys,
  claimantOf,
  dependentCredit,
  getClaimedDependentFacts,
  getPuertoRicoResidence,
  getRailroadEmployeeRepresentativeFact,
  isW2FactKey,
  livedWithTaxpayerOverHalfYear,
  type Claimant,
  type DependentCredit,
  type DependentFactValue,
  type PuertoRicoResidence,
  type RailroadEmployeeRepresentativeFactValue,
  type W2FactValue,
} from "../../facts/index.js";
import { sum, type Money } from "../../money.js";
import { factsInCategory, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolveSchedule8812EarnedIncome } from "./earnedIncome.js";
import type { DependentRow, Schedule8812FilingInfo } from "./filingInfo.js";
import { ct2TaxesStated, railroadTier1Of } from "./rrta.js";

// irs-1040s8-inst-2025::sec::line-18b::b01: nontaxable combat pay is "shown in Form W-2, box 12, with code Q".
const COMBAT_PAY_CODE = "Q";

/* Resolvers see no tax year; the 1040 pins its age rules to 2025 the same way (born before 1/2/1961). */
const TAX_YEAR = 2025;

/*
 * A ban (irs-1040s8-inst-2025::sec::improper-claims::b01): "you will not be
 * allowed to claim any of these credits for 2 years" (10 for fraud), so no
 * dependent's row (7) box is checked. An undecided credit stays undecided.
 */
function creditOf(
  dependent: DependentFactValue,
  barred: boolean,
  claimant: Claimant,
): DependentCredit | undefined {
  const credit = dependentCredit(dependent, TAX_YEAR, claimant);
  return barred && credit !== undefined ? "none" : credit;
}

function dependentRow(
  factKey: string,
  dependent: DependentFactValue,
  barred: boolean,
  claimant: Claimant,
): DependentRow {
  const livedWithYouOverHalfYear = livedWithTaxpayerOverHalfYear(dependent, TAX_YEAR);
  return {
    factKey,
    dependent,
    livedWithYouOverHalfYear,
    livedWithYouInUs:
      livedWithYouOverHalfYear === undefined || dependent.livedInUs === undefined
        ? undefined
        : livedWithYouOverHalfYear && dependent.livedInUs,
    credit: creditOf(dependent, barred, claimant),
  };
}

/*
 * irs-1040s8-inst-2025::sec::credits-for-qualifying-children::b01 and ::b02: the
 * schedule claims the child tax credit for a dependent under 17 with an SSN, and
 * the credit for other dependents for any other dependent with a TIN. It files
 * when a dependent fact earns either credit. Every derived Dependents-table
 * answer is decided here once; the 1040 reads it from the rows. While a
 * dependent's answers are not all in, the schedule files and lists them as
 * missing, so they reach the pending facts: a blocked must-file would hide them.
 * A child the taxpayer released to the noncustodial parent on Form 8332 is not
 * a row: "only the noncustodial parent can claim the child for purposes of the
 * child tax credit and credit for other dependents"
 * (irs-1040-inst-2025::sec::definitions-and-special-rules::b02), and the 1040
 * Dependents table and Form 540 line 10 read these rows.
 */
export function resolveSchedule8812Info(inputs: ResolverInputs): Schedule8812FilingInfo {
  const barred = inputs.factByKey.get(FORM_8862_KEYS.ctcBarredByIrs) === true;
  const claimant = claimantOf(inputs);
  const dependents = getClaimedDependentFacts(inputs.facts, TAX_YEAR, claimant).map((fact) =>
    dependentRow(fact.sourceFact.key, fact.dependent, barred, claimant),
  );
  const undecided = dependents.filter((row) => row.credit === undefined);
  const childTaxCreditCount = dependents.filter((row) => row.credit === "child_tax_credit").length;
  const otherDependentCount = dependents.filter((row) => row.credit === "other_dependents").length;
  const claims = childTaxCreditCount + otherDependentCount > 0;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_schedule_8812",
    fallbacks: [
      undecided.length > 0
        ? {
            rule: `fallback: ${undecided.length} dependent(s) with an answer missing; the schedule files until they are in`,
            value: true,
            triggeredByFactKeys: undecided.map((row) => row.factKey),
          }
        : {
            rule: `fallback: ${childTaxCreditCount} dependent(s) for the child tax credit and ${otherDependentCount} for the credit for other dependents`,
            value: claims,
            triggeredByFactKeys: dependents.map((row) => row.factKey),
          },
    ],
  });
  const puertoRico = getPuertoRicoResidence(inputs.facts);
  const representative = getRailroadEmployeeRepresentativeFact(inputs.facts);
  const partIIB = childTaxCreditCount >= PART_II_B_CHILDREN || puertoRico !== undefined;
  return {
    mustFile: { "schedule-8812": resolution },
    missingInputs: {
      "schedule-8812": [
        ...missingKeys(undecided, puertoRico, claimant),
        ...ct2Missing(representative, partIIB),
      ],
    },
    puertoRicoResidence: puertoRico,
    schedule8812EmployeeRepresentative: representative,
    schedule8812EarnedIncome: resolveSchedule8812EarnedIncome(inputs),
    dependents,
    childTaxCreditCount: undecided.length > 0 ? undefined : childTaxCreditCount,
    otherDependentCount: undecided.length > 0 ? undefined : otherDependentCount,
    ...w2Amounts(inputs),
  };
}

// Every amount of the fact is stated (0 counts): line 2a, the standard deduction's share and line 21.
const puertoRicoAmountsStated = (residence: PuertoRicoResidence): boolean =>
  residence.excludedIncome !== undefined &&
  residence.excludedGrossIncome !== undefined &&
  residence.socialSecurityTaxWithheld !== undefined &&
  residence.medicareTaxWithheld !== undefined;

/*
 * A dependent with an answer missing (date of birth, months, citizenship, Form
 * 8332, gross income) is asked again, with the filers' dates of birth and
 * numbers the tests read when they are missing, and so is a Puerto Rico
 * residence fact with an amount missing (lines 2a and 21).
 */
function missingKeys(
  undecided: DependentRow[],
  puertoRico: PuertoRicoResidence | undefined,
  claimant: Claimant,
) {
  const residenceOpen = puertoRico !== undefined && !puertoRicoAmountsStated(puertoRico);
  const filers = undecided.length > 0 ? claimantMissingKeys(claimant) : [];
  return [
    ...undecided.map((row) => row.factKey),
    ...filers,
    ...(residenceOpen ? [puertoRico.key] : []),
  ];
}

/*
 * Part II-B (and Credit Limit Worksheet B line 7) needs line 16b of $5,100 or
 * more, three children at $1,700, or a bona fide resident of Puerto Rico
 * (irs-1040s8-face-2025::sec::face-part-i::b03).
 */
const PART_II_B_CHILDREN = 3;

/*
 * The Form CT-2 tier 1 taxes (worksheet lines 12 and 13) are asked only when
 * the worksheet can count toward the credit.
 */
const ct2Missing = (
  representative: RailroadEmployeeRepresentativeFactValue | undefined,
  partIIB: boolean,
): string[] =>
  partIIB && representative !== undefined && !ct2TaxesStated(representative)
    ? [RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY]
    : [];

// Every W-2 counts, a spouse's too: lines 18b and 21 include a joint filer's spouse.
function w2Amounts(inputs: ResolverInputs): Partial<Schedule8812FilingInfo> {
  const w2s = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue);
  const combatPay = w2s
    .flatMap((w2) => w2.box12 ?? [])
    .filter((entry) => entry.code.toUpperCase() === COMBAT_PAY_CODE);
  return {
    w2NontaxableCombatPay:
      combatPay.length > 0 ? (sum(...combatPay.map((entry) => entry.amount)) as Money) : undefined,
    w2SocialSecurityTaxWithheld: sum(...w2s.map((w2) => w2.box4)) as Money,
    schedule8812MedicareTaxWithheld: sum(...w2s.map((w2) => w2.box6)) as Money,
    schedule8812RailroadTier1: railroadTier1Of(w2s),
  };
}
