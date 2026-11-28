import {
  BUSINESS_INTEREST_LIMIT_KEY,
  businessesBeforeInterestLimit,
  CAPITAL_LOSS_CARRYOVER_KEYS,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  filingStatusOf,
  resolveMustFile,
  type MustFileFallback,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { roleOf } from "../passThrough/itemTypes.js";
import { routedOnReturn } from "../passThrough/receipts.js";
import type { RoutedEntity } from "../passThrough/routing.js";
import { spousePropertiesOnReturn } from "../rentals/passive.js";
import { businessInterestFigures, type BusinessInterestFigures } from "./figures.js";
import type { Form8990FilingInfo, PassThroughOnReturn } from "./filingInfo.js";
import { GROSS_RECEIPTS_TEST_2025 } from "./lines.js";

/*
 * Who files (irs-8990-inst-2025::sec::who-must-file::b01, ::b02): "A taxpayer
 * ... with business interest expense; a disallowed business interest expense
 * carryforward; or current year or prior year excess business interest expense
 * must generally file Form 8990, unless an exclusion from filing applies", and
 * "A taxpayer is not required to file Form 8990 if the taxpayer is a small
 * business taxpayer and does not have excess business interest expense from a
 * partnership." So the form files for a partnership's excess business interest
 * expense, this year's or carried; and for a taxpayer the answers say is not a
 * small business taxpayer, with business interest or a carryforward. A
 * business whose 2025 gross receipts alone are above the $31 million test
 * (Schedule C line 1) files it too until the answers say otherwise: its
 * average for the 3 prior years needs the taxpayer's answer, which the form
 * then asks for. Interest of an excepted business (an employee's, an electing
 * real property or farming business) is not business interest: Schedule E and
 * Schedule F interest files the form only through the answers.
 */
function fallbacks(inputs: ResolverInputs, figures: BusinessInterestFigures): MustFileFallback[] {
  const partnershipKeys = figures.scheduleA
    .filter(({ row }) => row.currentExcessExpense > 0 || row.priorCarryforward > 0)
    .map(({ key }) => key);
  const interest = sum(figures.line1, figures.line4) > 0 || figures.line2 > 0;
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const large = businessesBeforeInterestLimit(inputs.facts, joint).businesses.filter(
    ({ key, value }) =>
      figures.businessesWithInterest.includes(key) &&
      value.grossReceipts > GROSS_RECEIPTS_TEST_2025,
  );
  return [
    {
      rule: "fallback: excess business interest expense from a partnership, this year's or carried",
      value: partnershipKeys.length > 0,
      triggeredByFactKeys: partnershipKeys,
    },
    {
      rule: "fallback: not a small business taxpayer, with business interest expense or a carryforward",
      value: figures.small === false && interest,
      triggeredByFactKeys: [BUSINESS_INTEREST_LIMIT_KEY],
    },
    {
      rule: "fallback: a business with interest expense and 2025 gross receipts above $31 million, no small business answer yet",
      value: figures.small === undefined && large.length > 0,
      triggeredByFactKeys: large.map(({ key }) => key),
    },
  ];
}

/* The answers the form reads and lacks: the small business answers, then those Part I waits on. */
function missingAnswers(figures: BusinessInterestFigures): string[] {
  if (figures.answersMalformed || figures.small === undefined) return [BUSINESS_INTEREST_LIMIT_KEY];
  return figures.partI?.kind === "waits" && figures.partI.answer
    ? [BUSINESS_INTEREST_LIMIT_KEY]
    : [];
}

const isIncome = (type: Parameters<typeof roleOf>[0]) => roleOf(type) === "income";

/* Lines 12 and 19: the K-1 items the limits let reach the return. */
function passThroughOnReturn(routed: RoutedEntity[]): PassThroughOnReturn {
  const stopped = routed.find((entry) => entry.kind !== "routed");
  if (stopped)
    return {
      incomeItems: 0,
      lossItems: 0,
      gap: `${stopped.entity.name}: its K-1 items on the return are not known yet.`,
    };
  const items = routed.flatMap((entry) => (entry.kind === "routed" ? entry.allowed : []));
  const deduction = items.find((item) => roleOf(item.type) === "deduction");
  if (deduction)
    return {
      incomeItems: 0,
      lossItems: 0,
      gap: `A K-1 deduction (${deduction.label}) enters tentative taxable income only as far as it is deducted, which line 12 does not model.`,
    };
  const amounts = items.filter((item) => isIncome(item.type)).map((item) => item.amount ?? 0);
  return {
    incomeItems: sum(...amounts.filter((amount) => amount > 0)),
    lossItems: -sum(...amounts.filter((amount) => amount < 0)),
  };
}

export function resolve8990Info(inputs: ResolverInputs): Form8990FilingInfo {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const { businesses } = businessesBeforeInterestLimit(inputs.facts, joint);
  const figures = businessInterestFigures(inputs.facts, joint, businesses);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8990",
    fallbacks: fallbacks(inputs, figures),
  });
  const files = resolution.value === true;
  const carryover = [CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm, CAPITAL_LOSS_CARRYOVER_KEYS.longTerm];
  return {
    mustFile: { "form-8990": resolution },
    missingInputs: { "form-8990": files ? missingAnswers(figures) : [] },
    form8990: files ? figures : undefined,
    form8990PassThrough:
      files && figures.small === false ? passThroughOnReturn(routedOnReturn(inputs)) : undefined,
    form8990CapitalLossCarryover: carryover.some((key) => (inputs.factByKey.get(key) ?? 0) !== 0),
  };
}
