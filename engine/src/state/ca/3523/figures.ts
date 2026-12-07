/*
 * FTB 3523's own credit from the facts: the taxpayer's Schedule C research,
 * Section A or Section B in California amounts. It reads only facts, so
 * Schedule CA (540) can read the credit that lowers the research deduction
 * before any line is computed.
 */

import {
  businessesOnReturn,
  readCaResearchCreditFact,
  readResearchCreditFact,
  type CaResearchCreditFactValue,
  type ResearchBusinessComponent,
  type ResearchCreditFactValue,
  type ResearchExpenses,
} from "../../../facts/index.js";
import { isFigureGap } from "../../../federal/6765/lines.js";
import { sumOrBlank } from "../../../money.js";
import {
  californiaFilingStatusOf,
  filingStatusOf,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import type { CaOwnResearchCredit } from "./filingInfo.js";
import { regularCreditLines, simplifiedCreditLines, type ResearchPaid } from "./lines.js";

/*
 * "Use Part I, Section A or Section B to compute the credit for the entire
 * group, but enter only this member's share of the credit on line 17 or line
 * 31 ... Attach a statement showing how this member's share of the credit was
 * computed" (ca-3523-inst-2025::sec::part-i-credit-computation::b01).
 */
export const CONTROLLED_GROUP_GAP =
  "A member of a controlled group or of businesses under common control enters only its share of the group's credit on line 17 or line 31, with a statement of how the share was figured (ca-3523-inst-2025::sec::part-i-credit-computation::b01); the engine does not figure the group credit.";
export const BUSINESS_GAP =
  "The research is in an activity that is not a Schedule C business of this return; the engine needs the business for the deduction the credit lowers and for the passive activity rules.";
export const PASSIVE_BUSINESS_GAP =
  "The research is in a business the taxpayer does not materially participate in, so its credit is a passive credit for FTB 3801-CR (ca-3523-inst-2025::sec::line-36::b01), which reads only stated passive credits; the engine does not move a figured credit there.";
export const SEPARATE_RETURN_GAP =
  "Spouses or RDPs filing separate California returns may claim only one research credit, taken by either or divided equally between them (R&TC section 17039(e)(3); ca-3523-inst-2025::sec::c-limitations::b01); the engine does not hold the other spouse's return or divide the credit.";

/* What the federal fact paid for research: Section G's rows, or Section F's totals. */
function federalPaid(value: ResearchCreditFactValue): ResearchPaid {
  const components: ResearchBusinessComponent[] | undefined = value.businessComponents;
  const expenses: ResearchExpenses | undefined = value.expenses;
  if (components === undefined) {
    const contract = expenses?.contractResearch;
    return {
      wages: expenses?.wages,
      supplies: expenses?.supplies,
      computerRental: expenses?.computerRental,
      consortium: contract?.researchConsortium,
      // Energy research at 100% is federal only (ca-3523-inst-2025::sec::federal-state-conformity::b02): 65% here.
      otherContract: sumOrBlank(contract?.other, contract?.energyResearch),
    };
  }
  const total = (pick: (component: ResearchBusinessComponent) => number | undefined) =>
    sumOrBlank(...components.map(pick));
  return {
    wages: total((each) =>
      sumOrBlank(each.directResearchWages, each.directSupervisionWages, each.directSupportWages),
    ),
    supplies: total((each) => each.supplies),
    computerRental: total((each) => each.computerRental),
    consortium: total((each) => each.contractResearch?.researchConsortium),
    otherContract: total((each) =>
      sumOrBlank(each.contractResearch?.other, each.contractResearch?.energyResearch),
    ),
  };
}

/*
 * The California amounts, each one the federal fact's amount when the
 * California fact leaves it out: "An amount left out is the federal fact's
 * amount" (facts/kinds/caResearchCredit.ts). Line 9 adds all four QRE lines
 * (ca-3523-face-2025::sec::face-part-i::b01), so a California fact that
 * states only its contract research keeps the federal wages, supplies and
 * computer rental.
 */
function californiaPaid(value: CaResearchCreditFactValue, federal: ResearchPaid): ResearchPaid {
  const expenses = value.expenses;
  return {
    wages: expenses?.wages ?? federal.wages,
    supplies: expenses?.supplies ?? federal.supplies,
    computerRental: expenses?.computerRental ?? federal.computerRental,
    consortium: expenses?.contractResearch?.researchConsortium ?? federal.consortium,
    otherContract: expenses?.contractResearch?.other ?? federal.otherContract,
  };
}

const jointOf = (inputs: ResolverInputs) => {
  const status = filingStatusOf(inputs);
  return status === undefined || status === "married_filing_jointly";
};

/* The California inputs, each from the California fact or else the federal fact; undefined while one waits. */
function inputsOf(ca: CaResearchCreditFactValue, federal: ResearchCreditFactValue | undefined) {
  const fromFederal = federal ? federalPaid(federal) : undefined;
  const paid = ca.expenses ? californiaPaid(ca, fromFederal ?? {}) : fromFederal;
  const businessKey = federal?.businessKey ?? ca.businessKey;
  const controlledGroup = federal?.controlledGroup ?? ca.controlledGroup;
  if (paid === undefined || businessKey === undefined || controlledGroup === undefined) {
    return undefined;
  }
  return { paid, businessKey, controlledGroup };
}

/* Section A or Section B; undefined while an input of the method waits. */
function sectionsOf(
  ca: CaResearchCreditFactValue,
  federal: ResearchCreditFactValue | undefined,
  paid: ResearchPaid,
): Pick<CaOwnResearchCredit, "regular" | "simplified" | "creditGap"> | undefined {
  const reduced = ca.reducedCreditElection;
  if (ca.method === "alternative_simplified") {
    const priorThreeYearsQres = ca.priorThreeYearsQres ?? federal?.priorThreeYearsQres;
    if (priorThreeYearsQres === undefined) return undefined;
    return { simplified: simplifiedCreditLines({ paid, priorThreeYearsQres, reduced }) };
  }
  const fixedBase = ca.fixedBase ?? federal?.fixedBase;
  const grossReceiptsPriorYears = ca.grossReceiptsPriorYears ?? federal?.grossReceiptsPriorYears;
  if (fixedBase === undefined || grossReceiptsPriorYears === undefined) return undefined;
  const regular = regularCreditLines({ paid, fixedBase, grossReceiptsPriorYears, reduced });
  return isFigureGap(regular) ? { creditGap: regular.gap } : { regular };
}

/*
 * The own credit, "waits" while the California fact misses an answer, or
 * undefined with no California research fact. The business must be a
 * Schedule C business of the return; a business the taxpayer does not
 * materially participate in makes the credit passive.
 */
export function ownResearchCreditOf(
  inputs: ResolverInputs,
): CaOwnResearchCredit | "waits" | undefined {
  const { fact, malformed } = readCaResearchCreditFact(inputs.facts);
  if (malformed) return "waits";
  if (fact === undefined) return undefined;
  const federal = readResearchCreditFact(inputs.facts).fact?.value;
  const ca = fact.value;
  const known = inputsOf(ca, federal);
  if (known === undefined) return "waits";
  const sections = sectionsOf(ca, federal, known.paid);
  if (sections === undefined) return "waits";
  const base = { method: ca.method, reduced: ca.reducedCreditElection, ...sections };
  if (californiaFilingStatusOf(inputs) === "married_filing_separately") {
    return { ...base, creditGap: SEPARATE_RETURN_GAP };
  }
  if (known.controlledGroup) return { ...base, creditGap: CONTROLLED_GROUP_GAP };
  const business = businessesOnReturn(inputs.facts, jointOf(inputs)).businesses.find(
    (each) => each.key === known.businessKey,
  );
  if (business === undefined) return { ...base, creditGap: BUSINESS_GAP };
  const passive = business.value.materiallyParticipated === false;
  return passive ? { ...base, passiveGap: PASSIVE_BUSINESS_GAP } : base;
}

/* Line 17a or 31a, or the gap; undefined when the section is not figured. */
export function ownCreditBeforeReduction(own: CaOwnResearchCredit): number | { gap: string } {
  if (own.creditGap !== undefined) return { gap: own.creditGap };
  return own.regular?.line17a ?? own.simplified?.line31a ?? 0;
}

/* Line 17b or 31b with the election, else line 17a or 31a: the own credit that line 33 adds. */
export function ownCreditOnLine33(own: CaOwnResearchCredit): number | { gap: string } {
  const credit = ownCreditBeforeReduction(own);
  if (typeof credit !== "number" || !own.reduced) return credit;
  return own.regular?.line17b ?? own.simplified?.line31b ?? 0;
}

const MUST_FILE_KEY = "decisions.scope.must_file_3523";

/*
 * The California credit that lowers the research deduction: "Unless you made
 * an election to reduce the research credit, deductions under IRC Section 174
 * or any other deduction or credit provision for research expenses ... must be
 * reduced by the amount of your current year's research credit"
 * (ca-3523-inst-2025::sec::line-17a::b01), "the amount of the California
 * credit" (ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b05).
 * The current year's credit is the own credit of line 17a or 31a; a K-1
 * credit lowers the entity's deductions, not this return's. 0 with the
 * election; undefined with no California research fact or when the form is
 * not filed.
 */
export function caResearchDeductionReduction(
  inputs: ResolverInputs,
): number | { gap: string } | { waits: true } | undefined {
  if (inputs.decisionByKey.get(MUST_FILE_KEY) === false) return undefined;
  const own = ownResearchCreditOf(inputs);
  if (own === undefined) return undefined;
  if (own === "waits") return { waits: true };
  if (own.reduced) return 0;
  return ownCreditBeforeReduction(own);
}
