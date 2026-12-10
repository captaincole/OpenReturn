/*
 * Schedule 1-A answers from the facts: who may claim each deduction, and the
 * rows of Parts I to IV. A row waits (its list is undefined) while its owner is
 * not placed or has no SSN, or its amount cannot be figured; the keys go in
 * missingInputs.
 */

import {
  businessesOnReturn,
  FILER_ITIN_KEYS,
  filerNumberKind,
  filerSsnNotValid,
  getBusinessQualifiedTipsFacts,
  getCarLoanFacts,
  getEmployeeQualifiedOvertimeFacts,
  getEmployeeQualifiedTipsFacts,
  getNonemployeeQualifiedOvertimeFacts,
  getPuertoRicoResidence,
  getTipsFacts,
  isW2FactKey,
  makeBusinessFactKey,
  makeEmployeeQualifiedTipsFactKey,
  ownerOf,
  SPOUSE_KEYS,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { filingStatusOf, text, w2Owner, type ResolverInputs } from "../../resolverInputs.js";
import { netProfit } from "../schedule-c/lines.js";
import type { BusinessTipInput, CarLoanInput, Schedule1AAnswers } from "./filingInfo.js";
import { qualifiedOvertime, type EmployeeTipRow } from "./lines.js";

type Owner = "taxpayer" | "spouse";

/* A list of rows, or the keys it waits on. */
interface Gathered<T> {
  rows?: T[];
  missing: string[];
}

interface Scope {
  inputs: ResolverInputs;
  joint: boolean;
  /* Married filing separately: "If married, you must file jointly to claim this deduction" (Parts II, III and V). */
  separate: boolean;
}

const ssnKey = (owner: Owner): string => (owner === "taxpayer" ? "identity.ssn" : SPOUSE_KEYS.ssn);

/*
 * "You and/or your spouse who received qualified tips must have a valid social
 * security number" (irs-1040-inst-2025::sec::qualified-tips::b15; overtime:
 * part-iii::b12). The key it waits on, else undefined.
 */
function ssnWait(scope: Scope, owner: Owner | undefined, factKey: string): string | undefined {
  if (owner === undefined) return factKey;
  return text(scope.inputs, ssnKey(owner)) === undefined ? ssnKey(owner) : undefined;
}

/*
 * "A valid SSN for purposes of the deduction for qualified tips is one that is
 * valid for employment and that is issued by the Social Security
 * Administration (SSA) before the due date of your 2025 return (including
 * extensions)" (irs-1040-inst-2025::sec::qualified-tips::b15; overtime: "For
 * more information, see Valid SSN for No Tax on Tips", part-iii::b12; sections
 * 224(e) and 225(d)). An owner whose number is a stated ITIN, or an SSN the
 * owner's answer marks not valid (facts-2), claims none: the row is left out.
 * With no answer an SSN counts as valid.
 */
function ownerNumberFails(scope: Scope, owner: Owner | undefined): boolean {
  if (owner === undefined) return false;
  const statedItin = scope.inputs.factByKey.get(FILER_ITIN_KEYS[owner]) === true;
  const kind = filerNumberKind(text(scope.inputs, ssnKey(owner)), statedItin);
  return kind === "itin" || filerSsnNotValid(scope.inputs.factByKey, owner);
}

/* Rows of the facts the return's people may claim: a spouse's only on a joint return. */
function gather<F, T>(
  scope: Scope,
  facts: F[],
  each: (fact: F) => {
    owner: Owner | undefined;
    key: string;
    row: T | undefined;
    needsSsn: boolean;
  },
): Gathered<T> {
  const placed = facts
    .map(each)
    .filter((item) => scope.joint || item.owner !== "spouse")
    .filter((item) => !(item.needsSsn && ownerNumberFails(scope, item.owner)));
  const missing = placed.flatMap((item) => {
    const ssn = item.needsSsn ? ssnWait(scope, item.owner, item.key) : undefined;
    if (ssn !== undefined) return [ssn];
    return item.row === undefined ? [item.key] : [];
  });
  return missing.length > 0 ? { missing } : { rows: placed.map((item) => item.row as T), missing };
}

interface PlacedW2 {
  slug: string;
  w2: W2FactValue;
}

function w2sOf(inputs: ResolverInputs): PlacedW2[] {
  return inputs.facts
    .filter((fact) => fact.category === "wages" && isW2FactKey(fact.key))
    .map((fact) => ({ slug: fact.key.split(".")[1]!, w2: fact.value as W2FactValue }));
}

/* On a joint return the fact's owner, else the owner of the W-2 with its slug. */
function jobOwner(scope: Scope, slug: string, stated: Owner | undefined): Owner | undefined {
  if (!scope.joint) return "taxpayer";
  if (stated !== undefined) return stated;
  const w2 = w2sOf(scope.inputs).find((each) => each.slug === slug);
  return w2 === undefined ? undefined : w2Owner(scope.inputs, w2.w2);
}

/*
 * The jobs with cash tips (W-2 box 7 or 8, or a tip record) and no answer that
 * says how much of them are qualified tips: "You may be able to claim a
 * deduction for qualified tips ... included on Form W-2 ... or reported
 * directly by you on Form 4137" (irs-1040-inst-2025::sec::part-ii::b01).
 */
export function unansweredTipJobKeys(inputs: ResolverInputs): string[] {
  const answered = new Set(getEmployeeQualifiedTipsFacts(inputs.facts).map((fact) => fact.slug));
  const tipped = [
    ...w2sOf(inputs)
      .filter(({ w2 }) => sum(w2.box7, w2.box8) > 0)
      .map(({ slug }) => slug),
    ...getTipsFacts(inputs.facts)
      .filter((record) => record.value.tipsReceived > 0)
      .map((record) => record.employerSlug),
  ];
  return [...new Set(tipped)]
    .filter((slug) => !answered.has(slug))
    .map(makeEmployeeQualifiedTipsFactKey);
}

function employeeTips(scope: Scope): Gathered<EmployeeTipRow> {
  if (scope.separate) return { rows: [], missing: [] };
  const answered = gather(scope, getEmployeeQualifiedTipsFacts(scope.inputs.facts), (fact) => ({
    owner: jobOwner(scope, fact.slug, fact.value.owner),
    key: fact.key,
    row: { reported: fact.value.reportedTips, form4137: fact.value.form4137Tips ?? 0 },
    needsSsn: true,
  }));
  const unanswered = unansweredTipJobKeys(scope.inputs);
  return unanswered.length > 0 ? { missing: [...answered.missing, ...unanswered] } : answered;
}

function businessTips(scope: Scope): Gathered<BusinessTipInput> {
  if (scope.separate) return { rows: [], missing: [] };
  const { businesses } = businessesOnReturn(scope.inputs.facts, scope.joint);
  const values = businesses.map((business) => business.value);
  return gather(scope, getBusinessQualifiedTipsFacts(scope.inputs.facts), (fact) => {
    const business = businesses.find((each) => each.key === makeBusinessFactKey(fact.slug));
    const profit = business && netProfit(business.value, values);
    return {
      owner: business && ownerOf(business.value),
      key: business ? fact.key : makeBusinessFactKey(fact.slug),
      row:
        profit === undefined
          ? undefined
          : {
              businessKey: makeBusinessFactKey(fact.slug),
              netProfit: profit,
              otherDeductions: fact.value.otherAllocableDeductions,
              tips: fact.value.tipsOnForms1099,
            },
      needsSsn: true,
    };
  });
}

function w2Overtime(scope: Scope): Gathered<number> {
  if (scope.separate) return { rows: [], missing: [] };
  return gather(scope, getEmployeeQualifiedOvertimeFacts(scope.inputs.facts), (fact) => ({
    owner: jobOwner(scope, fact.slug, fact.value.owner),
    key: fact.key,
    row: qualifiedOvertime(fact.value.overtime),
    needsSsn: true,
  }));
}

function nonemployeeOvertime(scope: Scope): Gathered<number> {
  if (scope.separate) return { rows: [], missing: [] };
  return gather(scope, getNonemployeeQualifiedOvertimeFacts(scope.inputs.facts), (fact) => ({
    owner: fact.value.owner,
    key: fact.key,
    row: qualifiedOvertime(fact.value.overtime),
    needsSsn: true,
  }));
}

/*
 * Part IV: "you, or your spouse if married filing jointly" (face-part-iv::b01),
 * with no joint-return or SSN rule; a loan that does not meet the requirements
 * is left out.
 */
function carLoans(scope: Scope): Gathered<CarLoanInput> {
  const loans = getCarLoanFacts(scope.inputs.facts).filter((loan) => loan.value.meetsRequirements);
  return gather(scope, loans, (loan) => ({
    owner: loan.value.owner,
    key: loan.key,
    row: {
      vin: loan.value.vin,
      interestPaid: loan.value.interestPaid,
      deductedElsewhere: loan.value.interestDeductedElsewhere,
    },
    needsSsn: false,
  }));
}

export interface GatheredAnswers {
  answers: Schedule1AAnswers;
  missing: string[];
}

/*
 * Line 2a: the income a bona fide resident of Puerto Rico excludes, the
 * residence fact's amount, the one Schedule 8812 line 2a and Form 8936 line 1b
 * read (facts/kinds/puertoRicoResidence.ts). It waits while the fact has no
 * amount, and asks for the fact.
 */
function puertoRicoAnswers(inputs: ResolverInputs) {
  const residence = getPuertoRicoResidence(inputs.facts);
  const waits = residence !== undefined && residence.excludedIncome === undefined;
  return {
    answers: { puertoRicoExcludedIncome: residence?.excludedIncome, puertoRicoWaits: waits },
    missing: waits ? [residence.key] : [],
  };
}

/* Every Schedule 1-A answer; undefined lists while the filing status is unknown. */
export function gatherAnswers(inputs: ResolverInputs): GatheredAnswers {
  const status = filingStatusOf(inputs);
  const puertoRico = puertoRicoAnswers(inputs);
  if (status === undefined) return puertoRico;
  const scope: Scope = {
    inputs,
    joint: status === "married_filing_jointly",
    separate: status === "married_filing_separately",
  };
  const parts = {
    employeeTips: employeeTips(scope),
    businessTips: businessTips(scope),
    w2Overtime: w2Overtime(scope),
    nonemployeeOvertime: nonemployeeOvertime(scope),
    carLoans: carLoans(scope),
  };
  return {
    answers: {
      ...puertoRico.answers,
      employeeTips: parts.employeeTips.rows,
      businessTips: parts.businessTips.rows,
      w2Overtime: parts.w2Overtime.rows,
      nonemployeeOvertime: parts.nonemployeeOvertime.rows,
      carLoans: parts.carLoans.rows,
    },
    missing: [
      ...new Set([...puertoRico.missing, ...Object.values(parts).flatMap((part) => part.missing)]),
    ],
  };
}
