/*
 * One FTB 3803 per elected child, once the parents elect
 * (decisions.scope.must_file_3803). "You can make the election for one or
 * more children and not for others" (ca-3803-inst-2025::sec::c-how-to-make-the-election::b01):
 * a child marked notElectedOnFtb3803 gets no form. A child who fails a
 * condition of the election (::a-purpose::b01; the parent's,
 * ::b-parents-who-qualify-to-make-the-election::b01, ::b02) gets no form
 * either: the parents cannot report that child's income, and the other
 * children's forms and totals stand. The reasons are in form3803NotElected.
 */

import { bornBeforeJan2Of } from "../../../birthDate.js";
import {
  getChildInvestmentIncomeFacts,
  makeDependentFactKey,
  type ChildInvestmentIncomeFact,
  type ChildInvestmentIncomeFactValue,
  type DependentFactValue,
} from "../../../facts/index.js";
import { formatDollars, sum } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { ssnOf } from "../../../values.js";
import type { Form3803Child, Form3803NotElected, Form3803Totals } from "./filingInfo.js";
import {
  FORM_3803_AMOUNTS_2025,
  form3803InputsOf,
  form3803Lines,
  line6Of,
  type Form3803Amounts,
  type Form3803Lines,
} from "./lines.js";
import {
  fails,
  jointReturnCondition,
  met,
  parentCondition,
  waitsFor,
  type Condition,
} from "./parentConditions.js";

export const MUST_FILE_3803_KEY = "decisions.scope.must_file_3803";

const TAX_YEAR = 2025;
/* "Under age 19 or a full-time student under age 24 at the end of 2025" (::a-purpose::b01). */
const AGE_LIMIT = 19;
const STUDENT_AGE_LIMIT = 24;

const NOT_ELECTED = "so the parents cannot report it on FTB 3803";

export const FORM_3803_GAPS = {
  age24: `The child was 24 or older at the end of 2025, ${NOT_ELECTED}.`,
  age19NotStudent: `The child was 19 or older at the end of 2025 and not a full-time student, ${NOT_ELECTED}.`,
  otherIncome: `The child had income other than interest and dividends, ${NOT_ELECTED}.`,
  estimatedTax: `California estimated tax was paid for 2025 under the child's name, ${NOT_ELECTED}.`,
  withholding: `California income tax was withheld from the child's income (backup withholding), ${NOT_ELECTED}.`,
} as const;

/* "Had gross income for 2025 that was less than $13,500" (::a-purpose::b01; the form's line 4). */
export const grossIncomeGap = (amounts: Form3803Amounts) =>
  `The child's interest and dividends (line 4) are $${formatDollars(amounts.grossIncomeLimit)} or more, so the child must file a return and FTB 3803 is not filed.`;

/* "Is required to file a 2025 income tax return": income "of more than $1,350" (ca-540-inst-2025::sec::line-31-tax::b01). */
export const notRequiredToFileGap = (amounts: Form3803Amounts) =>
  `The child's interest and dividends (line 4) are $${formatDollars(amounts.amountNotTaxed)} or less, so the child is not required to file and the FTB 3803 election is not available.`;

/* Age N or older at the end of the tax year; a January 1 birthday counts as the day before (::a-purpose::b01). */
const reachedAge = (dob: string | undefined, age: number) =>
  bornBeforeJan2Of(dob, TAX_YEAR - age + 1);

function ageCondition(dependentKey: string, dependent: DependentFactValue | undefined): Condition {
  const studentLimitReached = reachedAge(dependent?.dob, STUDENT_AGE_LIMIT);
  if (dependent === undefined || studentLimitReached === undefined) return waitsFor(dependentKey);
  if (studentLimitReached) return fails(FORM_3803_GAPS.age24);
  if (reachedAge(dependent.dob, AGE_LIMIT) !== true) return met;
  if (dependent.fullTimeStudent === undefined) return waitsFor(dependentKey);
  return dependent.fullTimeStudent ? met : fails(FORM_3803_GAPS.age19NotStudent);
}

/* The answers no document gives, and the California withholding on the child's Forms 1099. */
function answerConditions(factKey: string, income: ChildInvestmentIncomeFactValue): Condition[] {
  const answer = (value: boolean | undefined, gap: string): Condition =>
    value === undefined ? waitsFor(factKey) : value ? fails(gap) : met;
  return [
    answer(income.hadOtherIncome, FORM_3803_GAPS.otherIncome),
    answer(income.californiaEstimatedTaxPaid, FORM_3803_GAPS.estimatedTax),
    (income.stateTaxWithheld ?? 0) > 0 ? fails(FORM_3803_GAPS.withholding) : met,
  ];
}

/* Line 4's two limits. */
function lineConditions(lines: Form3803Lines, amounts: Form3803Amounts): Condition[] {
  return [
    lines.line4 >= amounts.grossIncomeLimit ? fails(grossIncomeGap(amounts)) : met,
    lines.line4 <= amounts.amountNotTaxed ? fails(notRequiredToFileGap(amounts)) : met,
  ];
}

/* One child's form, or the reason the election does not reach the child. */
type ChildOutcome = { child: Form3803Child } | { notElected: Form3803NotElected };

function childForm(inputs: ResolverInputs, fact: ChildInvestmentIncomeFact): ChildOutcome {
  const dependentKey = makeDependentFactKey(fact.dependentSlug);
  const dependent = inputs.factByKey.get(dependentKey) as DependentFactValue | undefined;
  const lines = form3803Lines(form3803InputsOf(fact.income), FORM_3803_AMOUNTS_2025);
  const conditions = [
    ageCondition(dependentKey, dependent),
    ...answerConditions(fact.factKey, fact.income),
    jointReturnCondition(inputs, fact, dependent),
    parentCondition(inputs, fact, dependentKey, dependent),
    ...lineConditions(lines, FORM_3803_AMOUNTS_2025),
  ];
  const gap = conditions.find((condition) => condition.gap !== undefined)?.gap;
  if (gap !== undefined) return { notElected: { factKey: fact.factKey, reason: gap } };
  const missing = [...new Set(conditions.flatMap((condition) => condition.missing))];
  return {
    child: {
      factKey: fact.factKey,
      name: dependent ? `${dependent.firstName} ${dependent.lastName}` : undefined,
      ssn: ssnOf(dependent?.ssn ?? dependent?.tin),
      lines: missing.length === 0 ? lines : undefined,
      missing,
    },
  };
}

/* The parents' choice for each child: every child with a fact but one marked out. */
const electedFacts = (inputs: ResolverInputs) =>
  getChildInvestmentIncomeFacts(inputs.facts).filter(
    (fact) => fact.income.notElectedOnFtb3803 !== true,
  );

/* Once the parents elect: each elected child's form, and the children the election does not reach. */
export function form3803Children(inputs: ResolverInputs): {
  children: Form3803Child[];
  notElected: Form3803NotElected[];
} {
  if (inputs.decisionByKey.get(MUST_FILE_3803_KEY) !== true)
    return { children: [], notElected: [] };
  const outcomes = electedFacts(inputs).map((fact) => childForm(inputs, fact));
  return {
    children: outcomes.flatMap((outcome) => ("child" in outcome ? [outcome.child] : [])),
    notElected: outcomes.flatMap((outcome) =>
      "notElected" in outcome ? [outcome.notElected] : [],
    ),
  };
}

/* Undefined with no child; "waits" while a child's answer is missing; else lines 6 and 9 added. */
export function form3803TotalsOf(children: Form3803Child[]): Form3803Totals | undefined {
  if (children.length === 0) return undefined;
  const figured = children.flatMap((child) => (child.lines ? [child.lines] : []));
  if (figured.length < children.length) return { kind: "waits" };
  return {
    kind: "figured",
    line6: sum(...figured.map(line6Of)),
    line9: sum(...figured.map((lines) => lines.line9)),
  };
}
