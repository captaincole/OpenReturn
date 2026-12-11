import {
  BUSINESS_INTEREST_LIMIT_KEY,
  businessesBeforeInterestLimit,
  CAPITAL_LOSS_CARRYOVER_KEYS,
  statedFarmsOnReturn,
  type FarmFactValue,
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
import { farmGrossReceipts, farmInterestOf } from "../schedule-f/interestLimit.js";
import { cfcsWithInterest, unstatedCfcKeys, type CfcForm8990 } from "./cfc.js";
import {
  businessInterestFigures,
  largeBusinessKeys,
  partnershipExcessKeys,
  type BusinessInterestFigures,
} from "./figures.js";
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
 * business with interest, when the 2025 gross receipts of all the return's
 * businesses (Schedule C line 1) together are above the $31 million test,
 * files it too until the answers say otherwise: its
 * average for the 3 prior years needs the taxpayer's answer, which the form
 * then asks for. Interest of an excepted business (an employee's, an electing
 * real property or farming business) is not business interest: the interest
 * of a rental that may be a trade or business, or of a farm, files the form
 * for a taxpayer subject to the limit unless the answers put it outside.
 */
type Farm = { key: string; value: FarmFactValue };

/* The form files only for an applicable CFC's own Form 8990 (cfc.ts): the taxpayer's own answers are not needed. */
const CFC_RULE =
  "fallback: a U.S. shareholder of an applicable CFC with business interest expense or a carryforward";
const cfcOnly = (resolution: ReturnType<typeof resolveMustFile>) =>
  resolution.derivation?.rule === CFC_RULE;

/* Businesses and farms with interest when combined 2025 receipts exceed the $31 million test. */
function largeActivityKeys(
  figures: BusinessInterestFigures,
  businesses: Parameters<typeof largeBusinessKeys>[1],
  farms: Farm[],
): string[] {
  const fromBusinesses = largeBusinessKeys(figures, businesses);
  const receipts = sum(
    ...businesses.map(({ value }) => value.grossReceipts),
    ...farms.map(({ value }) => farmGrossReceipts(value)),
  );
  if (receipts <= GROSS_RECEIPTS_TEST_2025) return fromBusinesses;
  const businessKeys = businesses
    .filter(({ key }) => figures.businessesWithInterest.includes(key))
    .map(({ key }) => key);
  const farmKeys = farms.filter(({ value }) => farmInterestOf(value) > 0).map(({ key }) => key);
  return [...new Set([...businessKeys, ...farmKeys])];
}

function fallbacks(
  figures: BusinessInterestFigures,
  businesses: Parameters<typeof largeBusinessKeys>[1],
  farms: Farm[],
  cfcs: ReadonlyArray<CfcForm8990>,
): MustFileFallback[] {
  const partnershipKeys = partnershipExcessKeys(figures);
  // A rental trade or business or a farm with interest, not stated to be outside the limit (8990-F1).
  const activitiesWithInterest = figures.rentalsAndFarmsWithInterest;
  const nonExemptActivityInterest =
    activitiesWithInterest.length > 0 && figures.answers?.rentalsAndFarmsOutsideLimit !== true;
  const interest = sum(figures.line1, figures.line4) > 0 || figures.line2 > 0;
  const large = largeActivityKeys(figures, businesses, farms);
  return [
    {
      rule: "fallback: excess business interest expense from a partnership, this year's or carried",
      value: partnershipKeys.length > 0,
      triggeredByFactKeys: partnershipKeys,
    },
    {
      rule: "fallback: not a small business taxpayer, with business interest expense or a carryforward",
      value: figures.small === false && (interest || nonExemptActivityInterest),
      triggeredByFactKeys: [
        BUSINESS_INTEREST_LIMIT_KEY,
        ...(nonExemptActivityInterest ? activitiesWithInterest : []),
      ],
    },
    {
      // 8990-F8: the form carries the gap, so the carryforward is never dropped in silence.
      rule: "fallback: a small business taxpayer's carryforward with no Schedule C business to deduct it",
      value: figures.carryforwardWithoutBusiness !== undefined,
      triggeredByFactKeys: [BUSINESS_INTEREST_LIMIT_KEY],
    },
    {
      rule: "fallback: a business or farm with interest expense, the 2025 gross receipts together above $31 million, no small business answer yet",
      value: figures.small === undefined && large.length > 0,
      triggeredByFactKeys: large,
    },
    {
      // 8990-F4, last so that its rule names a form filed only for a CFC: each copy is a CFC's.
      rule: CFC_RULE,
      value: cfcs.length > 0,
      triggeredByFactKeys: [],
    },
  ];
}

/* The answers the form reads and lacks: the small business answers, then those Part I waits on. */
function missingAnswers(figures: BusinessInterestFigures): string[] {
  if (figures.answersMalformed || figures.small === undefined) return [BUSINESS_INTEREST_LIMIT_KEY];
  // The partner's basis at the start of the year, for column (c) (8990-F30).
  const basis = figures.scheduleA.flatMap(({ row }) =>
    row.basisHold?.kind === "waits" ? row.basisHold.factKeys : [],
  );
  // The holding's Form 8990 answers that line 22 waits for (ownerItems.ts; 8990-F5, F21, F27).
  const owner =
    figures.partI?.kind === "waits" && figures.ownerItems.kind === "waits"
      ? figures.ownerItems.factKeys
      : [];
  const holdings = [...new Set([...basis, ...owner])];
  // Whether a partnership with carried excess business interest expense is exempt this year (8990-F7).
  if (figures.scheduleA.some(({ row }) => row.exemptUnknown === true))
    return [BUSINESS_INTEREST_LIMIT_KEY, ...holdings];
  if (figures.partI?.kind === "waits" && figures.partI.answer)
    return [BUSINESS_INTEREST_LIMIT_KEY, ...holdings];
  return holdings;
}

const isIncome = (type: Parameters<typeof roleOf>[0]) => roleOf(type) === "income";

/* K-1 items Schedule D nets with the taxpayer's own sales (8990-F22). */
const CAPITAL_TYPES: ReadonlyArray<Parameters<typeof roleOf>[0]> = [
  "net_short_term_capital_gain",
  "net_long_term_capital_gain",
  "collectibles_gain",
];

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
  // A trust's or an estate's items stay in tentative taxable income and in ATI (ownerItems.ts, 8990-1).
  const fromPassThroughs = routed.flatMap((entry) =>
    entry.kind === "routed" && entry.entity.form !== "1041" ? entry.allowed : [],
  );
  const amounts = fromPassThroughs
    .filter((item) => isIncome(item.type))
    .map((item) => item.amount ?? 0);
  const capital = fromPassThroughs
    .filter((item) => CAPITAL_TYPES.includes(item.type))
    .map((item) => item.amount ?? 0);
  return {
    incomeItems: sum(...amounts.filter((amount) => amount > 0)),
    lossItems: -sum(...amounts.filter((amount) => amount < 0)),
    capitalLossItems: -sum(...capital.filter((amount) => amount < 0)),
  };
}

export function resolve8990Info(inputs: ResolverInputs): Form8990FilingInfo {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const { businesses } = businessesBeforeInterestLimit(inputs.facts, joint);
  const { farms } = statedFarmsOnReturn(inputs.facts, joint);
  const figures = businessInterestFigures(inputs.facts, joint, businesses);
  const cfcs = cfcsWithInterest(inputs.facts, joint);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8990",
    fallbacks: fallbacks(figures, businesses, farms, cfcs),
  });
  const files = resolution.value === true;
  const own = files && !cfcOnly(resolution);
  const carryover = [CAPITAL_LOSS_CARRYOVER_KEYS.shortTerm, CAPITAL_LOSS_CARRYOVER_KEYS.longTerm];
  return {
    mustFile: { "form-8990": resolution },
    missingInputs: {
      "form-8990": files ? [...(own ? missingAnswers(figures) : []), ...unstatedCfcKeys(cfcs)] : [],
    },
    form8990: files ? figures : undefined,
    form8990Cfcs: files && cfcs.length > 0 ? cfcs : undefined,
    form8990OwnFiles: files ? own : undefined,
    // The engine evaluates copy 0 with this info: with no copy of the taxpayer's own, it is the first CFC's.
    form8990CfcCopy: files && !own ? cfcs[0] : undefined,
    form8990PassThrough:
      files && figures.small === false ? passThroughOnReturn(routedOnReturn(inputs)) : undefined,
    form8990CapitalLossCarryover: carryover.some((key) => (inputs.factByKey.get(key) ?? 0) !== 0),
  };
}
