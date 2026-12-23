/*
 * California R&TC § 17561, passive activity losses and credits: checks forms FTB 3801 and FTB 3801-CR and
 * Schedule CA (540) line 5 on each 2025 scenario that files Form 540 with a rental, a royalty, a Schedule
 * K-1 on Schedule E or a passive credit.
 *
 *   npx tsx formal/dafny/ca/sweeps/sweep17561.ts
 *
 * Where each field of `Facts` comes from:
 *   - The scenario's facts and decisions: filingStatus, livedApartAllYear, federalProfessional; in each
 *     activity the kind, the customer use, participation, the self-rental rule and the sale; its rents,
 *     royalties, stated expenses, older depreciation and the California carried loss; in each credit the
 *     stated kind, amounts, activity and election; tribalMilitary (form FTB 3504 line 4).
 *   - Engine lines that belong to another section with a module:
 *       depreciation that Form 4562 and form FTB 3885A figure (IRC_179_168, CA_RTC_17250_Depreciation)
 *       the expenses of a rental with personal use, Schedule E line 20 (IRC_280A_HomeOfficeRental)
 *       the gain or loss of a rental's property sales on Form 4797 (IRC_1231_1245_1250)
 *       federalAfterLimits: Schedule E lines 21, 22 and 26 (IRC_469_PassiveLoss)
 *       federalAllowance: Form 8582 line 9 (IRC_469_PassiveLoss)
 *       taxableIncome: Form 540 line 19, taken as given. sweep17041.ts checks it.
 *       taxableSocialSecurity, retirementDeduction, studentLoanInterest, halfSelfEmploymentTax
 *   - Engine amounts that nothing checks, so a wrong one passes here:
 *       federalAgi: Form 1040 line 11b. It matters only where Part II of a form is used, so on olver, leonin
 *         and gitara any amount passes.
 *       excludedBondInterest (Form 8815 line 14) and excludedAdoptionBenefits (Form 8839 line 30).
 *       the low-income housing credits that form FTB 3521 figures (R&TC § 17058 has no module).
 *   - Constants: section250Deduction is 0, and no scenario here is a publicly traded partnership. The military
 *     pay of a person domiciled elsewhere is 0: the engine asks for it with Form 540NR only.
 *   - homeUnder280A is the engine's own test of the days (rentals/dwellingUse.ts).
 *
 * The snapshot is every amount of the two forms that the module takes: form FTB 3801 lines 1a to 3, 6 and 8 to
 * 11, column (c) of Parts VI and VII and the totals of the Schedule E worksheet; Schedule CA (540) line 5;
 * and form FTB 3801-CR lines 1a to 8, 10, 12 and 14 to 17. `otherAmounts` compares every other amount with
 * the module's rows: lines 4, 5 and 7, both worksheets and Parts IV to VIII of form FTB 3801, and lines 9,
 * 11, 13 and 21 of form FTB 3801-CR. The sweep fails when a form has an amount that neither reads, and when
 * $1,000 more on any amount of four returns passes.
 *
 * Not checked:
 *   - The names, the "form or schedule" cells and the ratio columns. A ratio is text, and only its number of
 *     places is used. Part IX is blank on every return.
 *   - What each credit carries to next year. No form prints it, so it comes from the engine's own allocation,
 *     and must be a ratable share. Form FTB 3523 line 36 must agree with it for the research credits.
 *
 * Schedule C and Schedule F (Schedule CA lines 3 and 6): the engine reports a gap for a passive business or
 * farm, so only the made-up returns below reach those lines.
 */

import type {
  CaPassiveCreditFactValue,
  RentalFactValue,
} from "../../../../engine/src/facts/index.js";
import allocationMod from "../../../../engine/src/federal/8582/allocation.js";
import dwellingUseMod from "../../../../engine/src/federal/rentals/dwellingUse.js";
import creditUsedMod from "../../../../engine/src/state/ca/3801-cr/creditUsed.js";
import linesCrMod from "../../../../engine/src/state/ca/3801-cr/lines.js";
import lines3801Mod from "../../../../engine/src/state/ca/3801/lines.js";
import lines3885aMod from "../../../../engine/src/state/ca/3885a/lines.js";
import taxMod from "../../../../engine/src/state/ca/540/tax.js";
import { hasField, num, optNum, str, SweepTracker } from "../../scripts/sweepHelpers.js";
import {
  blankLines,
  californiaStatus,
  dafnyStatus,
  describeViolation,
  factValue,
  files,
  filingInfoOf,
  forEachReturn,
  linesOf,
  loadModules,
  scenarioNamed,
  toDafny,
  unnoticedChanges,
  violationsOf,
  wholeReturn,
  type Evaluated,
  type Fields,
  type Scenario,
  type Violation,
} from "./californiaReturns.js";
import { tribalIncome } from "./scheduleCaFacts.js";

const { allocateLosses } =
  allocationMod as typeof import("../../../../engine/src/federal/8582/allocation.js");
const { form3801Lines } =
  lines3801Mod as typeof import("../../../../engine/src/state/ca/3801/lines.js");
const { caTaxOnTaxableIncome } =
  taxMod as typeof import("../../../../engine/src/state/ca/540/tax.js");
const { dwellingUseOf } =
  dwellingUseMod as typeof import("../../../../engine/src/federal/rentals/dwellingUse.js");
const { form3801CRLines } =
  linesCrMod as typeof import("../../../../engine/src/state/ca/3801-cr/lines.js");
const { passiveSourcesOn3801Cr } =
  creditUsedMod as typeof import("../../../../engine/src/state/ca/3801-cr/creditUsed.js");
const { californiaAdjustment } =
  lines3885aMod as typeof import("../../../../engine/src/state/ca/3885a/lines.js");

const FORM = "form-3801";
const CREDIT_FORM = "form-3801-cr";
const RETURN_FORM = "form-540";

/* === The compiled module === */

const dafny = loadModules(["CA__RTC__17561__PassiveLoss"]);
const passive = dafny.CA__RTC__17561__PassiveLoss;
const int = (value: number) => toDafny(dafny, value);
const seq = (items: unknown[]) => dafny._dafny.Seq.of(...items);

type ScheduleName = "ScheduleC" | "ScheduleE" | "ScheduleF" | "OtherForm";

interface Item {
  schedule: ScheduleName;
  income: number;
  deductions: number;
  carried: number;
  /* Before the federal limits, and after them. */
  federalNow: number;
  federal: number;
}

type Disposition =
  "Kept" | "SoldInFull" | "SoldToRelatedPerson" | { gainThisYear: number; gainLeft: number };

interface Activity {
  /* The fact key, and the name that form FTB 3801 prints. */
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
  selfRental: boolean;
  publiclyTraded: boolean;
  disposition: Disposition;
  items: Item[];
}

interface Credit {
  key: string;
  kind: "Research" | "TargetedJobs" | "ClinicalTesting" | "LowIncomeHousing" | "OtherCredit";
  current: number;
  carried: number;
  election: number;
  rental: boolean;
  active: boolean;
  activeThen: boolean;
  before1990: boolean;
}

interface PassiveFacts {
  status: string;
  livedApart: boolean;
  professional: boolean;
  activities: Activity[];
  credits: Credit[];
  agi: number;
  military: number;
  tribalMilitary: number;
  federalAllowance: number;
  socialSecurity: number;
  bondInterest: number;
  adoption: number;
  retirement: number;
  studentLoan: number;
  halfSeTax: number;
  taxableIncome: number;
  lumpSum: boolean;
}

type Row = [income: number, loss: number, carried: number];

interface Lines {
  line1: Row;
  line1d: number;
  line2: Row;
  line2d: number;
  line3: number;
  partII?: { line6: number; line8: number; line9: number };
  line10: number;
  line11: number;
  /* 100,000 for ratios of five places. Undefined when the shares come from the exact fractions. */
  ratioParts?: number;
}

interface Result {
  allowance: number;
  unallowed: number;
  byItem: number[];
}

interface ScheduleResult {
  worksheet?: { c: number; d: number; e: number };
  a: number;
  b: number;
  c: number;
}

type CreditLine = [current: number, carried: number, total: number];

interface CreditLines {
  lines: [CreditLine, CreditLine, CreditLine, CreditLine];
  line5: number;
  line6: number;
  line7: number;
  partII?: {
    line8: number;
    line10: number;
    line12: number;
    line14: number;
    line15: number;
    line16: number;
  };
  line17: number;
}

interface Snapshot {
  /* Undefined when the return has no form FTB 3801. */
  form?: Lines;
  results: Result[];
  scheduleC: ScheduleResult;
  scheduleE: ScheduleResult;
  scheduleF: ScheduleResult;
  /* Undefined when the return has no form FTB 3801-CR. */
  credits?: CreditLines;
  unallowedCredits: number[];
}

const make = (type: string, name: string, ...values: unknown[]) =>
  passive[type][`create_${name}`](...values.map((value) => toDafny(dafny, value)));

const dispositionOf = (value: Disposition) =>
  typeof value === "string"
    ? make("Disposition", value)
    : make("Disposition", "SoldOnInstallments", value.gainThisYear, value.gainLeft);

/* The tests are "7 days or less" and "30 days or less", so an average between two days rounds up. */
const customerUseOf = (days: number | undefined) =>
  days === undefined
    ? make("CustomerUse", "LongTerm")
    : make("CustomerUse", "AverageDays", Math.ceil(days));

const itemToDafny = (item: Item) =>
  make(
    "Item",
    "Item",
    make("Schedule", item.schedule),
    item.income,
    item.deductions,
    item.carried,
    item.federalNow,
    item.federal,
  );

const activityToDafny = (one: Activity) =>
  make(
    "Activity",
    "Activity",
    make("ActivityKind", one.kind),
    customerUseOf(one.averageDays),
    one.services,
    one.exception,
    one.home,
    one.material,
    one.active,
    one.activeThen,
    one.limitedPartner,
    one.selfRental,
    one.publiclyTraded,
    dispositionOf(one.disposition),
    seq(one.items.map(itemToDafny)),
  );

const creditToDafny = (one: Credit) =>
  make(
    "Credit",
    "Credit",
    make("CreditKind", one.kind),
    one.current,
    one.carried,
    one.election,
    one.rental,
    one.active,
    one.activeThen,
    one.before1990,
  );

const factsToDafny = (facts: PassiveFacts) =>
  make(
    "Facts",
    "Facts",
    dafnyStatus(dafny, facts.status),
    facts.livedApart,
    facts.professional,
    seq(facts.activities.map(activityToDafny)),
    seq(facts.credits.map(creditToDafny)),
    facts.agi,
    facts.military,
    facts.tribalMilitary,
    facts.federalAllowance,
    facts.socialSecurity,
    facts.bondInterest,
    facts.adoption,
    facts.retirement,
    facts.studentLoan,
    0,
    facts.halfSeTax,
    facts.taxableIncome,
    facts.lumpSum,
  );

function formToDafny(lines: Lines | undefined) {
  if (lines === undefined) return make("Form3801", "NotFiled");
  const { line6, line8, line9 } = lines.partII ?? { line6: 0, line8: 0, line9: 0 };
  const partII = lines.partII
    ? make("PartII", "Completed", line6, line8, line9)
    : make("PartII", "Skipped");
  const ratios =
    lines.ratioParts === undefined
      ? make("Ratios", "Exact")
      : make("Ratios", "RoundedTo", lines.ratioParts);
  return make(
    "Form3801",
    "Filed",
    make("Row", "Row", ...lines.line1),
    lines.line1d,
    make("Row", "Row", ...lines.line2),
    lines.line2d,
    lines.line3,
    partII,
    lines.line10,
    lines.line11,
    ratios,
  );
}

function scheduleToDafny({ worksheet, a, b, c }: ScheduleResult) {
  const totals = worksheet
    ? make("Worksheet", "Totals", worksheet.c, worksheet.d, worksheet.e)
    : make("Worksheet", "Blank");
  return make(
    "ScheduleResult",
    "ScheduleResult",
    totals,
    make("ScheduleCaLine", "ScheduleCaLine", a, b, c),
  );
}

function creditFormToDafny(form: CreditLines | undefined) {
  if (form === undefined) return make("Form3801CR", "CreditFormNotFiled");
  const partII = form.partII
    ? make(
        "CreditPartII",
        "CreditCompleted",
        ...[form.partII.line8, form.partII.line10, form.partII.line12],
        ...[form.partII.line14, form.partII.line15, form.partII.line16],
      )
    : make("CreditPartII", "CreditSkipped");
  return make(
    "Form3801CR",
    "CreditFormFiled",
    ...form.lines.map((line) => make("CreditLine", "CreditLine", ...line)),
    ...[form.line5, form.line6, form.line7, partII, form.line17],
  );
}

const resultToDafny = ({ allowance, unallowed, byItem }: Result) =>
  make("Result", "Result", allowance, unallowed, seq(byItem.map(int)));

const check = (facts: PassiveFacts, snapshot: Snapshot): Violation[] =>
  violationsOf(
    passive.__default.Check__CA__RTC__17561(
      factsToDafny(facts),
      make(
        "ReturnSnapshot",
        "ReturnSnapshot",
        formToDafny(snapshot.form),
        seq(snapshot.results.map(resultToDafny)),
        scheduleToDafny(snapshot.scheduleC),
        scheduleToDafny(snapshot.scheduleE),
        scheduleToDafny(snapshot.scheduleF),
        creditFormToDafny(snapshot.credits),
        seq(snapshot.unallowedCredits.map(int)),
      ),
    ),
  );

const netOfRow = ([income, loss, carried]: Row) => income - loss - carried;

const texts = (found: Violation[]) => found.map(describeViolation).join("; ");

/* === The facts of one return === */

/* The engine reports a gap: the return is printed, not checked. */
class LeftOut extends Error {}

const whole = (amount: number | undefined) => Math.floor((amount ?? 0) + 0.5);
const total = (amounts: number[]) => amounts.reduce((sum, each) => sum + each, 0);

interface Property {
  factKey: string;
  column: string;
  copyIndex?: number;
  value: RentalFactValue;
}

interface Source {
  key: string;
  code: string;
  amount: unknown;
  originYear?: number;
  activity?: CaPassiveCreditFactValue["activity"];
  basisIncreaseElection?: { amount: number };
}

const infoOf = (result: Evaluated) =>
  filingInfoOf(result) as {
    rentalProperties?: Property[];
    caPassiveCreditSources?: Source[];
    form4797Activities?: {
      amounts: Array<{ key: string; total?: number }>;
      section1231?: Array<{ key: string; amount: number }>;
    };
  };

/*
 * California less federal deductions of a property. Stated amounts and older depreciation come from the
 * facts. The depreciation of an asset is form FTB 3885A's (CA_RTC_17250_Depreciation).
 */
function moreDeductionsInCalifornia(value: RentalFactValue): number {
  const { depreciation, californiaDepreciation, expenses } = value;
  if (depreciation === undefined) {
    const federal = whole(expenses?.depreciationOrDepletion);
    return whole(californiaDepreciation ?? federal) - federal;
  }
  const { priorYearMacrs, californiaPriorYearDepreciation, ...others } = depreciation;
  if (Object.values(others).every((each) => each === undefined)) {
    return whole(californiaPriorYearDepreciation ?? priorYearMacrs) - whole(priorYearMacrs);
  }
  const adjustment = californiaAdjustment(depreciation);
  if (adjustment === undefined) throw new LeftOut("form FTB 3885A has a gap or waits");
  return adjustment.subtraction - adjustment.addition;
}

/*
 * Schedule E lines 5 to 19 from the stated expenses, with line 18 when Form 4562 figures it. With days of
 * personal use, line 20 of the engine: IRC § 280A divides and limits the expenses (IRC_280A_HomeOfficeRental).
 */
function federalExpenses(scheduleE: Fields, { value, column }: Property): number {
  if ((value.personalUseDays ?? 0) > 0)
    return num(scheduleE, `schedule-e.0.line.20_total_expenses_${column}`);
  const amounts = Object.values(value.expenses ?? {}).filter((each) => typeof each === "number");
  const stated = total(amounts.map((amount) => whole(amount)));
  if (value.depreciation === undefined) return stated;
  const line18 = num(scheduleE, `schedule-e.0.line.18_depreciation_or_depletion_${column}`);
  return stated - whole(value.expenses?.depreciationOrDepletion) + line18;
}

const itemOf = (schedule: ScheduleName, net: number, federal: number, carried = 0): Item => ({
  schedule,
  income: Math.max(0, net),
  deductions: Math.max(0, -net),
  carried,
  federalNow: federal,
  federal,
});

const NOTHING_SPECIAL = {
  services: false,
  exception: false,
  home: false,
  material: false,
  active: false,
  activeThen: false,
  limitedPartner: false,
  selfRental: false,
  publiclyTraded: false,
  disposition: "Kept",
} as const;

function propertyName({ value, column }: Property): string {
  if (value.address)
    return `${value.address.street}, ${value.address.city}, ${value.address.state} ${value.address.zip}`;
  const kind = value.propertyType === "royalties" ? "Royalties" : "Rental";
  return `${kind}, Schedule E property ${column.toUpperCase()}`;
}

/* The sales of a rental's property on Form 4797: Part I, and the rest. California's are on Schedule D-1. */
function salesOf(result: Evaluated, factKey: string): Item[] {
  const sales = infoOf(result).form4797Activities;
  const all = sales?.amounts.find(({ key }) => key === factKey)?.total ?? 0;
  const partI = sales?.section1231?.find(({ key }) => key === factKey)?.amount ?? 0;
  const nets = [partI, all - partI].filter((net) => net !== 0);
  if (nets.length > 0 && files(result, "schedule-d-1"))
    throw new LeftOut("a rental's sale with its own California amounts on Schedule D-1");
  return nets.map((net) => itemOf("OtherForm", net, net));
}

function rentalActivity(scenario: Scenario, result: Evaluated, property: Property): Activity {
  const scheduleE = linesOf(result, "schedule-e");
  const { value, factKey } = property;
  const royalty = value.propertyType === "royalties";
  const id = factKey.replace(/^rental\.property\./, "");
  const stated = factValue(scenario, `ca_passive.prior_year_unallowed_loss.${id}`);
  const income = whole(value.rentsReceived) + whole(value.royaltiesReceived);
  const federalDeductions = federalExpenses(scheduleE, property);
  const kind = royalty
    ? value.royaltyActivity === "portfolio"
      ? "PortfolioInvestment"
      : "TradeOrBusiness"
    : "UseOfRealEstate";
  return {
    ...NOTHING_SPECIAL,
    key: factKey,
    name: propertyName(property),
    kind,
    averageDays: value.averageCustomerUseDays,
    services: value.significantPersonalServices === true,
    exception: value.rentalActivityException !== undefined,
    home: dwellingUseOf(value) === "home",
    material: royalty
      ? value.royaltyActivity === "nonpassive"
      : value.materiallyParticipated === true,
    active: value.activeParticipation === true,
    activeThen: value.activeParticipationWhenLossArose === true,
    selfRental: value.propertyType === "self_rental",
    disposition: value.disposedOfEntirely === true ? "SoldInFull" : "Kept",
    items: [
      {
        schedule: "ScheduleE",
        income,
        deductions: federalDeductions + moreDeductionsInCalifornia(value),
        carried: whole(typeof stated === "number" ? stated : 0),
        federalNow: income - federalDeductions,
        federal: 0,
      },
      ...salesOf(result, factKey),
    ],
  };
}

const K1 = /^k1\.(partnership|s_corporation)\.(.+)$/;

interface K1Value {
  entityName: string;
  boxes: Array<{ box: string; amount?: number }>;
}

interface Holding {
  materiallyParticipated?: boolean;
  californiaScheduleEAdjustment?: number;
}

/* A partnership or S corporation on Schedule E line 28. A passive one with a loss is a gap of the engine. */
function k1Activities(scenario: Scenario): Activity[] {
  return scenario.facts.flatMap(({ key, value }) => {
    const id = K1.exec(key)?.[2];
    if (id === undefined) return [];
    const { entityName, boxes } = value as K1Value;
    const holding = (factValue(scenario, `k1.holding.${id}`) ?? {}) as Holding;
    const onLine28 = boxes.filter(({ box }) => ["1", "2", "3", "4", "4a", "4b"].includes(box));
    const federal = whole(total(onLine28.map(({ amount }) => amount ?? 0)));
    const california = federal + whole(holding.californiaScheduleEAdjustment);
    return [
      {
        ...NOTHING_SPECIAL,
        key,
        name: entityName,
        kind: "TradeOrBusiness" as const,
        material: holding.materiallyParticipated === true,
        items: [itemOf("ScheduleE", california, federal)],
      },
    ];
  });
}

/* What Schedule E shows for a property after the federal limits; undefined for a royalty with a loss. */
function federalAfterLimits(scheduleE: Fields, { value, column }: Property): number | undefined {
  const line21 = num(scheduleE, `schedule-e.0.line.21_income_or_loss_${column}`);
  const royalty = value.propertyType === "royalties";
  if (royalty && line21 < 0) return undefined;
  const line22 = royalty ? 0 : num(scheduleE, `schedule-e.0.line.22_deductible_loss_${column}`);
  return Math.max(0, line21) - line22;
}

function activitiesOf(scenario: Scenario, result: Evaluated): Activity[] {
  const scheduleE = linesOf(result, "schedule-e");
  const properties = infoOf(result).rentalProperties ?? [];
  if (properties.some(({ copyIndex }) => (copyIndex ?? 0) > 0))
    throw new LeftOut("a second Schedule E: the engine's form FTB 3801 does not take it");
  const own = properties.map((property) => federalAfterLimits(scheduleE, property));
  if (own.filter((net) => net === undefined).length > 1)
    throw new Error("two royalties that only Schedule E line 26 shows");
  const line26 = num(scheduleE, "schedule-e.0.line.26_total_income_or_loss");
  const rest = line26 - total(own.map((net) => net ?? 0));
  const rentals = properties.map((property, index) => {
    const activity = rentalActivity(scenario, result, property);
    const [item, ...sales] = activity.items;
    return { ...activity, items: [{ ...item, federal: own[index] ?? rest }, ...sales] };
  });
  return [...rentals, ...k1Activities(scenario)];
}

const KIND_OF_CODE: Record<string, Credit["kind"]> = {
  "172": "LowIncomeHousing",
  "183": "Research",
  "185": "ClinicalTesting",
};

/* The passive credits: as the facts state them, or as form FTB 3521 figures a housing credit. */
function creditsOf(scenario: Scenario, result: Evaluated): Credit[] {
  return (infoOf(result).caPassiveCreditSources ?? []).map((source) => {
    const stated = factValue(scenario, source.key) as CaPassiveCreditFactValue | undefined;
    const isStated = stated?.creditCode !== undefined;
    const amount = whole(isStated ? stated.amount : Number(source.amount));
    const isCarried = isStated
      ? stated.column === "prior_year_unallowed"
      : source.originYear !== undefined;
    const activity = isStated ? stated.activity : source.activity;
    if (activity?.publiclyTradedPartnership === true)
      throw new LeftOut("a credit from a publicly traded partnership");
    return {
      key: source.key,
      kind: KIND_OF_CODE[isStated ? stated.creditCode : source.code],
      current: isCarried ? 0 : amount,
      carried: isCarried ? amount : 0,
      election: isCarried
        ? Math.min(amount, whole((isStated ? stated : source).basisIncreaseElection?.amount))
        : 0,
      rental: activity?.rentalRealEstate === true,
      // For a carried credit the fact means both years (facts/kinds/caPassiveCredit.ts).
      active: activity?.activelyParticipated === true,
      activeThen: activity?.activelyParticipated === true,
      before1990: activity?.before1990 === true,
    };
  });
}

function factsOf(scenario: Scenario, result: Evaluated): PassiveFacts {
  const schedule1 = linesOf(result, "schedule-1");
  const form1040 = linesOf(result, "form-1040");
  const hasPassiveLoss = num(linesOf(result, "form-8582"), "form-8582.0.line.3_combined") < 0;
  return {
    status: californiaStatus(scenario),
    livedApart: factValue(scenario, "filing_status.lived_apart_from_spouse_all_year") === true,
    professional: factValue(scenario, "rental.real_estate_professional") === true,
    activities: activitiesOf(scenario, result),
    credits: creditsOf(scenario, result),
    agi: num(form1040, "form-1040.line.11b"),
    military: 0,
    tribalMilitary: tribalIncome(scenario, ["military"]),
    federalAllowance: hasPassiveLoss
      ? num(linesOf(result, "form-8582"), "form-8582.0.line.9_special_allowance")
      : 0,
    socialSecurity: num(form1040, "form-1040.line.6b"),
    bondInterest: num(linesOf(result, "form-8815"), "form-8815.0.line.14_excludable_bond_interest"),
    adoption: num(linesOf(result, "form-8839"), "form-8839.1.line.30_total_excluded_benefits"),
    retirement: num(schedule1, "schedule-1.1.line.20") + num(schedule1, "schedule-1.1.line.24f"),
    studentLoan: num(schedule1, "schedule-1.1.line.21"),
    halfSeTax: num(schedule1, "schedule-1.1.line.15"),
    taxableIncome: num(linesOf(result, RETURN_FORM), "form-540.line.19_taxable_income"),
    lumpSum: files(result, "schedule-g-1"),
  };
}

/* === The snapshot === */

const LINE = {
  line1a: `${FORM}.0.line.1a_rental_real_estate_net_income`,
  line1b: `${FORM}.0.line.1b_rental_real_estate_net_loss`,
  line1c: `${FORM}.0.line.1c_rental_real_estate_prior_unallowed_losses`,
  line1d: `${FORM}.0.line.1d_rental_real_estate_combined`,
  line2a: `${FORM}.0.line.2a_other_passive_net_income`,
  line2b: `${FORM}.0.line.2b_other_passive_net_loss`,
  line2c: `${FORM}.0.line.2c_other_passive_prior_unallowed_losses`,
  line2d: `${FORM}.0.line.2d_other_passive_combined`,
  line3: `${FORM}.0.line.3_total_passive_income_or_loss`,
  line4: `${FORM}.0.line.4_smaller_of_1d_or_3_loss`,
  line6: `${FORM}.0.line.6_federal_modified_agi`,
  line8: `${FORM}.0.line.8_half_of_line_7`,
  line9: `${FORM}.0.line.9_special_allowance`,
  line10: `${FORM}.0.line.10_passive_income_total`,
  line11: `${FORM}.0.line.11_total_losses_allowed`,
} as const;

const WORKSHEET = {
  c: `${FORM}.1.adjustment_worksheet.2c_schedule_e_total_california_amount`,
  d: `${FORM}.1.adjustment_worksheet.2d_schedule_e_total_federal_amount`,
  e: `${FORM}.1.adjustment_worksheet.2e_schedule_e_california_adjustment`,
} as const;

const ADJUSTMENT = {
  a: "schedule-ca.0.line.b5_federal",
  b: "schedule-ca.0.line.b5_subtractions",
  c: "schedule-ca.0.line.b5_additions",
} as const;

const CREDIT_LINE = {
  lines: [
    [
      "1a_rental_real_estate_credits",
      "1b_rental_real_estate_prior_unallowed",
      "1c_rental_real_estate_total",
    ],
    [
      "2a_housing_pre_1990_credits",
      "2b_housing_pre_1990_prior_unallowed",
      "2c_housing_pre_1990_total",
    ],
    [
      "3a_housing_post_1989_credits",
      "3b_housing_post_1989_prior_unallowed",
      "3c_housing_post_1989_total",
    ],
    ["4a_other_passive_credits", "4b_other_passive_prior_unallowed", "4c_other_passive_total"],
  ].map((names) => names.map((name) => `${CREDIT_FORM}.0.line.${name}`)),
  line5: `${CREDIT_FORM}.0.line.5_total_passive_credits`,
  line6: `${CREDIT_FORM}.0.line.6_tax_on_net_passive_income`,
  line7: `${CREDIT_FORM}.0.line.7_credits_over_passive_tax`,
  line8: `${CREDIT_FORM}.0.line.8_smaller_of_1c_or_7`,
  line9: `${CREDIT_FORM}.0.line.9_special_allowance_income_limit`,
  line10: `${CREDIT_FORM}.0.line.10_federal_modified_agi`,
  line12: `${CREDIT_FORM}.0.line.12_half_of_line_11`,
  line14: `${CREDIT_FORM}.0.line.14_remaining_special_allowance`,
  line15: `${CREDIT_FORM}.0.line.15_tax_on_line_14_amount`,
  line16: `${CREDIT_FORM}.0.line.16_smaller_of_8_or_15`,
  line17: `${CREDIT_FORM}.1.line.17_passive_activity_credits_allowed`,
};

const PART_ROWS = [1, 2, 3, 4, 5, 6];

/* The field of the row that prints the activity's name; undefined when no row does. */
function rowOf(fields: Fields, part: string, name: string, rows = PART_ROWS): string | undefined {
  const row = rows.find((each) => fields[`${FORM}.2.${part}.row${each}_activity_name`] === name);
  return row === undefined ? undefined : `${FORM}.2.${part}.row${row}`;
}

function amountInRow(fields: Fields, part: string, column: string, name: string): number {
  const row = rowOf(fields, part, name);
  return row === undefined ? 0 : num(fields, `${row}_${column}`);
}

/* How the form rounds its ratios, from the first one it prints ("0.85119" has five places). */
function ratioPartsOf(fields: Fields): number | undefined {
  const printed = ["part6", "part7"]
    .map((part) => str(fields, `${FORM}.2.${part}.row1_col_b_ratio`))
    .find((ratio) => ratio !== "");
  return printed === undefined ? undefined : 10 ** (printed.split(".")[1]?.length ?? 0);
}

function formOf(fields: Fields): Lines {
  const amount = (name: keyof typeof LINE) => num(fields, LINE[name]);
  return {
    line1: [amount("line1a"), amount("line1b"), amount("line1c")],
    line1d: amount("line1d"),
    line2: [amount("line2a"), amount("line2b"), amount("line2c")],
    line2d: amount("line2d"),
    line3: amount("line3"),
    // With line 6 at or above line 5, the form skips line 8 and enters 0 on line 9.
    partII: hasField(fields, LINE.line4)
      ? { line6: amount("line6"), line8: amount("line8"), line9: amount("line9") }
      : undefined,
    line10: amount("line10"),
    line11: amount("line11"),
    ratioParts: ratioPartsOf(fields),
  };
}

function creditFormOf(fields: Fields): CreditLines {
  const amount = (fieldId: string) => num(fields, fieldId);
  return {
    lines: CREDIT_LINE.lines.map((names) => names.map(amount)) as CreditLines["lines"],
    line5: amount(CREDIT_LINE.line5),
    line6: amount(CREDIT_LINE.line6),
    line7: amount(CREDIT_LINE.line7),
    // With line 10 at or above line 9, the form skips lines 11 to 15 and enters 0 on line 16.
    partII: hasField(fields, CREDIT_LINE.line9)
      ? {
          line8: amount(CREDIT_LINE.line8),
          line10: amount(CREDIT_LINE.line10),
          line12: amount(CREDIT_LINE.line12),
          line14: amount(CREDIT_LINE.line14),
          line15: amount(CREDIT_LINE.line15),
          line16: amount(CREDIT_LINE.line16),
        }
      : undefined,
    line17: amount(CREDIT_LINE.line17),
  };
}

/* Every field of the return by id. */
const fieldsOf = (result: Evaluated): Fields =>
  Object.assign({}, ...[...result.forms.keys()].map((formId) => linesOf(result, formId)));

/* What each credit carries to next year, from the engine's allocation. */
function unallowedCredits(result: Evaluated, credits: Credit[]): number[] {
  if (credits.length === 0) return [];
  const fields = fieldsOf(result);
  const sources = passiveSourcesOn3801Cr((fieldId) => fields[fieldId], infoOf(result) as never);
  if (!Array.isArray(sources)) throw new Error("the engine shares no credit");
  return credits.map(({ key, current, carried, election }) => {
    const allowed = sources.find((source) => source.key === key)?.allowed ?? 0;
    return current + carried - election - allowed;
  });
}

const NO_SCHEDULE: ScheduleResult = { a: 0, b: 0, c: 0 };

function snapshotOf(result: Evaluated, facts: PassiveFacts): Snapshot {
  const form = linesOf(result, FORM);
  const scheduleCa = linesOf(result, "schedule-ca");
  const hasForm = files(result, FORM);
  return {
    form: hasForm ? formOf(form) : undefined,
    results: facts.activities.map(({ name, items }) => {
      const unallowed = amountInRow(form, "part7", "col_c_unallowed_loss", name);
      return {
        allowance: amountInRow(form, "part6", "col_c_special_allowance", name),
        unallowed,
        byItem: items.map((_, index) => (index === 0 ? unallowed : 0)),
      };
    }),
    scheduleC: NO_SCHEDULE,
    scheduleE: {
      worksheet: hasField(form, WORKSHEET.c)
        ? { c: num(form, WORKSHEET.c), d: num(form, WORKSHEET.d), e: num(form, WORKSHEET.e) }
        : undefined,
      a: num(scheduleCa, ADJUSTMENT.a),
      b: num(scheduleCa, ADJUSTMENT.b),
      c: num(scheduleCa, ADJUSTMENT.c),
    },
    scheduleF: NO_SCHEDULE,
    credits: files(result, CREDIT_FORM) ? creditFormOf(linesOf(result, CREDIT_FORM)) : undefined,
    unallowedCredits: unallowedCredits(result, facts.credits),
  };
}

/* === The amounts that the snapshot does not hold === */

const LINE_4 = `${FORM}.0.line.4_smaller_of_1d_or_3_loss`;
const LINE_5 = `${FORM}.0.line.5_special_allowance_income_limit`;
const LINE_7 = `${FORM}.0.line.7_limit_minus_modified_agi`;
const CREDIT_LINE_11 = `${CREDIT_FORM}.0.line.11_limit_minus_modified_agi`;
const CREDIT_LINE_13 = `${CREDIT_FORM}.0.line.13_ftb_3801_line_9_amount`;
const CREDIT_LINE_21 = `${CREDIT_FORM}.1.line.21_unallowed_credit_reduced_basis`;

/* The ids that the snapshot reads. */
const isInSnapshot = (fieldId: string): boolean =>
  [...Object.values(LINE), ...Object.values(WORKSHEET)].some(
    (each) => each === fieldId && each !== LINE.line4,
  ) ||
  (fieldId !== CREDIT_LINE.line9 && Object.values(CREDIT_LINE).flat(2).includes(fieldId)) ||
  /\.part6\.row\d_col_c_special_allowance$|\.part7\.row\d_col_c_unallowed_loss$/.test(fieldId);

/* The module's row of an activity in Part IV or Part V. */
function lawRow(facts: PassiveFacts, activity: Activity, part: "part4" | "part5"): Row {
  const clause =
    part === "part4" ? passive.__default.Clause__469__i__1__PartIV : passive.__default.PartV;
  const row = clause(factsToDafny(facts), activityToDafny(activity));
  return [row.dtor_income.toNumber(), row.dtor_loss.toNumber(), row.dtor_carried.toNumber()];
}

const COLUMNS_ABC = ["col_a_net_income", "col_b_net_loss", "col_c_prior_unallowed_loss"];
const shortName = (name: string) =>
  name.replace("Schedule E property", "property").split(", ").slice(0, 2).join(", ");

/*
 * What each of these amounts must be, by field id. A row is found by the name that it prints; an amount
 * whose row is missing is a mistake too.
 */
function otherAmounts(result: Evaluated, facts: PassiveFacts, snapshot: Snapshot) {
  const expected = new Map<string, number>();
  const missing: string[] = [];
  const form = linesOf(result, FORM);
  const creditForm = linesOf(result, CREDIT_FORM);
  const limit = facts.status === "married_filing_separately" ? 75_000 : 150_000;
  const { form: lines, credits, results } = snapshot;
  if (credits?.partII) {
    const { line10 } = credits.partII;
    expected.set(CREDIT_LINE.line9, limit);
    expected.set(CREDIT_LINE_11, Math.max(0, limit - line10));
    // With line 10 at or above line 9 the form skips line 13.
    expected.set(CREDIT_LINE_13, line10 < limit ? (lines?.partII?.line9 ?? 0) : 0);
  }
  if (credits) expected.set(CREDIT_LINE_21, total(facts.credits.map(({ election }) => election)));
  if (!lines) return { expected, missing, fields: creditForm };
  if (lines.partII) {
    expected.set(LINE_4, Math.min(-lines.line1d, -lines.line3));
    expected.set(LINE_5, limit);
    expected.set(LINE_7, Math.max(0, limit - lines.partII.line6));
  }
  const add = (part: string, name: string, amounts: Array<[column: string, amount: number]>) => {
    const row = rowOf(form, part, name);
    if (row === undefined) {
      if (amounts.some(([, amount]) => amount !== 0)) missing.push(`${part}: no row for ${name}`);
      return;
    }
    for (const [column, amount] of amounts) {
      expected.set(`${row}_${column}`, amount);
      const sum = `${FORM}.2.${part}.total_${column}`;
      if (!/overall|ratio/.test(column)) expected.set(sum, (expected.get(sum) ?? 0) + amount);
    }
  };
  const isLimited = lines.line3 < 0;
  facts.activities.forEach((activity, index) => {
    const { name, items } = activity;
    const [item] = items;
    const { unallowed, allowance } = results[index];
    const net = item.income - item.deductions;
    const side2 = `${FORM}.1.adjustment_worksheet.schedule_e_row${index + 1}`;
    expected.set(`${side2}_california_amount_col_c`, net - item.carried + unallowed);
    expected.set(`${side2}_federal_amount_col_d`, item.federal);
    const rows = (["part4", "part5"] as const).map((part) => lawRow(facts, activity, part));
    const [inPart4, inPart5] = rows.map(netOfRow);
    rows.forEach((row, at) => {
      const overall = netOfRow(row);
      add(at === 0 ? "part4" : "part5", name, [
        ...COLUMNS_ABC.map((column, each): [string, number] => [column, row[each]]),
        ["col_d_overall_gain", Math.max(0, overall)],
        ["col_e_overall_loss", Math.max(0, -overall)],
      ]);
    });
    if (rows.some((row) => row.some((amount) => amount !== 0))) {
      const row = [1, 2, 3, 4, 5, 6, 7]
        .map((each) => `${FORM}.1.passive_worksheet.row${each}`)
        .find((each) => str(form, `${each}_activity_description_col_a`) === shortName(name));
      if (row === undefined) missing.push(`Passive Activity Worksheet: no row for ${name}`);
      else {
        expected.set(`${row}_federal_amount_col_d`, item.federalNow);
        expected.set(`${row}_california_adjustment_col_e`, net - item.federalNow);
        expected.set(`${row}_california_amount_col_f`, net);
      }
    }
    if (!isLimited) return;
    const rentalLoss = Math.max(0, -inPart4);
    if ((lines.partII?.line9 ?? 0) > 0)
      add("part6", name, [
        ["col_a_loss", rentalLoss],
        ["col_c_special_allowance", allowance],
        ["col_d_loss_less_allowance", rentalLoss - allowance],
      ]);
    // Parts VII and VIII list the losses that the allowance leaves, when it leaves one on the return.
    if (results.every((each) => each.unallowed === 0)) return;
    const left = rentalLoss - allowance + Math.max(0, -inPart5);
    const losses = left === 0 ? 0 : total(rows.map(([, loss, carried]) => loss + carried));
    add("part7", name, [
      ["col_a_loss", left],
      ["col_c_unallowed_loss", unallowed],
    ]);
    add("part8", name, [
      ["col_a_loss", losses],
      ["col_b_unallowed_loss", unallowed],
      ["col_c_allowed_loss", losses - unallowed],
    ]);
  });
  return { expected, missing, fields: { ...form, ...creditForm } };
}

function wrongRows(result: Evaluated, facts: PassiveFacts, snapshot: Snapshot): string[] {
  const { expected, missing, fields } = otherAmounts(result, facts, snapshot);
  const wrong = [...expected].flatMap(([fieldId, amount]) => {
    const shown = optNum(fields, fieldId) ?? 0;
    return shown === amount ? [] : [`${fieldId}: ${shown}, not ${amount}`];
  });
  const unread = Object.keys(fields).filter(
    (fieldId) =>
      typeof fields[fieldId] === "number" && !expected.has(fieldId) && !isInSnapshot(fieldId),
  );
  return [...wrong, ...missing, ...unread.map((fieldId) => `nothing reads ${fieldId}`)];
}

/* Form FTB 3523 line 36 holds the research credits that form FTB 3801-CR allows. */
function wrongResearchLine(result: Evaluated, facts: PassiveFacts, snapshot: Snapshot): string[] {
  if (!files(result, "form-3523")) return [];
  const allowed = facts.credits.map(
    ({ kind, current, carried, election }, index) =>
      (kind === "Research" ? 1 : 0) *
      (current + carried - election - snapshot.unallowedCredits[index]),
  );
  const line36 = num(linesOf(result, "form-3523"), "form-3523.1.line.36_allowable_passive_credit");
  return line36 === total(allowed) ? [] : [`FTB 3523 line 36: ${line36}, not ${total(allowed)}`];
}

/* === One return === */

interface Checked {
  name: string;
  facts: PassiveFacts;
  snapshot: Snapshot;
  wrong: string[];
}

function read(scenario: Scenario, result: Evaluated): Checked {
  const keyLines: Array<[string, string[]]> = [
    [FORM, [LINE.line3, WORKSHEET.c, WORKSHEET.d, WORKSHEET.e]],
    [CREDIT_FORM, [CREDIT_LINE.line5, CREDIT_LINE.line6, CREDIT_LINE.line7, CREDIT_LINE.line17]],
    [RETURN_FORM, ["form-540.line.19_taxable_income"]],
  ];
  for (const [formId, ids] of keyLines.filter(([formId]) => files(result, formId))) {
    const { blank, reason } = blankLines(result, formId, ids);
    if (blank.length > 0 && reason === undefined)
      throw new Error(`blank with no reason: ${blank.join(", ")}`);
    if (blank.length > 0) throw new LeftOut(String(reason));
  }
  const hasLimited = files(result, FORM) || files(result, CREDIT_FORM);
  if (hasLimited && files(result, "schedule-rdp"))
    throw new Error("registered domestic partners: the engine had no gap on form FTB 3801");
  const adjustment = blankLines(result, "schedule-ca", [ADJUSTMENT.b, ADJUSTMENT.c]);
  if (adjustment.reason?.startsWith("engine gap")) throw new LeftOut(adjustment.reason);
  const facts = factsOf(scenario, result);
  const snapshot = snapshotOf(result, facts);
  const wrong = [
    ...wrongRows(result, facts, snapshot),
    ...wrongResearchLine(result, facts, snapshot),
  ];
  return { name: scenario.name, facts, snapshot, wrong };
}

/* === Which rules the scenarios reach === */

type Test = (checked: Checked) => boolean;
const some =
  (test: (activity: Activity, facts: PassiveFacts) => boolean): Test =>
  ({ facts }) =>
    facts.activities.some((activity) => test(activity, facts));
const secondPart = ({ snapshot }: Checked) => snapshot.form?.partII;
const creditPart = ({ snapshot }: Checked) => snapshot.credits?.partII;
const netOf = ({ items }: Activity) =>
  total(items.map(({ income, deductions }) => income - deductions));
const carriedOf = ({ items }: Activity) => total(items.map(({ carried }) => carried));

/* Each limit or rule, and what taxpayer would reach it when no scenario does. */
const RULES: Array<[rule: string, test: Test, taxpayer?: string]> = [
  [
    "§ 17561(a), a rental that the federal return treats as nonpassive for a professional",
    some((one, facts) => facts.professional && one.kind === "UseOfRealEstate" && one.material),
  ],
  [
    "§ 17561(a), a professional's loss disallowed for California only",
    ({ facts, snapshot }) =>
      facts.professional && snapshot.results.some(({ unallowed }) => unallowed > 0),
    "a real estate professional with a rental loss above the allowance",
  ],
  [
    "§ 469(a)(1), a disallowed loss",
    ({ snapshot }) => snapshot.results.some(({ unallowed }) => unallowed > 0),
  ],
  [
    "§ 469(i)(1), the allowance stops at the loss of the rentals",
    (checked) => {
      const second = secondPart(checked);
      return second !== undefined && second.line9 < second.line8;
    },
  ],
  [
    "§ 469(i)(2), the full $25,000",
    (checked) => secondPart(checked)?.line9 === 25_000,
    "a rental loss above $25,000 with income up to $100,000",
  ],
  [
    "§ 469(i)(3)(A), the reduced limit is the allowance",
    (checked) => {
      const second = secondPart(checked);
      return second !== undefined && second.line9 === second.line8 && second.line8 < 25_000;
    },
    "a rental loss of $20,000 with income of $118,000",
  ],
  [
    "§ 469(i)(5)(A), $12,500 on a separate return",
    (checked) =>
      checked.facts.status === "married_filing_separately" && secondPart(checked) !== undefined,
    "a separate return of spouses who lived apart all year, with a rental loss",
  ],
  [
    "§ 469(i)(5)(B), no allowance for spouses who lived together",
    ({ facts }) => facts.status === "married_filing_separately" && !facts.livedApart,
    "a separate return of spouses who lived together, with a rental loss",
  ],
  [
    "§ 469(i)(1), a carried loss of a year without active participation",
    some((one) => one.active && !one.activeThen && carriedOf(one) > 0),
  ],
  [
    "§ 469(j)(4), two activities share the disallowed loss",
    ({ snapshot }) => snapshot.results.filter(({ unallowed }) => unallowed > 0).length > 1,
    "two rentals with losses above the allowance",
  ],
  [
    "26 CFR § 1.469-2(f)(6), income of a self-rental",
    some((one) => one.selfRental && netOf(one) > 0),
  ],
  [
    "§ 17561(c), a whole activity sold",
    some(({ disposition }) => disposition !== "Kept"),
    "a rental sold in 2025 with a carried California loss (the engine reports a gap)",
  ],
  [
    "§ 17561(f), a publicly traded partnership",
    some(({ publiclyTraded }) => publiclyTraded),
    "a Schedule K-1 of a publicly traded partnership (the engine reports a gap)",
  ],
  [
    "§ 469(j)(10), a rented home of § 280A(c)(5)",
    some(({ home }) => home),
    "a vacation home rented for 265 days and used for 100",
  ],
  [
    "§ 469(d)(2), a disallowed credit",
    ({ snapshot }) => snapshot.unallowedCredits.some((amount) => amount > 0),
  ],
  [
    "§ 469(j)(5), line 15 of FTB 3801-CR is the limit",
    (checked) => {
      const second = creditPart(checked);
      return (
        second !== undefined && second.line16 === second.line15 && second.line15 < second.line8
      );
    },
  ],
  [
    "§ 469(i)(3)(D), the loss uses a part of the limit before the credits",
    (checked) => {
      const second = creditPart(checked);
      return second !== undefined && second.line14 < second.line12;
    },
    "a rental loss and a research credit from a rental, with income below $150,000",
  ],
  [
    "§ 17561(d), a housing credit above line 6 plus line 16",
    ({ snapshot }) => {
      const { credits } = snapshot;
      return (
        credits !== undefined &&
        credits.line17 > credits.line6 + (credits.partII?.line16 ?? 0) &&
        credits.line7 > 0
      );
    },
  ],
  [
    "FTB 3801-CR line 7 is zero",
    ({ snapshot }) => snapshot.credits?.line7 === 0,
    "passive income with a tax above the passive credits",
  ],
  [
    "§ 469(j)(9), an election to add an unused credit to basis",
    ({ facts }) => facts.credits.some(({ election }) => election > 0),
    "a sale of a whole activity with an unused credit",
  ],
];

function reportRules(checked: Checked[]): void {
  console.log(
    "How many checked scenarios each rule binds on (0: only the returns below reach it):",
  );
  for (const [rule, test, taxpayer] of RULES) {
    const count = checked.filter(test).length;
    const who = count === 0 && taxpayer !== undefined ? `. To reach it: ${taxpayer}` : "";
    console.log(`  ${String(count).padStart(4)}  ${rule}${who}`);
  }
}

/* === Worked examples, on the module alone === */

const BUSINESS: Activity = {
  ...NOTHING_SPECIAL,
  key: "",
  name: "",
  kind: "TradeOrBusiness",
  items: [],
};
const RENTAL: Activity = { ...BUSINESS, kind: "UseOfRealEstate", active: true, activeThen: true };
const amounts = (
  income: number,
  deductions: number,
  carried = 0,
  more: Partial<Item> = {},
): Item => ({
  ...itemOf("OtherForm", 0, 0),
  income,
  deductions,
  carried,
  ...more,
});
const business = (...items: Item[]): Activity => ({ ...BUSINESS, items });
const rental = (...items: Item[]): Activity => ({ ...RENTAL, items });

const NO_FACTS: PassiveFacts = {
  status: "single",
  livedApart: false,
  professional: false,
  activities: [],
  credits: [],
  agi: 0,
  military: 0,
  tribalMilitary: 0,
  federalAllowance: 0,
  socialSecurity: 0,
  bondInterest: 0,
  adoption: 0,
  retirement: 0,
  studentLoan: 0,
  halfSeTax: 0,
  taxableIncome: 100_000,
  lumpSum: false,
};

interface Example {
  what: string;
  facts: Partial<PassiveFacts>;
  /* Lines 1a to 1c, 2a to 2c, and 6, 8 and 9. Undefined with no form FTB 3801. */
  form?: { line1?: Row; line2?: Row; partII?: [number, number, number] };
  /* [allowance, unallowed, unallowed of each item] of each activity. */
  rows: Array<[number, number, number[]?]>;
  schedules?: Partial<Record<"scheduleC" | "scheduleE" | "scheduleF", ScheduleResult>>;
  /* A clause that must reject the return: a wrong answer. */
  rejects?: string;
}

const NO_ROW: Row = [0, 0, 0];

/* The form's own sums, from its rows. */
function linesFrom({
  line1 = NO_ROW,
  line2 = NO_ROW,
  partII,
}: NonNullable<Example["form"]>): Lines {
  const line3 = netOfRow(line1) + netOfRow(line2);
  const line10 = line3 < 0 ? line1[0] + line2[0] : 0;
  const [line6, line8, line9] = partII ?? [0, 0, 0];
  return {
    line1,
    line1d: netOfRow(line1),
    line2,
    line2d: netOfRow(line2),
    line3,
    partII: partII && { line6, line8, line9 },
    line10,
    line11: line10 + line9,
  };
}

const withFacts = (facts: Partial<PassiveFacts>): PassiveFacts => ({ ...NO_FACTS, ...facts });

const snapshotFrom = ({ form, rows, schedules }: Omit<Example, "what" | "facts">): Snapshot => ({
  form: form && linesFrom(form),
  results: rows.map(([allowance, unallowed, byItem]) => ({
    allowance,
    unallowed,
    byItem: byItem ?? [unallowed],
  })),
  scheduleC: NO_SCHEDULE,
  scheduleE: NO_SCHEDULE,
  scheduleF: NO_SCHEDULE,
  ...schedules,
  unallowedCredits: [],
});

const onE = (federal: number): Partial<Item> => ({
  schedule: "ScheduleE",
  federalNow: federal,
  federal,
});
const sheet = (california: number, federal: number): ScheduleResult => ({
  worksheet: { c: california, d: federal, e: california - federal },
  a: federal,
  b: Math.max(0, federal - california),
  c: Math.max(0, california - federal),
});
const withoutSheet = (california: number, federal: number) => ({
  ...sheet(california, federal),
  worksheet: undefined,
});

const SOLD = { ...RENTAL, disposition: "SoldInFull" as const };
const PARTNERSHIP = { ...BUSINESS, publiclyTraded: true };
const SOLD_AT_A_GAIN = [
  { ...SOLD, items: [amounts(0, 0, 60_000), amounts(20_000, 0)] },
  business(amounts(0, 50_000)),
];
const TWO_BUSINESSES = {
  activities: [
    business(amounts(50_000, 0, 0, { schedule: "ScheduleC", federal: 40_000 })),
    business(amounts(30_000, 0, 0, onE(30_000))),
  ],
};
/*
 * 26 CFR 1.469-9(j)(2): other income of $50,000, a rental X with a loss of $20,000 and $100,000 carried, and a
 * rental Y with $40,000. The federal return allows $85,000 of X's losses: this year's $20,000, $40,000 against
 * Y, and $25,000 of allowance.
 */
const PROFESSIONAL = {
  professional: true,
  activities: [
    {
      ...rental(amounts(0, 20_000, 100_000, { federalNow: -20_000, federal: -85_000 })),
      material: true,
    },
    { ...rental(amounts(40_000, 0, 0, { federalNow: 40_000, federal: 40_000 })), active: false },
  ],
  agi: 5_000,
  federalAllowance: 25_000,
};

/* A rental loss of $30,000. With nothing allowed the federal amount is $130,000. */
const RENTAL_LOSS_AT_130_000 = { activities: [rental(amounts(0, 30_000))], agi: 130_000 };

const EXAMPLES: Example[] = [
  {
    what: "a rental sold in full: $20,000 this year, $60,000 carried for California, federal -$40,000. All $60,000 is allowed",
    facts: {
      activities: [{ ...SOLD, items: [amounts(20_000, 0, 60_000, onE(-40_000))] }],
      agi: 400_000,
    },
    rows: [[0, 0]],
    schedules: { scheduleE: withoutSheet(-40_000, -40_000) },
  },
  {
    what: "the same sale with $40,000 carried on and added to California income",
    facts: {
      activities: [{ ...SOLD, items: [amounts(20_000, 0, 60_000, onE(-40_000))] }],
      agi: 400_000,
    },
    form: { line1: [20_000, 0, 60_000], partII: [400_000, 0, 0] },
    rows: [[0, 40_000]],
    schedules: { scheduleE: sheet(0, -40_000) },
    rejects: "469(a)(1)/unallowed",
  },
  {
    what: "CA17561-C-SALE-GAIN: a gain of $20,000 on the sale, $60,000 carried, and another passive loss of $50,000",
    facts: { activities: SOLD_AT_A_GAIN },
    form: { line2: [0, 50_000, 0] },
    rows: [
      [0, 0, [0, 0]],
      [0, 50_000],
    ],
  },
  {
    what: "the same with the gain set against the other loss (the reading not followed)",
    facts: { activities: SOLD_AT_A_GAIN },
    form: { line1: [20_000, 0, 0], line2: [0, 50_000, 0] },
    rows: [
      [0, 0, [0, 0]],
      [0, 30_000],
    ],
    rejects: "469(d)(1)/3801 L3",
  },
  {
    what: "Form 8582 instructions, Example 1: a rental sold with an overall gain of $75",
    facts: { activities: [{ ...SOLD, items: [amounts(0, 2_800, 12_650), amounts(15_525, 0)] }] },
    form: { line1: [15_525, 2_800, 12_650] },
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
    form: { line2: [2_000, 0, 10_000] },
    rows: [[0, 8_000]],
  },
  {
    what: "§ 469(g)(1)(B), a sale to a related person releases nothing",
    facts: {
      activities: [{ ...business(amounts(0, 0, 5_000)), disposition: "SoldToRelatedPerson" }],
    },
    form: { line2: [0, 0, 5_000] },
    rows: [[0, 5_000]],
  },
  {
    what: "a professional's rentals are passive: $80,000 of loss, $25,000 of allowance, $55,000 carried on",
    facts: PROFESSIONAL,
    form: { line1: [0, 20_000, 100_000], line2: [40_000, 0, 0], partII: [50_000, 25_000, 25_000] },
    rows: [
      [25_000, 55_000],
      [0, 0],
    ],
  },
  {
    what: "the same rentals as the federal return figures them: this year's $20,000 nonpassive (26 CFR 1.469-9(j)(2))",
    facts: PROFESSIONAL,
    form: { line1: [0, 0, 100_000], line2: [40_000, 0, 0], partII: [50_000, 25_000, 25_000] },
    rows: [
      [25_000, 35_000],
      [0, 0],
    ],
    rejects: "469(i)(1)/3801 L1b",
  },
  {
    what: "the same professional with the losses of earlier years added back twice: $115,000 on line 6",
    facts: PROFESSIONAL,
    form: { line1: [0, 20_000, 100_000], line2: [40_000, 0, 0], partII: [115_000, 17_500, 17_500] },
    rows: [
      [17_500, 62_500],
      [0, 0],
    ],
    rejects: "469(i)(3)(E)/3801 L6",
  },
  {
    what: "§ 469(j)(10): a rented home with $5,000 of income and $3,000 carried from an earlier year. The $3,000 is carried on",
    facts: { activities: [{ ...rental(amounts(5_000, 0, 3_000)), home: true }], agi: 200_000 },
    form: { line1: [0, 0, 3_000], partII: [200_000, 0, 0] },
    rows: [[0, 3_000]],
  },
  {
    what: "the same home with its income set against the $3,000 (CA17561-HOME-INCOME)",
    facts: { activities: [{ ...rental(amounts(5_000, 0, 3_000)), home: true }], agi: 200_000 },
    rows: [[0, 0]],
    rejects: "469(a)(1)/unallowed",
  },
  {
    what: "a professional deducts a rental loss of $30,000 in full on the California return",
    facts: {
      professional: true,
      activities: [{ ...rental(amounts(0, 30_000, 0, onE(-30_000))), material: true }],
      agi: 170_000,
    },
    rows: [[0, 0]],
    schedules: { scheduleE: withoutSheet(-30_000, -30_000) },
    rejects: "3801 B/who must file",
  },
  {
    what: "the same professional by the law: $30,000 disallowed and added on Schedule CA line 5",
    facts: {
      professional: true,
      activities: [{ ...rental(amounts(0, 30_000, 0, onE(-30_000))), material: true }],
      agi: 170_000,
    },
    form: { line1: [0, 30_000, 0], partII: [200_000, 0, 0] },
    rows: [[0, 30_000]],
    schedules: { scheduleE: sheet(0, -30_000) },
  },
  {
    what: "the Board's partnership example (3801 instructions): $7,000 and a carried § 1231 loss of $5,000, federal $8,000",
    facts: {
      activities: [
        { ...PARTNERSHIP, items: [amounts(7_000, 0, 0, onE(8_000)), amounts(0, 0, 5_000)] },
      ],
    },
    rows: [[0, 0, [0, 0]]],
    schedules: { scheduleE: withoutSheet(7_000, 8_000) },
  },
  {
    what: "a publicly traded partnership's loss of $1,000 next to $1,000 of other passive income",
    facts: {
      activities: [{ ...PARTNERSHIP, items: [amounts(0, 1_000)] }, business(amounts(1_000, 0))],
    },
    rows: [
      [0, 1_000],
      [0, 0],
    ],
  },
  {
    what: "the same partnership loss set against the other income",
    facts: {
      activities: [{ ...PARTNERSHIP, items: [amounts(0, 1_000)] }, business(amounts(1_000, 0))],
    },
    form: { line2: [1_000, 1_000, 0] },
    rows: [
      [0, 0],
      [0, 0],
    ],
    rejects: "17561(f)/unallowed",
  },
  {
    what: "$10,000 more of Schedule C income for California, on Schedule CA line 3",
    facts: TWO_BUSINESSES,
    rows: [
      [0, 0],
      [0, 0],
    ],
    schedules: {
      scheduleC: withoutSheet(50_000, 40_000),
      scheduleE: withoutSheet(30_000, 30_000),
    },
  },
  {
    what: "the same $10,000 on Schedule CA line 5",
    facts: TWO_BUSINESSES,
    rows: [
      [0, 0],
      [0, 0],
    ],
    schedules: {
      scheduleC: { a: 40_000, b: 0, c: 0 },
      scheduleE: { a: 30_000, b: 0, c: 10_000 },
    },
    rejects: "17551(a)/Sch CA line 3 column C",
  },
  {
    what: "FTB Pub. 1100, example 27, step 1: a California resident's $3,000 suspended in 2023",
    facts: {
      activities: [
        business(amounts(2_000, 0)),
        business(amounts(0, 8_000)),
        business(amounts(3_000, 0)),
      ],
    },
    form: { line2: [5_000, 8_000, 0] },
    rows: [
      [0, 0],
      [0, 3_000],
      [0, 0],
    ],
  },
  {
    what: "FTB Pub. 1100, example 27, step 2: the $3,000 is allowed in 2024, and $6,000 is left",
    facts: {
      activities: [
        business(amounts(3_000, 0)),
        business(amounts(0, 1_000, 3_000)),
        business(amounts(7_000, 0)),
      ],
    },
    form: { line2: [10_000, 1_000, 3_000] },
    rows: [
      [0, 0],
      [0, 0],
      [0, 0],
    ],
  },
  {
    what: "26 CFR 1.469-1T(f)(2)(i)(D) Example 1, the $21,000 loss of three activities",
    facts: {
      activities: [
        business(amounts(7_000, 16_000)),
        business(amounts(4_000, 20_000)),
        business(amounts(12_000, 8_000)),
      ],
    },
    form: { line2: [4_000, 25_000, 0] },
    rows: [
      [0, 7_560],
      [0, 13_440],
      [0, 0],
    ],
  },
  {
    what: "26 CFR 1.163(j)-3(c)(5)(v), $160 disallowed of two deductions of one activity",
    facts: { activities: [business(amounts(500, 600), amounts(0, 60))] },
    form: { line2: [0, 160, 0] },
    rows: [[0, 160, [145, 15]]],
  },
  {
    what: "the same $160 shared by the net loss on each form (Part IX)",
    facts: { activities: [business(amounts(500, 600), amounts(0, 60))] },
    form: { line2: [0, 160, 0] },
    rows: [[0, 160, [100, 60]]],
    rejects: "469(j)(4)/within the activity",
  },
  {
    what: "§ 469(f)(1): $10,000 of income of a former passive activity against $40,000 carried",
    facts: { activities: [{ ...business(amounts(15_000, 5_000, 40_000)), material: true }] },
    form: { line2: [10_000, 0, 40_000] },
    rows: [[0, 30_000]],
  },
  {
    what: "§ 17561(c): the same former passive activity sold in full. All $40,000 is allowed",
    facts: {
      activities: [
        {
          ...business(amounts(15_000, 5_000, 40_000)),
          material: true,
          disposition: "SoldInFull",
        },
      ],
    },
    rows: [[0, 0]],
  },
  {
    what: "§ 469(g)(3): the same activity sold on installments, 20% of the gain this year. $6,000 of the $30,000 is released",
    facts: {
      activities: [
        {
          ...business(amounts(15_000, 5_000, 40_000)),
          material: true,
          disposition: { gainThisYear: 2_000, gainLeft: 10_000 },
        },
      ],
    },
    form: { line2: [10_000, 0, 34_000] },
    rows: [[0, 24_000]],
  },
  {
    what: "a joint return: wages of $120,000 and a rental loss of $31,000. $15,000 is allowed",
    facts: {
      status: "married_filing_jointly",
      activities: [rental(amounts(0, 31_000))],
      agi: 105_000,
      federalAllowance: 15_000,
    },
    form: { line1: [0, 31_000, 0], partII: [120_000, 15_000, 15_000] },
    rows: [[15_000, 16_000]],
  },
  {
    what: "§ 17140.5(d)(2): a tribal member with $30,000 of military pay in income of $130,000. The limit does not fall",
    facts: { ...RENTAL_LOSS_AT_130_000, tribalMilitary: 30_000 },
    form: { line1: [0, 30_000, 0], partII: [100_000, 25_000, 25_000] },
    rows: [[25_000, 5_000]],
  },
  {
    what: "the same with $30,000 of community pay of a spouse domiciled in another state",
    facts: {
      ...RENTAL_LOSS_AT_130_000,
      status: "married_filing_separately",
      livedApart: true,
      agi: 80_000,
      military: 30_000,
    },
    form: { line1: [0, 30_000, 0], partII: [50_000, 12_500, 12_500] },
    rows: [[12_500, 17_500]],
  },
  {
    what: "the tribal member with the military pay left in the income of the limit",
    facts: { ...RENTAL_LOSS_AT_130_000, tribalMilitary: 30_000 },
    form: { line1: [0, 30_000, 0], partII: [130_000, 10_000, 10_000] },
    rows: [[10_000, 20_000]],
    rejects: "469(i)(3)(E)/3801 L6",
  },
];

function workedExamples(tracker: SweepTracker): void {
  for (const { what, facts, rejects, ...rest } of EXAMPLES) {
    const found = check(withFacts(facts), snapshotFrom(rest));
    if (rejects !== undefined)
      tracker.recordNeg(
        found.some(({ clause }) => clause === rejects),
        `${what}: wanted ${rejects}, got ${texts(found) || "no violation"}`,
      );
    else if (found.length === 0) tracker.recordPass();
    else tracker.recordFail(`example, ${what}: ${texts(found)}`);
  }
  console.log(`Worked examples on the module: ${EXAMPLES.length}`);
}

const ABOVE_THE_TABLE = 300_000;

/* The passive income in $300,000 of a single person's taxable income that has a tax of `tax`. */
function incomeWithTax(tax: number): number {
  const taxOn = (income: number) => caTaxOnTaxableIncome(income, "single") ?? 0;
  for (let income = 0; income <= ABOVE_THE_TABLE; income += 1)
    if (taxOn(ABOVE_THE_TABLE) - taxOn(ABOVE_THE_TABLE - income) === tax) return income;
  throw new Error(`no income has a tax of ${tax}`);
}

const RESEARCH: Credit = {
  key: "",
  kind: "Research",
  current: 0,
  carried: 0,
  election: 0,
  rental: false,
  active: false,
  activeThen: false,
  before1990: false,
};
const HOUSING: Credit = { ...RESEARCH, kind: "LowIncomeHousing", rental: true };

/* One credit on line 3 or line 4 of form FTB 3801-CR, with a tax on passive income and what line 17 allows. */
function checkOneCredit(credit: Credit, line6: number, line17: number): Violation[] {
  const none: CreditLine = [0, 0, 0];
  const own: CreditLine = [credit.current, 0, credit.current];
  const isHousing = credit.kind === "LowIncomeHousing";
  const credits: CreditLines = {
    lines: [none, none, isHousing ? own : none, isHousing ? none : own],
    line5: credit.current,
    line6,
    line7: Math.max(0, credit.current - line6),
    line17,
  };
  const activities = [business(amounts(incomeWithTax(line6), 0))];
  const snapshot = {
    ...snapshotFrom({ rows: [[0, 0]] }),
    credits,
    unallowedCredits: [Math.max(0, credit.current - line17)],
  };
  return check(
    withFacts({ activities, credits: [credit], taxableIncome: ABOVE_THE_TABLE }),
    snapshot,
  );
}

function creditExamples(tracker: SweepTracker): void {
  const cases: Array<[Credit, line6: number, right: number, wrong: number]> = [
    [{ ...HOUSING, current: 9_000 }, 1_000, 9_000, 1_000],
    [{ ...RESEARCH, current: 9_000 }, 1_000, 1_000, 9_000],
    [{ ...RESEARCH, current: 1_000 }, 5_000, 1_000, 5_000],
  ];
  console.log("Form FTB 3801-CR line 17, on the module:");
  for (const [credit, line6, right, wrong] of cases) {
    const what = `${credit.kind} credit of ${credit.current}, line 6 ${line6}: line 17 is ${right}, not ${wrong}`;
    const found = checkOneCredit(credit, line6, right);
    if (found.length === 0) tracker.recordPass();
    else tracker.recordFail(`${what}: ${texts(found)}`);
    const rejected = checkOneCredit(credit, line6, wrong);
    tracker.recordNeg(
      rejected.some(({ clause }) => clause === "469(a)(1)/3801-CR L17"),
      what,
    );
    console.log(`  - ${what}`);
  }
}

/*
 * Line 6 of form FTB 3801-CR after the sale of an activity that is not passive this year, next to $60,000 of
 * passive income. "Reduce net passive income ... to the extent of the loss": of the carried loss only.
 */
const FORMER = { ...BUSINESS, material: true, items: [amounts(0, 10_000, 40_000)] };
const NOT_PASSIVE_THIS_YEAR: Array<
  [what: string, sold: Activity, carriedOn: number, passiveIncome: number, wrong: number]
> = [
  [
    "a former passive activity with a loss of $10,000 and $40,000 carried, sold in full",
    { ...FORMER, disposition: "SoldInFull" },
    0,
    20_000,
    10_000,
  ],
  [
    "the same with $15,000 of income and $5,000 of expenses: $30,000 of the carried loss is left",
    { ...FORMER, disposition: "SoldInFull", items: [amounts(15_000, 5_000, 40_000)] },
    0,
    30_000,
    20_000,
  ],
  [
    "the former passive activity sold on installments, 20% of the gain this year",
    { ...FORMER, disposition: { gainThisYear: 2_000, gainLeft: 10_000 } },
    32_000,
    20_000,
    18_000,
  ],
  [
    "a home of § 280A(c)(5) with $5,000 of income and $3,000 carried, sold in full",
    { ...RENTAL, home: true, disposition: "SoldInFull", items: [amounts(5_000, 0, 3_000)] },
    0,
    57_000,
    60_000,
  ],
];

function soldWhenNotPassive(tracker: SweepTracker): void {
  const taxOn = (income: number) => caTaxOnTaxableIncome(income, "single") ?? 0;
  const none: CreditLine = [0, 0, 0];
  const credit = { ...RESEARCH, current: 9_000 };
  for (const [what, sold, carriedOn, passiveIncome, wrong] of NOT_PASSIVE_THIS_YEAR) {
    const facts = withFacts({
      activities: [sold, business(amounts(60_000, 0))],
      credits: [credit],
      taxableIncome: ABOVE_THE_TABLE,
    });
    const line6Of = (net: number) => taxOn(ABOVE_THE_TABLE) - taxOn(ABOVE_THE_TABLE - net);
    const found = (net: number) => {
      const line6 = line6Of(net);
      const credits: CreditLines = {
        lines: [none, none, none, [9_000, 0, 9_000]],
        line5: 9_000,
        line6,
        line7: 9_000 - line6,
        line17: line6,
      };
      const form = carriedOn > 0 ? { line2: [60_000, 0, carriedOn] as Row } : undefined;
      const rows: Example["rows"] = [
        [0, 0],
        [0, 0],
      ];
      return check(facts, {
        ...snapshotFrom({ form, rows }),
        credits,
        unallowedCredits: [9_000 - line6],
      });
    };
    const text = `${what}: net passive income ${passiveIncome}, line 6 ${line6Of(passiveIncome)}`;
    const right = found(passiveIncome);
    if (right.length === 0) tracker.recordPass();
    else tracker.recordFail(`${text}: ${texts(right)}`);
    tracker.recordNeg(
      found(wrong).some(({ clause }) => clause === "469(d)(2)/3801-CR L6"),
      `${text}, not ${line6Of(wrong)}`,
    );
    console.log(`  - ${text}, not ${line6Of(wrong)}`);
  }
}

/*
 * CA3801CR-LINE13-NO-3801: income of $100,000, a rental loss of $20,000 that the allowance covers, so no form
 * FTB 3801, and a research credit of $2,000 from the rental. $5,000 of the limit is left, a tax of $465.
 */
function limitUsedOnce(tracker: SweepTracker): void {
  const taxableIncome = 80_000;
  const credit: Credit = {
    ...RESEARCH,
    current: 2_000,
    rental: true,
    active: true,
    activeThen: true,
  };
  const facts = withFacts({
    activities: [rental(amounts(0, 20_000, 0, onE(-20_000)))],
    credits: [credit],
    agi: 80_000,
    federalAllowance: 20_000,
    taxableIncome,
  });
  const taxOn = (income: number) => caTaxOnTaxableIncome(income, "single") ?? 0;
  const returnWith = (line14: number) => {
    const line15 = taxOn(taxableIncome) - taxOn(taxableIncome - line14);
    const line16 = Math.min(2_000, line15);
    const none: CreditLine = [0, 0, 0];
    const credits: CreditLines = {
      lines: [[2_000, 0, 2_000], none, none, none],
      line5: 2_000,
      line6: 0,
      line7: 2_000,
      partII: { line8: 2_000, line10: 100_000, line12: 25_000, line14, line15, line16 },
      line17: line16,
    };
    const schedules = { scheduleE: withoutSheet(-20_000, -20_000) };
    const snapshot = {
      ...snapshotFrom({ rows: [[0, 0]], schedules }),
      credits,
      unallowedCredits: [2_000 - line16],
    };
    return { line16, found: check(facts, snapshot) };
  };
  const [once, twice] = [returnWith(5_000), returnWith(25_000)];
  if (once.found.length === 0 && once.line16 === 465) tracker.recordPass();
  else tracker.recordFail(`the limit used once: ${once.line16}: ${texts(once.found)}`);
  tracker.recordNeg(
    twice.found.some(({ clause }) => clause === "469(a)(1)/3801-CR L17"),
    `the limit used twice: ${texts(twice.found)}`,
  );
  console.log(
    `  - no form FTB 3801, a covered rental loss of 20000 and a credit of 2000: line 17 is ${once.line16}, not ${twice.line16}`,
  );
}

/* === The engine's own functions on many made-up returns === */

/* The same numbers on each run. */
function numbersFrom(seed: number) {
  let state = seed;
  return (below: number) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % below;
  };
}

const MADE_UP = 400;
const LAW_IS_THE_REGULATION = "469(j)(4)/3801 Part VII";

/*
 * Form FTB 3801 lines 1a to 11 and Parts VI and VII, with up to four activities. The engine must agree,
 * except in how Part VII shares a loss when an activity has income in Part IV and a carried loss in Part V
 * (CA3801-PART-VII-LOSS).
 */
function madeUpLosses(tracker: SweepTracker): void {
  const next = numbersFrom(17_561);
  let agreed = 0;
  let byTheForm = 0;
  for (let round = 0; round < MADE_UP; round += 1) {
    const separate = next(4) === 0;
    const livedApart = next(2) === 0;
    const covered = !separate || livedApart;
    const activities = Array.from({ length: 1 + next(4) }, (_, index): Activity => {
      const net = next(60_000) - 40_000;
      const carried = next(2) === 0 ? 0 : next(20_000);
      const kind = next(3) === 0 ? BUSINESS : RENTAL;
      const active = kind === RENTAL && next(4) > 0;
      const activeThen = active && next(3) > 0;
      return {
        ...kind,
        key: String(index),
        active,
        activeThen,
        items: [itemOf("OtherForm", net, 0, carried)],
      };
    });
    const row = (one: Activity, part: "part4" | "part5", net: number, prior: number) => ({
      factKey: one.key,
      name: one.key,
      part,
      netIncome: Math.max(0, net),
      netLoss: Math.max(0, -net),
      priorUnallowedLoss: prior,
    });
    const rows = activities.flatMap((one) => {
      const [net, carried] = [netOf(one), carriedOf(one)];
      if (!one.active || !covered) return [row(one, "part5", net, carried)];
      if (one.activeThen || carried === 0) return [row(one, "part4", net, carried)];
      return [row(one, "part4", net, 0), row(one, "part5", 0, carried)];
    });
    const parts = {
      part4: rows.filter(({ part }) => part === "part4"),
      part5: rows.filter(({ part }) => part === "part5"),
    };
    const agi = next(120_000);
    const filer = { marriedFilingSeparately: separate, livedApartAllYear: livedApart };
    const lines = form3801Lines(parts, filer, agi);
    const allocation = allocateLosses(parts, lines.line3, lines.line9);
    const orZero = (amount: number | undefined) => amount ?? 0;
    const snapshot: Snapshot = {
      ...snapshotFrom({ rows: [] }),
      form: {
        line1: [orZero(lines.line1a), orZero(lines.line1b), orZero(lines.line1c)],
        line1d: orZero(lines.line1d),
        line2: [orZero(lines.line2a), orZero(lines.line2b), orZero(lines.line2c)],
        line2d: orZero(lines.line2d),
        line3: orZero(lines.line3),
        partII:
          lines.line4 === undefined
            ? undefined
            : {
                line6: orZero(lines.line6),
                line8: orZero(lines.line8),
                line9: orZero(lines.line9),
              },
        line10: orZero(lines.line10),
        line11: orZero(lines.line11),
        ratioParts: 100_000,
      },
      results: activities.map(({ key }) => {
        const unallowed = allocation?.part7.find(({ factKey }) => factKey === key)?.unallowed ?? 0;
        const allowance = allocation?.part6?.find(({ factKey }) => factKey === key)?.allowance ?? 0;
        return { allowance, unallowed, byItem: [unallowed] };
      }),
    };
    const status = separate ? "married_filing_separately" : "single";
    const found = check(withFacts({ status, livedApart, activities, agi }), snapshot);
    const mixed = activities.some(
      (one) => one.active && covered && !one.activeThen && netOf(one) > 0 && carriedOf(one) > 0,
    );
    if (found.length === 0) agreed += 1;
    else if (mixed && found.every(({ clause }) => clause === LAW_IS_THE_REGULATION)) byTheForm += 1;
    else tracker.recordFail(`made-up loss return ${round}: ${texts(found)}`);
  }
  if (agreed + byTheForm === MADE_UP) tracker.recordPass();
  console.log(
    `Made-up FTB 3801 returns, the engine's lines and shares: ${agreed} of ${MADE_UP} agree, ${byTheForm} differ in Part VII only (CA3801-PART-VII-LOSS)`,
  );
}

/* Form FTB 3801-CR lines 1c to 17 for credits on all four lines, with and without passive income and a loss. */
function madeUpCredits(tracker: SweepTracker): void {
  const next = numbersFrom(3_801);
  const STATUSES = [
    "single",
    "married_filing_jointly",
    "married_filing_separately",
    "head_of_household",
  ] as const;
  const reached = { line7Zero: 0, aboveLines6And16: 0, usedByLoss: 0 };
  for (let round = 0; round < MADE_UP; round += 1) {
    const status = STATUSES[next(4)];
    const separate = status === "married_filing_separately";
    const livedApart = next(2) === 0;
    const apart = separate && livedApart;
    const together = separate && !livedApart;
    const largest = next(3) === 0 ? 900 : 9_000;
    const amount = () => (next(3) === 0 ? 0 : next(largest));
    const amountsOf4 = Array.from({ length: 4 }, () => [amount(), amount()]);
    const credit = (index: number): Credit => ({
      key: String(index),
      kind: index === 1 || index === 2 ? "LowIncomeHousing" : "Research",
      current: amountsOf4[index][0],
      carried: amountsOf4[index][1],
      election: 0,
      rental: index < 3,
      active: index === 0,
      activeThen: index === 0,
      before1990: index === 1,
    });
    const income = next(2) === 0 ? 0 : next(80_000);
    const rentalLoss = income > 0 ? 0 : next(12_000);
    const taxableIncome = next(200_000);
    const agi = next(160_000);
    const activities =
      income > 0 ? [business(amounts(income, 0))] : [rental(amounts(0, rentalLoss))];
    const facts = withFacts({
      status,
      livedApart,
      credits: [0, 1, 2, 3].map(credit),
      activities,
      agi,
      taxableIncome,
    });
    const tax = (each: number) => caTaxOnTaxableIncome(Math.max(0, each), status) ?? 0;
    const taxAttributable = (each: number) => tax(taxableIncome) - tax(taxableIncome - each);
    const filer = { marriedFilingSeparately: separate, livedApartAllYear: livedApart };
    const lossRow = {
      factKey: "0",
      name: "0",
      netIncome: 0,
      netLoss: rentalLoss,
      priorUnallowedLoss: 0,
    };
    const parts =
      rentalLoss === 0
        ? { part4: [], part5: [] }
        : together
          ? { part4: [], part5: [{ ...lossRow, part: "part5" as const }] }
          : { part4: [{ ...lossRow, part: "part4" as const }], part5: [] };
    const loss = form3801Lines(parts, filer, agi);
    const zeroIsBlank = (each: number) => (each === 0 ? undefined : each);
    const sum4 = (column: 0 | 1) => total(amountsOf4.map((pair) => pair[column]));
    const placed = together
      ? { line4a: zeroIsBlank(sum4(0)), line4b: zeroIsBlank(sum4(1)) }
      : Object.fromEntries(
          amountsOf4.flatMap(([current, carried], index) => [
            [`line${index + 1}a`, zeroIsBlank(current)],
            [`line${index + 1}b`, zeroIsBlank(carried)],
          ]),
        );
    const lines = form3801CRLines(placed, {
      line6: income === 0 ? 0 : taxAttributable(income),
      livedWithSpouse: together,
      mfsApart: apart,
      magi: () => agi,
      form8582Line9: loss.line9 === 0 ? undefined : loss.line9,
      taxAttributable,
    }) as Record<string, number | undefined>;
    const at = (name: string) => lines[name] ?? 0;
    const creditLine = (index: number): CreditLine => [
      at(`line${index}a`),
      at(`line${index}b`),
      at(`line${index}c`),
    ];
    const credits: CreditLines = {
      lines: [creditLine(1), creditLine(2), creditLine(3), creditLine(4)],
      line5: at("line5"),
      line6: at("line6"),
      line7: at("line7"),
      partII:
        lines.line9 === undefined
          ? undefined
          : {
              line8: at("line8"),
              line10: at("line10"),
              line12: at("line12"),
              line14: at("line14"),
              line15: at("line15"),
              line16: at("line16"),
            },
      line17: at("line17"),
    };
    const unallowed = rentalLoss === 0 ? 0 : -(loss.line3 ?? 0) - (loss.line9 ?? 0);
    const partII: [number, number, number] | undefined =
      loss.line4 === undefined ? undefined : [loss.line6 ?? 0, loss.line8 ?? 0, loss.line9 ?? 0];
    const lossForm = together
      ? { line2: [0, rentalLoss, 0] as Row }
      : { line1: [0, rentalLoss, 0] as Row, partII };
    const snapshot: Snapshot = {
      ...snapshotFrom({
        form: rentalLoss === 0 ? undefined : lossForm,
        rows: [[loss.line9 ?? 0, unallowed]],
      }),
      credits,
      unallowedCredits: [0, 0, 0, 0],
    };
    // The shares of the credits are checked on the scenarios: this form prints none.
    const found = check(facts, snapshot).filter(
      ({ clause }) => !clause.startsWith("469(j)(4)/credit"),
    );
    if (found.length > 0) tracker.recordFail(`made-up credit return ${round}: ${texts(found)}`);
    if (credits.line7 === 0 && credits.line5 > 0) reached.line7Zero += 1;
    if (credits.line17 > credits.line6 + at("line16")) reached.aboveLines6And16 += 1;
    if (at("line13") > 0 && at("line14") > 0) reached.usedByLoss += 1;
  }
  if (Object.values(reached).every((count) => count > 0)) tracker.recordPass();
  else tracker.recordFail(`the made-up credits miss a rule: ${JSON.stringify(reached)}`);
  console.log(
    `Made-up FTB 3801-CR returns, the engine's lines: ${MADE_UP} compared; line 7 is zero on ${reached.line7Zero}, a housing credit above lines 6 and 16 on ${reached.aboveLines6And16}, a loss uses a part of the limit on ${reached.usedByLoss}`,
  );
}

/* === Scenarios with some facts changed: whole returns of the engine for rules that no scenario reaches === */

interface Edit {
  what: string;
  base: string;
  change?: Record<string, object>;
  add?: Record<string, unknown>;
  decide?: Record<string, unknown>;
  /* Facts taken from another scenario, each with some values changed. */
  copy?: { from: string; keys: string[]; change: object };
}

const CATEGORIES: Array<[RegExp, string]> = [
  [/^filing_status\./, "filing_status"],
  [/^business\./, "self_employment"],
  [/^(rental|ca_passive)\./, "rental"],
];

async function edited({ base, change = {}, add = {}, decide = {}, copy }: Edit): Promise<Scenario> {
  const scenario = await scenarioNamed(base);
  for (const key of Object.keys(change))
    if (factValue(scenario, key) === undefined) throw new Error(`${base} has no fact ${key}`);
  const facts = scenario.facts
    .filter(({ key }) => !(key in add))
    .map((fact) =>
      change[fact.key]
        ? { ...fact, value: { ...(fact.value as object), ...change[fact.key] } }
        : fact,
    );
  const added = Object.entries(add).map(([key, value]) => ({
    ...scenario.facts[0],
    id: key,
    category: CATEGORIES.find(([pattern]) => pattern.test(key))?.[1] ?? "other",
    key,
    value,
  }));
  const decisions = scenario.decisions.map((each) =>
    each.decisionKey in decide ? { ...each, decision: decide[each.decisionKey] } : each,
  );
  const stated = new Set(decisions.map(({ decisionKey }) => decisionKey));
  const decided = Object.entries(decide)
    .filter(([key]) => !stated.has(key))
    .map(([decisionKey, decision]) => ({
      ...decisions[0],
      id: decisionKey,
      decisionKey,
      decision,
    }));
  const other = copy === undefined ? undefined : await scenarioNamed(copy.from);
  const copied = (other?.facts ?? [])
    .filter(({ key }) => copy?.keys.includes(key))
    .map((fact) => ({ ...fact, value: { ...(fact.value as object), ...copy?.change } }));
  return {
    ...scenario,
    facts: [...facts, ...added, ...copied],
    decisions: [...decisions, ...decided],
  } as Scenario;
}

const ORIOLE = "rental.property.oriole-house";
const DAVIS = "rental.property.davis-duplex";
const ALMADEN = "rental.property.almaden-duplex";
const OLIVE = "rental.property.olive-house";
const LIVED_APART = "filing_status.lived_apart_from_spouse_all_year";
const PROFESSIONAL_KEY = "rental.real_estate_professional";
const CARRIED = "ca_passive.prior_year_unallowed_loss";
const SEPARATE = { "decisions.scope.filing_status": "married_filing_separately" };
const RUNS_IT = { materiallyParticipated: true, priorYearUnallowedLoss: 0 };
const NO_RENT = { rentsReceived: 0 };
const wages = (box1: number) => ({ "employer.guadalupe": { box1 } });

const CONSULTING = {
  owner: "taxpayer",
  activity: "Consulting",
  code: "541600",
  accountingMethod: "cash",
  grossReceipts: 20_000,
  materiallyParticipated: true,
  startedThisYear: false,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
  sellsGoods: false,
  paymentsRequire1099: false,
  qualifiedBusiness: false,
  specifiedService: false,
};

/* The engine and the module must agree on each. */
const EDITS: Edit[] = [
  {
    what: "a real estate professional: the rentals stay passive for California, and $8,300 is disallowed",
    base: "noal",
    change: { [ORIOLE]: RUNS_IT, [DAVIS]: RUNS_IT },
    add: { [PROFESSIONAL_KEY]: true },
  },
  {
    what: "a professional with a rental loss of $16,600 and a rental profit of $12,000: line 6 keeps the profit (CA17561-A-PROFESSIONAL-AGI)",
    base: "noal",
    change: {
      [ORIOLE]: { ...RUNS_IT, rentsReceived: 9_000 },
      [DAVIS]: { ...RUNS_IT, rentsReceived: 21_800 },
    },
    add: { [PROFESSIONAL_KEY]: true, [`${CARRIED}.oriole-house`]: 30_000 },
  },
  {
    what: "income of $118,000 and a rental loss of $20,000: the limit is $16,000, and nothing is left for the credits",
    base: "kiruna",
    change: { [ALMADEN]: NO_RENT },
  },
  {
    what: "a rental loss of $8,000 leaves $8,000 of the limit for the credits",
    base: "kiruna",
    change: { [ALMADEN]: { rentsReceived: 12_000 } },
  },
  {
    what: "income of $80,000 and a rental loss of $36,000: the full $25,000",
    base: "kiruna",
    change: { [ALMADEN]: { ...NO_RENT, expenses: { insurance: 30_000 } }, ...wages(80_000) },
  },
  {
    what: "a separate return, apart all year, income of $40,000 and a rental loss of $20,000: $12,500 (CA3801-MFS-CAP)",
    base: "kiruna",
    change: { [ALMADEN]: NO_RENT, ...wages(40_000) },
    add: { [LIVED_APART]: true },
    decide: SEPARATE,
  },
  {
    what: "a separate return of spouses who lived together: no allowance, and every credit on line 4",
    base: "kiruna",
    change: { [ALMADEN]: NO_RENT, ...wages(40_000) },
    add: { [LIVED_APART]: false },
    decide: SEPARATE,
  },
  {
    what: "a duplex rented for 5 days on average without material participation: a passive business",
    base: "kiruna",
    change: {
      [ALMADEN]: { averageCustomerUseDays: 5, materiallyParticipated: false, rentsReceived: 4_000 },
    },
  },
  {
    what: "passive credits of $300 with a tax of $1,302 on passive income: line 17 is $300",
    base: "leonin",
    change: {
      "ca_passive_credit.fulton-housing": { amount: 100 },
      "ca_passive_credit.fulton-housing-2024": { amount: 100 },
      "ca_passive_credit.kings-river-research": { amount: 100 },
    },
  },
  {
    what: "an election to add $300 of a carried credit to basis",
    base: "kiruna",
    change: {
      "ca_passive_credit.saratoga-orphan-drug-2024": {
        basisIncreaseElection: { propertyDescription: "Freezer", amount: 300 },
      },
    },
  },
];

/* The engine reports a gap on each, so no return prints a wrong amount. An entry with no gap fails. */
const GAPS: Edit[] = [
  {
    what: "§ 17561(c): a rental sold in full with a carried loss",
    base: "noal",
    change: { [ORIOLE]: { disposedOfEntirely: true } },
  },
  {
    what: "§ 17024.5(h)(2)(B): registered domestic partners with a rental loss",
    base: "reanne",
    copy: {
      from: "noal",
      keys: [ORIOLE],
      change: { owner: "taxpayer", priorYearUnallowedLoss: 0 },
    },
    add: {
      [`${CARRIED}.oriole-house`]: 0,
      [PROFESSIONAL_KEY]: false,
      "rental.payments_require_1099": false,
    },
  },
];

async function engineGaps(tracker: SweepTracker): Promise<void> {
  console.log("The engine reports a gap:");
  for (const edit of GAPS) {
    const scenario = await edited(edit);
    try {
      read(scenario, await wholeReturn(scenario));
      tracker.recordFail(`the engine reports no gap: ${edit.what}`);
    } catch (error) {
      if (!(error instanceof LeftOut)) throw error;
      tracker.recordPass();
      console.log(`  - ${edit.what} (${edit.base}): ${error.message.slice(0, 160)}`);
    }
  }
}

/*
 * Where the engine and the module differ. `amounts` must stay as listed: an entry that changes fails.
 *   - engine error: the law and the 2025 form agree, and the engine does something else.
 *   - 2025 form: the engine follows the form or its instructions, and the module follows the law.
 */
interface KnownDifference extends Edit {
  side: "engine error" | "2025 form";
  why: string;
  amounts: Array<[clause: string, law: number, engine: number]>;
}

/* Form FTB 3504: an enrolled member who lives on the reservation, with pay that is in the wages of kiruna. */
const TRIBAL_SERVICEMEMBER = {
  tribeName: "Example Rancheria",
  enrollmentNumber: "0001",
  federallyRecognizedCaliforniaTribe: true,
  residesInOwnTribesIndianCountry: true,
  residences: [{ reservation: "Example Rancheria", from: "2025-01-01", to: "2025-12-31" }],
  designee: { name: "Example Designee", title: "Chair" },
  exemptIncome: [{ source: "U.S. Navy", type: "military", amount: 20_000 }],
  propertiesOutsideIndianCountry: [],
};

const ADJUSTMENT_CLAUSE = "17551(a)/Sch CA line 5 column";
const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    side: "engine error",
    what: "a tribal member with $20,000 of military pay from a reservation in income of $118,000, a rental loss of $20,000 and credits",
    base: "kiruna",
    change: { [ALMADEN]: NO_RENT },
    add: { "ca_tribal_member.taxpayer": TRIBAL_SERVICEMEMBER },
    why: "§ 17140.5(d)(2) with CA17140_5-TRIBAL-MILITARY-PAY: FTB Pub. 1001 takes the pay off federal adjusted gross income before each percentage of it. The engine does so for the medical deduction only (schedule-ca/tribalExemption.ts), and says nothing on form FTB 3801. The whole loss is allowed; the engine disallows $4,000 of it, and $767 of the credits",
    amounts: [
      ["469(i)(3)(E)/3801 L6", 98_000, 118_000],
      ["469(i)(1)/3801 L9", 20_000, 16_000],
      ["469(a)(1)/unallowed", 0, 4_000],
      ["469(a)(1)/3801-CR L17", 6_267, 5_500],
    ],
  },
  {
    side: "engine error",
    what: "a professional's rental with $3,000 on Schedule E and a loss of $20,000 on the sale of its furniture",
    base: "leonin",
    change: {
      [OLIVE]: { ...RUNS_IT, rentsReceived: 15_400 },
      "employer.san-joaquin": { box1: 160_000 },
    },
    add: {
      [PROFESSIONAL_KEY]: true,
      "business_property_sale.olive-furniture": {
        description: "House furniture",
        kind: "section_1245",
        dateAcquired: "2019-06-03",
        dateSold: "2025-08-15",
        grossSalesPrice: 1_000,
        costOrOtherBasis: 30_000,
        depreciationAllowed: 9_000,
        rentalId: "olive-house",
      },
    },
    why: "section 469(d)(1) counts the loss on the sale, and the 3801 instructions send it through form FTB 3801. The federal return deducts it, because section 469(c)(7) applies there. The engine looks at Schedule E alone, sees no loss, files no form FTB 3801 and says nothing: California adjusted gross income is $143,000. The law disallows $17,000 and gives $160,000",
    amounts: [
      ["3801 B/who must file", 0, 17_000],
      ["469(a)(1)/unallowed", 17_000, 0],
      ["469(a)(1)/3801-CR L17", 2_400, 2_679],
    ],
  },
  {
    side: "engine error",
    what: "a home rented for 265 days and used for 100, with $31,836 of income, next to a rental loss of $6,000",
    base: "kiruna",
    change: { [ALMADEN]: { personalUseDays: 100, fairRentalDays: 265 } },
    why: 'section 469(j)(10): the items of a home of section 280A(c)(5) "shall not be taken into account". The engine leaves it off federal Form 8582 and puts it on form FTB 3801 (californiaPassive in 3801/californiaRentals.ts). California adjusted gross income is $5,918 too low, and $2,403 more of the passive credits is allowed',
    amounts: [
      ["469(d)(1)/3801 L3", -6_000, 25_836],
      ["469(a)(1)/unallowed", 5_918, 0],
      ["469(a)(1)/3801-CR L17", 5_508, 7_911],
    ],
  },
  {
    side: "engine error",
    what: "a duplex whose stated depreciation is $3,000 federal and $2,000 for California, next to a passive loss",
    base: "noal",
    change: { [DAVIS]: { californiaDepreciation: 2_000 } },
    why: "form FTB 3801 uses California amounts. With no form FTB 3801 the engine puts the $1,000 on Schedule CA line 5. With one it leaves the $1,000 out and says nothing (3801/californiaRentals.ts reads depreciation answers only). California adjusted gross income is $1,000 too low",
    amounts: [
      ["469(i)(1)/3801 L1a", 5_600, 4_600],
      ["469(d)(1)/3801 L3", -8_500, -9_500],
      ["17551(a)/Sch CA line 5 column C", 1_500, 500],
    ],
  },
  {
    side: "2025 form",
    what: "a rental with $4,600 of income and $12,000 carried from an inactive year, next to a rental loss of $16,600",
    base: "noal",
    change: { [DAVIS]: { activeParticipationWhenLossArose: false } },
    add: { [`${CARRIED}.davis-duplex`]: 12_000 },
    why: "CA3801-PART-VII-LOSS. The regulation shares the loss of $16,000 by the net loss of each activity. Part VII shares it by the loss of each part. Only what each rental carries on differs",
    amounts: [
      ["469(j)(4)/3801 Part VII", 10_362, 8_500],
      ["469(j)(4)/3801 Part VII", 5_638, 7_500],
    ],
  },
  {
    side: "2025 form",
    what: "a decision not to file form FTB 3801, with a rental loss of $8,000 that the allowance covers, and credits",
    base: "kiruna",
    change: { [ALMADEN]: { rentsReceived: 12_000 } },
    decide: { "decisions.scope.must_file_3801": false },
    why: "CA3801CR-LINE13-NO-3801. The return does not need form FTB 3801, so line 13 has no amount to take. The loss uses $8,000 of the $16,000 limit first, by section 469(i)(3)(D)(i). The engine gives the credits the whole limit, and $744 too much. Without the decision it files form FTB 3801 and has the law's amount",
    amounts: [
      ["469(i)(3)(D)/3801-CR L14", 8_000, 16_000],
      ["469(a)(1)/3801-CR L17", 6_243, 6_987],
    ],
  },
  {
    side: "2025 form",
    what: "self-employment profit of $20,000, wages of $90,000 and rental losses of $36,000",
    base: "kiruna",
    change: { [ALMADEN]: { ...NO_RENT, expenses: { insurance: 30_000 } }, ...wages(90_000) },
    add: { "business.consulting": CONSULTING },
    why: "CA3801-LINE6-SELF-EMPLOYMENT-TAX, open for a person. The statute does not leave half of self-employment tax ($1,413) out of the deductions",
    amounts: [
      ["469(i)(3)(E)/3801 L6", 108_587, 110_000],
      ["469(i)(1)/3801 L9", 20_707, 20_000],
    ],
  },
];

async function editedReturns(tracker: SweepTracker): Promise<Checked[]> {
  const agreed: Checked[] = [];
  const readEdit = async (edit: Edit) => {
    const scenario = await edited(edit);
    return read(scenario, await wholeReturn(scenario));
  };
  console.log("Scenarios with changed facts, where the engine agrees:");
  for (const edit of EDITS) {
    const checked = await readEdit(edit);
    const found = [
      ...check(checked.facts, checked.snapshot).map(describeViolation),
      ...checked.wrong,
    ];
    if (found.length === 0) tracker.recordPass();
    else tracker.recordFail(`${edit.what}: ${found.join("; ")}`);
    agreed.push(checked);
    console.log(`  - ${edit.what} (${edit.base})`);
  }
  console.log("KNOWN DIFFERENCES between the engine and the law that no scenario reaches:");
  for (const { side, why, amounts: listed, ...edit } of KNOWN_DIFFERENCES) {
    const { facts, snapshot } = await readEdit(edit);
    const found = check(facts, snapshot);
    console.log(`  - ${side}: ${edit.what} (${edit.base}): ${why}`);
    for (const one of found) console.log(`      ${describeViolation(one)}`);
    for (const [clause, law, engine] of listed) {
      const same = found.some(
        (one) => one.clause === clause && one.expected === law && one.actual === engine,
      );
      if (same) tracker.recordPass();
      else tracker.recordFail(`the known difference changed or went away: ${edit.what}: ${clause}`);
    }
  }
  return agreed;
}

/* === Returns that must fail === */

function negativeTests(tracker: SweepTracker, checked: Checked[]): void {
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
  const plus = (values: Row | CreditLine, at: number, by: number) =>
    values.map((value, index) => (index === at ? value + by : value)) as Row;

  // noal has two parts of form FTB 3801, the allowance, an unallowed loss and an addition on line 5.
  const noal = find("noal");
  const lines = noal.snapshot.form as Lines;
  const second = lines.partII as NonNullable<Lines["partII"]>;
  const form = (what: string, changed: Partial<Lines>, clause: string) =>
    rejects(
      `noal ${what}`,
      noal.facts,
      { ...noal.snapshot, form: { ...lines, ...changed } },
      clause,
    );
  const row = (what: string, changed: Partial<Result>, clause: string) => {
    const results = noal.snapshot.results.map((one, index) =>
      index === 0 ? { ...one, ...changed } : one,
    );
    rejects(`noal ${what}`, noal.facts, { ...noal.snapshot, results }, clause);
  };
  const adjustment = (what: string, changed: Partial<ScheduleResult>, clause: string) =>
    rejects(
      `noal ${what}`,
      noal.facts,
      { ...noal.snapshot, scheduleE: { ...noal.snapshot.scheduleE, ...changed } },
      clause,
    );
  const sums = noal.snapshot.scheduleE.worksheet as NonNullable<ScheduleResult["worksheet"]>;
  for (const by of [1_000, 1]) {
    ["a", "b", "c"].forEach((letter, at) => {
      form(
        `line 1${letter} + ${by}`,
        { line1: plus(lines.line1, at, by) },
        `469(i)(1)/3801 L1${letter}`,
      );
      form(
        `line 2${letter} + ${by}`,
        { line2: plus(lines.line2, at, by) },
        `469(d)(1)/3801 L2${letter}`,
      );
    });
    form(`line 1d + ${by}`, { line1d: lines.line1d + by }, "469(i)(1)/3801 L1d");
    form(`line 2d + ${by}`, { line2d: lines.line2d + by }, "469(d)(1)/3801 L2d");
    form(`line 3 + ${by}`, { line3: lines.line3 + by }, "469(d)(1)/3801 L3");
    form(
      `line 6 + ${by}`,
      { partII: { ...second, line6: second.line6 + by } },
      "469(i)(3)(E)/3801 L6",
    );
    form(
      `line 8 + ${by}`,
      { partII: { ...second, line8: second.line8 + by } },
      "469(i)(3)(A)/3801 L8",
    );
    form(
      `line 9 + ${by}`,
      { partII: { ...second, line9: second.line9 + by } },
      "469(i)(1)/3801 L9",
    );
    form(`line 10 + ${by}`, { line10: lines.line10 + by }, "469(d)(1)/3801 L10");
    form(`line 11 + ${by}`, { line11: lines.line11 + by }, "469(d)(1)/3801 L11");
    const [first] = noal.snapshot.results;
    row(`allowance share + ${by}`, { allowance: first.allowance + by }, "469(j)(4)/3801 Part VI");
    row(`unallowed loss + ${by}`, { unallowed: first.unallowed + by }, "469(j)(4)/3801 Part VII");
    adjustment(
      `2(c) + ${by}`,
      { worksheet: { ...sums, c: sums.c + by } },
      "3801 Step 4/Sch CA line 5 (c)",
    );
    adjustment(
      `2(d) + ${by}`,
      { worksheet: { ...sums, d: sums.d + by } },
      "3801 Step 4/Sch CA line 5 (d)",
    );
    adjustment(
      `2(e) + ${by}`,
      { worksheet: { ...sums, e: sums.e + by } },
      "3801 Step 4/Sch CA line 5 (e)",
    );
    const { a, b, c } = noal.snapshot.scheduleE;
    adjustment(`line 5 column A + ${by}`, { a: a + by }, `${ADJUSTMENT_CLAUSE} A`);
    adjustment(`line 5 column B + ${by}`, { b: b + by }, `${ADJUSTMENT_CLAUSE} B`);
    adjustment(`line 5 column C + ${by}`, { c: c + by }, `${ADJUSTMENT_CLAUSE} C`);
  }
  form("without Part II", { partII: undefined }, "469(i)(5)(B)/3801 Part II");
  adjustment("without the worksheet", { worksheet: undefined }, "3801 Step 4/Sch CA line 5");
  rejects(
    "noal without form FTB 3801",
    noal.facts,
    { ...noal.snapshot, form: undefined },
    "3801 B/who must file",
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
  facts("federal AGI + 1,000", { agi: noal.facts.agi + 1_000 }, "469(i)(3)(E)/3801 L6");
  facts("military pay of another state", { military: 1_000 }, "469(i)(3)(E)/3801 L6");
  facts("tribal military pay", { tribalMilitary: 1_000 }, "469(i)(3)(E)/3801 L6");
  facts("a negative amount of military pay", { military: -1 }, "facts");
  facts("an IRA deduction", { retirement: 1_000 }, "469(i)(3)(E)/3801 L6");
  facts("the federal allowance", { federalAllowance: 0 }, "469(i)(3)(E)/3801 L6");
  facts("a separate return", { status: "married_filing_separately" }, "469(i)(5)(B)/3801 Part II");
  activity("no active participation", { active: false }, "469(i)(1)/3801 L1b");
  activity("active participation then", { activeThen: true }, "469(i)(1)/3801 L1c");
  activity("a limited partner", { limitedPartner: true }, "469(i)(1)/3801 L1b");
  activity("sold in full", { disposition: "SoldInFull" }, "469(d)(1)/3801 L3");
  activity("a short stay", { averageDays: 7 }, "469(i)(1)/3801 L1b");
  activity("a vacation home", { home: true }, "469(d)(1)/3801 L3");
  activity("a publicly traded partnership", { publiclyTraded: true }, "17561(f)/unallowed");

  /*
   * § 17561(a). For the federal return, material participation of a professional takes a rental off Form
   * 8582. For California it changes no line of olver's return, and only the income limit of noal's.
   */
  const olver = find("olver");
  const asOther = check({ ...olver.facts, professional: false }, olver.snapshot);
  if (asOther.length === 0) tracker.recordPass();
  else tracker.recordFail(`olver without the professional answer: ${texts(asOther)}`);
  const asProfessional = check(
    {
      ...noal.facts,
      professional: true,
      activities: noal.facts.activities.map((one) => ({
        ...one,
        material: one.kind === "UseOfRealEstate",
      })),
    },
    noal.snapshot,
  );
  const limitOnly = ["469(i)(3)(E)/3801 L6", "469(i)(3)(A)/3801 L8", "469(i)(1)/3801 L9"];
  tracker.recordNeg(
    limitOnly.every((clause) => asProfessional.some((one) => one.clause === clause)) &&
      !asProfessional.some(({ clause }) => /L1|L2|L3|L10$/.test(clause) && !/L11$/.test(clause)),
    `noal as a professional: ${texts(asProfessional)}`,
  );
  const federalView = olver.facts.activities.map((one) => ({
    ...one,
    kind: "TradeOrBusiness" as const,
  }));
  rejects(
    "olver with the rentals nonpassive, as on the federal return",
    { ...olver.facts, activities: federalView },
    olver.snapshot,
    "469(i)(1)/3801 L1a",
  );
  const [shop, house, office] = olver.facts.activities;
  rejects(
    "olver with passive self-rental income",
    { ...olver.facts, activities: [shop, house, { ...office, selfRental: false }] },
    olver.snapshot,
    "469(i)(1)/3801 L1a",
  );

  // kiruna has credits on three lines, Part II and a disallowed credit.
  const kiruna = find("kiruna");
  const credits = kiruna.snapshot.credits as CreditLines;
  const creditsII = credits.partII as NonNullable<CreditLines["partII"]>;
  const creditForm = (what: string, changed: Partial<CreditLines>, clause: string) =>
    rejects(
      `kiruna ${what}`,
      kiruna.facts,
      { ...kiruna.snapshot, credits: { ...credits, ...changed } },
      clause,
    );
  const SECTION_OF_LINE = ["469(i)(1)", "17561(d)", "17561(d)", "469(d)(2)"];
  for (const by of [1_000, 1]) {
    SECTION_OF_LINE.forEach((section, line) => {
      ["a", "b", "c"].forEach((letter, at) => {
        const changed = credits.lines.map((each, index) =>
          index === line ? plus(each, at, by) : each,
        ) as CreditLines["lines"];
        const name = `L${line + 1}${letter}`;
        creditForm(`${name} + ${by}`, { lines: changed }, `${section}/3801-CR ${name}`);
      });
    });
    creditForm(`L5 + ${by}`, { line5: credits.line5 + by }, "469(d)(2)/3801-CR L5");
    creditForm(`L6 + ${by}`, { line6: credits.line6 + by }, "469(d)(2)/3801-CR L6");
    creditForm(`L7 + ${by}`, { line7: credits.line7 + by }, "469(d)(2)/3801-CR L7");
    creditForm(`L17 + ${by}`, { line17: credits.line17 + by }, "469(a)(1)/3801-CR L17");
    const inPartII: Array<[keyof typeof creditsII, string]> = [
      ["line8", "469(i)(1)/3801-CR L8"],
      ["line10", "469(i)(3)(E)/3801-CR L10"],
      ["line12", "469(i)(3)(A)/3801-CR L12"],
      ["line14", "469(i)(3)(D)/3801-CR L14"],
      ["line15", "469(j)(5)/3801-CR L15"],
      ["line16", "469(i)(1)/3801-CR L16"],
    ];
    for (const [name, clause] of inPartII)
      creditForm(
        `${name} + ${by}`,
        { partII: { ...creditsII, [name]: creditsII[name] + by } },
        clause,
      );
  }
  creditForm("without Part II", { partII: undefined }, "469(i)(1)/3801-CR Part II");
  creditForm(
    "a housing credit limited to lines 6 and 16",
    { line17: credits.line6 + creditsII.line16 },
    "469(a)(1)/3801-CR L17",
  );
  rejects(
    "kiruna without form FTB 3801-CR",
    kiruna.facts,
    { ...kiruna.snapshot, credits: undefined },
    "17561(b)/3801-CR",
  );
  const moved = kiruna.snapshot.unallowedCredits.map(
    (amount, index) => amount + [-100, 0, 100, 0, 0, 0][index],
  );
  rejects(
    "kiruna moves $100",
    kiruna.facts,
    { ...kiruna.snapshot, unallowedCredits: moved },
    "469(j)(4)/credit",
  );
  const creditFacts = (what: string, at: number, changed: Partial<Credit>, clause: string) =>
    rejects(
      `kiruna ${what}`,
      {
        ...kiruna.facts,
        credits: kiruna.facts.credits.map((one, index) =>
          index === at ? { ...one, ...changed } : one,
        ),
      },
      kiruna.snapshot,
      clause,
    );
  creditFacts(
    "a credit that § 17561(b) does not list",
    0,
    { kind: "OtherCredit" },
    "469(i)(1)/3801-CR L1a",
  );
  creditFacts("no active participation", 0, { active: false }, "469(i)(1)/3801-CR L1a");
  creditFacts("no active participation then", 1, { activeThen: false }, "469(i)(1)/3801-CR L1b");
  creditFacts("a housing credit from 1988", 2, { before1990: true }, "17561(d)/3801-CR L2a");
  creditFacts(
    "a research credit in place of housing",
    2,
    { kind: "Research" },
    "17561(d)/3801-CR L3a",
  );
  rejects(
    "kiruna taxable income of $50,000",
    { ...kiruna.facts, taxableIncome: 50_000 },
    kiruna.snapshot,
    "469(d)(2)/3801-CR L6",
  );
}

/* $1,000 more on each amount that the two forms print must not pass. */
const CHANGED = ["noal", "olver", "kiruna", "leonin"];

function changedAmounts(tracker: SweepTracker, kept: Map<string, [Scenario, Evaluated]>): void {
  let amountsChanged = 0;
  for (const name of CHANGED) {
    const [scenario, result] = kept.get(name) as [Scenario, Evaluated];
    const fields = { ...linesOf(result, FORM), ...linesOf(result, CREDIT_FORM) };
    const ids = Object.keys(fields).filter((fieldId) => typeof fields[fieldId] === "number");
    amountsChanged += ids.length;
    const passing = unnoticedChanges(result, ids, (changed) => {
      const { facts, snapshot, wrong } = read(scenario, changed);
      return wrong.length + check(facts, snapshot).length > 0;
    });
    tracker.recordNeg(passing.length === 0, `${name}, $1,000 more passes on ${passing.join(", ")}`);
  }
  console.log(`Amounts of the two forms changed by $1,000, all noticed: ${amountsChanged}`);
}

/* === The sweep === */

async function main(): Promise<void> {
  const tracker = new SweepTracker();
  const leftOut: string[] = [];
  const checked: Checked[] = [];
  const kept = new Map<string, [Scenario, Evaluated]>();
  let untouched = 0;
  const total540 = await forEachReturn(
    [RETURN_FORM, "form-540nr"],
    tracker,
    leftOut,
    (scenario, result) => {
      if (!files(result, RETURN_FORM)) {
        if (files(result, FORM) || files(result, CREDIT_FORM) || files(result, "schedule-e"))
          leftOut.push(
            `${scenario.name}: Form 540NR. The engine reports a gap for the two computations of form FTB 3801`,
          );
        else untouched += 1;
        return;
      }
      try {
        const found = read(scenario, result);
        const hasForm = found.snapshot.form !== undefined || found.snapshot.credits !== undefined;
        if (!hasForm && found.facts.activities.length + found.facts.credits.length === 0) {
          untouched += 1;
          return;
        }
        checked.push(found);
        if (CHANGED.includes(scenario.name)) kept.set(scenario.name, [scenario, result]);
        const violations = [
          ...check(found.facts, found.snapshot).map(describeViolation),
          ...found.wrong,
        ];
        if (violations.length === 0) tracker.recordPass();
        else tracker.recordFail(`${scenario.name}: ${violations.join("; ")}`);
      } catch (error) {
        if (!(error instanceof LeftOut)) throw error;
        leftOut.push(`${scenario.name}: ${error.message}`);
      }
    },
  );
  const with3801 = checked.filter(({ snapshot }) => snapshot.form !== undefined).length;
  const withCredits = checked.filter(({ snapshot }) => snapshot.credits !== undefined).length;
  console.log(
    `${total540} scenarios of 2025: ${checked.length} returns checked, ${with3801} with form FTB 3801 and ${withCredits} with form FTB 3801-CR; ${untouched} California returns with no rental, royalty, Schedule K-1 or passive credit`,
  );
  console.log(`Checked: ${checked.map(({ name }) => name).join(", ")}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  reportRules(checked);
  workedExamples(tracker);
  creditExamples(tracker);
  soldWhenNotPassive(tracker);
  limitUsedOnce(tracker);
  madeUpLosses(tracker);
  madeUpCredits(tracker);
  await editedReturns(tracker);
  await engineGaps(tracker);
  changedAmounts(tracker, kept);
  negativeTests(tracker, checked);
  tracker.finish("CA-17561");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
