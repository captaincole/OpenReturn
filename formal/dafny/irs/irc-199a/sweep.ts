/*
 * Runs the § 199A module (Forms 8995 and 8995-A, with Schedules A, C and D) on every 2025 scenario.
 *
 * Two groups of returns:
 *   - "files": the return holds Form 8995 or Form 8995-A. Every amount those forms print is compared,
 *     also on the later copies that hold a fourth business.
 *   - "none": the return holds neither. The module must find no deduction and nothing to carry. Most of
 *     these returns have no business income, so they prove little; the report counts them apart.
 *
 * Not compared: names, identification numbers and check boxes, Schedule A Part II (the engine fills
 * no line there), and Schedule B (no scenario aggregates).
 *
 * Where each `Facts` field comes from.
 *   Scenario facts and decisions: the filing status, the businesses, which one is a specified service,
 *   the aggregations, wages and property, § 280E, the K-1 statements and box 14, a farm's cooperative
 *   amounts, the retirement plan deduction, Form 4952 line 4g, last year's two losses, a suspended
 *   loss by year, and Form 1099-DIV box 5.
 *   Engine lines that a sweep checks:
 *     - Schedule SE line 13 (IRC_1401_SelfEmployment).
 *     - Form 1040 line 13b, and Schedule 1-A lines 5, 6 and 13 (IRC_OBBBA_Schedule1A).
 *     - Schedule D lines 15 and 16 (IRC_1211_1212_CapitalLossLimit).
 *     - Form 1040 line 12e, when it is the standard deduction (IRC_063_StandardDeduction).
 *     - Schedule E line 28, the K-1 loss allowed: § 1366(d) and § 469 (IRC_1366_704d_PassThroughBasis,
 *       IRC_469_PassiveLoss). Not §§ 704(d) and 465.
 *     - Form 461 line 16 (IRC_461l_ExcessBusinessLoss).
 *   Engine lines that nothing checks:
 *     - Form 1040 lines 3a, 7a without a Schedule D, 11a, and 12e when the deductions are itemized (the
 *       modules of §§ 164, 170 and 213 check parts of Schedule A, not its total).
 *     - Schedule C lines 7 and 31, Schedule E lines 21 and 22, Schedule F lines 9 and 34, Form 4835
 *       lines 32 and 34c, Schedule 1 line 4 (Form 4797).
 *     - The health insurance deduction of § 162(l): Form 7206 line 14, or Schedule 1 line 17.
 *     - The part of the deducted tips that belongs to the business (deductedTips below).
 *   The engine's own order of the properties, the plans and the people decides only which copy and
 *   column of a form to read. No amount comes from it.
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
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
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
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & { ctx: any; filingInfo: any };
type Values = Record<string, any>;

const TAX_YEAR = 2025;
const COLUMNS = ["a", "b", "c"] as const;

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/irs/irc-199a.js"), "utf8");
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

/* A loss that another section suspended, its years oldest first, in cents. */
interface CarriedLoss {
  allowedNow: number;
  years: Array<{ year: number; loss: number; qualified: number }>;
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
  earlierLossesAllowedNow: CarriedLoss[];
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
  printed: Printed[];
}

/* One printed amount: the FormLine it holds, and the business it belongs to. No value: a blank line. */
interface Printed {
  place: string;
  line: string;
  onPartIII?: boolean;
  business: number;
  value?: number;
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

const carriedLossOf = (carried: any): unknown =>
  qbi.CarriedLoss.create_CarriedLoss(
    toDafny(carried.allowedNow),
    toSeq(
      (carried as CarriedLoss).years.map(({ year, loss, qualified }) =>
        qbi.LossYear.create_LossYear(toDafny(year), toDafny(loss), toDafny(qualified)),
      ),
    ),
  );

const printedOf = ({ place, line, onPartIII, business, value }: Printed): unknown => {
  const plain = qbi.FormLine[`create_${line}`]();
  return qbi.PrintedLine.create_PrintedLine(
    dafny._dafny.Seq.UnicodeFromString(place),
    onPartIII ? qbi.FormLine.create_OnPartIII(plain) : plain,
    toDafny(business),
    value === undefined
      ? qbi.PrintedAmount.create_Blank()
      : qbi.PrintedAmount.create_Amount(toDafny(value)),
  );
};

const factsOf = (input: FactsInput): unknown =>
  qbi.Facts.create_Facts(
    dafny.TaxCore.FilingStatus[`create_${STATUS_NAMES[input.status]}`](),
    toSeq(input.businesses.map(businessOf)),
    ...RETURN_FIELDS.map((name) => {
      const value = input[name];
      return Array.isArray(value) ? toSeq(value.map(carriedLossOf)) : toDafny(value);
    }),
  );

const snapshotOf = (snapshot: Snapshot): unknown =>
  qbi.ReturnSnapshot.create_ReturnSnapshot(
    snapshot.usesForm8995,
    toSeq(snapshot.qbiOfEach),
    toSeq(snapshot.adjustedQbiOfEach),
    toSeq(snapshot.componentOfEach),
    // The engine's shares add up without rounded percentages (8995-a-schedule-c/lines.ts).
    qbi.Shares.create_ExactShares(),
    ...SNAPSHOT_AMOUNTS.map((name) => toDafny(snapshot[name])),
    toSeq(snapshot.printed.map(printedOf)),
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
  return { thisYear, earlier: { basis: total(later), other: first - thisYear } };
}

const boxAmount = (k1: Values, box: string, code?: string): number =>
  total(
    ((k1.boxes ?? []) as Values[])
      .filter((each) => each.box === box && (code === undefined || each.code === code))
      .map((each) => each.amount ?? 0),
  );

interface PassThrough extends Keyed {
  earlierLosses: CarriedLoss[];
}

/*
 * The suspended losses of a K-1 that are allowed now. A basis loss can state its years
 * (carriedLossYears). Any other is one amount: its year is not stated, and it counts as last year's.
 */
function carriedLosses(holding: Values, allowed: { basis: number; other: number }): CarriedLoss[] {
  const carried: Values = holding.carriedLosses ?? {};
  const single = (loss: number, qualified: number) =>
    loss > 0 ? [{ year: TAX_YEAR - 1, loss: cents(loss), qualified: cents(qualified) }] : [];
  const stated = ((holding.carriedLossYears ?? []) as Values[])
    .map(({ year, loss, qualified }) => ({ year, loss: cents(loss), qualified: cents(qualified) }))
    .sort((first, second) => first.year - second.year);
  const basisLoss = carried.basis?.ordinaryBusinessLoss ?? 0;
  const otherLoss = (carried.passive ?? 0) + (carried.atRisk?.ordinaryBusinessLoss ?? 0);
  const all = [
    {
      allowedNow: cents(allowed.basis),
      years:
        stated.length > 0 ? stated : single(basisLoss, holding.carriedQualifiedBusinessLoss ?? 0),
    },
    {
      allowedNow: cents(allowed.other),
      years: single(otherLoss, holding.carriedPassiveQualifiedBusinessLoss ?? 0),
    },
  ];
  return all.filter(({ allowedNow }) => allowedNow > 0);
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
    return [
      {
        key,
        owner: ownerOf(holding),
        onScheduleSE: k1.form === "1065" && boxAmount(k1, "14", "A") !== 0,
        earlierLosses: carriedLosses(holding, earlier),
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
    if (everyone === 0) throw new NotModeled("Schedule SE, and no business with gross income");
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
  const nols = JSON.stringify(scenario.facts.filter(({ key }) => key.startsWith("nol")));
  if (/"excessBusinessLossQbi":[1-9]/.test(nols)) {
    throw new NotModeled("a net operating loss with an earlier excess business loss");
  }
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
    earlierLosses: entities.flatMap((entity) => entity.earlierLosses),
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

/* A printed line: its place on the form, and the FormLine of the module. */
type LineTable = ReadonlyArray<[suffix: string, line: string]>;

const FORM_8995_LINES: LineTable = [
  ["0.line.2", "TotalQbi"],
  ["0.line.3", "EarlierLosses"],
  ["0.line.4", "QbiAfterLosses"],
  ["0.line.6", "ReitPtpOfTheYear"],
  ["0.line.7", "ReitPtpCarriedIn"],
  ["0.line.8", "ReitPtpCombined"],
  ["0.line.11", "TaxableIncome"],
  ["0.line.12", "NetCapitalGain"],
  ["0.line.13", "IncomeLessGain"],
];
const FORM_8995A_RETURN_LINES: LineTable = [
  ["0.line.16", "SumOfComponents"],
  ["1.line.28", "ReitPtpOfTheYear"],
  ["1.line.29", "ReitPtpCarriedIn"],
  ["1.line.30", "ReitPtpCombined"],
  ["1.line.33", "TaxableIncomeNotBelowZero"],
  ["1.line.34", "NetCapitalGain"],
  ["1.line.35", "IncomeLessGain"],
  ["1.line.39", "BothDeductions"],
];
const PART_III_LINES: LineTable = [
  ["1.line.20", "TaxableIncome"],
  ["1.line.21", "Threshold"],
  ["1.line.22", "IncomeOverThreshold"],
  ["1.line.23", "PhaseInRange"],
  ["1.line.24", "PhaseInShare"],
];
const FORM_8995A_BUSINESS_LINES: LineTable = [
  ["0.line.3", "TwentyPercent"],
  ["0.line.4", "Wages"],
  ["0.line.5", "HalfOfWages"],
  ["0.line.6", "QuarterOfWages"],
  ["0.line.7", "Property"],
  ["0.line.8", "PartOfProperty"],
  ["0.line.9", "WagesAndProperty"],
  ["0.line.10", "GreaterLimit"],
  ["0.line.11", "LesserAmount"],
  ["0.line.12", "AmountPhasedIn"],
  ["0.line.13", "AmountBeforePatron"],
  ["0.line.14", "PatronReduction"],
  ["1.line.17", "PartIIITwentyPercent"],
  ["1.line.18", "PartIIILimit"],
  ["1.line.19", "PartIIIExcess"],
  ["1.line.25", "PartIIIReduction"],
  ["1.line.26", "AmountPhasedIn"],
];
const SCHEDULE_A_RETURN_LINES: LineTable = [
  ["0.line.5_taxable_income_before_qbid", "TaxableIncome"],
  ["0.line.6_threshold", "Threshold"],
  ["0.line.7_taxable_income_over_threshold", "IncomeOverThreshold"],
  ["0.line.8_phase_in_range", "PhaseInRange"],
  ["0.line.9_phase_in_ratio", "PhaseInShare"],
  ["0.line.10_applicable_percentage", "ApplicableShare"],
];
const SCHEDULE_A_BUSINESS_LINES: LineTable = [
  ["0.line.2_qualified_business_income_col", "ServiceQbi"],
  ["0.line.3_allocable_w2_wages_col", "ServiceWages"],
  ["0.line.4_allocable_ubia_col", "ServiceProperty"],
  ["0.line.11_applicable_pct_qbi_col", "CountedQbi"],
  ["0.line.12_applicable_pct_w2_wages_col", "CountedWages"],
  ["0.line.13_applicable_pct_ubia_col", "CountedProperty"],
];
const SCHEDULE_C_RETURN_LINES: LineTable = [
  ["0.line.2_prior_year_carryforward", "EarlierLosses"],
  ["0.line.3_total_losses", "TotalLosses"],
  ["0.line.4_total_income", "TotalIncomes"],
  ["0.line.5_losses_netted", "LossesNetted"],
];
const SCHEDULE_C_BUSINESS_LINES: LineTable = [
  ["0.line.1_col_b_loss_netting", "LossesOfOthers"],
  ["0.line.1_col_c_adjusted_qbi", "AdjustedQbi"],
];
const SCHEDULE_D_BUSINESS_LINES: LineTable = [
  ["0.line.2_qbi_qualified_payments", "PatronQbi"],
  ["0.line.3_qbi_times_9_percent", "PatronQbiPart"],
  ["0.line.4_w2_wages_qualified_payments", "PatronWages"],
  ["0.line.5_wages_times_50_percent", "PatronWagesPart"],
  ["0.line.6_patron_reduction", "PatronReduction"],
];

const MILLION = 1_000_000;
/* Line 9 of Schedule A prints a decimal. Line 10 there and line 24 of the form print a percentage. */
const SHARE_UNITS: Record<string, number> = {
  "form-8995-a-schedule-a.0.line.9_phase_in_ratio": MILLION,
  "form-8995-a-schedule-a.0.line.10_applicable_percentage": MILLION / 100,
  "form-8995-a.1.line.24": MILLION / 100,
};

function printedLine(
  result: Evaluated,
  form: string,
  [suffix, name]: LineTable[number],
  at: { copy?: number; business?: number; onPartIII?: boolean } = {},
): Printed {
  const place = `${form}.${suffix}`;
  const value = valueOn(result, form, at.copy ?? 0, suffix);
  const units = SHARE_UNITS[place];
  const amount =
    units !== undefined && value !== undefined ? Math.round(Number(value) * units) : value;
  return {
    place,
    line: name,
    onPartIII: at.onPartIII,
    business: at.business ?? 0,
    value: typeof amount === "number" ? amount : undefined,
  };
}

type Place = { copy: number; column: string };

/* The lines of a table on each of these columns; `businessOf` gives the module's number of each. */
const onColumns = (
  result: Evaluated,
  form: string,
  table: LineTable,
  places: ReadonlyArray<Place & { business: number }>,
): Printed[] =>
  places.flatMap(({ copy, column, business }) =>
    table.map(([suffix, name]) =>
      printedLine(result, form, [`${suffix}_${column}`, name], { copy, business }),
    ),
  );

/* Line 1(e). The box is a gap for any business that is not a farm, and such a business is no patron. */
function isPatronColumn(result: Evaluated, { copy, column }: Place): boolean {
  try {
    const box = `0.part1.business_${column}_patron`;
    return valueOn(result, "form-8995-a", copy, box) === true;
  } catch (error) {
    if (error instanceof EngineGap) return false;
    throw error;
  }
}

function form8995APrinted(
  result: Evaluated,
  listed: readonly Place[],
  input: FactsInput,
): Printed[] {
  const form = "form-8995-a";
  const [scheduleA, scheduleC, scheduleD] = ["a", "c", "d"].map(
    (name) => `${form}-schedule-${name}`,
  );
  const places = listed.map((place, business) => ({ ...place, business }));
  const patrons = places
    .filter((place) => isPatronColumn(result, place))
    .map(({ business }, index) => ({ copy: 0, column: COLUMNS[index], business }));
  const service = input.businesses
    .filter((each) => each.isSpecifiedService)
    .slice(0, COLUMNS.length)
    .map((_each, business) => ({ copy: 0, column: COLUMNS[business], business }));
  const whenFiled = (schedule: string, lines: () => Printed[]) =>
    files(result, schedule) ? lines() : [];
  return [
    ...FORM_8995A_RETURN_LINES.map((one) => printedLine(result, form, one)),
    ...PART_III_LINES.map((one) => printedLine(result, form, one, { onPartIII: true })),
    ...onColumns(result, form, FORM_8995A_BUSINESS_LINES, places),
    ...whenFiled(scheduleA, () => [
      ...SCHEDULE_A_RETURN_LINES.map((one) => printedLine(result, scheduleA, one)),
      ...onColumns(result, scheduleA, SCHEDULE_A_BUSINESS_LINES, service),
    ]),
    ...whenFiled(scheduleC, () => [
      ...SCHEDULE_C_RETURN_LINES.map((one) => printedLine(result, scheduleC, one)),
      ...onColumns(result, scheduleC, SCHEDULE_C_BUSINESS_LINES, places),
    ]),
    ...whenFiled(scheduleD, () => onColumns(result, scheduleD, SCHEDULE_D_BUSINESS_LINES, patrons)),
  ];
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
    printed: FORM_8995_LINES.map((one) => printedLine(result, form, one)),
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

function form8995ASnapshot(result: Evaluated, input: FactsInput): Snapshot {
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
    printed: form8995APrinted(result, columns, input),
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
  printed: [],
};

/* === The module's own answer, for a return where the engine gives another === */

const rules = qbi.__default;
const amountsOf = (values: any): number[] =>
  Array.from({ length: values.length }, (_unused, index) => values[index].toNumber());

/* The losses shared out exactly: each share is the rounded running total less the one before. */
function exactShares(amounts: readonly number[], netted: number): number[] {
  const incomes = total(amounts.map((amount) => Math.max(0, amount)));
  const runningShare = (count: number) =>
    incomes === 0
      ? 0
      : Math.round(
          (netted * total(amounts.slice(0, count).map((amount) => Math.max(0, amount)))) / incomes,
        );
  return amounts.map((amount, index) =>
    amount > 0 ? amount - (runningShare(index + 1) - runningShare(index)) : 0,
  );
}

function lawfulSnapshot(input: FactsInput, usesForm8995: boolean): Snapshot {
  const facts = factsOf(input);
  const at = rules.PositionOfReturn(facts);
  const listed = rules.ListedBusinesses(facts.dtor_businesses, at);
  const ofEach = rules.QbiOfEach(listed);
  const earlier = rules.Clause__199A__c__2__EarlierLosses(facts);
  const netted = rules.Clause__199A__1__d__2__iii__LossesNetted(ofEach, earlier);
  const adjusted = exactShares(amountsOf(ofEach), netted.toNumber());
  const components = rules.ComponentOfEach(listed, toSeq(adjusted), at);
  const component = usesForm8995
    ? rules.Clause__199A__1__c__1__SimplifiedComponent(ofEach, earlier)
    : rules.Clause__199A__b__1__A__Sum(components, earlier);
  const reitPtp = rules.Clause__199A__1__d__3__i__CombinedReitPtp(facts, at);
  const reitPtpComponent = rules.Clause__199A__b__1__B__ReitPtpComponent(reitPtp);
  const combined = component.plus(reitPtpComponent);
  const limit = rules.Clause__199A__a__2__IncomeLimit(facts);
  const deduction = rules.Clause__199A__a__Deduction(combined, limit);
  const cooperative = rules.Clause__199A__g__2__CooperativeDeduction(facts, deduction);
  return {
    usesForm8995,
    qbiOfEach: amountsOf(ofEach),
    adjustedQbiOfEach: usesForm8995 ? [] : adjusted,
    componentOfEach: usesForm8995 ? [] : amountsOf(components),
    qbiComponent: component.toNumber(),
    reitPtpComponent: reitPtpComponent.toNumber(),
    combinedAmount: combined.toNumber(),
    incomeLimit: limit.toNumber(),
    deduction: deduction.toNumber(),
    cooperativeDeduction: cooperative.toNumber(),
    totalDeduction: deduction.plus(cooperative).toNumber(),
    lossCarryforward: rules.Clause__199A__c__2__CarryforwardOut(ofEach, earlier).toNumber(),
    reitPtpCarryforward: rules.Clause__199A__1__d__3__iii__ReitPtpCarryforward(reitPtp).toNumber(),
    printed: [],
  };
}

/* === The sweep === */

interface Checked {
  name: string;
  input: FactsInput;
  snapshot: Snapshot;
}

const tracker = new SweepTracker();
const passing: Checked[] = [];
const leftOut: string[] = [];
const counts = { form8995: 0, form8995A: 0, none: 0, withBusiness: 0, onlyDividends: 0 };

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
  if (input.businesses.length > 0) counts.withBusiness += 1;
  // No form prints the income limit here, so that one line is not compared.
  record(
    scenario.name,
    checkReturn(input, snapshot).filter(({ clause }) => clause !== "199A(a)(2)"),
  );
}

function checkFiled(scenario: Scenario, result: Evaluated, form: "form8995" | "form8995A"): void {
  const input = readFacts(scenario, result);
  const snapshot =
    form === "form8995" ? form8995Snapshot(result) : form8995ASnapshot(result, input);
  counts[form] += 1;
  if (input.businesses.length > 0) counts.withBusiness += 1;
  else counts.onlyDividends += 1;
  if (record(scenario.name, checkReturn(input, snapshot))) {
    passing.push({ name: scenario.name, input, snapshot });
  }
}

const EXPECTED_LEFT_OUT: ReadonlySet<string> = new Set(["garen", "ila", "romanda", "tcb-ca-007"]);
const MIN_CHECKED_RETURNS = 350;
const leftOutNames: string[] = [];

function checkScenario(scenario: Scenario, result: Evaluated): void {
  try {
    if (decisionOf(scenario, "decisions.scope.filing_status") === undefined) {
      throw new NotModeled("no Form 1040 files, so there is no filing status");
    }
    if (files(result, "form-8995")) checkFiled(scenario, result, "form8995");
    else if (files(result, "form-8995-a")) checkFiled(scenario, result, "form8995A");
    else checkNone(scenario, result);
  } catch (error) {
    if (error instanceof EngineGap) {
      leftOut.push(`${scenario.name}: engine gap, ${error.message}`);
      leftOutNames.push(scenario.name);
    } else if (error instanceof NotModeled) {
      leftOut.push(`${scenario.name}: ${error.message}`);
      leftOutNames.push(scenario.name);
    } else {
      tracker.recordFail(`${scenario.name}: ${(error as Error).message}`);
    }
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

const nets = ({ snapshot }: Checked) =>
  snapshot.adjustedQbiOfEach.some((amount, i) => amount > 0 && amount < snapshot.qbiOfEach[i]);
const hasEarlierLoss = ({ input }: Checked) =>
  input.lossCarryforward > 0 || input.earlierLossesAllowedNow.length > 0;
const hasLoss = ({ input }: Checked) => input.businesses.some((one) => one.netQualifiedItems < 0);

interface Limit {
  label: string;
  binds: (each: Checked) => boolean;
  /* The made-up taxpayer that would reach it, when no scenario does. */
  needs?: string;
}

const LIMITS: readonly Limit[] = [
  {
    label: "specified service, at or below the threshold",
    binds: (each) => hasService(each) && overStart(each.input) <= 0,
  },
  {
    label: "specified service, in the range",
    binds: (each) => hasService(each) && inRange(each.input),
  },
  {
    label: "specified service, above the range",
    binds: (each) => hasService(each) && overStart(each.input) > widthOf(each.input),
  },
  {
    label: "specified service in the range, with a loss or an earlier loss",
    binds: (each) =>
      hasService(each) && inRange(each.input) && (hasLoss(each) || hasEarlierLoss(each)),
    needs:
      "a consultant, single, income $222,300, a profit of $100,000, last year's QBI loss of $20,000",
  },
  {
    label: "specified service above the range, with a loss or an earlier loss",
    binds: (each) =>
      hasService(each) &&
      overStart(each.input) > widthOf(each.input) &&
      (hasLoss(each) || hasEarlierLoss(each)),
    needs: "a dentist, single, income $400,000, a share of a loss that basis held back last year",
  },
  {
    label: "wage and property limit, phased in",
    binds: (each) => inRange(each.input) && isLimited(each),
  },
  {
    label: "wage and property limit, in full",
    binds: (each) => overStart(each.input) > widthOf(each.input) && isLimited(each),
  },
  {
    label: "limit by taxable income",
    binds: (each) => each.snapshot.deduction < each.snapshot.combinedAmount,
  },
  { label: "losses netted between lines of Form 8995-A", binds: nets },
  {
    label: "loss carried to the next year",
    binds: (each) => each.snapshot.lossCarryforward > 0,
  },
  {
    label: "suspended loss of an earlier year, allowed now",
    binds: (each) => each.input.earlierLossesAllowedNow.length > 0,
  },
  {
    label: "suspended loss used by year, the oldest first",
    binds: (each) => each.input.earlierLossesAllowedNow.some(({ years }) => years.length > 1),
    needs:
      "an S corporation owner whose basis allows part of the losses carried from 2017 and 2023",
  },
  {
    label: "REIT and partnership loss carried in",
    binds: (each) => each.input.reitPtpCarryforward > 0,
  },
  {
    label: "REIT and partnership loss carried out",
    binds: (each) => each.snapshot.reitPtpCarryforward > 0,
  },
  {
    label: "publicly traded partnership income or loss of the year",
    binds: (each) => each.input.partnershipIncome !== 0,
    needs: "an investor with a pipeline partnership's K-1 and $5,000 of qualified loss",
  },
  {
    label: "publicly traded partnership in a specified service",
    binds: (each) => each.input.serviceDescribedPartnershipIncome !== 0,
    needs: "an investor in the range with an asset manager's partnership units (engine gap)",
  },
  {
    label: "patron reduction",
    binds: (each) => each.input.businesses.some((one) => one.qbiFromQualifiedPayments !== 0),
  },
  {
    label: "patron reduction larger than the amount of the farm",
    binds: (each) => each.snapshot.componentOfEach.some((amount) => amount < 0),
    needs: "a grain farmer with QBI of $20,000, of which $100,000 from the cooperative, and a K-1",
  },
  {
    label: "loss allocable to a cooperative's payments",
    binds: (each) => each.input.businesses.some((one) => one.qbiFromQualifiedPayments < 0),
    needs: "a farmer whose cooperative crop lost $3,000 (engine gap)",
  },
  {
    label: "cooperative deduction limited by taxable income",
    binds: (each) =>
      total(each.input.businesses.map((one) => one.cooperativeDeduction)) >
      each.snapshot.cooperativeDeduction,
    needs: "a retired farmer whose Form 1099-PATR box 6 is more than the taxable income",
  },
  {
    label: "aggregation",
    binds: (each) => each.input.businesses.some((one) => one.aggregation > 0),
    needs: "an owner of three bakeries above the range who aggregates them (engine gap)",
  },
  {
    label: "election of Form 4952 line 4g",
    binds: (each) => each.input.gainElectedAsInvestmentIncome > 0,
  },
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
/*
 * Each line of every table, changed by $1,000 on the first return that prints it. A line with an
 * amount, left blank, must be found too. Returns the lines that no return prints.
 */
function breakEachPrintedLine(): string[] {
  const never = new Set<string>();
  const done = new Set<string>();
  const baseOf = (place: string) => place.replace(/_[abc]$/, "");
  for (const { name, input, snapshot } of passing) {
    snapshot.printed.forEach((one, index) => {
      const place = baseOf(one.place);
      if (!done.has(place)) never.add(place);
      if (one.value === undefined || done.has(place)) return;
      done.add(place);
      never.delete(place);
      const withValue = (value: number | undefined) => ({
        ...snapshot,
        printed: snapshot.printed.map((each, at) => (at === index ? { ...each, value } : each)),
      });
      expectViolation(
        `${name}, ${one.place} + 1000`,
        one.place,
        input,
        withValue(one.value + 1000),
      );
    });
  }
  return [...never].sort();
}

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
    earlierLossesAllowedNow: [],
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
    "2026 wider phase-in range ($75k) rejected for 2025",
    "199A(c)(1)",
    input(222_300, 100_000, 0),
    { ...inTheRange(66_667, 13_333), qbiOfEach: [66_667] },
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

/*
 * 199A-B7-WAGES-AT-ZERO-QBI: a farm with QBI of $50,000, of which $10,000 from the cooperative with
 * $25,000 of wages, and a loss of $60,000 carried in. The netting leaves no QBI. Schedule D lines 4, 5
 * and 6 must agree with each other: line 6 is the smaller of line 3 and line 5.
 */
function patronWithNoQbiLeft(): void {
  const input: FactsInput = {
    status: "single",
    businesses: [
      {
        ...PLAIN,
        netQualifiedItems: 50_000 * HUNDRED,
        w2WagesPaid: 60_000,
        qbiFromQualifiedPayments: 10_000,
        wagesForQualifiedPayments: 25_000,
      },
    ],
    adjustedGrossIncome: 100_000,
    standardOrItemizedDeduction: 0,
    additionalDeductions: 0,
    netLongTermGain: 0,
    netGainOfTheYear: 0,
    qualifiedDividends: 0,
    gainElectedAsInvestmentIncome: 0,
    lossCarryforward: 60_000 * HUNDRED,
    earlierLossesAllowedNow: [],
    reitDividends: 0,
    partnershipIncome: 0,
    serviceDescribedPartnershipIncome: 0,
    reitPtpCarryforward: 0,
  };
  const scheduleD = (wages: number, half: number, reduction: number): Printed[] => [
    { place: "Schedule D line 3", line: "PatronQbiPart", business: 0, value: 900 },
    { place: "Schedule D line 4", line: "PatronWages", business: 0, value: wages },
    { place: "Schedule D line 5", line: "PatronWagesPart", business: 0, value: half },
    { place: "Schedule D line 6", line: "PatronReduction", business: 0, value: reduction },
  ];
  const withLines = (printed: Printed[]): Snapshot => ({
    ...lawfulSnapshot(input, false),
    printed,
  });
  record(
    "a patron with no QBI left",
    checkReturn(input, withLines(scheduleD(25_000, 12_500, 900))),
  );
  for (const place of ["Schedule D line 4", "Schedule D line 5"]) {
    expectViolation(
      "a patron with no QBI left, lines 4 and 5 zero and line 6 $900",
      place,
      input,
      withLines(scheduleD(0, 0, 900)),
    );
  }
  const [farm] = input.businesses;
  expectViolation(
    "wages below 0",
    "facts",
    { ...input, businesses: [{ ...farm, w2WagesPaid: -1 }] },
    lawfulSnapshot(input, false),
  );
}

function negativeTests(): void {
  const never = breakEachPrintedLine();
  console.log(`Lines that are compared, and that no return prints: ${never.join(", ") || "none"}`);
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
  // Line 5 has an amount on this return, so a blank one is an error.
  const blank = service.snapshot.printed.map((one) =>
    one.place === "form-8995-a.0.line.5_a" ? { ...one, value: undefined } : one,
  );
  expectViolation("fera, line 5 left blank", "form-8995-a.0.line.5_a", service.input, {
    ...service.snapshot,
    printed: blank,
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
  patronWithNoQbiLeft();
}

function report(): void {
  console.log(
    `Checked ${counts.form8995} returns with Form 8995, ${counts.form8995A} with Form 8995-A, and ` +
      `${counts.none} with neither.`,
  );
  console.log(
    `Of these, ${counts.withBusiness} hold business income and ${counts.onlyDividends} only REIT ` +
      "dividends or partnership income. The others hold none, so they prove little.",
  );
  console.log(`Left out ${leftOut.length}:`);
  for (const reason of leftOut) console.log(`  - ${reason}`);
  console.log("Returns on which each limit binds:");
  for (const { label, binds, needs } of LIMITS) {
    const names = passing.filter(binds).map(({ name }) => name);
    const examples = names.length > 0 ? `(${names.slice(0, 5).join(", ")})` : "";
    console.log(`  - ${label}: ${names.length} ${examples}`);
    if (names.length === 0 && needs) console.log(`      needs ${needs}`);
  }
}

/*
 * Where the engine differs from the module. No scenario reaches them, so no scenario fails. Each one is
 * a scenario with a few facts changed, figured by the engine and by the module. An entry that no
 * longer differs fails: remove it.
 */
interface KnownDifference {
  what: string;
  why: string;
  scenario: string;
  change: (facts: Map<string, Values>, all: Map<string, Values>) => void;
}

const DELTA = "k1.partnership.delta-assay-partners";
const LAKELINE = "k1.holding.lakeline-physical-therapy";
const HILL_COUNTRY = "hill-country-wealth-partners";

/* A K-1 with $100,000 of QBI, no specified service, next to the farm. */
function addK1(facts: Map<string, Values>, all: Map<string, Values>): void {
  const k1 = structuredClone(all.get(`k1.s_corporation.${HILL_COUNTRY}`)) as Values;
  k1.section199A = {
    ...k1.section199A,
    specifiedService: false,
    qualifiedBusinessIncome: 100000,
  };
  k1.boxes.find((box: Values) => box.box === "1").amount = 100000;
  facts.set(`k1.s_corporation.${HILL_COUNTRY}`, k1);
  facts.set(
    `k1.holding.${HILL_COUNTRY}`,
    structuredClone(all.get(`k1.holding.${HILL_COUNTRY}`)) as Values,
  );
}

const KNOWN_DIFFERENCES: readonly KnownDifference[] = [
  {
    what: "a general partner: QBI of $14,000 and self-employment earnings of $14,000 on the K-1 (#1252)",
    why: "Issue #1252: 26 CFR 1.199A-3(b)(1)(vi) takes the deductible part of self-employment tax off the QBI of each business. The engine takes it off Schedule C and F businesses only (qbi/lines.ts qbiBeforeExcessBusinessLoss)",
    scenario: "weiramon",
    change: (facts) => {
      facts.delete("business.taborwin-analytical");
      facts.delete("k1.partnership.foothill-compliance-labs");
      facts.delete("k1.holding.foothill-compliance-labs");
      const k1 = facts.get(DELTA) as Values;
      k1.partnerType = "general";
      k1.boxes.push(
        { box: "14", code: "A", amount: 14000 },
        { box: "14", code: "C", amount: 14000 },
      );
    },
  },
  {
    what: "above the range: a specified service K-1's earlier loss of $10,000 allowed now, and other QBI of $12,600 (#1253)",
    why: "Issue #1253: 26 CFR 1.199A-3(b)(1)(iv)(D), Example 2: the loss counts regardless of the amount of taxable income. The engine leaves the K-1 off Part I and drops its loss (8995-a-schedule-c/carryforward.ts carriedQbiLosses)",
    scenario: "fera",
    change: (facts) => {
      (facts.get("business.talvenor-strategy-advisors") as Values).grossReceipts += 200000;
      const holding = facts.get(LAKELINE) as Values;
      holding.carriedLosses = { basis: { ordinaryBusinessLoss: 10000 } };
      holding.carriedQualifiedBusinessLoss = 10000;
      (facts.get(`k1.s_corporation.${HILL_COUNTRY}`) as Values).section199A.specifiedService =
        false;
    },
  },
  {
    what: "a farmer whose patron reduction is more than the farm's amount, with a K-1 of $100,000 of QBI",
    why: "OPEN, for a tax professional (199A-B7-PATRON-FLOOR): the statute adds the farm's negative amount. The engine follows line 15 of Form 8995-A, which stops at zero",
    scenario: "harilin",
    change: (facts, all) => {
      const farm = facts.get("farm.dovarre-grain") as Values;
      farm.productSales -= 30000;
      farm.qbiAllocableToQualifiedPayments = 100000;
      farm.w2WagesAllocableToQualifiedPayments = 50000;
      addK1(facts, all);
    },
  },
  {
    what: "a farmer whose farm breaks even, with $11,500 of QBI from the cooperative, and a K-1 of $100,000 of QBI",
    why: "OPEN, for a tax professional (199A-B7-WAGES-AT-ZERO-QBI and 199A-B7-PATRON-FLOOR): the statute counts the farm's wages and reduces by 9% of $11,500. The engine follows the form: no QBI on line 2, so no wages and no reduction",
    scenario: "harilin",
    change: (facts, all) => {
      (facts.get("farm.dovarre-grain") as Values).productSales -= 51500;
      addK1(facts, all);
    },
  },
];

const FORMS_OF_A_CHANGED_RETURN = [
  ...["schedule-1", "schedule-2", "schedule-c", "schedule-e", "schedule-se", "form-7203"],
  ...["form-8995", "form-8995-a", "form-8995-a-schedule-a", "form-8995-a-schedule-c"],
  "form-8995-a-schedule-d",
];

function changedScenario(one: KnownDifference, scenarios: readonly Scenario[]): Scenario {
  const base = scenarios.find(({ name }) => name === one.scenario);
  if (!base) throw new Error(`no scenario ${one.scenario}`);
  const rows = structuredClone(base.facts) as Array<{ key: string; value: Values }>;
  const facts = new Map(rows.map(({ key: name, value }) => [name, value]));
  const all = new Map(
    scenarios.flatMap((scenario) => scenario.facts.map((fact) => [fact.key, fact.value as Values])),
  );
  one.change(facts, all);
  const kept = rows.filter(({ key: name }) => facts.has(name));
  const known = new Set(rows.map((row) => row.key));
  const added = [...facts]
    .filter(([name]) => !known.has(name))
    .map(([name, value]) => ({ ...rows[0], category: "k1", key: name, value }));
  return { ...base, facts: [...kept, ...added] } as unknown as Scenario;
}

async function reportKnownDifferences(scenarios: readonly Scenario[]): Promise<void> {
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  for (const one of KNOWN_DIFFERENCES) {
    const scenario = changedScenario(one, scenarios);
    const ids = new Set([
      ...scenario.forms.map(({ formId }) => formId),
      ...FORMS_OF_A_CHANGED_RETURN,
    ]);
    const result = (await evaluateScenarioForms(scenario, [...ids])) as Evaluated;
    const input = readFacts(scenario, result);
    const form = files(result, "form-8995") ? "form-8995" : "form-8995-a";
    const engine = key(result, form, form === "form-8995" ? "0.line.15" : "1.line.37");
    const lawful = lawfulSnapshot(input, form === "form-8995");
    record(`the module on its own answer: ${one.what}`, checkReturn(input, lawful));
    console.log(`  - ${one.what}: engine $${engine}, module $${lawful.deduction}. ${one.why}.`);
    if (engine === lawful.deduction) {
      tracker.recordFail(`known difference no longer differs, remove it: ${one.what}`);
    }
  }
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(
    (scenario) => scenario.taxYear === TAX_YEAR && !scenario.skip,
  );
  for (const scenario of scenarios) {
    checkScenario(scenario, (await evaluateScenarioForms(scenario)) as Evaluated);
  }
  const actualLeftOut = new Set(leftOutNames);
  const unexpected = leftOutNames.filter((name) => !EXPECTED_LEFT_OUT.has(name));
  const resolved = [...EXPECTED_LEFT_OUT].filter((name) => !actualLeftOut.has(name));
  if (unexpected.length > 0) {
    tracker.recordFail(`Unexpected left-out scenario(s): ${unexpected.join(", ")}`);
  }
  if (resolved.length > 0) {
    tracker.recordFail(
      `Expected left-out scenario(s) now checked (update EXPECTED_LEFT_OUT): ${resolved.join(", ")}`,
    );
  }
  const totalChecked = counts.form8995 + counts.form8995A + counts.none;
  if (totalChecked < MIN_CHECKED_RETURNS || passing.length < 130) {
    tracker.recordFail(
      `Checked only ${totalChecked} total returns (${passing.length} filing 8995/8995-A; floors are ${MIN_CHECKED_RETURNS} / 130)`,
    );
  }
  report();
  negativeTests();
  await reportKnownDifferences(scenarios);
  tracker.finish("IRC 199A");
}

await main();
