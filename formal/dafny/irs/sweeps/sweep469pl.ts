/*
 * IRC § 469, passive activity losses: checks each 2025 scenario that has a rental, a royalty, a farm
 * rental, a passive business or a passive partnership, with IRC_469_PassiveLoss compiled to JavaScript.
 *
 *   npx tsx formal/dafny/irs/sweeps/sweep469pl.ts
 *
 * Facts that come from scenario.facts and scenario.decisions:
 *   filingStatus, livedApartAllYear, realEstateProfessional; in each activity: kind, customerUse,
 *   significantServices, otherRentalException, homeUnder280A (from the days), materiallyParticipated,
 *   activelyParticipated, activelyParticipatedThen, limitedPartner, incomeRule, disposition,
 *   onScheduleELine28, and the first item: rents, royalties, stated expenses, Schedule K-1 boxes 1 to 3,
 *   the gain on a sold partnership, and the carried loss.
 *
 * homeUnder280A comes from the engine's own test of those days (rentals/dwellingUse.ts), which
 * IRC_280A_HomeOfficeRental checks. No scenario of this sweep has such a home.
 *
 * Facts that come from a line of the engine, because the amount belongs to another section:
 *   deductions, the depreciation part  Schedule E line 18, when Form 4562 figures it (IRC_179_168)
 *   an item for each part of Form 4797 the net gain or loss of the rental's sales (IRC_1231_1245_1250)
 *   a Schedule C business              lines 7, 28 and 30 (IRC_061_103)
 *   retirementDeduction, studentLoanInterest  Schedule 1 lines 20 and 21 (IRC_062)
 *   educatorExpensesLost  how much Form 8815 lowers Schedule 1 line 11, by the clauses of IRC_062_Adjustments
 *   taxableSocialSecurity (IRC_086), halfSelfEmploymentTax (IRC_1401)
 *
 * Nothing checks these amounts. They can be wrong here and in the engine alike:
 *   adjustedGrossIncome                Form 1040 line 11b. No module figures the total
 *   a farm rental's income and expenses  Form 4835 lines 7 and 31. No module has the form
 *   excludedBondInterest (Form 8815 line 14), excludedAdoptionBenefits (Form 8839 line 30) and the
 *   § 501(c)(18) part of retirementDeduction (Schedule 1 line 24f). All 0 where the allowance is taken
 *
 * Constant: section250Deduction is 0. The engine has that deduction only inside the § 962 tax, so adjusted
 * gross income never holds it.
 *
 * "Disposed of entirely" is taken as a fully taxable sale to an unrelated person. The engine's fact means
 * that for a partnership. For a rental the fact says only that the interest is gone: a gift, an exchange, an
 * installment sale or a sale to a related person looks the same, here and in the engine.
 *
 * The snapshot is Form 8582 lines 1d, 3, 6, 8, 9, 10 and 11, Parts VI, VII and IX, and Schedule E lines 21,
 * 22, 26, 28 and 40, or Schedule 1 line 3 for a business. Part IX prints one activity on each copy. The
 * engine's own allocation gives the activities of a later copy. Form 4797 lines 2 and 10 must print each
 * loss of a rental less its unallowed part.
 *
 * Nothing here checks:
 *   - whether the return needs Form 8582 when no loss is disallowed (Form 8582 instructions, Who Must File)
 *   - Form 8582 lines 1a to 2c each alone (lines 1d, 3 and 10 check their sums), lines 4, 5 and 7, Parts IV
 *     and V row by row, and the ratio columns
 *   - Schedule E lines 23a to 25, and how a Schedule K-1 loss is reduced under §§ 704(d) and 465: a
 *     partnership's boxes count as printed, so a return where those sections bind would fail here
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import type { K1HoldingFactValue, RentalFactValue } from "../../../../engine/src/facts/index.js";
import type { PartnerK1FactValue } from "../../../../engine/src/facts/kinds/scheduleK1.js";
import allocationMod from "../../../../engine/src/federal/8582/allocation.js";
import dwellingUseMod from "../../../../engine/src/federal/rentals/dwellingUse.js";
import type { resolveFilingInfo } from "../../../../engine/src/filingInfo.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";
import {
  adjustmentDatatypes,
  readFacts as readAdjustmentFacts,
  readerOf,
  refiguredDistributions,
} from "./adjustmentFacts.js";

const { allocateAllLosses, lossAllocation } =
  allocationMod as typeof import("../../../../engine/src/federal/8582/allocation.js");
const { dwellingUseOf } =
  dwellingUseMod as typeof import("../../../../engine/src/federal/rentals/dwellingUse.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const TAX_YEAR = 2025;
const FORM = "form-8582";

// The compiled module

const here = dirname(fileURLToPath(import.meta.url));
const { M, Adjustments, TaxCore, _dafny, BigNumber } = vm.runInNewContext(
  `${readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8")}
  ;({ M: IRC__469__PassiveLoss, Adjustments: IRC__062__Adjustments, TaxCore, _dafny, BigNumber })`,
  {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  },
);

function int(value: number) {
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole number`);
  return new BigNumber(value);
}
const seq = (items: unknown[]) => _dafny.Seq.of(...items);
const { factsOf: adjustmentFactsOf } = adjustmentDatatypes({
  M: Adjustments,
  T: TaxCore,
  BigNumber,
});

// Plain values, then the module's datatypes

interface Item {
  income: number;
  deductions: number;
  carried: number;
}

type Disposition =
  "Kept" | "SoldInFull" | "SoldToRelatedPerson" | { gainThisYear: number; gainLeft: number };

interface Activity {
  /* The fact key, and the name that Form 8582 prints. */
  key: string;
  name: string;
  kind: "TradeOrBusiness" | "UseOfRealEstate" | "UseOfPersonalProperty" | "PortfolioInvestment";
  averageDays?: number;
  services: boolean;
  exception: boolean;
  home: boolean;
  material: boolean;
  active: boolean;
  activeThen: boolean;
  limitedPartner: boolean;
  incomeRule: "StaysPassive" | "NetIncomeIsNonpassive" | "SignificantParticipation";
  disposition: Disposition;
  partnership: boolean;
  items: Item[];
}

interface PassiveFacts {
  status: string;
  livedApart: boolean;
  professional: boolean;
  activities: Activity[];
  agi: number;
  socialSecurity: number;
  bondInterest: number;
  educatorLost: number;
  /* Line 4b with each contribution as basis, less line 4b. */
  iraRefigured: number;
  adoption: number;
  retirement: number;
  studentLoan: number;
  halfSeTax: number;
}

interface Result {
  allowance: number;
  unallowed: number;
  byItem: number[];
  netOnSchedule: number;
  columnG: number;
}

interface Lines {
  line1d: number;
  line3: number;
  partII?: { line6: number; line8: number; line9: number };
  line10: number;
  line11: number;
  /* 100,000 for ratios of five places. Undefined when the shares come from the exact fractions. */
  ratioParts?: number;
}

interface Snapshot {
  /* Undefined when the return has no Form 8582. */
  form8582?: Lines;
  results: Result[];
}

const STATUS: Record<string, string> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

const dispositionOf = (value: Disposition) =>
  typeof value === "string"
    ? M.Disposition[`create_${value}`]()
    : M.Disposition.create_SoldOnInstallments(int(value.gainThisYear), int(value.gainLeft));

/* The tests are "7 days or less" and "30 days or less", so an average between two days rounds up. */
const customerUseOf = (days: number | undefined) =>
  days === undefined
    ? M.CustomerUse.create_LongTerm()
    : M.CustomerUse.create_AverageDays(int(Math.ceil(days)));

const activityOf = (one: Activity) =>
  M.Activity.create_Activity(
    M.ActivityKind[`create_${one.kind}`](),
    customerUseOf(one.averageDays),
    one.services,
    one.exception,
    one.home,
    one.material,
    one.active,
    one.activeThen,
    one.limitedPartner,
    M.IncomeRule[`create_${one.incomeRule}`](),
    dispositionOf(one.disposition),
    one.partnership,
    seq(
      one.items.map((item) =>
        M.Item.create_Item(int(item.income), int(item.deductions), int(item.carried)),
      ),
    ),
  );

const factsOf = (facts: PassiveFacts) =>
  M.Facts.create_Facts(
    TaxCore.FilingStatus[`create_${STATUS[facts.status]}`](),
    facts.livedApart,
    facts.professional,
    seq(facts.activities.map(activityOf)),
    int(facts.agi),
    int(facts.socialSecurity),
    int(facts.bondInterest),
    int(facts.educatorLost),
    int(facts.adoption),
    int(facts.iraRefigured),
    int(facts.retirement),
    int(facts.studentLoan),
    int(0),
    int(facts.halfSeTax),
  );

function formOf(lines: Lines | undefined) {
  if (lines === undefined) return M.Form8582.create_NotFiled();
  const { line1d, line3, partII, line10, line11, ratioParts } = lines;
  const second = partII
    ? M.PartII.create_Completed(int(partII.line6), int(partII.line8), int(partII.line9))
    : M.PartII.create_Skipped();
  const ratios =
    ratioParts === undefined ? M.Ratios.create_Exact() : M.Ratios.create_RoundedTo(int(ratioParts));
  return M.Form8582.create_Filed(int(line1d), int(line3), second, int(line10), int(line11), ratios);
}

const snapshotOf = (snapshot: Snapshot) =>
  M.ReturnSnapshot.create_ReturnSnapshot(
    formOf(snapshot.form8582),
    seq(
      snapshot.results.map((result) =>
        M.Result.create_Result(
          int(result.allowance),
          int(result.unallowed),
          seq(result.byItem.map(int)),
          int(result.netOnSchedule),
          int(result.columnG),
        ),
      ),
    ),
  );

interface Violation {
  clause: string;
  law: number;
  engine: number;
  text: string;
}

function check(facts: PassiveFacts, snapshot: Snapshot): Violation[] {
  const found = M.__default.Check__IRC__469(factsOf(facts), snapshotOf(snapshot));
  return Array.from({ length: found.length }, (_, index) => {
    const one = found[index];
    const clause = one.dtor_clause.toVerbatimString(false);
    const reason = one.dtor_reason.toVerbatimString(false);
    const law = one.dtor_expected.toNumber();
    const engine = one.dtor_actual.toNumber();
    return { clause, law, engine, text: `${clause} ${reason}: expected ${law}, actual ${engine}` };
  });
}

// The engine's return

type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & {
  filingInfo: ReturnType<typeof resolveFilingInfo>;
};

/* The forms this sweep reads, also when the scenario does not list them. */
const FORMS = [
  FORM,
  "schedule-e",
  "form-4797",
  "schedule-1",
  "form-1040",
  "schedule-b",
  "form-8815",
  "form-8606",
  "form-5329",
];

async function evaluate(scenario: Scenario): Promise<Evaluated> {
  const business = scenario.facts.some(({ key }) => /^business\.[^.]+$/.test(key));
  const farm = scenario.facts.some(({ key }) => /^farm_rental\.[^.]+$/.test(key));
  const more = [...(business ? ["schedule-c", "schedule-se"] : []), ...(farm ? ["form-4835"] : [])];
  const listed = scenario.forms.map(({ formId }) => formId);
  const formIds = [...new Set([...listed, ...FORMS, ...more])];
  return (await evaluateScenarioForms(scenario, formIds)) as Evaluated;
}

/* The engine reports a gap or cannot be read: the return is printed, not checked. */
class LeftOut extends Error {}

function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile !== undefined && mustFile.ok && mustFile.value === true;
}

/* A field of a form that files; undefined when it is blank. */
function field(result: Evaluated, fieldId: string): unknown {
  assertCatalogFieldId(fieldId);
  const formId = fieldId.split(".")[0];
  if (!files(result, formId)) return undefined;
  const one = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
  if (one && !one.ok && "unsupported" in one && one.unsupported) {
    throw new LeftOut(`the engine reports a gap: ${one.reason}`);
  }
  return one?.ok ? one.value : undefined;
}

function line(result: Evaluated, fieldId: string): number {
  const value = field(result, fieldId);
  return typeof value === "number" ? value : 0;
}

function keyLine(result: Evaluated, fieldId: string): number {
  const value = field(result, fieldId);
  if (typeof value !== "number") throw new Error(`${fieldId} is blank`);
  return value;
}

// The facts of one scenario

const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;

/* The engine rounds each amount that a schedule prints: half a dollar goes up. */
const whole = (amount: number | undefined) => Math.floor((amount ?? 0) + 0.5);
const total = (amounts: number[]) => amounts.reduce((sum, each) => sum + each, 0);
const itemOf = (net: number, carried = 0): Item => ({
  income: Math.max(0, net),
  deductions: Math.max(0, -net),
  carried,
});

type Column = "a" | "b" | "c";
type Property = NonNullable<Evaluated["filingInfo"]["rentalProperties"]>[number];
const onFirstCopy = (property: Property) => (property.copyIndex ?? 0) === 0;

/* Schedule E lines 5 to 19 from the stated expenses, with line 18 of the engine when Form 4562 figures it. */
function expensesOf(result: Evaluated, property: Property): number {
  const value = property.value as RentalFactValue;
  const amounts = Object.values(value.expenses ?? {}).filter((each) => typeof each === "number");
  const stated = total(amounts.map((amount) => whole(amount)));
  if (value.depreciation === undefined) return stated;
  if (!onFirstCopy(property))
    throw new LeftOut("Form 4562 depreciation on a later Schedule E copy");
  const line18 = line(result, `schedule-e.0.line.18_depreciation_or_depletion_${property.column}`);
  return stated - whole(value.expenses?.depreciationOrDepletion) + line18;
}

function rentalActivity(result: Evaluated, property: Property): Activity {
  const value = property.value as RentalFactValue;
  const sales = result.filingInfo.form4797Activities;
  const sold = sales?.amounts.find(({ key }) => key === property.factKey)?.total ?? 0;
  const partI = sales?.section1231?.find(({ key }) => key === property.factKey)?.amount ?? 0;
  const royalty = value.propertyType === "royalties";
  const portfolio = royalty && value.royaltyActivity === "portfolio";
  return {
    key: property.factKey,
    name: value.address
      ? `${value.address.street}, ${value.address.city}, ${value.address.state} ${value.address.zip}`
      : `${royalty ? "Royalties" : "Rental"}, Schedule E property ${property.column.toUpperCase()}`,
    kind: portfolio ? "PortfolioInvestment" : royalty ? "TradeOrBusiness" : "UseOfRealEstate",
    averageDays: value.averageCustomerUseDays,
    services: value.significantPersonalServices === true,
    exception: value.rentalActivityException !== undefined,
    home: dwellingUseOf(value) === "home",
    material: royalty
      ? value.royaltyActivity === "nonpassive"
      : value.materiallyParticipated === true,
    active: value.activeParticipation === true,
    activeThen: value.activeParticipationWhenLossArose === true,
    limitedPartner: false,
    incomeRule: value.propertyType === "self_rental" ? "NetIncomeIsNonpassive" : "StaysPassive",
    disposition: value.disposedOfEntirely === true ? "SoldInFull" : "Kept",
    partnership: false,
    items: [
      {
        income: whole(value.rentsReceived) + whole(value.royaltiesReceived),
        deductions: expensesOf(result, property),
        carried: whole(value.priorYearUnallowedLoss),
      },
      ...[partI, sold - partI].filter((net) => net !== 0).map((net) => itemOf(net)),
    ],
  };
}

const PARTNERSHIP = /^k1\.(partnership|foreign_partnership)\.(.+)$/;
const NONPASSIVE_SOURCES = [
  "rental_to_nonpassive_activity",
  "nondepreciable_rental",
  "development_rental",
];

/* A partnership with a business it does not run, a rental, or a carried passive loss. */
function partnershipActivity(scenario: Scenario, key: string): Activity | undefined {
  const k1 = factValue(scenario, key) as PartnerK1FactValue;
  const holding = (factValue(scenario, `k1.holding.${PARTNERSHIP.exec(key)?.[2]}`) ??
    {}) as K1HoldingFactValue;
  const box = (name: string) =>
    whole(total(k1.boxes.filter((one) => one.box === name).map((one) => one.amount ?? 0)));
  const carried = whole(holding.carriedLosses?.passive);
  const rents = box("2") + box("3");
  const business = holding.materiallyParticipated === true ? 0 : box("1");
  if (rents === 0 && business === 0 && carried === 0) return undefined;
  if (rents !== 0 && business !== 0)
    throw new LeftOut(`${key}: a business and a rental in one K-1`);
  const source = holding.netIncomeSource;
  const gain = holding.disposedOfEntirely ? whole(holding.gainOnDisposition) : 0;
  return {
    key,
    name: k1.entityName,
    kind:
      box("2") !== 0
        ? "UseOfRealEstate"
        : rents !== 0
          ? "UseOfPersonalProperty"
          : "TradeOrBusiness",
    services: false,
    exception: false,
    home: false,
    material: holding.materiallyParticipated === true,
    active: holding.activelyParticipated === true,
    activeThen: false,
    limitedPartner: k1.form === "1065" && k1.partnerType === "limited",
    incomeRule: NONPASSIVE_SOURCES.includes(source ?? "none")
      ? "NetIncomeIsNonpassive"
      : source === "significant_participation"
        ? "SignificantParticipation"
        : "StaysPassive",
    disposition: holding.disposedOfEntirely === true ? "SoldInFull" : "Kept",
    partnership: true,
    items: [itemOf(rents + business, carried), ...(gain === 0 ? [] : [itemOf(gain)])],
  };
}

const NET_FARM_RENT = "schedule-e.1.line.40_net_farm_rental_income";

/* One farm, so that Schedule E line 40 is its net. */
function farmActivities(scenario: Scenario, result: Evaluated): Activity[] {
  const farms = scenario.facts.filter(({ key }) => /^farm_rental\.[^.]+$/.test(key));
  if (farms.length > 1) throw new LeftOut("more than one farm rental on Schedule E line 40");
  return farms.map(({ key, value }) => {
    const farm = value as Record<string, unknown>;
    return {
      ...BUSINESS,
      key,
      name: String(farm.farmName),
      kind: "UseOfRealEstate" as const,
      material: farm.materiallyParticipated === true,
      active: farm.activelyParticipated === true,
      items: [
        {
          income: keyLine(result, "form-4835.0.line.7_gross_farm_rental_income"),
          deductions: keyLine(result, "form-4835.0.line.31_total_expenses"),
          carried: whole(Number(farm.priorYearUnallowedLoss ?? 0)),
        },
      ],
    };
  });
}

const BUSINESS: Activity = {
  key: "",
  name: "",
  kind: "TradeOrBusiness",
  services: false,
  exception: false,
  home: false,
  material: false,
  active: false,
  activeThen: false,
  limitedPartner: false,
  incomeRule: "StaysPassive",
  disposition: "Kept",
  partnership: false,
  items: [],
};

/* A Schedule C business with line G "No", the one Schedule C of the return. */
function passiveBusinesses(scenario: Scenario, result: Evaluated): Activity[] {
  const businesses = scenario.facts.filter(({ key }) => /^business\.[^.]+$/.test(key));
  const passive = businesses.filter(
    ({ value }) => (value as { materiallyParticipated?: boolean }).materiallyParticipated === false,
  );
  if (passive.length > 0 && businesses.length > 1) {
    throw new LeftOut("a passive business next to another Schedule C");
  }
  return passive.map(({ key }) => ({
    ...BUSINESS,
    key,
    name: key,
    items: [
      {
        income: keyLine(result, "schedule-c.0.line.7"),
        deductions: line(result, "schedule-c.0.line.28") + line(result, "schedule-c.0.line.30"),
        carried: 0,
      },
    ],
  }));
}

function activitiesOf(scenario: Scenario, result: Evaluated): Activity[] {
  const partnerships = scenario.facts
    .filter(({ key }) => PARTNERSHIP.test(key))
    .flatMap(({ key }) => partnershipActivity(scenario, key) ?? []);
  return [
    ...(result.filingInfo.rentalProperties ?? []).map((each) => rentalActivity(result, each)),
    ...farmActivities(scenario, result),
    ...partnerships,
    ...passiveBusinesses(scenario, result),
  ];
}

/* § 62(d)(2), by the clauses of IRC_062_Adjustments: line 11 without the bond interest, less line 11 with it. */
function educatorExpensesLost(scenario: Scenario, result: Evaluated): number {
  const facts = adjustmentFactsOf(readAdjustmentFacts(scenario, result, readerOf(result)));
  const { Line11, WholeDollars, Clause__62__d__2__EducatorDeduction } = Adjustments.__default;
  const whole = WholeDollars(Clause__62__d__2__EducatorDeduction(facts, int(0)));
  return whole.minus(Line11(facts)).toNumber();
}

function readFacts(scenario: Scenario, result: Evaluated, activities: Activity[]): PassiveFacts {
  const status = scenario.decisions.find(
    ({ decisionKey }) => decisionKey === "decisions.scope.filing_status",
  )?.decision;
  if (typeof status !== "string" || STATUS[status] === undefined) {
    throw new Error("the scenario states no filing status");
  }
  const has = (formId: string) => result.forms.has(formId);
  return {
    status,
    livedApart: factValue(scenario, "filing_status.lived_apart_from_spouse_all_year") === true,
    professional: factValue(scenario, "rental.real_estate_professional") === true,
    activities,
    agi: keyLine(result, "form-1040.line.11b"),
    socialSecurity: line(result, "form-1040.line.6b"),
    bondInterest: has("form-8815")
      ? line(result, "form-8815.0.line.14_excludable_bond_interest")
      : 0,
    educatorLost: educatorExpensesLost(scenario, result),
    adoption: has("form-8839") ? line(result, "form-8839.1.line.30_total_excluded_benefits") : 0,
    iraRefigured:
      (refiguredDistributions(scenario.facts)?.inIncome ?? line(result, "form-1040.line.4b")) -
      line(result, "form-1040.line.4b"),
    retirement: line(result, "schedule-1.1.line.20") + line(result, "schedule-1.1.line.24f"),
    studentLoan: line(result, "schedule-1.1.line.21"),
    halfSeTax: line(result, "schedule-1.1.line.15"),
  };
}

// The snapshot

const FORM_LINES = {
  line1d: "form-8582.0.line.1d_rental_combined",
  line3: "form-8582.0.line.3_combined",
  line4: "form-8582.0.line.4_smaller_loss_1d_or_3",
  line6: "form-8582.0.line.6_modified_agi",
  line8: "form-8582.0.line.8_half_of_line7",
  line9: "form-8582.0.line.9_special_allowance",
  line10: "form-8582.0.line.10_income_lines_1a_2a",
  line11: "form-8582.0.line.11_total_losses_allowed",
};

/* How the form rounds its ratios, from the first one it prints ("0.85119" has five places). */
function ratioPartsOf(result: Evaluated): number | undefined {
  const printed = ["part6", "part7"]
    .map((part) => field(result, `form-8582.1.${part}.row_1_col_b_ratio`))
    .find((ratio) => typeof ratio === "string");
  return typeof printed === "string" ? 10 ** (printed.split(".")[1]?.length ?? 0) : undefined;
}

function linesOf(result: Evaluated): Lines | undefined {
  if (!files(result, FORM)) return undefined;
  const partII =
    field(result, FORM_LINES.line4) === undefined
      ? undefined
      : {
          line6: keyLine(result, FORM_LINES.line6),
          // With line 6 at or above line 5, the form skips line 8 and enters 0 on line 9.
          line8: line(result, FORM_LINES.line8),
          line9: keyLine(result, FORM_LINES.line9),
        };
  return {
    line1d: line(result, FORM_LINES.line1d),
    line3: keyLine(result, FORM_LINES.line3),
    partII,
    line10: line(result, FORM_LINES.line10),
    line11: line(result, FORM_LINES.line11),
    ratioParts: ratioPartsOf(result),
  };
}

const ROWS = [1, 2, 3, 4, 5];

/* The amount in one column of Part VI or VII, on the row that prints the activity's name. */
function rowAmount(result: Evaluated, part: string, column: string, name: string): number {
  const rows = ROWS.filter((row) => field(result, `form-8582.1.${part}.row_${row}_name`) === name);
  return total(rows.map((row) => line(result, `form-8582.1.${part}.row_${row}_${column}`)));
}

const LINE_28_ROWS = ["a", "b", "c", "d"];

/* The amounts of an entity on Schedule E line 28, over its rows. */
function line28(result: Evaluated, name: string, column: string): number {
  const rows = LINE_28_ROWS.filter((row) =>
    String(field(result, `schedule-e.1.line.28_row_${row}_col_a_name`) ?? "").includes(name),
  );
  return total(rows.map((row) => line(result, `schedule-e.1.line.28_row_${row}_${column}`)));
}

/* What Schedule E Part I shows for a property on its own lines, or undefined when only line 26 shows it. */
function ownLines(result: Evaluated, property: Property, activity: Activity): number | undefined {
  if (!onFirstCopy(property)) return undefined;
  const column = property.column as Column;
  const line21 = keyLine(result, `schedule-e.0.line.21_income_or_loss_${column}`);
  const royalty = property.value.propertyType === "royalties";
  // A royalty has no line 22: its loss is only in the total of line 25.
  if (royalty && (line21 < 0 || activity.items[0].carried > 0)) return undefined;
  const line22 = royalty ? 0 : line(result, `schedule-e.0.line.22_deductible_loss_${column}`);
  return Math.max(0, line21) - line22;
}

function netsOnSchedule(result: Evaluated, activities: Activity[]): number[] {
  const properties = result.filingInfo.rentalProperties ?? [];
  const own = properties.map((property, index) => ownLines(result, property, activities[index]));
  const hidden = own.filter((net) => net === undefined).length;
  if (hidden > 1) throw new LeftOut("two properties that only Schedule E line 26 shows");
  const rest =
    line(result, "schedule-e.0.line.26_total_income_or_loss") - total(own.map((net) => net ?? 0));
  return activities.map((activity, index) => {
    if (index < own.length) return own[index] ?? rest;
    if (activity.partnership) {
      const column = (name: string) => line28(result, activity.name, name);
      return (
        column("col_h_passive_income") +
        column("col_k_nonpassive_income") -
        column("col_g_passive_loss_allowed") -
        column("col_i_nonpassive_loss_allowed")
      );
    }
    return activity.key.startsWith("farm_rental.")
      ? keyLine(result, NET_FARM_RENT)
      : keyLine(result, "schedule-1.0.line.3");
  });
}

const FORM_4797_PARTS = ["form4797_part_i", "form4797_part_ii"];

/* The unallowed loss of each item: Part IX column (d), or the whole amount on the one form with a loss. */
function byItem(result: Evaluated, activity: Activity, unallowed: number): number[] {
  if (activity.items.length === 1 || unallowed === 0) {
    return activity.items.map((_, index) => (index === 0 ? unallowed : 0));
  }
  const read = (fieldId: string) =>
    result.forms.get(fieldId.split(".")[0])?.fields.find((one) => one.fieldId === fieldId)?.result;
  const value = (fieldId: string) => {
    const one = read(fieldId);
    return one?.ok ? one.value : undefined;
  };
  const allocation = lossAllocation(value, result.filingInfo as never);
  const blocks = allocation?.part9?.find(({ factKey }) => factKey === activity.key)?.blocks;
  const lossForm = allocation?.part8.find(({ factKey }) => factKey === activity.key)?.lossForm;
  const sales = result.filingInfo.form4797Activities;
  const partI = sales?.section1231?.find(({ key }) => key === activity.key)?.amount ?? 0;
  // The items after the first are the parts of Form 4797 with an amount, in order.
  const forms = ["schedule", ...FORM_4797_PARTS.filter((_, index) => index === 1 || partI !== 0)];
  return activity.items.map((_, index) => {
    const form = forms[index];
    if (blocks) return blocks.find((block) => block.form === form)?.unallowed ?? 0;
    return (lossForm ?? "schedule") === form ? unallowed : 0;
  });
}

function readSnapshot(result: Evaluated, activities: Activity[]): Snapshot {
  const form8582 = linesOf(result);
  const nets = netsOnSchedule(result, activities);
  return {
    form8582,
    results: activities.map((activity, index) => {
      const unallowed = form8582
        ? rowAmount(result, "part7", "col_c_unallowed_loss", activity.name)
        : 0;
      return {
        allowance: form8582
          ? rowAmount(result, "part6", "col_c_special_allowance", activity.name)
          : 0,
        unallowed,
        byItem: byItem(result, activity, unallowed),
        netOnSchedule: nets[index],
        columnG: activity.partnership
          ? line28(result, activity.name, "col_g_passive_loss_allowed")
          : 0,
      };
    }),
  };
}

const LINE_OF_PART: Record<string, string> = { form4797_part_i: "2", form4797_part_ii: "10" };

/*
 * Form 4797 lines 2 and 10 print each loss of a passive rental less its unallowed part. Each entry is a
 * rental and a part: what its rows show, and what they must show.
 */
interface Form4797Line {
  name: string;
  shown: number;
  allowed: number;
}

function form4797Lines(
  scenario: Scenario,
  result: Evaluated,
  activities: Activity[],
  snapshot: Snapshot,
): Form4797Line[] {
  const section1231 = result.filingInfo.form4797Activities?.section1231 ?? [];
  return activities.flatMap((activity, index) => {
    const names = scenario.facts
      .map(({ value }) => value as { rentalId?: string; description?: string } | null)
      .filter((sale) => sale?.rentalId && activity.key === `rental.property.${sale.rentalId}`)
      .map((sale) => sale?.description ?? "");
    const hasPartI = section1231.some(({ key, amount }) => key === activity.key && amount !== 0);
    const parts = FORM_4797_PARTS.slice(hasPartI ? 0 : 1);
    return activity.items.slice(1).flatMap((item, at) => {
      if (names.length === 0 || item.deductions === 0) return [];
      const start = `form-4797.0.line.${LINE_OF_PART[parts[at]]}_row`;
      const printed = ROWS.slice(0, 4).filter((row) =>
        names.some((name) => String(field(result, `${start}${row}_col_a`) ?? "").endsWith(name)),
      );
      const shown = total(printed.map((row) => line(result, `${start}${row}_col_g`)));
      const allowed = snapshot.results[index].byItem[at + 1] - item.deductions;
      return {
        name: `Form 4797 line ${LINE_OF_PART[parts[at]]} of ${activity.key}`,
        shown,
        allowed,
      };
    });
  });
}

interface Checked {
  /* The rentals' losses on Form 4797, and the totals that a difference within an activity moves. */
  form4797: Form4797Line[];
  scheduleE: number;
  form4797Net: number;
  name: string;
  facts: PassiveFacts;
  snapshot: Snapshot;
}

/* Undefined when the return has no activity that § 469 can touch. */
async function read(scenario: Scenario): Promise<Checked | undefined> {
  const result = await evaluate(scenario);
  const activities = activitiesOf(scenario, result);
  if (activities.length === 0) return undefined;
  const snapshot = readSnapshot(result, activities);
  return {
    name: scenario.name,
    facts: readFacts(scenario, result, activities),
    snapshot,
    form4797: form4797Lines(scenario, result, activities, snapshot),
    scheduleE: line(result, "schedule-e.0.line.26_total_income_or_loss"),
    form4797Net: line(result, "form-4797.0.line.18b_redetermined_ordinary_gain_loss"),
  };
}

// Which rules the scenarios reach

type Test = (checked: Checked) => boolean;
const lossOf = ({ snapshot }: Checked) => Math.max(0, -(snapshot.form8582?.line3 ?? 0));
const secondPart = ({ snapshot }: Checked) => snapshot.form8582?.partII;
const net = (one: Activity) =>
  total(one.items.map(({ income, deductions, carried }) => income - deductions - carried));
const some =
  (test: (activity: Activity, facts: PassiveFacts) => boolean): Test =>
  ({ facts }) =>
    facts.activities.some((activity) => test(activity, facts));
const isRental = (one: Activity) => one.kind === "UseOfRealEstate";

interface Reach {
  name: string;
  test: Test;
  taxpayer?: string;
}

/* The limits: how many returns each one binds. */
const LIMITS: Reach[] = [
  {
    name: "§ 469(a)(1), a disallowed loss",
    test: ({ snapshot }) => snapshot.results.some(({ unallowed }) => unallowed > 0),
  },
  {
    name: "§ 469(i)(1), the allowance stops at the loss of the rentals",
    test: (checked) => {
      const second = secondPart(checked);
      return second !== undefined && second.line9 < second.line8;
    },
  },
  {
    name: "§ 469(i)(2), the full $25,000",
    test: (checked) => secondPart(checked)?.line9 === 25_000,
    taxpayer: "has a rental loss above $25,000 and income up to $100,000",
  },
  {
    name: "§ 469(i)(3)(A), the reduced limit is the allowance",
    test: (checked) => {
      const second = secondPart(checked);
      return second !== undefined && second.line9 === second.line8 && second.line8 < 25_000;
    },
  },
  {
    name: "§ 469(i)(5)(A), $12,500 on a separate return",
    test: (checked) =>
      checked.facts.status === "married_filing_separately" && secondPart(checked) !== undefined,
    taxpayer: "files separately, lived apart all year, and has a rental loss",
  },
  {
    name: "§ 469(j)(4), a disallowed loss shared by two activities",
    test: ({ snapshot }) => snapshot.results.filter(({ unallowed }) => unallowed > 0).length > 1,
  },
  {
    name: "§ 469(j)(4), the allowance shared by two activities",
    test: ({ snapshot }) => snapshot.results.filter(({ allowance }) => allowance > 0).length > 1,
    taxpayer: "has losses from two rentals and takes the allowance",
  },
];

/* The other rules: how many returns have the case. */
const REACHED: Reach[] = [
  {
    name: "§ 469(i)(1), a loss that the allowance lets through",
    test: (checked) => (secondPart(checked)?.line9 ?? 0) > 0,
  },
  {
    name: "§ 469(i)(5)(B), no allowance for spouses who did not live apart",
    test: (checked) =>
      checked.facts.status === "married_filing_separately" &&
      !checked.facts.livedApart &&
      checked.facts.activities.some((one) => isRental(one) && one.active && net(one) < 0),
  },
  {
    name: "§ 469(i)(3)(E), an amount that modified adjusted gross income adds back or leaves out",
    test: (checked) => {
      const { socialSecurity, bondInterest, adoption, retirement, studentLoan } = checked.facts;
      return (
        secondPart(checked) !== undefined &&
        total([socialSecurity, bondInterest, adoption, retirement, studentLoan]) > 0
      );
    },
    taxpayer: "takes the allowance and has an IRA deduction or taxable social security",
  },
  {
    name: "§ 469(j)(4), an unallowed loss shared by two forms",
    test: ({ snapshot }) =>
      snapshot.results.some(({ byItem: parts }) => parts.filter((part) => part > 0).length > 1),
  },
  {
    name: "§ 469(b), a loss carried from an earlier year",
    test: some((one) => one.items[0].carried > 0),
  },
  {
    name: "§ 469(i)(1), a loss carried from a year without active participation",
    test: some((one) => isRental(one) && one.active && !one.activeThen && one.items[0].carried > 0),
  },
  {
    name: "§ 469(g)(1), a full disposition with a loss",
    test: some((one) => one.disposition !== "Kept" && net(one) < 0),
  },
  {
    name: "§ 469(g)(1), a full disposition with a gain",
    test: some((one) => one.disposition !== "Kept" && net(one) >= 0),
    taxpayer: "sells a rental with a gain above its losses of this and earlier years",
  },
  {
    name: "§ 469(c)(7), a rental of a real estate professional who materially participated",
    test: some((one, facts) => isRental(one) && facts.professional && one.material),
  },
  {
    name: "§ 469(f)(1), a carried loss of a former passive activity",
    test: some(
      (one, facts) =>
        one.items[0].carried > 0 && one.material && (!isRental(one) || facts.professional),
    ),
    taxpayer:
      "becomes a real estate professional with a loss carried from the rental (the engine waits)",
  },
  {
    name: "26 CFR § 1.469-2(f)(6), net income of a rental to the owner's own business",
    test: some(
      (one, facts) =>
        one.incomeRule === "NetIncomeIsNonpassive" &&
        net(one) > 0 &&
        !(facts.professional && one.material),
    ),
  },
  {
    name: "26 CFR § 1.469-2T(f)(2), significant participation",
    test: some((one) => one.incomeRule === "SignificantParticipation"),
    taxpayer:
      "works 100 to 500 hours in a partnership's business (cadsuane with two of them, run below)",
  },
  {
    name: "26 CFR § 1.469-1T(e)(3)(ii), a short stay or other use that is no rental activity",
    test: some((one) => one.averageDays !== undefined || one.exception),
    taxpayer: "rents a house to guests for a week or less",
  },
  {
    name: "§ 469(j)(10), a home that § 280A(c)(5) limits",
    test: some((one) => one.home),
    taxpayer: "rents a vacation home and uses it for more than 14 days",
  },
];

function reportReach(checked: Checked[]) {
  const report = (title: string, rules: Reach[]) => {
    console.log(title);
    for (const { name, test, taxpayer } of rules) {
      const names = checked.filter(test).map((one) => one.name);
      const found = names.length > 0 ? `${names.length} (${names.join(", ")})` : "0";
      console.log(
        `  - ${name}: ${found}${taxpayer ? `. It takes a taxpayer who ${taxpayer}` : ""}`,
      );
    }
  };
  report("Returns that each limit binds:", LIMITS);
  report("Returns that each other rule reaches:", REACHED);
}

// Worked examples of the regulations and the IRS

const RENTAL: Activity = { ...BUSINESS, kind: "UseOfRealEstate", active: true, activeThen: true };
const amounts = (income: number, deductions: number, carried = 0): Item => ({
  income,
  deductions,
  carried,
});
const NO_RESULT: Result = { allowance: 0, unallowed: 0, byItem: [0], netOnSchedule: 0, columnG: 0 };

const EMPTY: PassiveFacts = {
  status: "single",
  livedApart: false,
  professional: false,
  activities: [],
  agi: 0,
  socialSecurity: 0,
  bondInterest: 0,
  educatorLost: 0,
  iraRefigured: 0,
  adoption: 0,
  retirement: 0,
  studentLoan: 0,
  halfSeTax: 0,
};

/* Results from [allowance, unallowed, unallowed of each item], with the schedule's net that follows. */
function resultsOf(activities: Activity[], rows: Array<[number, number, number[]?]>): Result[] {
  return rows.map(([allowance, unallowed, parts], index) => {
    const own = activities[index].items[0];
    const split = parts ?? [unallowed];
    return {
      ...NO_RESULT,
      allowance,
      unallowed,
      byItem: split,
      netOnSchedule: own.income - own.deductions - own.carried + split[0],
    };
  });
}

interface Example {
  what: string;
  facts: Partial<PassiveFacts> & { activities: Activity[] };
  /* Line 10 is line 11 less line 9, and the shares are the exact fractions. */
  form8582?: Omit<Lines, "line10" | "ratioParts">;
  rows: Array<[number, number, number[]?]>;
  columnG?: number[];
  /* A clause that must reject the return: a wrong answer. */
  rejects?: string;
}

const business = (...items: Item[]): Activity => ({ ...BUSINESS, items });
const rental = (...items: Item[]): Activity => ({ ...RENTAL, items });
const only3 = (line3: number, line11: number, line1d = 0) => ({ line1d, line3, line11 });

const TEN_EACH = [
  rental(amounts(0, 10_000)),
  rental(amounts(0, 10_000)),
  business(amounts(10_000, 0)),
];
const ONE_ACTIVITY_TWO_DEDUCTIONS = [business(amounts(500, 600), amounts(0, 60))];

const EXAMPLES: Example[] = [
  {
    what: "26 CFR 1.469-1T(f)(2)(i)(D) Example 1, the $21,000 loss of three activities",
    facts: {
      activities: [
        business(amounts(7_000, 16_000)),
        business(amounts(4_000, 20_000)),
        business(amounts(12_000, 8_000)),
      ],
    },
    form8582: only3(-21_000, 4_000),
    rows: [
      [0, 7_560],
      [0, 13_440],
      [0, 0],
    ],
  },
  {
    what: "26 CFR 1.469-1T(f)(2)(i)(D) Example 2, two significant participation activities",
    facts: {
      activities: [
        { ...business(amounts(15_000, 5_000)), incomeRule: "SignificantParticipation" },
        { ...business(amounts(5_000, 10_000)), incomeRule: "SignificantParticipation" },
        business(amounts(10_000, 20_000)),
        business(amounts(10_000, 8_000)),
      ],
    },
    form8582: only3(-8_000, 7_000),
    rows: [
      [0, 0],
      [0, 0],
      [0, 8_000],
      [0, 0],
    ],
  },
  {
    what: "26 CFR 1.469-9(j)(2), the allowance for a real estate professional's carried loss",
    facts: {
      professional: true,
      activities: [
        { ...rental(amounts(0, 20_000, 100_000)), material: true },
        { ...rental(amounts(40_000, 0)), active: false },
      ],
      agi: 5_000,
    },
    form8582: {
      line1d: -100_000,
      line3: -60_000,
      partII: { line6: 50_000, line8: 25_000, line9: 25_000 },
      line11: 65_000,
    },
    rows: [
      [25_000, 35_000],
      [0, 0],
    ],
  },
  {
    what: "26 CFR 1.469-9(e)(4), income of a former passive activity against its carried loss",
    facts: {
      professional: true,
      activities: [{ ...rental(amounts(15_000, 5_000, 40_000)), material: true, active: false }],
    },
    form8582: only3(-30_000, 10_000),
    rows: [[0, 30_000]],
  },
  {
    what: "26 CFR 1.163(j)-3(c)(5)(v), $160 disallowed of two deductions of one activity",
    facts: { activities: ONE_ACTIVITY_TWO_DEDUCTIONS },
    form8582: only3(-160, 0),
    rows: [[0, 160, [145, 15]]],
  },
  {
    what: "the same $160 shared by the net loss on each form",
    facts: { activities: ONE_ACTIVITY_TWO_DEDUCTIONS },
    form8582: only3(-160, 0),
    rows: [[0, 160, [100, 60]]],
    rejects: "469(j)(4)/within the activity",
  },
  {
    what: "Form 8582 instructions, Activity I and Activity II with 28% rate losses",
    facts: {
      activities: [
        business(amounts(0, 0, 1_000), amounts(0, 3_000)),
        business(amounts(1_100, 0), amounts(0, 230)),
      ],
    },
    form8582: only3(-3_130, 1_100),
    rows: [
      [0, 3_130, [782, 2_348]],
      [0, 0, [0, 0]],
    ],
  },
  {
    what: "Pub. 925, wages of $70,000, a partnership's $15,000 and a rental loss of $26,000",
    facts: { activities: [rental(amounts(0, 26_000)), business(amounts(15_000, 0))], agi: 59_000 },
    form8582: {
      line1d: -26_000,
      line3: -11_000,
      partII: { line6: 70_000, line8: 25_000, line9: 11_000 },
      line11: 26_000,
    },
    rows: [
      [11_000, 0],
      [0, 0],
    ],
  },
  {
    what: "Pub. 925, salary of $120,000 and a rental loss of $31,000",
    facts: { activities: [rental(amounts(0, 31_000))], agi: 105_000 },
    form8582: {
      line1d: -31_000,
      line3: -31_000,
      partII: { line6: 120_000, line8: 15_000, line9: 15_000 },
      line11: 15_000,
    },
    rows: [[15_000, 16_000]],
  },
  {
    what: "modified adjusted gross income of $100,001: the limit is $25,000",
    facts: { activities: [rental(amounts(0, 30_000))], agi: 75_001 },
    form8582: {
      line1d: -30_000,
      line3: -30_000,
      partII: { line6: 100_001, line8: 25_000, line9: 25_000 },
      line11: 25_000,
    },
    rows: [[25_000, 5_000]],
  },
  {
    what: "a separate return, apart all year, income of $60,000: $12,500 less $5,000",
    facts: {
      status: "married_filing_separately",
      livedApart: true,
      activities: [rental(amounts(0, 20_000))],
      agi: 52_500,
    },
    form8582: {
      line1d: -20_000,
      line3: -20_000,
      partII: { line6: 60_000, line8: 7_500, line9: 7_500 },
      line11: 7_500,
    },
    rows: [[7_500, 12_500]],
  },
  {
    what: "two rentals with losses of $10,000 and $10,000 allowed: $5,000 each",
    facts: { activities: TEN_EACH, agi: 200_000 },
    form8582: {
      line1d: -20_000,
      line3: -10_000,
      partII: { line6: 200_000, line8: 0, line9: 0 },
      line11: 10_000,
    },
    rows: [
      [0, 5_000],
      [0, 5_000],
      [0, 0],
    ],
  },
  {
    what: "the same two rentals with $10,000 allowed for the first and nothing for the second",
    facts: { activities: TEN_EACH, agi: 200_000 },
    form8582: {
      line1d: -20_000,
      line3: -10_000,
      partII: { line6: 200_000, line8: 0, line9: 0 },
      line11: 10_000,
    },
    rows: [
      [0, 0],
      [0, 10_000],
      [0, 0],
    ],
    rejects: "469(j)(4)/Part VII",
  },
  {
    what: "Form 8582 instructions, Example 2: a partnership sold with an overall loss of $2,445. The $1,115 of earlier years is in column (g), as the Schedule E instructions say",
    facts: {
      activities: [
        {
          ...business(amounts(0, 3_330, 1_115), amounts(2_000, 0)),
          disposition: "SoldInFull",
          partnership: true,
        },
      ],
    },
    rows: [[0, 0, [0, 0]]],
    columnG: [1_115],
  },
  {
    what: "Form 8582 instructions, Example 1: a rental sold with an overall gain of $75",
    facts: {
      activities: [
        { ...rental(amounts(0, 2_800, 12_650), amounts(15_525, 0)), disposition: "SoldInFull" },
      ],
    },
    form8582: only3(75, 0, 75),
    rows: [[0, 0, [0, 0]]],
  },
  {
    what: "Pub. 925, an installment sale: 20% of a loss of $10,000 in the first year",
    facts: {
      activities: [
        {
          ...business(amounts(2_000, 0, 12_000)),
          disposition: { gainThisYear: 2_000, gainLeft: 10_000 },
        },
      ],
    },
    form8582: only3(-8_000, 2_000),
    rows: [[0, 8_000]],
  },
  {
    what: "Pub. 925, the installment sale's second year: 25% of the $8,000 that is left",
    facts: {
      activities: [
        {
          ...business(amounts(2_000, 0, 10_000)),
          disposition: { gainThisYear: 2_000, gainLeft: 8_000 },
        },
      ],
    },
    form8582: only3(-6_000, 2_000),
    rows: [[0, 6_000]],
  },
  {
    what: "section 469(g)(1)(B), a sale to a related person releases nothing",
    facts: {
      activities: [{ ...business(amounts(0, 0, 5_000)), disposition: "SoldToRelatedPerson" }],
    },
    form8582: only3(-5_000, 0),
    rows: [[0, 5_000]],
  },
  {
    what: "a related person buys a rental with a loss of $3,000 and $2,000 carried from an inactive year: the allowance still applies",
    facts: {
      activities: [
        {
          ...rental(amounts(0, 3_000, 2_000)),
          activeThen: false,
          disposition: "SoldToRelatedPerson",
        },
      ],
      agi: 47_000,
    },
    form8582: {
      line1d: -3_000,
      line3: -5_000,
      partII: { line6: 50_000, line8: 25_000, line9: 3_000 },
      line11: 3_000,
    },
    rows: [[3_000, 2_000]],
  },
  {
    what: "a sale to a related person with income of $5,000 and $8,000 carried",
    facts: {
      activities: [{ ...business(amounts(5_000, 0, 8_000)), disposition: "SoldToRelatedPerson" }],
    },
    form8582: only3(-3_000, 5_000),
    rows: [[0, 3_000]],
  },
  {
    what: "H.R. Rep. 99-841, II-141: a rental gain of $25,000 against a rental loss of $25,000 leaves no allowance for another passive loss",
    facts: {
      activities: [
        rental(amounts(0, 25_000)),
        rental(amounts(25_000, 0)),
        business(amounts(0, 5_000)),
      ],
      agi: 60_000,
    },
    form8582: only3(-5_000, 25_000),
    rows: [
      [0, 4_167],
      [0, 0],
      [0, 833],
    ],
  },
  {
    what: "a house rented to guests for 6 days on average, no material participation: no allowance",
    facts: { activities: [{ ...rental(amounts(0, 9_000)), averageDays: 6 }], agi: 60_000 },
    form8582: only3(-9_000, 0),
    rows: [[0, 9_000]],
  },
  {
    what: "section 469(j)(10): a vacation home with income of $5,000 and $3,000 carried. The $3,000 is carried on",
    facts: {
      activities: [{ ...rental(amounts(5_000, 0, 3_000)), home: true, active: false }],
      agi: 200_000,
    },
    form8582: only3(-3_000, 0),
    rows: [[0, 3_000]],
  },
  {
    what: "the same vacation home, with the $3,000 deducted from its own income",
    facts: {
      activities: [{ ...rental(amounts(5_000, 0, 3_000)), home: true, active: false }],
      agi: 200_000,
    },
    rows: [[0, 0]],
    rejects: "469(a)(1)/unallowed",
  },
  {
    what: "a vacation home that section 280A(c)(5) limits is not passive",
    facts: { activities: [{ ...rental(amounts(9_000, 9_000)), home: true }], agi: 60_000 },
    rows: [[0, 0]],
  },
];

const factsWith = (facts: Example["facts"]): PassiveFacts => ({ ...EMPTY, ...facts });
const texts = (violations: Violation[]) => violations.map(({ text }) => text).join("; ");

function workedExamples(tracker: SweepTracker) {
  for (const { what, facts, form8582, rows, columnG, rejects } of EXAMPLES) {
    const results = resultsOf(facts.activities, rows).map((result, index) => ({
      ...result,
      columnG: columnG?.[index] ?? 0,
    }));
    const lines = form8582 && {
      ...form8582,
      line10: form8582.line11 - (form8582.partII?.line9 ?? 0),
    };
    const found = check(factsWith(facts), { form8582: lines, results });
    if (rejects) {
      tracker.recordNeg(
        found.some(({ clause }) => clause === rejects),
        `${what}: wanted ${rejects}, got ${texts(found) || "no violation"}`,
      );
    } else if (found.length === 0) tracker.recordPass();
    else tracker.recordFail(`example, ${what}: ${texts(found)}`);
  }
}

// Scenarios with some facts changed: rules that no scenario reaches

interface Edit {
  what: string;
  base: string;
  change?: Record<string, (value: any) => unknown>;
  add?: Record<string, unknown>;
}

const EDITED_CATEGORIES: ReadonlyArray<[start: string, category: string]> = [
  ["business.", "self_employment"],
  ["account.", "investment_income"],
  ["education.", "education"],
  ["adjustments.", "other"],
  ["payer.", "retirement"],
  ["retirement.", "retirement"],
];
const EDITED_CATEGORY = (key: string) =>
  EDITED_CATEGORIES.find(([start]) => key.startsWith(start))?.[1] ?? "rental";

function editedScenario(scenarios: Scenario[], { base, change = {}, add = {} }: Edit): Scenario {
  const scenario = scenarios.find(({ name }) => name === base);
  if (scenario === undefined) throw new Error(`no scenario ${base}`);
  const facts = scenario.facts.map((fact) =>
    change[fact.key] ? { ...fact, value: change[fact.key](fact.value) } : fact,
  );
  const added = Object.entries(add).map(([key, value]) => ({
    ...scenario.facts[0],
    id: key,
    category: EDITED_CATEGORY(key),
    key,
    value,
  }));
  return { ...scenario, facts: [...facts, ...added] as Scenario["facts"] };
}

const CONSULTING = {
  owner: "taxpayer",
  activity: "Consulting",
  code: "541600",
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
  sellsGoods: false,
  paymentsRequire1099: false,
  qualifiedBusiness: false,
  specifiedService: false,
};

const ARRAM = "rental.property.cedar-lane-duplex";
const ORIOLE = "rental.property.oriole-house";
const DAVIS = "rental.property.davis-duplex";
const withRent =
  (rentsReceived: number, more: object = {}) =>
  (value: object) => ({
    ...value,
    rentsReceived,
    ...more,
  });

/* The engine and the module must agree on each. */
const EDITS: Edit[] = [
  {
    what: "two educators and $1,000 of excluded bond interest: income of $138,400, and an allowance of $5,800",
    base: "noal",
    add: {
      "account.sweep.interest": { payerName: "U.S. Treasury", box3: 1_000 },
      "education.savings_bond.sweep": {
        series: "I",
        format: "electronic",
        issueDate: "2015-06-01",
        faceValue: 4_000,
        proceeds: 5_000,
        ownerQualifies: true,
      },
      "education.savings_bond_expense.sweep": {
        studentName: "A student",
        institutionName: "A college",
        institutionAddress: "1 Main Street",
        qualifiedExpenses: 6_000,
      },
      "adjustments.educator_expenses.taxpayer": 300,
      "adjustments.educator_expenses.spouse": 300,
    },
  },
  {
    what: "an IRA paid out with basis, and a deducted contribution: line 4b as filed",
    base: "arram",
    add: {
      "payer.sweep.distributions.ira": {
        payerName: "A trust company",
        owner: "taxpayer",
        box1: 10_000,
        box2a: 10_000,
        box7: "7",
        box7IraSepSimple: true,
      },
      "retirement.traditional_ira.taxpayer": {
        contributions: 7_000,
        basisPriorYears: 4_000,
        yearEndValue: 20_000,
      },
    },
  },
  {
    what: "the reduced limit: a rental loss of $20,000 with modified adjusted gross income of $118,000",
    base: "arram",
    change: { [ARRAM]: withRent(10_000) },
  },
  {
    what: "a rental sold with an overall loss, next to a passive loss",
    base: "noal",
    change: { [ORIOLE]: withRent(18_000, { disposedOfEntirely: true }) },
  },
  {
    what: "two rentals that share the allowance and the disallowed loss",
    base: "noal",
    change: { [DAVIS]: withRent(2_000) },
  },
  {
    what: "a separate return of spouses who lived together: no allowance",
    base: "tcb-us-009",
    change: { "rental.property.2-add": withRent(0, { expenses: { insurance: 7_000 } }) },
  },
  {
    what: "a house rented for 5 days on average, with a loss",
    base: "arram",
    change: {
      [ARRAM]: withRent(24_000, { averageCustomerUseDays: 5, materiallyParticipated: false }),
    },
  },
];

/*
 * Where the engine and the module differ. An entry that no longer differs fails: remove it.
 *   - engine error: the law and the 2025 form agree, and the engine does something else.
 *   - 2025 form: the engine follows the form or its instructions, and the module follows the law.
 */
type Side = "engine error" | "2025 form";

interface KnownDifference extends Edit {
  side: Side;
  clause: string;
  why: string;
  /* The return by the law, which must pass: the AGI, the lines, and [allowance, unallowed] of each activity. */
  law?: {
    agi: number;
    form8582: Omit<Lines, "ratioParts">;
    rows: Array<[number, number]>;
    columnG?: number[];
  };
}

const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    side: "engine error",
    what: "a passive Schedule C profit of $10,000 next to passive rental losses",
    base: "noal",
    add: {
      "business.sweep": { ...CONSULTING, materiallyParticipated: false, grossReceipts: 10_000 },
    },
    clause: "469(d)(1)/line 3",
    why: "section 469(d)(1) counts the income of every passive activity. The engine leaves the business off Form 8582 and disallows $11,000. The law disallows $0. (The $646 below is not the law's amount: it starts from the engine's adjusted gross income, which is $11,000 too high.)",
    law: {
      agi: 135_293,
      form8582: {
        line1d: -7_000,
        line3: -2_000,
        partII: { line6: 137_293, line8: 6_354, line9: 2_000 },
        line10: 19_600,
        line11: 21_600,
      },
      rows: [
        [2_000, 0],
        [0, 0],
        [0, 0],
        [0, 0],
      ],
    },
  },
  {
    side: "engine error",
    what: "two partnerships with significant participation: income of $12,000 and a loss of $8,000",
    base: "cadsuane",
    change: {
      "k1.partnership.tar-valon-boatworks": (k1) => ({
        ...k1,
        boxes: [{ box: "1", amount: -8_000 }],
      }),
      "k1.partnership.caemlyn-apartments": (k1) => ({
        ...k1,
        boxes: [{ box: "1", amount: 12_000 }],
      }),
      "k1.holding.tar-valon-boatworks": (one) => ({
        ...one,
        netIncomeSource: "significant_participation",
      }),
      "k1.holding.caemlyn-apartments": (one) => ({
        ...one,
        netIncomeSource: "significant_participation",
      }),
    },
    clause: "469(d)(1)/line 3",
    why: "26 CFR 1.469-2T(f)(2)(i) makes only the $4,000 above the loss nonpassive, so the whole $8,000 is allowed. The engine sorts each Schedule K-1 alone, treats the whole $12,000 as nonpassive and disallows the $8,000.",
    law: {
      agi: 0,
      form8582: { line1d: 0, line3: 0, line10: 0, line11: 0 },
      rows: [
        [0, 0],
        [0, 0],
      ],
      columnG: [8_000, 0],
    },
  },
  {
    side: "engine error",
    what: "a real estate professional sells a rental with $4,600 of income and $2,500 carried, and has a loss from a passive rental",
    base: "noal",
    change: {
      "rental.real_estate_professional": () => true,
      [ORIOLE]: withRent(18_000, { materiallyParticipated: false }),
      [DAVIS]: withRent(14_400, { materiallyParticipated: true, disposedOfEntirely: true }),
    },
    clause: "469(i)(3)(E)/line 6",
    why: "section 469(i)(3)(E) starts from adjusted gross income, which already deducts the $2,500. The engine's line 6 leaves that deduction out. The allowance is $4,950, not $3,700.",
    law: {
      agi: 135_150,
      form8582: {
        line1d: -9_100,
        line3: -14_100,
        partII: { line6: 140_100, line8: 4_950, line9: 4_950 },
        line10: 5_000,
        line11: 9_950,
      },
      rows: [
        [4_950, 9_150],
        [0, 0],
        [0, 0],
      ],
    },
  },
  {
    side: "2025 form",
    what: "a rental loss of $20,000, $118,000 of other income and $20,000 of self-employment profit",
    base: "arram",
    change: { [ARRAM]: withRent(10_000) },
    add: { "business.sweep": { ...CONSULTING, grossReceipts: 20_000 } },
    clause: "469(i)(3)(E)/line 6",
    why: "section 469(i)(3)(E) does not leave out half of self-employment tax, and the 2025 instructions for line 6 do (469-I3E-SELF-EMPLOYMENT-TAX, open for a person). The allowance is $6,707 by the statute and $6,000 in the engine.",
  },
  {
    side: "2025 form",
    what: "a rental with income of $9,000 and $10,000 carried from a year without active participation, next to another loss",
    base: "noal",
    change: { [ORIOLE]: withRent(36_100), [DAVIS]: withRent(0) },
    clause: "469(j)(4)/Part VII",
    why: "26 CFR 1.469-1T(f)(2)(i)(B) shares by the net loss of the activity. Form 8582 Part VII takes the loss of Part V alone (469-J4-LOSS-FROM-AN-ACTIVITY).",
  },
];

/*
 * Scenarios on which the engine and the module differ, all by a convention of the form or schedule. Each
 * amount must stay as listed, [clause, the law, the engine]. No adjusted gross income and no tax differs.
 */
interface KnownOnScenario {
  why: string;
  amounts: Array<[clause: string, law: number, engine: number]>;
  /* Schedule E line 26 and Form 4797 line 18b, [the law, the engine]. */
  scheduleE?: [number, number];
  form4797?: [number, number];
}

const WITHIN = "469(j)(4)/within the activity";
const COLUMN_G = "469(g)(1)(A)/line 28";
const THIS_YEARS_COLUMN =
  "469-G1-THIS-YEARS-LOSS-COLUMN: the engine puts this year's released loss in column (g), with the prior-year part. It is a nonpassive loss, for column (i). Schedule E line 32 is the same";

const KNOWN_ON_SCENARIOS: Record<string, KnownOnScenario> = {
  mierin: {
    why: "469-J4-WITHIN-ACTIVITY: two rentals have a loss on Schedule E and on Form 4797. 26 CFR 1.469-1T(f)(2)(ii)(A) disallows the same part of each deduction. The engine shares by the net loss on each form, as Form 8582 Part IX does. First the condo (Schedule E, Form 4797 line 2, line 10), then the cottage (Schedule E, line 2)",
    amounts: [
      [WITHIN, 6_881, 6_285],
      [WITHIN, 397, 786],
      [WITHIN, 212, 419],
      [WITHIN, 1_039, 0],
      [WITHIN, 271, 1_310],
    ],
    scheduleE: [2_420, 785],
    form4797: [-2_420, -785],
  },
  bayle: { why: THIS_YEARS_COLUMN, amounts: [[COLUMN_G, 9_000, 15_000]] },
  mahan: { why: THIS_YEARS_COLUMN, amounts: [[COLUMN_G, 142, 340]] },
};

function settleKnown(tracker: SweepTracker, checked: Checked, found: Violation[]) {
  const { why, amounts: listed, scheduleE, form4797 } = KNOWN_ON_SCENARIOS[checked.name];
  const shown = found.map(({ clause, law, engine }) => [clause, law, engine]);
  // What the law disallows on Schedule E, above the engine: the amounts of the first items.
  const moved = total(
    found
      .filter(({ clause }, index) => clause === WITHIN && (index === 0 || index === 3))
      .map(({ law, engine }) => law - engine),
  );
  const totals = {
    scheduleE: [checked.scheduleE + moved, checked.scheduleE],
    form4797: [checked.form4797Net - moved, checked.form4797Net],
  };
  const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);
  const agrees =
    same(shown, listed) &&
    (scheduleE === undefined || same(totals.scheduleE, scheduleE)) &&
    (form4797 === undefined || same(totals.form4797, form4797));
  console.log(`KNOWN DIFFERENCE on ${checked.name}, a form convention. ${why}.`);
  for (const [clause, law, engine] of shown) {
    console.log(`      ${clause}: the law ${law}, the engine ${engine}`);
  }
  if (scheduleE && form4797) {
    console.log(
      `      Schedule E line 26: the law ${totals.scheduleE[0]}, the engine ${totals.scheduleE[1]}. ` +
        `Form 4797 line 18b: the law ${totals.form4797[0]}, the engine ${totals.form4797[1]}`,
    );
  }
  if (!agrees) {
    tracker.recordFail(
      `${checked.name}: the known difference changed: ${texts(found)} ${JSON.stringify(totals)}`,
    );
  }
}

async function readEdit(scenarios: Scenario[], edit: Edit): Promise<Checked> {
  const found = await read(editedScenario(scenarios, edit));
  if (found === undefined) throw new Error(`${edit.what}: no activity`);
  return found;
}

/*
 * § 469(j)(10) with a carried loss: the engine gives no amount. It asks for the rental again and leaves Schedule E
 * line 22 and Form 8582 line 3 blank. Not a different amount, so it is checked here and not in KNOWN_DIFFERENCES.
 */
async function homeWithCarriedLoss(tracker: SweepTracker, scenarios: Scenario[]) {
  const change = { [DAVIS]: withRent(14_400, { personalUseDays: 60, fairRentalDays: 300 }) };
  const result = await evaluate(editedScenario(scenarios, { what: "", base: "noal", change }));
  const waits =
    result.forms.get(FORM)?.missingInputs.includes(DAVIS) === true &&
    field(result, FORM_LINES.line3) === undefined;
  if (waits) tracker.recordPass();
  else tracker.recordFail("the engine now figures a home with a carried loss: compare it");
  console.log(
    "NOT FIGURED by the engine: a home that section 280A(c)(5) limits, with a carried loss (469-J10-HOME-INCOME). The return waits for good, and the law carries the whole loss on.",
  );
}

/* The same numbers on each run. */
function numbersFrom(seed: number) {
  let state = seed;
  return (below: number) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % below;
  };
}

/* The engine's Part VII for losses with no other amount, and passive income that leaves `disallowed`. */
function engineShares(losses: number[], disallowed: number): number[] {
  const row = (key: string, netIncome: number, netLoss: number) => ({
    ...{ factKey: key, name: key, part: "part5" as const },
    ...{ netIncome, netLoss, priorUnallowedLoss: 0 },
  });
  const part5 = [
    ...losses.map((loss, index) => row(String(index), 0, loss)),
    row("income", total(losses) - disallowed, 0),
  ];
  const allocation = allocateAllLosses({ part4: [], part5 }, -disallowed, 0);
  return (allocation?.part7 ?? []).map(({ unallowed }) => unallowed);
}

/*
 * Made-up returns with two to five losing activities. The module must accept shares from exact fractions, where
 * any one activity takes the rest, and the engine's shares from ratios of five places. It must reject shares
 * that are $10 off between two activities.
 */
function madeUpShares(tracker: SweepTracker) {
  const next = numbersFrom(469);
  let accepted = 0;
  for (const count of [2, 3, 4, 5]) {
    for (let round = 0; round < 60; round += 1) {
      const losses = Array.from({ length: count }, () => 1 + next(200_000));
      const all = total(losses);
      const disallowed = 1 + next(all);
      const rest = next(count);
      const exact = losses.map((loss) => Math.floor((2 * disallowed * loss + all) / (2 * all)));
      exact[rest] += disallowed - total(exact);
      const verdict = (shares: number[], ratioParts?: number) => {
        const activities = [
          ...losses.map((loss) => business(amounts(0, loss))),
          business(amounts(all - disallowed, 0)),
        ];
        const line10 = all - disallowed;
        const form8582 = { line1d: 0, line3: -disallowed, line10, line11: line10, ratioParts };
        const rows = [...shares, 0].map((share): [number, number] => [0, share]);
        return check(factsWith({ activities }), { form8582, results: resultsOf(activities, rows) });
      };
      const wrong = exact.map((share, at) => share + (at === 0 ? 10 : at === 1 ? -10 : 0));
      const cases = [verdict(exact), verdict(engineShares(losses, disallowed), 100_000)];
      if (cases.every((found) => found.length === 0)) accepted += 1;
      else
        tracker.recordFail(
          `shares of ${disallowed} for ${losses.join(", ")}: ${cases.map(texts).join(" / ")}`,
        );
      tracker.recordNeg(verdict(wrong).length > 0, `shares $10 off for ${losses.join(", ")}`);
    }
  }
  console.log(
    `Made-up returns with shared losses: ${accepted} of 240 accepted, with exact and with the engine's ratios.`,
  );
  if (accepted === 240) tracker.recordPass();
}

async function editedReturns(tracker: SweepTracker, scenarios: Scenario[]) {
  for (const edit of EDITS) {
    const { facts, snapshot } = await readEdit(scenarios, edit);
    const found = check(facts, snapshot);
    if (found.length === 0) tracker.recordPass();
    else tracker.recordFail(`${edit.what}: ${texts(found)}`);
  }
  console.log("KNOWN DIFFERENCES between the engine and the law that no scenario reaches:");
  for (const { side, clause, why, law, ...edit } of KNOWN_DIFFERENCES) {
    const { facts, snapshot } = await readEdit(scenarios, edit);
    const found = check(facts, snapshot);
    if (!found.some((one) => one.clause === clause)) {
      tracker.recordFail(
        `known difference no longer differs, remove it: ${edit.what}: ${texts(found)}`,
      );
    }
    console.log(`  - ${side}: ${edit.what} (${edit.base} with changed facts): ${why}`);
    for (const { text } of found) console.log(`      ${text}`);
    if (law === undefined) continue;
    const results = resultsOf(facts.activities, law.rows).map((result, index) => ({
      ...result,
      columnG: law.columnG?.[index] ?? 0,
    }));
    const byLaw = check({ ...facts, agi: law.agi }, { form8582: law.form8582, results });
    if (byLaw.length === 0) tracker.recordPass();
    else tracker.recordFail(`${edit.what}, the return by the law: ${texts(byLaw)}`);
  }
}

// Returns that must fail

function negativeTests(tracker: SweepTracker, checked: Checked[]) {
  const find = (name: string) => {
    const found = checked.find((one) => one.name === name);
    if (found === undefined) throw new Error(`the negative tests need the scenario ${name}`);
    return found;
  };
  const rejects = (what: string, facts: PassiveFacts, snapshot: Snapshot, clause: string) => {
    const found = check(facts, snapshot);
    tracker.recordNeg(
      found.some((one) => one.clause === clause),
      `${what}: wanted ${clause}, got ${texts(found) || "no violation"}`,
    );
  };

  // noal has two parts of Form 8582, the allowance and an unallowed loss.
  const noal = find("noal");
  const lines = noal.snapshot.form8582!;
  const second = lines.partII!;
  const form = (what: string, changed: Partial<Lines>, clause: string) =>
    rejects(
      `noal ${what}`,
      noal.facts,
      { ...noal.snapshot, form8582: { ...lines, ...changed } },
      clause,
    );
  const row = (what: string, changed: Partial<Result>, clause: string) => {
    const results = noal.snapshot.results.map((one, index) =>
      index === 0 ? { ...one, ...changed } : one,
    );
    rejects(`noal ${what}`, noal.facts, { ...noal.snapshot, results }, clause);
  };
  for (const by of [1_000, 1]) {
    form(`line 1d + ${by}`, { line1d: lines.line1d + by }, "469(i)(1)/line 1d");
    form(`line 3 + ${by}`, { line3: lines.line3 + by }, "469(d)(1)/line 3");
    form(
      `line 6 + ${by}`,
      { partII: { ...second, line6: second.line6 + by } },
      "469(i)(3)(E)/line 6",
    );
    form(
      `line 8 + ${by}`,
      { partII: { ...second, line8: second.line8 + by } },
      "469(i)(3)(A)/line 8",
    );
    form(`line 9 + ${by}`, { partII: { ...second, line9: second.line9 + by } }, "469(i)(1)/line 9");
    form(`line 10 + ${by}`, { line10: lines.line10 + by }, "469(d)(1)/line 10");
    form(`line 11 + ${by}`, { line11: lines.line11 + by }, "469(d)(1)/line 11");
    const [first] = noal.snapshot.results;
    row(`allowance share + ${by}`, { allowance: first.allowance + by }, "469(j)(4)/Part VI");
    row(`unallowed loss + ${by}`, { unallowed: first.unallowed + by }, "469(j)(4)/Part VII");
    row(`Schedule E + ${by}`, { netOnSchedule: first.netOnSchedule + by }, "469(a)(1)/schedule");
  }
  form("without Part II", { partII: undefined }, "469(i)(5)(B)/Part II");
  rejects(
    "noal without Form 8582",
    noal.facts,
    { ...noal.snapshot, form8582: undefined },
    "469(a)(1)/Form 8582",
  );

  // One wrong fact at a time.
  const facts = (what: string, changed: Partial<PassiveFacts>, clause: string) =>
    rejects(`noal ${what}`, { ...noal.facts, ...changed }, noal.snapshot, clause);
  const activity = (what: string, changed: Partial<Activity>, clause: string) =>
    facts(
      what,
      {
        activities: noal.facts.activities.map((one, index) =>
          index === 0 ? { ...one, ...changed } : one,
        ),
      },
      clause,
    );
  facts("AGI + 1,000", { agi: noal.facts.agi + 1_000 }, "469(i)(3)(E)/line 6");
  facts("bond interest", { bondInterest: 1_000, educatorLost: 300 }, "469(i)(3)(E)/line 6");
  facts("more educator expenses lost than bond interest", { educatorLost: 1 }, "facts");
  facts("an IRA deduction", { retirement: 1_000 }, "469(i)(3)(E)/line 6");
  facts("a separate return", { status: "married_filing_separately" }, "469(i)(5)(B)/Part II");
  activity("no active participation", { active: false }, "469(i)(1)/line 1d");
  activity("active participation then", { activeThen: true }, "469(i)(1)/line 1d");
  activity("a limited partner", { limitedPartner: true }, "469(i)(1)/line 1d");
  activity("sold in full", { disposition: "SoldInFull" }, "469(d)(1)/line 3");
  activity("a short stay", { averageDays: 7 }, "469(i)(1)/line 1d");
  activity("a vacation home", { home: true }, "469(d)(1)/line 3");
  facts(
    "a real estate professional",
    {
      professional: true,
      activities: noal.facts.activities.map((one) => ({ ...one, material: true })),
    },
    "469(d)(1)/line 3",
  );

  // mierin shares an unallowed loss between two rentals.
  const mierin = find("mierin");
  const moved = mierin.snapshot.results.map((one, index) => ({
    ...one,
    unallowed: one.unallowed + (index === 1 ? 1_000 : index === 2 ? -1_000 : 0),
  }));
  rejects(
    "mierin moves $1,000",
    mierin.facts,
    { ...mierin.snapshot, results: moved },
    "469(j)(4)/Part VII",
  );

  // tam has no Form 8582, so no share of an allowance.
  const tam = find("tam");
  const withShare = tam.snapshot.results.map((one) => ({ ...one, allowance: 1 }));
  rejects("tam allowance", tam.facts, { ...tam.snapshot, results: withShare }, "469(j)(4)/Part VI");

  // bayle sold a partnership. The loss of earlier years is in column (g).
  const bayle = find("bayle");
  const inColumnI = bayle.snapshot.results.map((one) => ({ ...one, columnG: 0 }));
  rejects(
    "bayle column (i)",
    bayle.facts,
    { ...bayle.snapshot, results: inColumnI },
    "469(g)(1)(A)/line 28",
  );
  const kept = bayle.facts.activities.map((one) => ({ ...one, disposition: "Kept" as const }));
  rejects(
    "bayle not sold",
    { ...bayle.facts, activities: kept },
    bayle.snapshot,
    "469(a)(1)/Form 8582",
  );

  // tcb-us-009 rents to the owner's own business.
  const selfRental = find("tcb-us-009");
  const passiveIncome = selfRental.facts.activities.map((one) => ({
    ...one,
    incomeRule: "StaysPassive" as const,
  }));
  rejects(
    "tcb-us-009 with passive self-rental income",
    { ...selfRental.facts, activities: passiveIncome },
    selfRental.snapshot,
    "469(d)(1)/line 3",
  );
}

/* § 469(c)(7)(B): the engine takes the answer, so only these made-up hours test it. */
function professionalHours(tracker: SweepTracker) {
  const accepts = (
    own: [number, number],
    spouse: [number, number] | undefined,
    claimed: boolean,
  ) => {
    const [spouseHours, spouseOther] = spouse ?? [0, 0];
    const found = M.__default.Check__469__c__7__B(
      ...own.map(int),
      spouse !== undefined,
      int(spouseHours),
      int(spouseOther),
      claimed,
    );
    return found.length === 0;
  };
  const cases: Array<[string, [number, number], [number, number] | undefined, boolean]> = [
    ["750 hours", [750, 0], undefined, false],
    ["751 hours, and as many in another business", [751, 751], undefined, false],
    ["751 hours, and 750 in another business", [751, 750], undefined, true],
    ["the spouse alone meets both tests", [400, 1600], [800, 400], true],
    ["only the two spouses together have 751 hours", [400, 0], [400, 0], false],
  ];
  for (const [what, own, spouse, qualifies] of cases) {
    if (accepts(own, spouse, qualifies)) tracker.recordPass();
    else tracker.recordFail(`section 469(c)(7)(B), ${what}`);
    tracker.recordNeg(
      !accepts(own, spouse, !qualifies),
      `section 469(c)(7)(B), ${what}, wrong answer`,
    );
  }
}

async function main() {
  const inYear = (await loadScenarios()).filter((scenario) => scenario.taxYear === TAX_YEAR);
  for (const { name } of inYear.filter((scenario) => scenario.skip)) {
    console.log(`Left out: ${name}: the scenario is marked skip`);
  }
  const scenarios = inYear.filter((scenario) => !scenario.skip);
  const tracker = new SweepTracker();
  const checked: Checked[] = [];
  let untouched = 0;
  let leftOut = 0;
  for (const scenario of scenarios) {
    try {
      const found = await read(scenario);
      if (found === undefined) {
        untouched += 1;
        continue;
      }
      checked.push(found);
      const violations = check(found.facts, found.snapshot);
      for (const { name, shown, allowed } of found.form4797) {
        if (shown !== allowed)
          tracker.recordFail(`${found.name}: ${name}: ${shown}, not ${allowed}`);
      }
      if (KNOWN_ON_SCENARIOS[found.name]) settleKnown(tracker, found, violations);
      else if (violations.length === 0) tracker.recordPass();
      else tracker.recordFail(`${found.name}: ${texts(violations)}`);
    } catch (error) {
      if (error instanceof LeftOut) {
        leftOut += 1;
        console.log(`Left out: ${scenario.name}: ${error.message}`);
      } else {
        tracker.recordFail(`${scenario.name}: ${String(error)}`);
      }
    }
  }
  const with8582 = checked.filter(({ snapshot }) => snapshot.form8582 !== undefined).length;
  console.log(
    `${scenarios.length} scenarios: ${checked.length} returns checked, ${with8582} of them with Form 8582; ` +
      `${leftOut} left out; ${untouched} with no rental, royalty, farm rental, passive business or passive partnership.`,
  );
  const on4797 = checked.flatMap(({ form4797 }) => form4797);
  console.log(`Losses of passive rentals compared on Form 4797: ${on4797.length}.`);
  if (on4797.length === 0) tracker.recordFail("no return compares a loss on Form 4797");
  for (const name of Object.keys(KNOWN_ON_SCENARIOS)) {
    if (!checked.some((one) => one.name === name)) tracker.recordFail(`no return ${name}`);
  }
  reportReach(checked);
  workedExamples(tracker);
  madeUpShares(tracker);
  await editedReturns(tracker, scenarios);
  await homeWithCarriedLoss(tracker, scenarios);
  negativeTests(tracker, checked);
  professionalHours(tracker);
  tracker.finish("IRC 469 losses");
}

await main();
