/*
 * Runs the § 199A module (Forms 8995 and 8995-A, with Schedules A, B, C and D) on every 2025
 * scenario.
 *
 * Two groups of returns:
 *   - "files": the return holds Form 8995 or Form 8995-A. Every line below is checked, one amount
 *     for each business. Later copies of a form (a fourth business) are figured as the PDF does.
 *   - "none": the return holds neither. The module must find no deduction and nothing to carry.
 *
 * Where each `Facts` field comes from:
 *   - Scenario facts and decisions: the filing status, the list of businesses, which one is a
 *     specified service, the aggregations, the wages and the property of each, the K-1 statements
 *     (section 199A items), a farm's cooperative amounts, the retirement plan deduction, the election
 *     of Form 4952 line 4g, last year's loss and last year's REIT and partnership loss, Form 1099-DIV
 *     box 5, and a suspended loss's qualified part.
 *   - Engine lines that belong to another section with its own module: Schedule C lines 7 and 31,
 *     Schedule E lines 21 and 22, Schedule E line 28 (the K-1 loss allowed), Form 461 line 16,
 *     Schedule SE line 13, Form 1040 lines 3a, 7a, 11a, 12e and 13b, Schedule D lines 15 and 16, and
 *     Schedule 1 line 4 (Form 4797's ordinary part, IRC_1231_1245_1250_BusinessSales), and Schedule
 *     1-A lines 5, 6 and 13 (tips, IRC_OBBBA_Schedule1A).
 *   - Engine lines that no module of ours checks: Schedule F lines 9 and 34, Form 4835 lines 32 and
 *     34c, and the health insurance deduction of § 162(l) (Form 7206 line 14, or Schedule 1 line 17).
 *   - The engine's own order of the properties, the plans and the people decides only which copy and
 *     column of a form to read. No amount comes from it.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import factsMod from "../../../../engine/src/facts/index.js";
import scheduleSECopiesMod from "../../../../engine/src/federal/schedule-se/copies.js";
import registryMod from "../../../../engine/src/registry.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const {
  businessesOnReturn,
  getQbiAggregationFacts,
  isDividendFactKey,
  makeBusinessQualifiedTipsFactKey,
} = factsMod as typeof import("../../../../engine/src/facts/index.js");
const { filersOf } =
  scheduleSECopiesMod as typeof import("../../../../engine/src/federal/schedule-se/copies.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & { ctx: any; filingInfo: any };
type Values = Record<string, any>;

const TAX_YEAR = 2025;
const COLUMNS = ["a", "b", "c"] as const;

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(`${bundle}\n;({ _dafny, BigNumber, TaxCore, IRC__199A__QBI })`, {
  require: createRequire(resolve(here, "../../../package.json")),
  console,
  process,
  Buffer,
});
const qbi = dafny.IRC__199A__QBI;

const STATUS_NAMES: Record<string, string> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

interface Business {
  isSpecifiedService: boolean;
  aggregation: number;
  netQualifiedItems: number;
  lossIncurred: number;
  lossAllowed: number;
  ownersSelfEmploymentDeduction: number;
  selfEmploymentGrossIncome: number;
  ownersSelfEmploymentGrossIncome: number;
  healthInsuranceDeduction: number;
  retirementPlanDeduction: number;
  deductedTips: number;
  w2WagesPaid: number;
  wageExpenseCountsInQbi: boolean;
  ubia: number;
  qbiFromQualifiedPayments: number;
  wagesForQualifiedPayments: number;
  cooperativeDeduction: number;
}

interface FactsInput {
  status: string;
  businesses: Business[];
  adjustedGrossIncome: number;
  standardOrItemizedDeduction: number;
  additionalDeductions: number;
  netLongTermGain: number;
  netGainOfTheYear: number;
  qualifiedDividends: number;
  gainElectedAsInvestmentIncome: number;
  lossCarryforward: number;
  earlierLossesAllowedNow: number;
  reitDividends: number;
  partnershipIncome: number;
  serviceDescribedPartnershipIncome: number;
  reitPtpCarryforward: number;
}

interface Snapshot {
  usesForm8995: boolean;
  qbiOfEach: number[];
  adjustedQbiOfEach: number[];
  componentOfEach: number[];
  qbiComponent: number;
  reitPtpComponent: number;
  combinedAmount: number;
  incomeLimit: number;
  deduction: number;
  cooperativeDeduction: number;
  totalDeduction: number;
  lossCarryforward: number;
  reitPtpCarryforward: number;
}

/* The names in the order of the Dafny constructors. */
const BUSINESS_FIELDS: ReadonlyArray<keyof Business> = [
  "isSpecifiedService",
  "aggregation",
  "netQualifiedItems",
  "lossIncurred",
  "lossAllowed",
  "ownersSelfEmploymentDeduction",
  "selfEmploymentGrossIncome",
  "ownersSelfEmploymentGrossIncome",
  "healthInsuranceDeduction",
  "retirementPlanDeduction",
  "deductedTips",
  "w2WagesPaid",
  "wageExpenseCountsInQbi",
  "ubia",
  "qbiFromQualifiedPayments",
  "wagesForQualifiedPayments",
  "cooperativeDeduction",
];
const RETURN_FIELDS: ReadonlyArray<keyof FactsInput> = [
  "adjustedGrossIncome",
  "standardOrItemizedDeduction",
  "additionalDeductions",
  "netLongTermGain",
  "netGainOfTheYear",
  "qualifiedDividends",
  "gainElectedAsInvestmentIncome",
  "lossCarryforward",
  "earlierLossesAllowedNow",
  "reitDividends",
  "partnershipIncome",
  "serviceDescribedPartnershipIncome",
  "reitPtpCarryforward",
];
const SNAPSHOT_AMOUNTS = [
  "qbiComponent",
  "reitPtpComponent",
  "combinedAmount",
  "incomeLimit",
  "deduction",
  "cooperativeDeduction",
  "totalDeduction",
  "lossCarryforward",
  "reitPtpCarryforward",
] as const;

const toDafny = (value: unknown): unknown => {
  if (typeof value !== "number") return value;
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole number`);
  return new dafny.BigNumber(value);
};
const toSeq = (values: readonly unknown[]): unknown =>
  dafny._dafny.Seq.of(...values.map((value) => toDafny(value)));

const businessOf = (business: Business): unknown =>
  qbi.TradeOrBusiness.create_TradeOrBusiness(
    ...BUSINESS_FIELDS.map((name) => toDafny(business[name])),
  );

const factsOf = (input: FactsInput): unknown =>
  qbi.Facts.create_Facts(
    dafny.TaxCore.FilingStatus[`create_${STATUS_NAMES[input.status]}`](),
    toSeq(input.businesses.map(businessOf)),
    ...RETURN_FIELDS.map((name) => toDafny(input[name])),
  );

const snapshotOf = (snapshot: Snapshot): unknown =>
  qbi.ReturnSnapshot.create_ReturnSnapshot(
    snapshot.usesForm8995,
    toSeq(snapshot.qbiOfEach),
    toSeq(snapshot.adjustedQbiOfEach),
    toSeq(snapshot.componentOfEach),
    ...SNAPSHOT_AMOUNTS.map((name) => toDafny(snapshot[name])),
  );

interface Violation {
  clause: string;
  text: string;
}

function checkReturn(input: FactsInput, snapshot: Snapshot): Violation[] {
  const facts = factsOf(input);
  if (!qbi.__default.ValidFacts(facts))
    return [{ clause: "facts", text: "the facts are not valid" }];
  const found = qbi.__default.Check__IRC__199A(facts, snapshotOf(snapshot));
  return Array.from({ length: found.length }, (_unused, index) => {
    const each = found[index];
    const clause: string = each.dtor_clause.toVerbatimString(false);
    return {
      clause,
      text: `${clause}: statute ${each.dtor_expected.toString()}, return ${each.dtor_actual.toString()}`,
    };
  });
}

/* === Readers of a figured return === */

const cents = (amount: unknown): number =>
  typeof amount === "number" ? Math.round(amount * 100) : 0;
const dollars = (amount: unknown): number =>
  typeof amount === "number" ? Math.sign(amount) * Math.round(Math.abs(amount)) : 0;
const total = (amounts: readonly number[]): number =>
  amounts.reduce((sum, amount) => sum + amount, 0);

function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
}

type Field = { fieldId: string; result: any };

/* One copy of a form. The engine keeps the first; a later one is figured as render/renderCopies.ts does. */
function copyOf(result: Evaluated, formId: string, index: number): readonly Field[] {
  if (index === 0) return (result.forms.get(formId)?.fields ?? []) as Field[];
  const spec = getFormSpec(formId);
  const shared = { fieldResults: new Map(), formMustFiles: new Map(), settling: true };
  for (const [otherId, other] of result.forms) {
    shared.formMustFiles.set(otherId, other.mustFile);
    if (otherId === formId) continue;
    for (const field of other.fields) shared.fieldResults.set(field.fieldId, field.result);
  }
  const filingInfo = spec.copies?.select(result.filingInfo, index);
  const ctx = { ...result.ctx, filingInfo };
  return evaluateForm(formId, ctx, result.catalog, shared).fields as Field[];
}

/* A line of a copy: its value, undefined when blank; a gap is thrown as the engine's own reason. */
class EngineGap extends Error {}

function valueOn(result: Evaluated, formId: string, index: number, suffix: string): unknown {
  const fieldId = `${formId}.${suffix}`;
  assertCatalogFieldId(fieldId);
  if (formId !== "form-1040" && !files(result, formId)) return undefined;
  const found = copyOf(result, formId, index).find((field) => field.fieldId === fieldId)?.result;
  if (found === undefined) return undefined;
  const gap = found.behindGap ?? (found.unsupported === true && !found.assumedNone ? found : null);
  if (gap) throw new EngineGap(`${fieldId}: ${gap.reason}`);
  return found.ok ? found.value : undefined;
}

const line = (result: Evaluated, formId: string, suffix: string, index = 0): number => {
  const value = valueOn(result, formId, index, suffix);
  return typeof value === "number" ? value : 0;
};

/* === The businesses, from the scenario's facts === */

class NotModeled extends Error {}

const factValue = (scenario: Scenario, key: string): any =>
  scenario.facts.find((fact) => fact.key === key)?.value;
const decisionOf = (scenario: Scenario, key: string): unknown =>
  scenario.decisions.find((decision) => decision.decisionKey === key)?.decision;
const statusOf = (scenario: Scenario): string =>
  String(decisionOf(scenario, "decisions.scope.filing_status"));

/* Facts of one kind that belong on this return: the spouse's only on a joint return. */
function onReturn(scenario: Scenario, belongs: (key: string, value: Values) => boolean) {
  const joint = statusOf(scenario) === "married_filing_jointly";
  return scenario.facts
    .filter(({ key, value }) => value !== null && typeof value === "object" && belongs(key, value))
    .map(({ key, value }) => ({ key, value: value as Values }))
    .filter(({ value }) => joint || value.owner !== "spouse");
}

const schedulesC = (scenario: Scenario) =>
  onReturn(scenario, (key, value) => /^business\.[^.]+$/.test(key) && "activity" in value);
const farms = (scenario: Scenario) =>
  onReturn(scenario, (key, value) => /^farm\.[^.]+$/.test(key) && "activity" in value);

const PLAIN: Business = {
  isSpecifiedService: false,
  aggregation: 0,
  netQualifiedItems: 0,
  lossIncurred: 0,
  lossAllowed: 0,
  ownersSelfEmploymentDeduction: 0,
  selfEmploymentGrossIncome: 0,
  ownersSelfEmploymentGrossIncome: 0,
  healthInsuranceDeduction: 0,
  retirementPlanDeduction: 0,
  deductedTips: 0,
  w2WagesPaid: 0,
  wageExpenseCountsInQbi: true,
  ubia: 0,
  qbiFromQualifiedPayments: 0,
  wagesForQualifiedPayments: 0,
  cooperativeDeduction: 0,
};

type Keyed = { key: string; owner: string; business: Business; onScheduleSE: boolean };

const ownerOf = (value: Values): string => (value.owner === "spouse" ? "spouse" : "taxpayer");

/* § 199A(c)(3)(A)(ii): a rental's loss counts as far as Schedule E line 22 allows it. */
function rentals(scenario: Scenario, result: Evaluated): Keyed[] {
  const placed: Values[] = result.filingInfo.rentalProperties ?? [];
  return onReturn(
    scenario,
    (key, value) => key.startsWith("rental.property.") && value.qualifiedBusiness === true,
  ).map(({ key, value }) => {
    const place = placed.find((property) => property.factKey === key);
    if (place === undefined) throw new NotModeled(`${key} is on no Schedule E`);
    const read = (suffix: string) =>
      line(result, "schedule-e", `0.line.${suffix}_${place.column}`, place.copyIndex ?? 0);
    const net = read("21_income_or_loss");
    return {
      key,
      owner: ownerOf(value),
      onScheduleSE: false,
      business: {
        ...PLAIN,
        isSpecifiedService: value.specifiedService === true,
        netQualifiedItems: cents(net),
        lossIncurred: cents(Math.max(0, -net)),
        lossAllowed: net < 0 ? cents(Math.abs(read("22_deductible_loss"))) : 0,
        w2WagesPaid: dollars(value.w2WagesPaid),
        ubia: dollars(value.qualifiedPropertyUbia),
      },
    };
  });
}

function farmRentals(scenario: Scenario, result: Evaluated): Keyed[] {
  const all = onReturn(
    scenario,
    (key, value) => key.startsWith("farm_rental.") && "owner" in value,
  );
  return all.flatMap(({ key, value }, index) => {
    if (value.qualifiedBusiness !== true) return [];
    const income = line(result, "form-4835", "0.line.32_net_farm_rental_income_loss", index);
    const allowed = Math.abs(line(result, "form-4835", "0.line.34c_deductible_loss", index));
    const business = {
      ...PLAIN,
      netQualifiedItems: cents(income < 0 ? -allowed : income),
      w2WagesPaid: dollars(value.w2WagesPaid),
      ubia: dollars(value.qualifiedPropertyUbia),
    };
    return [{ key, owner: ownerOf(value), onScheduleSE: false, business }];
  });
}

/* The businesses that § 280E covers: the stated ones, and a holder of a cannabis license (FTB 3820). */
function deniedBySection280E(scenario: Scenario): Set<string> {
  const joint = statusOf(scenario) === "married_filing_jointly";
  const { businesses } = businessesOnReturn(scenario.facts as any, joint);
  const covered = businesses.filter(({ value }) => value.subjectToSection280E === true);
  return new Set(covered.map((business) => business.key));
}

function soleProprietorships(scenario: Scenario, result: Evaluated): Keyed[] {
  const denied = deniedBySection280E(scenario);
  return schedulesC(scenario).flatMap(({ key, value }, index) => {
    if (value.qualifiedBusiness === false) return [];
    const business = {
      ...PLAIN,
      isSpecifiedService: value.specifiedService === true,
      netQualifiedItems: cents(line(result, "schedule-c", "0.line.31", index)),
      selfEmploymentGrossIncome: Math.max(0, line(result, "schedule-c", "0.line.7", index)),
      w2WagesPaid: dollars(value.w2WagesPaid),
      wageExpenseCountsInQbi: !denied.has(key),
      ubia: dollars(value.qualifiedPropertyUbia),
    };
    const onScheduleSE = value.notaryPublic !== true && value.statutoryEmployeeW2 === undefined;
    return [{ key, owner: ownerOf(value), onScheduleSE, business }];
  });
}

/*
 * 26 CFR § 1.199A-7(c)(2): a cooperative's distribution is a qualified item only as far as the
 * cooperative reports it so.
 */
function farmBusinesses(scenario: Scenario, result: Evaluated): Keyed[] {
  return farms(scenario).map(({ key, value }, index) => {
    const taxable =
      dollars(value.cooperativeDistributions) - dollars(value.cooperativeDistributionsNotTaxable);
    const reported =
      dollars(value.cooperativeQualifiedItems) + dollars(value.cooperativeSstbQualifiedItems);
    const net = line(result, "schedule-f", "0.line.34_net_farm_profit_loss", index);
    const business = {
      ...PLAIN,
      netQualifiedItems: cents(net - Math.max(0, taxable - reported)),
      selfEmploymentGrossIncome: Math.max(
        0,
        line(result, "schedule-f", "0.line.9_gross_income", index),
      ),
      w2WagesPaid: dollars(value.w2WagesPaid),
      ubia: dollars(value.qualifiedPropertyUbia),
      qbiFromQualifiedPayments: dollars(value.qbiAllocableToQualifiedPayments),
      wagesForQualifiedPayments: dollars(value.w2WagesAllocableToQualifiedPayments),
      cooperativeDeduction: dollars(value.cooperativeSection199AgDeduction),
    };
    return { key, owner: ownerOf(value), onScheduleSE: true, business };
  });
}

/*
 * The loss of a K-1 that Schedule E line 28 allows. A loss carried from an earlier year for want of
 * basis has a second row under the same EIN. A passive loss carried in is on the first row, with
 * this year's loss, which is used first here.
 */
function allowedK1Loss(result: Evaluated, ein: string, incurred: number) {
  const [first = 0, ...later] = ["a", "b", "c", "d"]
    .filter((row) => valueOn(result, "schedule-e", 0, `1.line.28_row_${row}_col_d_ein`) === ein)
    .map(
      (row) =>
        line(result, "schedule-e", `1.line.28_row_${row}_col_g_passive_loss_allowed`) +
        line(result, "schedule-e", `1.line.28_row_${row}_col_i_nonpassive_loss_allowed`),
    );
  const thisYear = Math.min(incurred, first);
  return { thisYear, earlier: first - thisYear + total(later) };
}

const boxAmount = (k1: Values, box: string, code?: string): number =>
  total(
    ((k1.boxes ?? []) as Values[])
      .filter((each) => each.box === box && (code === undefined || each.code === code))
      .map((each) => each.amount ?? 0),
  );

interface PassThrough extends Keyed {
  earlierLoss: number;
}

function passThroughs(scenario: Scenario, result: Evaluated): PassThrough[] {
  const all = scenario.facts.filter(
    ({ key, value }) =>
      /^k1\.(s_corporation|partnership|trust)\./.test(key) &&
      (value as Values)?.section199A?.qualifiedBusinessIncome !== undefined,
  );
  return all.flatMap(({ key, value }) => {
    const k1 = value as Values;
    const holding: Values = factValue(scenario, `k1.holding.${key.split(".")[2]}`) ?? {};
    if (holding.owner === "spouse" && statusOf(scenario) !== "married_filing_jointly") return [];
    const statement = k1.section199A as Values;
    const incurred = Math.max(0, -(boxAmount(k1, "1") + boxAmount(k1, "2") + boxAmount(k1, "3")));
    const { thisYear, earlier } = allowedK1Loss(result, k1.entityEin, incurred);
    const carried: Values = holding.carriedLosses ?? {};
    const carriedTotal =
      (carried.basis?.ordinaryBusinessLoss ?? 0) +
      (carried.atRisk?.ordinaryBusinessLoss ?? 0) +
      (carried.passive ?? 0);
    const carriedQualified =
      (holding.carriedQualifiedBusinessLoss ?? 0) +
      (holding.carriedPassiveQualifiedBusinessLoss ?? 0);
    return [
      {
        key,
        owner: ownerOf(holding),
        onScheduleSE: k1.form === "1065" && boxAmount(k1, "14", "A") !== 0,
        earlierLoss: carriedTotal > 0 ? cents((earlier * carriedQualified) / carriedTotal) : 0,
        business: {
          ...PLAIN,
          isSpecifiedService: statement.specifiedService === true,
          netQualifiedItems: cents(statement.qualifiedBusinessIncome),
          lossIncurred: cents(incurred),
          lossAllowed: cents(thisYear),
          selfEmploymentGrossIncome: dollars(boxAmount(k1, "14", "C") || boxAmount(k1, "14", "B")),
          w2WagesPaid: dollars(statement.w2Wages),
          ubia: dollars(statement.qualifiedPropertyUbia),
        },
      },
    ];
  });
}

/* === Deductions that belong to a business (26 CFR § 1.199A-3(b)(1)(vi)) === */

function withSelfEmployment(result: Evaluated, all: Keyed[]): Keyed[] {
  const filers = filersOf(result.filingInfo).map((person) => person.owner as string);
  return all.map((each) => {
    const copy = filers.indexOf(each.owner);
    if (!each.onScheduleSE || copy < 0) {
      return { ...each, business: { ...each.business, selfEmploymentGrossIncome: 0 } };
    }
    const partners = all.filter((other) => other.onScheduleSE && other.owner === each.owner);
    // One business alone carries the whole deduction, whatever its gross income.
    const own = partners.length === 1 ? 1 : each.business.selfEmploymentGrossIncome;
    const everyone =
      partners.length === 1
        ? 1
        : total(partners.map((other) => other.business.selfEmploymentGrossIncome));
    return {
      ...each,
      business: {
        ...each.business,
        ownersSelfEmploymentDeduction: line(result, "schedule-se", "0.line.13", copy),
        selfEmploymentGrossIncome: own,
        ownersSelfEmploymentGrossIncome: everyone,
      },
    };
  });
}

/* § 162(l): Form 7206 line 14 of each plan, or Schedule 1 line 17 when one plan needs no form. */
function healthInsurance(result: Evaluated, businessKey: string): number {
  const plans: Values[] = result.filingInfo.form7206Plans ?? [];
  if (!plans.some((plan) => plan.businessKey === businessKey)) return 0;
  if (files(result, "form-7206")) {
    const own = plans.map((plan, index) =>
      plan.businessKey === businessKey
        ? line(result, "form-7206", "0.line.14_se_health_insurance_deduction", index)
        : 0,
    );
    return cents(total(own));
  }
  if (plans.length > 1) throw new NotModeled("two health plans share Schedule 1 line 17");
  return cents(line(result, "schedule-1", "1.line.17"));
}

/*
 * § 199A(c)(4)(D): the business's tips that § 224 deducts. Schedule 1-A line 13 is one deduction for
 * all tips; the business has the part that line 5 is of line 6. No text gives that split.
 */
function deductedTips(
  scenario: Scenario,
  result: Evaluated,
  businessKey: string,
  all: Keyed[],
): number {
  const hasTips = ({ key: each }: { key: string }) =>
    each.startsWith("business.") &&
    factValue(scenario, makeBusinessQualifiedTipsFactKey(each.split(".")[1])) !== undefined;
  if (!hasTips({ key: businessKey }) || !files(result, "schedule-1-a")) return 0;
  if (all.filter(hasTips).length > 1)
    throw new NotModeled("two businesses share the tips of line 5");
  const read = (suffix: string) => line(result, "schedule-1-a", `0.line.${suffix}`);
  const allTips = read("6_total_qualified_tips");
  if (allTips === 0) return 0;
  return cents((read("13_qualified_tips_deduction") * read("5_business_qualified_tips")) / allTips);
}

function withPlans(scenario: Scenario, result: Evaluated, all: Keyed[]): Keyed[] {
  const retirement = cents(factValue(scenario, "adjustments.self_employed_plan_deduction"));
  const selfEmployed = all.filter(
    ({ key }) => /^(business|farm)\./.test(key) || key.startsWith("k1.partnership."),
  );
  if (retirement > 0 && selfEmployed.length > 1) {
    throw new NotModeled("no fact says which business the retirement plan belongs to");
  }
  return all.map((each) => ({
    ...each,
    business: {
      ...each.business,
      retirementPlanDeduction: selfEmployed.includes(each) ? retirement : 0,
      healthInsuranceDeduction: healthInsurance(result, each.key),
      deductedTips: deductedTips(scenario, result, each.key, all),
    },
  }));
}

/* Form 4797's ordinary part (Schedule 1 line 4) belongs to the one business that sold property. */
function withPropertySales(scenario: Scenario, result: Evaluated, all: Keyed[]): Keyed[] {
  const ordinary = line(result, "schedule-1", "0.line.4");
  const sellers = new Set(
    scenario.facts
      .filter(({ key }) => key.startsWith("business_property_sale."))
      .map(({ value }) => value as Values)
      .filter((value) => value !== null && typeof value === "object")
      .map((value) =>
        value.rentalId ? `rental.property.${value.rentalId}` : `business.${value.businessId}`,
      ),
  );
  if (ordinary === 0 || ![...sellers].some((key) => all.some((each) => each.key === key)))
    return all;
  if (sellers.size > 1) throw new NotModeled("two activities share Form 4797's ordinary part");
  return all.map((each) =>
    sellers.has(each.key)
      ? {
          ...each,
          business: {
            ...each.business,
            netQualifiedItems: each.business.netQualifiedItems + cents(ordinary),
          },
        }
      : each,
  );
}

/* § 461(l): the loss that Form 461 holds back is the one losing business's. */
function withExcessBusinessLoss(result: Evaluated, all: Keyed[]): Keyed[] {
  const excess = Math.max(0, -line(result, "form-461", "0.line.16_excess_business_loss"));
  const losing = all.filter((each) => each.business.netQualifiedItems < 0);
  if (excess === 0 || losing.length === 0) return all;
  if (losing.length > 1) throw new NotModeled("Form 461 holds back the losses of two businesses");
  return all.map((each) => {
    if (each !== losing[0]) return each;
    const loss = -each.business.netQualifiedItems;
    return {
      ...each,
      business: { ...each.business, lossIncurred: loss, lossAllowed: loss - cents(excess) },
    };
  });
}

function businessesOf(scenario: Scenario, result: Evaluated) {
  const entities = passThroughs(scenario, result);
  const listed: Keyed[] = [
    ...rentals(scenario, result),
    ...farmRentals(scenario, result),
    ...soleProprietorships(scenario, result),
    ...farmBusinesses(scenario, result),
    ...entities,
  ];
  const withDeductions = withPlans(scenario, result, withSelfEmployment(result, listed));
  const complete = withExcessBusinessLoss(
    result,
    withPropertySales(scenario, result, withDeductions),
  );
  const groups = getQbiAggregationFacts(scenario.facts as any);
  return {
    businesses: complete.map(({ key, business }) => ({
      ...business,
      aggregation: groups.findIndex((group) => group.value.businessKeys.includes(key)) + 1,
    })),
    earlierLosses: total(entities.map((entity) => entity.earlierLoss)),
  };
}

/* === The rest of the facts === */

function capitalGains(result: Evaluated) {
  if (!files(result, "schedule-d")) {
    const distributions = line(result, "form-1040", "line.7a");
    return { netLongTermGain: distributions, netGainOfTheYear: distributions };
  }
  return {
    netLongTermGain: line(result, "schedule-d", "0.line.15_net_long_term_gain_loss"),
    netGainOfTheYear: line(result, "schedule-d", "1.line.16_combined_gain_loss"),
  };
}

function reitAndPartnerships(scenario: Scenario) {
  const dividends = scenario.facts
    .filter(({ key }) => isDividendFactKey(key))
    .map(({ value }) => (value as Values)?.box5 ?? 0);
  const statements = scenario.facts
    .filter(({ key }) => /^k1\.(s_corporation|partnership|trust)\./.test(key))
    .map(({ value }) => (value as Values)?.section199A as Values | undefined)
    .filter((statement): statement is Values => statement !== undefined);
  const partnership = (service: boolean) =>
    total(
      statements
        .filter((statement) => (statement.specifiedService === true) === service)
        .map((statement) => cents(statement.qualifiedPtpIncome)),
    );
  return {
    reitDividends:
      total(dividends.map(cents)) +
      total(statements.map((statement) => cents(statement.section199ADividends))),
    partnershipIncome: partnership(false),
    serviceDescribedPartnershipIncome: partnership(true),
    reitPtpCarryforward: dollars(factValue(scenario, "qbi.reit_ptp_loss_carryforward")),
  };
}

function readFacts(scenario: Scenario, result: Evaluated): FactsInput {
  const { businesses, earlierLosses } = businessesOf(scenario, result);
  return {
    status: statusOf(scenario),
    businesses,
    adjustedGrossIncome: line(result, "form-1040", "line.11a"),
    standardOrItemizedDeduction: line(result, "form-1040", "line.12e"),
    additionalDeductions: line(result, "form-1040", "line.13b"),
    ...capitalGains(result),
    qualifiedDividends: line(result, "form-1040", "line.3a"),
    gainElectedAsInvestmentIncome: dollars(
      factValue(scenario, "investment_interest.elected_qualified_dividends_and_gain"),
    ),
    lossCarryforward: cents(factValue(scenario, "qbi.prior_year_loss_carryforward")),
    earlierLossesAllowedNow: earlierLosses,
    ...reitAndPartnerships(scenario),
  };
}

/* === The snapshot, from the lines of the QBI forms === */

/* A line that a filed form must print. */
function key(result: Evaluated, formId: string, suffix: string): number {
  const value = valueOn(result, formId, 0, suffix);
  if (typeof value !== "number") throw new Error(`${formId}.${suffix} is blank on a filed form`);
  return value;
}

/* The amounts of each business that Form 8995 prints. */
function form8995Snapshot(result: Evaluated): Snapshot {
  const form = "form-8995";
  const rows = ["i", "ii", "iii", "iv", "v"].map((row) =>
    valueOn(result, form, 0, `0.line.1${row}_c`),
  );
  return {
    usesForm8995: true,
    qbiOfEach: rows.filter((amount): amount is number => typeof amount === "number"),
    adjustedQbiOfEach: [],
    componentOfEach: [],
    qbiComponent: line(result, form, "0.line.5"),
    reitPtpComponent: line(result, form, "0.line.9"),
    combinedAmount: key(result, form, "0.line.10"),
    incomeLimit: key(result, form, "0.line.14"),
    deduction: key(result, form, "0.line.15"),
    cooperativeDeduction: 0,
    totalDeduction: line(result, "form-1040", "line.13a"),
    lossCarryforward: key(result, form, "0.line.16"),
    reitPtpCarryforward: key(result, form, "0.line.17"),
  };
}

/* The columns of Form 8995-A Part I that name a business, over every copy. */
function listedColumns(result: Evaluated): Array<{ copy: number; column: string }> {
  const count = getFormSpec("form-8995-a").copies?.count(result.filingInfo) ?? 1;
  return Array.from({ length: count }, (_unused, copy) => copy).flatMap((copy) =>
    COLUMNS.filter(
      (column) =>
        typeof valueOn(result, "form-8995-a", copy, `0.part1.business_${column}_name`) === "string",
    ).map((column) => ({ copy, column })),
  );
}

function form8995ASnapshot(result: Evaluated): Snapshot {
  const form = "form-8995-a";
  const schedule = "form-8995-a-schedule-c";
  const columns = listedColumns(result);
  const amounts = (suffix: string) =>
    columns.map(({ copy, column }) => {
      const value = valueOn(result, form, copy, `0.line.${suffix}_${column}`);
      if (typeof value !== "number") throw new Error(`line ${suffix}, column ${column} is blank`);
      return value;
    });
  const adjusted = amounts("2");
  const netted = files(result, schedule);
  return {
    usesForm8995: false,
    qbiOfEach: netted
      ? columns.map(({ copy, column }) =>
          line(result, schedule, `0.line.1_col_a_qbi_${column}`, copy),
        )
      : adjusted,
    adjustedQbiOfEach: adjusted,
    componentOfEach: amounts("15"),
    qbiComponent: key(result, form, "1.line.27"),
    reitPtpComponent: line(result, form, "1.line.31"),
    combinedAmount: key(result, form, "1.line.32"),
    incomeLimit: key(result, form, "1.line.36"),
    deduction: key(result, form, "1.line.37"),
    cooperativeDeduction: line(result, form, "1.line.38"),
    totalDeduction: line(result, "form-1040", "line.13a"),
    lossCarryforward: line(result, schedule, "0.line.6_net_loss_carryforward"),
    reitPtpCarryforward: line(result, form, "1.line.40"),
  };
}

const NOTHING: Snapshot = {
  usesForm8995: false,
  qbiOfEach: [],
  adjustedQbiOfEach: [],
  componentOfEach: [],
  qbiComponent: 0,
  reitPtpComponent: 0,
  combinedAmount: 0,
  incomeLimit: 0,
  deduction: 0,
  cooperativeDeduction: 0,
  totalDeduction: 0,
  lossCarryforward: 0,
  reitPtpCarryforward: 0,
};

/* === The sweep === */

interface Checked {
  name: string;
  input: FactsInput;
  snapshot: Snapshot;
}

const tracker = new SweepTracker();
const passing: Checked[] = [];
const leftOut: string[] = [];
const counts = { form8995: 0, form8995A: 0, none: 0 };

function record(name: string, violations: Violation[]): boolean {
  if (violations.length === 0) {
    tracker.recordPass();
    return true;
  }
  tracker.recordFail(`${name}: ${violations.map((violation) => violation.text).join("; ")}`);
  return false;
}

/* A return with neither form: only its own line 13a and the module's answer can be compared. */
function checkNone(scenario: Scenario, result: Evaluated): void {
  const input = readFacts(scenario, result);
  const snapshot = { ...NOTHING, totalDeduction: line(result, "form-1040", "line.13a") };
  counts.none += 1;
  // No form prints the income limit here, so that one line is not compared.
  record(
    scenario.name,
    checkReturn(input, snapshot).filter(({ clause }) => clause !== "199A(a)(2)"),
  );
}

function checkFiled(scenario: Scenario, result: Evaluated, form: "form8995" | "form8995A"): void {
  const snapshot = form === "form8995" ? form8995Snapshot(result) : form8995ASnapshot(result);
  const input = readFacts(scenario, result);
  counts[form] += 1;
  if (record(scenario.name, checkReturn(input, snapshot))) {
    passing.push({ name: scenario.name, input, snapshot });
  }
}

function checkScenario(scenario: Scenario, result: Evaluated): void {
  try {
    if (decisionOf(scenario, "decisions.scope.filing_status") === undefined) {
      throw new NotModeled("no Form 1040 files, so there is no filing status");
    }
    if (files(result, "form-8995")) checkFiled(scenario, result, "form8995");
    else if (files(result, "form-8995-a")) checkFiled(scenario, result, "form8995A");
    else checkNone(scenario, result);
  } catch (error) {
    if (error instanceof EngineGap) leftOut.push(`${scenario.name}: engine gap, ${error.message}`);
    else if (error instanceof NotModeled) leftOut.push(`${scenario.name}: ${error.message}`);
    else tracker.recordFail(`${scenario.name}: ${(error as Error).message}`);
  }
}

/* === Which limits a scenario reaches === */

const RANGE_START: Record<string, number> = { married_filing_jointly: 394_600 };
const RANGE_WIDTH: Record<string, number> = { married_filing_jointly: 100_000 };
const incomeOf = (input: FactsInput) =>
  input.adjustedGrossIncome - input.standardOrItemizedDeduction - input.additionalDeductions;
const overStart = (input: FactsInput) => incomeOf(input) - (RANGE_START[input.status] ?? 197_300);
const widthOf = (input: FactsInput) => RANGE_WIDTH[input.status] ?? 50_000;
const inRange = (input: FactsInput) => overStart(input) > 0 && overStart(input) <= widthOf(input);
const isLimited = ({ snapshot }: Checked) =>
  snapshot.componentOfEach.some(
    (amount, index) => amount < Math.round(snapshot.adjustedQbiOfEach[index] / 5) - 1,
  );
const hasService = ({ input }: Checked) => input.businesses.some((each) => each.isSpecifiedService);

const LIMITS: ReadonlyArray<[label: string, reaches: (each: Checked) => boolean]> = [
  [
    "specified service, at or below the threshold",
    (each) => hasService(each) && overStart(each.input) <= 0,
  ],
  ["specified service, in the range", (each) => hasService(each) && inRange(each.input)],
  [
    "specified service, above the range",
    (each) => hasService(each) && overStart(each.input) > widthOf(each.input),
  ],
  ["wage and property limit, phased in", (each) => inRange(each.input) && isLimited(each)],
  [
    "wage and property limit, in full",
    (each) => overStart(each.input) > widthOf(each.input) && isLimited(each),
  ],
  ["limit by taxable income", (each) => each.snapshot.deduction < each.snapshot.combinedAmount],
  [
    "loss of a business or a carryforward, netted on Form 8995-A",
    (each) =>
      each.snapshot.adjustedQbiOfEach.some(
        (amount, i) => amount > 0 && amount < each.snapshot.qbiOfEach[i],
      ),
  ],
  ["loss carried to the next year", (each) => each.snapshot.lossCarryforward > 0],
  ["REIT and partnership loss carried in", (each) => each.input.reitPtpCarryforward > 0],
  ["REIT and partnership loss carried out", (each) => each.snapshot.reitPtpCarryforward > 0],
  ["partnership income (publicly traded)", (each) => each.input.partnershipIncome !== 0],
  [
    "patron reduction",
    (each) => each.input.businesses.some((one) => one.qbiFromQualifiedPayments !== 0),
  ],
  [
    "cooperative deduction limited by taxable income",
    (each) =>
      total(each.input.businesses.map((one) => one.cooperativeDeduction)) >
      each.snapshot.cooperativeDeduction,
  ],
  ["aggregation", (each) => each.input.businesses.some((one) => one.aggregation > 0)],
  ["election of Form 4952 line 4g", (each) => each.input.gainElectedAsInvestmentIncome > 0],
];

/* === Negative tests === */

const HUNDRED = 100;

function expectViolation(
  label: string,
  clause: string,
  input: FactsInput,
  snapshot: Snapshot,
): void {
  const caught = checkReturn(input, snapshot).some((violation) => violation.clause === clause);
  tracker.recordNeg(caught, `${label} did not break ${clause}`);
}

const plus = (values: number[], amount: number) =>
  values.map((value, index) => (index === 0 ? value + amount : value));

function breakEachLine(base: Checked): void {
  const { name, input, snapshot } = base;
  const change = (clause: string, changed: Partial<Snapshot>) =>
    expectViolation(`${name}, ${Object.keys(changed)[0]}`, clause, input, {
      ...snapshot,
      ...changed,
    });
  change("199A(c)(1)", { qbiOfEach: plus(snapshot.qbiOfEach, 1000) });
  change("1.199A-1(d)(2)(iii)", { adjustedQbiOfEach: plus(snapshot.adjustedQbiOfEach, 1000) });
  change("1.199A-1(d)(2)(iii)/total", { adjustedQbiOfEach: plus(snapshot.adjustedQbiOfEach, 1) });
  change("199A(b)(2)", { componentOfEach: plus(snapshot.componentOfEach, 1000) });
  change("199A(b)(1)(A)", { qbiComponent: snapshot.qbiComponent + 1000 });
  change("199A(c)(2)", { lossCarryforward: snapshot.lossCarryforward + 1000 });
  change("199A(b)(1)(B)", { reitPtpComponent: snapshot.reitPtpComponent + 1000 });
  change("1.199A-1(d)(3)(iii)", { reitPtpCarryforward: snapshot.reitPtpCarryforward + 1000 });
  change("199A(b)(1)", { combinedAmount: snapshot.combinedAmount + 1000 });
  change("199A(a)(2)", { incomeLimit: snapshot.incomeLimit + 1000 });
  change("199A(a)", { deduction: snapshot.deduction + 1000 });
  change("199A(g)(2)", { cooperativeDeduction: snapshot.cooperativeDeduction + 1000 });
  change("199A(a)/total", { totalDeduction: snapshot.totalDeduction + 1000 });
}

/* A specified service business with earlier losses: the two errors that the first module had. */
function serviceBusinessCases(): void {
  const input = (income: number, amount: number, carried: number): FactsInput => ({
    status: "single",
    businesses: [
      {
        ...PLAIN,
        isSpecifiedService: true,
        netQualifiedItems: amount * HUNDRED,
        w2WagesPaid: 100_000,
      },
    ],
    adjustedGrossIncome: income,
    standardOrItemizedDeduction: 0,
    additionalDeductions: 0,
    netLongTermGain: 0,
    netGainOfTheYear: 0,
    qualifiedDividends: 0,
    gainElectedAsInvestmentIncome: 0,
    lossCarryforward: carried * HUNDRED,
    earlierLossesAllowedNow: 0,
    reitDividends: 0,
    partnershipIncome: 0,
    serviceDescribedPartnershipIncome: 0,
    reitPtpCarryforward: 0,
  });
  // Half way through the range: 50,000 counts, less 20,000 carried, is 30,000, and 20% is 6,000.
  const inTheRange = (adjusted: number, deduction: number): Snapshot => ({
    ...NOTHING,
    qbiOfEach: [50_000],
    adjustedQbiOfEach: [adjusted],
    componentOfEach: [deduction],
    qbiComponent: deduction,
    combinedAmount: deduction,
    incomeLimit: 44_460,
    deduction,
    totalDeduction: deduction,
  });
  record(
    "service business in the range, with a carryforward",
    checkReturn(input(222_300, 100_000, 20_000), inTheRange(30_000, 6_000)),
  );
  expectViolation(
    "percentage after netting",
    "1.199A-1(d)(2)(iii)",
    input(222_300, 100_000, 20_000),
    inTheRange(40_000, 8_000),
  );
  // Above the range the business does not count: its loss is not carried, and it uses no carryforward.
  const above = (carried: number): Snapshot => ({
    ...NOTHING,
    incomeLimit: 60_000,
    lossCarryforward: carried,
  });
  record(
    "service business above the range, with a loss",
    checkReturn(input(300_000, -50_000, 0), above(0)),
  );
  record(
    "service business above the range, with a carryforward",
    checkReturn(input(300_000, 100_000, 20_000), above(20_000)),
  );
  expectViolation("service loss carried", "199A(c)(2)", input(300_000, -50_000, 0), above(50_000));
}

function negativeTests(): void {
  const netted = passing.find(({ name }) => name === "ivara");
  const service = passing.find(({ name }) => name === "fera");
  const simple = passing.find(({ name }) => name === "gareth");
  if (!netted || !service || !simple) {
    tracker.recordNeg(false, "ivara, fera and gareth must pass for the negative tests");
    return;
  }
  breakEachLine(netted);
  breakEachLine(service);
  expectViolation("gareth, line 5", "1.199A-1(c)(1)", simple.input, {
    ...simple.snapshot,
    qbiComponent: simple.snapshot.qbiComponent + 1000,
  });
  expectViolation("fera, Form 8995 above the threshold", "Form 8995", service.input, {
    ...service.snapshot,
    usesForm8995: true,
  });
  // One input fact changes: the first business is no longer a specified service.
  const notService = service.input.businesses.map((each, index) =>
    index === 0 ? { ...each, isSpecifiedService: false } : each,
  );
  expectViolation(
    "fera, not a specified service",
    "199A(c)(1)",
    { ...service.input, businesses: notService },
    service.snapshot,
  );
  expectViolation(
    "ivara, no carryforward",
    "1.199A-1(d)(2)(iii)/total",
    { ...netted.input, lossCarryforward: 0 },
    netted.snapshot,
  );
  serviceBusinessCases();
}

function report(): void {
  console.log(
    `Checked ${counts.form8995} returns with Form 8995, ${counts.form8995A} with Form 8995-A, and ` +
      `${counts.none} with neither.`,
  );
  console.log(`Left out ${leftOut.length}:`);
  for (const reason of leftOut) console.log(`  - ${reason}`);
  console.log("Scenarios that reach each rule:");
  for (const [label, reaches] of LIMITS) {
    const names = passing.filter(reaches).map(({ name }) => name);
    console.log(`  - ${label}: ${names.length} ${names.slice(0, 6).join(", ")}`);
  }
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(
    (scenario) => scenario.taxYear === TAX_YEAR && !scenario.skip,
  );
  for (const scenario of scenarios) {
    checkScenario(scenario, (await evaluateScenarioForms(scenario)) as Evaluated);
  }
  report();
  negativeTests();
  tracker.finish("IRC 199A");
}

await main();
