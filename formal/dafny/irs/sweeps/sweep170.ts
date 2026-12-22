/*
 * IRC § 170, gifts to charity: checks Schedule A lines 11 to 14 of each 2025 scenario that files
 * Schedule A, with the module IRC_170_MultiTierCharity compiled to JavaScript.
 *
 *   npx tsx formal/dafny/irs/sweeps/sweep170.ts
 *
 * Where each field of `Facts` comes from:
 *   - Scenario facts: cashToPublicCharities, cashToOtherDonees, propertyStatedAsTotal, carryovers and
 *     carryoverOfForm8283Gift (`charitable.*`), and each gift (`charitable.noncash_gift.*`).
 *   - A scenario decision: electsReduction.
 *   - Engine amounts, because another section computes them:
 *       contributionBase: Form 1040 line 11b, adjusted gross income (§ 62).
 *       cashFromEntities: the Schedule K-1 cash gifts that the basis limit allows (§§ 704(d), 1366(d)).
 *
 *   - Constants, because no scenario fact states them: reasonableCause is false, and a carryover comes
 *     from 2024. Neither changes a 2025 line here.
 *
 * An answer that the scenario does not state is not guessed. The check runs once for each value the
 * answer can have (`READINGS`), and each run must pass. The return is one the answer does not change.
 *
 * What the scenarios do not reach. No limit of § 170(b)(1) binds on any scenario: each checked return
 * deducts every gift in full. So a scenario that passes says that the engine adds the gifts right, not
 * that its limits are right. The limits are compared on made-up mixes of gifts only. The run prints
 * the count for each limit, and the known differences between the engine and the law.
 *
 * Nothing checks these: a state tax credit received for a cash gift (26 CFR § 1.170A-1(h)(3)(i)), which
 * the engine does not ask, and whether a listed security is stock or a bond, which no fact says.
 *
 * What is checked (`ReturnSnapshot`) comes from the engine's lines, and from whether Form 8283 files.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import type { NoncashGiftFactValue } from "../../../../engine/src/facts/index.js";
import receiptsMod from "../../../../engine/src/federal/passThrough/receipts.js";
import giftCategoriesMod from "../../../../engine/src/federal/schedule-a/giftCategories.js";
import type { GiftsByLimit } from "../../../../engine/src/federal/schedule-a/giftLimits.js";
import giftLimitsMod from "../../../../engine/src/federal/schedule-a/giftLimits.js";
import filingInfoMod from "../../../../engine/src/filingInfo.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");
const { resolveFilingInfo } =
  filingInfoMod as typeof import("../../../../engine/src/filingInfo.js");
const { pub526Worksheet2 } =
  giftLimitsMod as typeof import("../../../../engine/src/federal/schedule-a/giftLimits.js");
const { giftLimitInputs } =
  giftCategoriesMod as typeof import("../../../../engine/src/federal/schedule-a/giftCategories.js");
const { receivedAmounts } =
  receiptsMod as typeof import("../../../../engine/src/federal/passThrough/receipts.js");

type FilingInfo = ReturnType<typeof resolveFilingInfo>;
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & { filingInfo: FilingInfo };

/* The engine's forms, and the answers its resolvers read from the facts and decisions. */
async function evaluate(scenario: Scenario): Promise<Evaluated> {
  const filingInfo = resolveFilingInfo({
    facts: scenario.facts,
    decisions: scenario.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
  });
  return { ...(await evaluateScenarioForms(scenario)), filingInfo };
}

/* The return includes the form. */
function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile !== undefined && mustFile.ok && mustFile.value;
}

const here = dirname(fileURLToPath(import.meta.url));
const formalRequire = createRequire(resolve(here, "../../../package.json"));

const { M, _dafny, BigNumber } = vm.runInNewContext(
  `${readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8")}
  ;({ M: IRC__170__MultiTierCharity, _dafny, BigNumber })`,
  { require: formalRequire, console, process, Buffer },
);

const int = (value: number) => new BigNumber(value);
const seq = (items: unknown[]) => _dafny.Seq.of(...items);

/*
 * ---------------------------------------------------------------------------
 * Facts, first as plain values in dollars, then as the module's datatypes
 * ---------------------------------------------------------------------------
 */

interface Gift {
  kind: string;
  toPublicCharity: boolean;
  toPrivateFoundation: boolean;
  fairMarketValue: number;
  valueAtFirstGift?: number;
  amountReceived: number;
  basis: number;
  heldOverOneYear: boolean;
  madeByDonor: boolean;
  ordinaryGainOnSale: number;
  unrelatedUse: boolean;
  disposedWithoutCertification: boolean;
  grossProceeds?: number;
  vehicleAcknowledged: boolean;
  goodUsedCondition: boolean;
  stateTaxCredit: number;
  similarItems: number;
  qualifiedAppraisal: boolean;
  appraisalAttached: boolean;
  reasonableCause: boolean;
  givenByEntity: boolean;
}

type Category =
  "cash" | "property" | "capitalGain" | "otherDonees" | "otherDoneesCapitalGain" | "conservation";
const CATEGORIES: Category[] = [
  "cash",
  "property",
  "capitalGain",
  "otherDonees",
  "otherDoneesCapitalGain",
  "conservation",
];

/* An unused amount of an earlier year. The last two are for the election of § 170(b)(1)(C)(iii). */
interface Carried {
  year: number;
  amount: number;
  afterReduction?: number;
  deductedBefore?: number;
}

interface GiftFacts {
  contributionBase: number;
  cashToPublicCharities: number;
  cashToOtherDonees: number;
  cashFromEntities: number;
  propertyStatedAsTotal: number;
  gifts: Gift[];
  electsReduction: boolean;
  carryovers: Partial<Record<Category, Carried[]>>;
  carryoverOfForm8283Gift: boolean;
}

interface Lines {
  line11: number;
  line12: number;
  line13: number;
  line14: number;
  form8283: boolean;
}

/* The module counts in cents. An amount with a fraction of a cent has no place there. */
function cents(dollars: number) {
  const amount = Math.round(dollars * 100);
  if (Math.abs(amount - dollars * 100) > 1e-6) {
    throw new Error(`${dollars} is not a whole number of cents`);
  }
  return int(amount);
}

function wholeDollars(value: number) {
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole number of dollars`);
  return int(value);
}

/* The year before: no scenario states the year of its carryover, and no line of the return prints it. */
const LAST_YEAR = 2024;

const giftOf = (gift: Gift) =>
  M.PropertyGift.create_PropertyGift(
    M.PropertyKind[`create_${gift.kind}`](),
    gift.toPublicCharity,
    gift.toPrivateFoundation,
    cents(gift.fairMarketValue),
    gift.valueAtFirstGift === undefined
      ? M.Fraction.create_FirstOrOnlyGift()
      : M.Fraction.create_LaterFraction(cents(gift.valueAtFirstGift)),
    cents(gift.amountReceived),
    cents(gift.basis),
    gift.heldOverOneYear,
    gift.madeByDonor,
    cents(gift.ordinaryGainOnSale),
    gift.unrelatedUse,
    gift.disposedWithoutCertification,
    gift.grossProceeds === undefined
      ? M.VehicleUse.create_UsedOrImprovedByDonee()
      : M.VehicleUse.create_SoldByDonee(cents(gift.grossProceeds)),
    gift.vehicleAcknowledged,
    gift.goodUsedCondition,
    cents(gift.stateTaxCredit),
    int(gift.similarItems),
    gift.qualifiedAppraisal,
    gift.appraisalAttached,
    gift.reasonableCause,
    gift.givenByEntity,
  );

function carryoversOf(carryovers: GiftFacts["carryovers"]) {
  const list = (category: Category) =>
    seq(
      (carryovers[category] ?? []).map(({ year, amount, afterReduction, deductedBefore }) =>
        category === "capitalGain"
          ? M.CapitalGainCarryover.create_CapitalGainCarryover(
              int(year),
              cents(amount),
              cents(afterReduction ?? amount),
              cents(deductedBefore ?? 0),
            )
          : M.Carryover.create_Carryover(int(year), cents(amount)),
      ),
    );
  return M.Carryovers.create_Carryovers(...CATEGORIES.map(list));
}

const factsOf = (facts: GiftFacts) =>
  M.Facts.create_Facts(
    wholeDollars(facts.contributionBase),
    cents(facts.cashToPublicCharities),
    cents(facts.cashToOtherDonees),
    cents(facts.cashFromEntities),
    cents(facts.propertyStatedAsTotal),
    seq(facts.gifts.map(giftOf)),
    facts.electsReduction,
    carryoversOf(facts.carryovers),
    facts.carryoverOfForm8283Gift,
  );

const snapshotOf = (lines: Lines, nextYear = M.NextYear.create_NotStated()) =>
  M.ReturnSnapshot.create_ReturnSnapshot(
    wholeDollars(lines.line11),
    wholeDollars(lines.line12),
    wholeDollars(lines.line13),
    wholeDollars(lines.line14),
    lines.form8283,
    nextYear,
  );

interface Violation {
  clause: string;
  text: string;
}

function check(facts: GiftFacts, lines: Lines, nextYear?: unknown): Violation[] {
  const found = M.__default.Check__IRC__170(factsOf(facts), snapshotOf(lines, nextYear));
  return Array.from({ length: found.length }, (_, index) => {
    const one = found[index];
    const clause = one.dtor_clause.toVerbatimString(false);
    const reason = one.dtor_reason.toVerbatimString(false);
    return {
      clause,
      text: `${clause} ${reason}: expected ${one.dtor_expected.toNumber()}, actual ${one.dtor_actual.toNumber()}`,
    };
  });
}

/*
 * ---------------------------------------------------------------------------
 * The facts of one scenario
 * ---------------------------------------------------------------------------
 */

/* One value for each answer that a scenario can leave unstated. */
interface Reading {
  donee: boolean;
  basisIsValue: boolean;
  held: boolean;
  stock: boolean;
  carryover: Category;
}

const EITHER = [true, false];
const READINGS: Reading[] = EITHER.flatMap((donee) =>
  EITHER.flatMap((basisIsValue) =>
    EITHER.flatMap((held) =>
      EITHER.flatMap((stock) =>
        CATEGORIES.map((carryover) => ({ donee, basisIsValue, held, stock, carryover })),
      ),
    ),
  ),
);

const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;

function amount(scenario: Scenario, key: string): number {
  const value = factValue(scenario, key);
  return typeof value === "number" ? value : 0;
}

/* A listed security can be stock or a bond, and the fact does not say which: the reading does. */
const KINDS: Record<
  Exclude<NoncashGiftFactValue["propertyType"], "publicly_traded_security">,
  string
> = {
  other_security: "OtherProperty",
  vehicle: "QualifiedVehicle",
  clothing_household: "ClothingOrHouseholdItem",
  art: "OtherTangiblePersonal",
  collectible: "OtherTangiblePersonal",
  equipment: "OtherTangiblePersonal",
  other: "OtherTangiblePersonal",
  real_estate: "OtherProperty",
  digital_asset: "OtherProperty",
  intellectual_property: "IntellectualProperty",
  inventory: "Inventory",
  conservation: "ConservationContribution",
};

const kindOf = ({ propertyType }: NoncashGiftFactValue, reading: Reading): string => {
  if (propertyType !== "publicly_traded_security") return KINDS[propertyType];
  return reading.stock ? "ListedStock" : "OtherListedSecurity";
};

const dayNumber = (text: string): number | undefined => {
  const [month, day, year] = text.split("/").map(Number);
  return year === undefined ? undefined : (year * 100 + month) * 100 + day;
};

/* § 1222: held more than 1 year. "Various" is a group held at least 12 months (Form 8283 instructions). */
function heldOverOneYear(gift: NoncashGiftFactValue): boolean | undefined {
  if (gift.dateAcquired?.trim().toLowerCase() === "various") return true;
  const acquired = gift.dateAcquired ? dayNumber(gift.dateAcquired) : undefined;
  const given = dayNumber(gift.contributionDate);
  if (acquired === undefined || given === undefined) return gift.heldOverOneYear;
  const ONE_YEAR = 10000;
  return given > acquired + ONE_YEAR;
}

const GIFT_KEY = "charitable.noncash_gift.";
const ALL_PUBLIC = "charitable.all_to_fifty_percent_organizations";

function giftsOf(scenario: Scenario, reading: Reading): Gift[] {
  const groups = new Map<string, number>();
  const groupNumber = (name: string) => {
    if (!groups.has(name)) groups.set(name, groups.size);
    return groups.get(name)!;
  };
  return scenario.facts
    .filter((fact) => fact.key.startsWith(GIFT_KEY))
    .map((fact) => ({
      slug: fact.key.slice(GIFT_KEY.length),
      gift: fact.value as NoncashGiftFactValue,
    }))
    .filter(({ gift }) => gift.carriedOverFromYear === undefined)
    .map(({ slug, gift }) => {
      const basis = gift.partialInterest
        ? gift.partialInterest.contributedInterestBasis
        : gift.costBasis;
      const later = (gift.partialInterest?.priorYearsDeduction ?? 0) > 0;
      const toPublicCharity =
        factValue(scenario, ALL_PUBLIC) === true ||
        (gift.fiftyPercentOrganization ?? reading.donee);
      return {
        kind: kindOf(gift, reading),
        toPublicCharity,
        toPrivateFoundation: gift.privateNonoperatingFoundation === true,
        fairMarketValue: gift.fairMarketValue,
        valueAtFirstGift: later ? gift.partialInterest?.valueAtInitialContribution : undefined,
        amountReceived: gift.bargainSaleAmountReceived ?? 0,
        basis: basis ?? (reading.basisIsValue ? gift.fairMarketValue : 0),
        heldOverOneYear: heldOverOneYear(gift) ?? reading.held,
        madeByDonor: gift.preparedByDonor === true,
        ordinaryGainOnSale: gift.depreciationRecapture ?? 0,
        unrelatedUse: gift.unrelatedUse === true,
        disposedWithoutCertification: gift.disposedWithoutCertification === true,
        grossProceeds: gift.vehicle?.fmvException ? undefined : gift.vehicle?.grossProceeds,
        vehicleAcknowledged: gift.vehicle?.acknowledgmentAttached === true,
        goodUsedCondition: gift.goodUsedCondition !== false,
        stateTaxCredit: gift.stateTaxCredit ?? 0,
        similarItems: groupNumber(gift.similarItemsGroup ?? fact(slug)),
        qualifiedAppraisal: gift.appraiser !== undefined,
        appraisalAttached:
          factValue(scenario, `attachment.form-8283.qualified-appraisal.${slug}`) !== undefined,
        reasonableCause: false,
        givenByEntity: gift.passThrough !== undefined,
      };
    });
}

/* A gift with no group stands alone, under its own key. */
const fact = (slug: string) => `${GIFT_KEY}${slug}`;

function readFacts(
  scenario: Scenario,
  result: Evaluated,
  contributionBase: number,
  reading: Reading,
): GiftFacts {
  const cash = amount(scenario, "charitable.cash");
  const allPublic = factValue(scenario, ALL_PUBLIC);
  const stated = factValue(scenario, "charitable.cash_to_other_organizations");
  const other =
    allPublic === true ? 0 : typeof stated === "number" ? stated : reading.donee ? 0 : cash;
  const gifts = giftsOf(scenario, reading);
  const reduced = "charitable.carryover_after_nol_carryback";
  const carried = amount(
    scenario,
    factValue(scenario, reduced) === undefined ? "charitable.carryover" : reduced,
  );
  const received = receivedAmounts(result.filingInfo.passThroughCharitable);
  return {
    contributionBase,
    cashToPublicCharities: cash - other,
    cashToOtherDonees: other,
    cashFromEntities: received.reduce((total, { item }) => total + (item.amount ?? 0), 0),
    /* The gifts, when listed, are the whole amount; the total then repeats them. */
    propertyStatedAsTotal: gifts.length > 0 ? 0 : amount(scenario, "charitable.noncash"),
    gifts,
    electsReduction: scenario.decisions.some(
      (decision) =>
        decision.decisionKey === "decisions.charitable.capital_gain_fifty_percent_election" &&
        decision.decision === true,
    ),
    carryovers: carried > 0 ? { [reading.carryover]: [{ year: LAST_YEAR, amount: carried }] } : {},
    carryoverOfForm8283Gift:
      factValue(scenario, "charitable.carryover_from_form_8283_gift") === true,
  };
}

/*
 * ---------------------------------------------------------------------------
 * The engine's lines
 * ---------------------------------------------------------------------------
 */

type Line = { value: number } | { gap: string } | { blank: true };

function lineOf(result: Evaluated, formId: string, fieldId: string): Line {
  assertCatalogFieldId(fieldId);
  const field = result.forms.get(formId)?.fields.find((one) => one.fieldId === fieldId)?.result;
  if (field?.ok && typeof field.value === "number") return { value: field.value };
  if (field && !field.ok && "unsupported" in field && field.unsupported)
    return { gap: field.reason };
  return { blank: true };
}

const LINE_11 = "schedule-a.0.line.11_gifts_cash_check";
const LINE_12 = "schedule-a.0.line.12_gifts_other_than_cash";
const LINE_13 = "schedule-a.0.line.13_gifts_carryover";
const LINE_14 = "schedule-a.0.line.14_total_gifts";

/* A line may be blank only when the taxpayer has not stated its gifts, and the engine asks for them. */
function blankLineProblem(scenario: Scenario, result: Evaluated): string | undefined {
  const parts: Array<[string, string]> = [
    [LINE_11, "charitable.cash"],
    [LINE_12, "charitable.noncash"],
    [LINE_13, "charitable.carryover"],
  ];
  const asked = result.forms.get("schedule-a")?.missingInputs ?? [];
  const wrong = parts.filter(
    ([line, key]) =>
      "blank" in lineOf(result, "schedule-a", line) &&
      (factValue(scenario, key) !== undefined || !asked.includes(key)),
  );
  return wrong.length === 0
    ? undefined
    : `${wrong.map(([line]) => line).join(", ")} blank, and the engine asks for no answer`;
}

const isGiftFact = (key: string) => key.startsWith("charitable.");

/* Why the return is not checked; undefined when it is. */
function whyLeftOut(scenario: Scenario, result: Evaluated): string | undefined {
  if (result.filingInfo.increasedStandardDeduction !== false) {
    return "Schedule A only adds a disaster loss to the standard deduction; lines 11 to 14 are not used";
  }
  const line14 = lineOf(result, "schedule-a", LINE_14);
  if ("gap" in line14) return `the engine reports a gap: ${line14.gap}`;
  const states =
    scenario.facts.some((one) => isGiftFact(one.key)) ||
    receivedAmounts(result.filingInfo.passThroughCharitable).length > 0;
  return "blank" in line14 && !states ? "the scenario states no gift answer" : undefined;
}

interface CheckedReturn {
  name: string;
  facts: GiftFacts;
  lines: Lines;
}

function checkScenario(
  scenario: Scenario,
  result: Evaluated,
  tracker: SweepTracker,
): CheckedReturn | undefined {
  const agi = lineOf(result, "form-1040", "form-1040.line.11b");
  const line14 = lineOf(result, "schedule-a", LINE_14);
  const blank = blankLineProblem(scenario, result);
  if (!("value" in agi) || !("value" in line14) || blank) {
    tracker.recordFail(`${scenario.name}: ${blank ?? "line 14 or adjusted gross income is blank"}`);
    return undefined;
  }
  const valueOf = (id: string) => {
    const line = lineOf(result, "schedule-a", id);
    return "value" in line ? line.value : 0;
  };
  const lines: Lines = {
    line11: valueOf(LINE_11),
    line12: valueOf(LINE_12),
    line13: valueOf(LINE_13),
    line14: line14.value,
    form8283: files(result, "form-8283"),
  };
  const facts = READINGS.map((reading) => readFacts(scenario, result, agi.value, reading));
  const problems = new Set(facts.flatMap((one) => check(one, lines)).map(({ text }) => text));
  if (problems.size > 0) {
    tracker.recordFail(`${scenario.name}: ${[...problems].join("; ")}`);
    return undefined;
  }
  tracker.recordPass();
  return { name: scenario.name, facts: facts[0], lines };
}

/*
 * ---------------------------------------------------------------------------
 * Returns that must fail
 * ---------------------------------------------------------------------------
 */

function mustReject(
  tracker: SweepTracker,
  what: string,
  clause: string,
  facts: GiftFacts,
  lines: Lines,
  nextYear?: unknown,
) {
  const clauses = check(facts, lines, nextYear).map((violation) => violation.clause);
  tracker.recordNeg(
    clauses.includes(clause),
    `${what}: found [${clauses.join(", ")}], not ${clause}`,
  );
}

function negativeTests(tracker: SweepTracker, checked: CheckedReturn[]) {
  const find = (what: string, test: (one: CheckedReturn) => boolean) => {
    const found = checked.find(test);
    if (!found) throw new Error(`No checked return ${what}, so its negative tests cannot run`);
    return found;
  };
  /* Gifts above 20 percent of income, with a gift that needs Form 8283. */
  const large = find(
    "has property above 20 percent of income",
    ({ facts, lines }) =>
      facts.gifts.length > 0 && lines.line14 > facts.contributionBase * 0.2 && lines.form8283,
  );
  const off = (change: Partial<Lines>) => ({ ...large.lines, ...change });
  mustReject(
    tracker,
    "line 11 + $1,000",
    "170(b)(1)/line 11",
    large.facts,
    off({ line11: large.lines.line11 + 1000 }),
  );
  mustReject(
    tracker,
    "line 12 + $1,000",
    "170(b)(1)/line 12",
    large.facts,
    off({ line12: large.lines.line12 + 1000 }),
  );
  mustReject(
    tracker,
    "line 12 + $1",
    "170(b)(1)/line 12",
    large.facts,
    off({ line12: large.lines.line12 + 1 }),
  );
  mustReject(
    tracker,
    "line 13 + $1,000",
    "170(d)(1)/line 13",
    large.facts,
    off({ line13: large.lines.line13 + 1000 }),
  );
  mustReject(
    tracker,
    "line 14 + $1,000",
    "170(a)(1)/line 14",
    large.facts,
    off({ line14: large.lines.line14 + 1000 }),
  );
  mustReject(tracker, "no Form 8283", "170(f)(11)(B)", large.facts, off({ form8283: false }));

  /* The same line 12, with a fact broken so that the gift deducts less or nothing. */
  const changeGifts = (one: CheckedReturn, change: (gift: Gift) => Gift) => ({
    ...one.facts,
    gifts: one.facts.gifts.map(change),
  });
  const rejectsLine12 = (what: string, one: CheckedReturn, change: (gift: Gift) => Gift) =>
    mustReject(
      tracker,
      `${one.name}, ${what}`,
      "170(b)(1)/line 12",
      changeGifts(one, change),
      one.lines,
    );
  rejectsLine12("no appraisal", large, (gift) => ({ ...gift, qualifiedAppraisal: false }));
  rejectsLine12("held one year or less", large, (gift) => ({ ...gift, heldOverOneYear: false }));
  const credited = find("has a state tax credit", ({ facts }) =>
    facts.gifts.some((gift) => gift.stateTaxCredit > 0),
  );
  rejectsLine12("no state tax credit", credited, (gift) => ({ ...gift, stateTaxCredit: 0 }));
  const vehicle = find("has a vehicle sold by the donee", ({ facts }) =>
    facts.gifts.some((gift) => gift.grossProceeds !== undefined),
  );
  rejectsLine12("no Form 1098-C", vehicle, (gift) => ({ ...gift, vehicleAcknowledged: false }));
  rejectsLine12("vehicle kept by the donee", vehicle, (gift) => ({
    ...gift,
    grossProceeds: undefined,
  }));

  const carried = find("has a carryover", ({ lines }) => lines.line13 > 0);
  mustReject(tracker, "the carryover left out", "170(d)(1)/line 13", carried.facts, {
    ...carried.lines,
    line13: 0,
    line14: carried.lines.line14 - carried.lines.line13,
  });
}

/*
 * ---------------------------------------------------------------------------
 * Returns that no scenario has: worked examples, and the engine's worksheet on many portfolios
 * ---------------------------------------------------------------------------
 */

const NO_GIFTS: GiftFacts = {
  contributionBase: 0,
  cashToPublicCharities: 0,
  cashToOtherDonees: 0,
  cashFromEntities: 0,
  propertyStatedAsTotal: 0,
  gifts: [],
  electsReduction: false,
  carryovers: {},
  carryoverOfForm8283Gift: false,
};

const lines = (line11: number, line12: number, line13: number): Lines => ({
  line11,
  line12,
  line13,
  line14: line11 + line12 + line13,
  form8283: true,
});

const PAINTING: Gift = {
  kind: "OtherTangiblePersonal",
  toPublicCharity: true,
  toPrivateFoundation: false,
  fairMarketValue: 20000,
  amountReceived: 0,
  basis: 20000,
  heldOverOneYear: true,
  madeByDonor: false,
  ordinaryGainOnSale: 0,
  unrelatedUse: false,
  disposedWithoutCertification: false,
  vehicleAcknowledged: false,
  goodUsedCondition: true,
  stateTaxCredit: 0,
  similarItems: 0,
  qualifiedAppraisal: true,
  appraisalAttached: false,
  reasonableCause: false,
  givenByEntity: false,
};
const STOCK: Gift = {
  ...PAINTING,
  kind: "ListedStock",
  fairMarketValue: 30000,
  basis: 0,
};

/* A car worth $800 that a church sells for $400. No Form 1098-C is on the return. */
const CAR: Gift = {
  ...PAINTING,
  kind: "QualifiedVehicle",
  fairMarketValue: 800,
  basis: 9000,
  grossProceeds: 400,
};

/*
 * § 170(f)(12)(A) and 170-F12A-CLAIMED-VALUE: line 12 for one car. Notice 2005-44
 * (https://www.irs.gov/pub/irs-drop/n-05-44.pdf) has the first three, as its Examples 1, 4 and 5.
 */
const CARS: ReadonlyArray<[what: string, car: Partial<Gift>, line12: number, wrong: number]> = [
  [
    "worth $1,300, sold for $1,000, with Form 1098-C",
    { fairMarketValue: 1300, grossProceeds: 1000, vehicleAcknowledged: true },
    1000,
    1300,
  ],
  ["worth $800, sold for $400, no Form 1098-C", {}, 500, 0],
  ["worth $450, sold for $400, no Form 1098-C", { fairMarketValue: 450 }, 450, 400],
  ["worth $800, basis $400, sold, no Form 1098-C", { basis: 400 }, 400, 0],
  [
    "worth $6,000, kept, no Form 1098-C",
    { fairMarketValue: 6000, grossProceeds: undefined },
    500,
    6000,
  ],
];

/* § 6050L(a)(2)(A): $5,000 counts all similar items. Each rug alone is worth $4,000. */
const RUG: Gift = {
  ...PAINTING,
  fairMarketValue: 4000,
  basis: 1000,
  disposedWithoutCertification: true,
  similarItems: 1,
};

/* What the module accepts for returns with a carryover, a limit or a missing proof. */
function workedExamples(tracker: SweepTracker) {
  const accepts = (what: string, facts: GiftFacts, expected: Lines, nextYear?: unknown) => {
    const found = check(facts, expected, nextYear);
    if (found.length === 0) tracker.recordPass();
    else tracker.recordFail(`example, ${what}: ${found.map(({ text }) => text).join("; ")}`);
  };
  const base = { ...NO_GIFTS, contributionBase: 100000 };

  /* Pub. 526, Carryovers, Example 2: $12,000 in all, and $2,000 of the foundation gift carries over. */
  const carries = M.NextYear.create_Stated(
    M.NextYearTotals.create_NextYearTotals(int(0), int(0), int(0), cents(2000), int(0), int(0)),
  );
  const example2 = {
    ...NO_GIFTS,
    contributionBase: 24000,
    cashToPublicCharities: 6000,
    cashToOtherDonees: 3000,
    carryovers: { capitalGain: [{ year: LAST_YEAR, amount: 5000 }] },
  };
  accepts("Pub. 526 Example 2", example2, lines(7000, 0, 5000), carries);
  mustReject(
    tracker,
    "Pub. 526 Example 2, nothing carried",
    "170(b)(1)(B)/carryover",
    example2,
    lines(7000, 0, 5000),
    M.NextYear.create_Stated(
      M.NextYearTotals.create_NextYearTotals(int(0), int(0), int(0), int(0), int(0), int(0)),
    ),
  );

  /* The carryover is part of the deduction. */
  const small = {
    ...base,
    cashToPublicCharities: 5000,
    carryovers: { property: [{ year: LAST_YEAR, amount: 10000 }] },
  };
  accepts("cash $5,000, carryover $10,000", small, lines(5000, 0, 10000));
  mustReject(
    tracker,
    "cash $5,000, carryover not deducted",
    "170(d)(1)/line 13",
    small,
    lines(5000, 0, 0),
  );

  /* This year's capital gain property comes before the carryover: $50,000 less $40,000 leaves $10,000. */
  const withStock = {
    ...base,
    propertyStatedAsTotal: 10000,
    gifts: [STOCK],
    carryovers: { property: [{ year: LAST_YEAR, amount: 20000 }] },
  };
  accepts("stock $30,000, carryover $20,000", withStock, lines(0, 40000, 10000));

  /* The carryover comes before this year's gift to a foundation. */
  const foundation = {
    ...base,
    cashToOtherDonees: 30000,
    carryovers: { property: [{ year: LAST_YEAR, amount: 40000 }] },
  };
  accepts("foundation $30,000, carryover $40,000", foundation, lines(10000, 0, 40000));

  /* A gift with no appraisal deducts nothing. */
  accepts("a $20,000 painting", { ...base, gifts: [PAINTING] }, lines(0, 20000, 0));
  const noAppraisal = { ...base, gifts: [{ ...PAINTING, qualifiedAppraisal: false }] };
  accepts("a $20,000 painting, no appraisal", noAppraisal, lines(0, 0, 0));
  mustReject(
    tracker,
    "a $20,000 painting, no appraisal, deducted",
    "170(b)(1)/line 12",
    noAppraisal,
    lines(0, 20000, 0),
  );

  /* One amount is right for each gift, and another one is not. */
  const line12Of = (what: string, gifts: Gift[], right: number, wrong: number) => {
    const facts = { ...base, gifts };
    accepts(what, facts, lines(0, right, 0));
    mustReject(tracker, `${what}, $${wrong}`, "170(b)(1)/line 12", facts, lines(0, wrong, 0));
  };
  for (const [what, car, right, wrong] of CARS) {
    line12Of(`a car ${what}`, [{ ...CAR, ...car }], right, wrong);
  }
  line12Of("two $4,000 rugs, sold in the year by the museum", [RUG, RUG], 2000, 8000);
  line12Of("two unlike $4,000 gifts", [RUG, { ...RUG, similarItems: 2 }], 8000, 2000);
}

/*
 * The examples of 26 CFR §§ 1.170A-8(f) and 1.170A-10, with the year of the example as 2025. The
 * regulations state the law of 1970, so each example runs only where 2025 law gives the same deduction:
 *   - Cash to a church is property here where 1970's 50 percent limit bound it, because cash now has a
 *     limit of 60 percent.
 *   - Examples 9, 10, 11, 14 and 15 reduce a gift by half its gain. The law now removes all of it, so
 *     these examples start from the reduced amounts that the regulation states.
 *   - Gifts to a foundation now have a carryover, so `otherDonees` differs from the regulation's "no
 *     carryover". Every other amount is the regulation's.
 * Left out, because the module takes a carryover as a stated amount and does not compute these:
 *   - 1.170A-10(b)(2) Example 2: a year with the standard deduction uses up a carryover.
 *   - 1.170A-10(d)(1) Examples 1 to 3: a net operating loss reduces a carryover.
 *   - 1.170A-10(d)(4): the division of a joint carryover between spouses, and a spouse's death. The two
 *     separate returns of its example run here, from the divided amounts.
 */
interface RegulationExample {
  name: string;
  base: number;
  cash?: number;
  property?: number;
  stock?: number;
  foundation?: number;
  otherStock?: number;
  gifts?: Gift[];
  elects?: boolean;
  carried?: GiftFacts["carryovers"];
  /* Lines 11, 12 and 13. */
  deducts: [number, number, number];
  next?: Partial<Record<Category, number>>;
}

const ago = (years: number, amount: number): Carried => ({ year: 2025 - years, amount });

function regulationExamples(): RegulationExample[] {
  const recapture: Gift = {
    ...PAINTING,
    kind: "OtherProperty",
    fairMarketValue: 60000,
    basis: 10000,
    ordinaryGainOnSale: 20000,
  };
  const refigured = (amount: number, deductedBefore: number) => ({
    capitalGain: [{ year: 2024, amount, afterReduction: 35000, deductedBefore }],
  });
  return [
    {
      name: "8(f) Ex. 1",
      base: 100000,
      cash: 40000,
      foundation: 30000,
      deducts: [50000, 0, 0],
      next: { otherDonees: 20000 },
    },
    {
      name: "8(f) Ex. 2",
      base: 100000,
      stock: 40000,
      foundation: 30000,
      deducts: [10000, 30000, 0],
      next: { capitalGain: 10000, otherDonees: 20000 },
    },
    {
      name: "8(f) Ex. 3, 1971",
      base: 10000,
      cash: 1000,
      stock: 11000,
      deducts: [1000, 3000, 0],
      next: { capitalGain: 8000 },
    },
    {
      name: "8(f) Ex. 4, 1971",
      base: 10000,
      cash: 3000,
      stock: 11000,
      deducts: [3000, 2000, 0],
      next: { capitalGain: 9000 },
    },
    {
      name: "8(f) Ex. 5",
      base: 20000,
      cash: 3000,
      stock: 5000,
      otherStock: 8500,
      deducts: [3000, 6000, 0],
      next: { otherDoneesCapitalGain: 7500 },
    },
    {
      name: "8(f) Ex. 6",
      base: 10000,
      cash: 5000,
      stock: 3000,
      deducts: [5000, 0, 0],
      next: { capitalGain: 3000 },
    },
    {
      name: "8(f) Ex. 7",
      base: 20000,
      property: 2000,
      stock: 8000,
      deducts: [0, 8000, 0],
      next: { capitalGain: 2000 },
    },
    {
      name: "8(f) Ex. 8",
      base: 11000,
      cash: 1000,
      stock: 3000,
      foundation: 2000,
      carried: { property: [ago(1, 5000)], capitalGain: [ago(1, 6000)] },
      deducts: [1000, 3000, 1500],
      next: { property: 3500, capitalGain: 6000, otherDonees: 2000 },
    },
    {
      name: "8(f) Ex. 9, 1971",
      base: 60000,
      property: 10500,
      elects: true,
      carried: refigured(45000, 15000),
      deducts: [0, 10500, 19500],
      next: { property: 500 },
    },
    {
      name: "8(f) Ex. 10, 1971",
      base: 62000,
      property: 10500,
      foundation: 2000,
      elects: true,
      carried: refigured(45000, 15000),
      deducts: [500, 10500, 20000],
      next: { otherDonees: 1500 },
    },
    {
      name: "8(f) Ex. 11, 1971",
      base: 60000,
      property: 10500,
      elects: true,
      carried: refigured(24000, 36000),
      deducts: [0, 10500, 0],
    },
    {
      name: "8(f) Ex. 12, 1970",
      base: 100000,
      stock: 50000,
      foundation: 20000,
      deducts: [0, 30000, 0],
      next: { capitalGain: 20000, otherDonees: 20000 },
    },
    {
      name: "8(f) Ex. 12, 1971",
      base: 40000,
      foundation: 5000,
      carried: { capitalGain: [ago(1, 20000)] },
      deducts: [0, 0, 12000],
      next: { capitalGain: 8000, otherDonees: 5000 },
    },
    {
      name: "8(f) Ex. 13",
      base: 100000,
      gifts: [recapture],
      deducts: [0, 30000, 0],
      next: { capitalGain: 10000 },
    },
    {
      name: "8(f) Ex. 14",
      base: 50000,
      cash: 2000,
      property: 35000,
      foundation: 3000,
      deducts: [2000, 23000, 0],
      next: { property: 12000, otherDonees: 3000 },
    },
    {
      name: "8(f) Ex. 15(a)",
      base: 100000,
      property: 30500,
      foundation: 23000,
      deducts: [19500, 30500, 0],
      next: { otherDonees: 3500 },
    },
    {
      name: "8(f) Ex. 15(b)",
      base: 100000,
      stock: 40000,
      foundation: 23000,
      deducts: [10000, 30000, 0],
      next: { capitalGain: 10000, otherDonees: 13000 },
    },
    {
      name: "10(b)(1) Ex. 1, 1970",
      base: 50000,
      property: 26500,
      foundation: 1000,
      deducts: [0, 25000, 0],
      next: { property: 1500, otherDonees: 1000 },
    },
    {
      name: "10(b)(1) Ex. 1, 1971",
      base: 40000,
      property: 19000,
      foundation: 600,
      carried: { property: [ago(1, 1500)] },
      deducts: [0, 19000, 1000],
      next: { property: 500, otherDonees: 600 },
    },
    {
      name: "10(b)(1) Ex. 2, 1971",
      base: 42000,
      property: 19000,
      foundation: 600,
      carried: { property: [ago(1, 1500)] },
      deducts: [500, 19000, 1500],
      next: { otherDonees: 100 },
    },
    {
      name: "10(b)(2) Ex. 1, 1970",
      base: 20000,
      property: 12000,
      deducts: [0, 10000, 0],
      next: { property: 2000 },
    },
    {
      name: "10(b)(2) Ex. 1, 1971",
      base: 30000,
      property: 13500,
      carried: { property: [ago(1, 2000)] },
      deducts: [0, 13500, 1500],
      next: { property: 500 },
    },
    {
      name: "10(b)(2) Ex. 3, 1972",
      base: 15000,
      property: 8000,
      carried: { property: [ago(2, 1000), ago(1, 900)] },
      deducts: [0, 7500, 0],
      next: { property: 2400 },
    },
    {
      name: "10(b)(2) Ex. 3, 1973",
      base: 10000,
      property: 3000,
      carried: { property: [ago(3, 1000), ago(2, 900), ago(1, 500)] },
      deducts: [0, 3000, 2000],
      next: { property: 400 },
    },
    {
      name: "10(b)(2) Ex. 3, 1974",
      base: 9000,
      property: 1500,
      carried: { property: [ago(2, 400)] },
      deducts: [0, 1500, 400],
    },
    {
      name: "10(c)(1) Ex. 1, 1970",
      base: 50000,
      cash: 20000,
      stock: 13000,
      deducts: [20000, 5000, 0],
      next: { capitalGain: 8000 },
    },
    {
      name: "10(c)(1) Ex. 1, 1971",
      base: 40000,
      cash: 5000,
      stock: 10000,
      carried: { capitalGain: [ago(1, 8000)] },
      deducts: [5000, 10000, 2000],
      next: { capitalGain: 6000 },
    },
    {
      name: "10(c)(1) Ex. 2, 1970",
      base: 50000,
      stock: 33000,
      deducts: [0, 15000, 0],
      next: { capitalGain: 18000 },
    },
    {
      name: "10(c)(1) Ex. 2, 1971",
      base: 40000,
      cash: 5000,
      stock: 10000,
      carried: { capitalGain: [ago(1, 18000)] },
      deducts: [5000, 10000, 2000],
      next: { capitalGain: 16000 },
    },
    {
      name: "10(c)(2) Ex., 1970",
      base: 10000,
      property: 2000,
      stock: 5000,
      deducts: [0, 5000, 0],
      next: { capitalGain: 2000 },
    },
    {
      name: "10(c)(2) Ex., 1971",
      base: 15000,
      property: 8500,
      carried: { capitalGain: [ago(1, 2000)] },
      deducts: [0, 7500, 0],
      next: { property: 1000, capitalGain: 2000 },
    },
    {
      name: "10(c)(2) Ex., 1972",
      base: 20000,
      stock: 7800,
      carried: { property: [ago(1, 1000)], capitalGain: [ago(2, 2000)] },
      deducts: [0, 6000, 1000],
      next: { capitalGain: 3800 },
    },
    {
      name: "10(c)(2) Ex., 1973",
      base: 15000,
      property: 14000,
      carried: { capitalGain: [ago(3, 2000), ago(1, 1800)] },
      deducts: [0, 7500, 0],
      next: { property: 6500, capitalGain: 3800 },
    },
    {
      name: "10(c)(2) Ex., 1974",
      base: 33000,
      property: 700,
      stock: 6400,
      carried: { property: [ago(1, 6500)], capitalGain: [ago(4, 2000), ago(2, 1800)] },
      deducts: [0, 7100, 9400],
      next: { capitalGain: 900 },
    },
    {
      name: "10(d)(4) Ex., H 1973",
      base: 70000,
      property: 14000,
      carried: { property: [ago(3, 6000)] },
      deducts: [0, 14000, 6000],
    },
    {
      name: "10(d)(4) Ex., W 1973",
      base: 50000,
      property: 10000,
      carried: { property: [ago(3, 4000)] },
      deducts: [0, 10000, 4000],
    },
  ];
}

function runRegulationExamples(tracker: SweepTracker): number {
  const examples = regulationExamples();
  for (const one of examples) {
    const shares = (value: number | undefined, toPublicCharity: boolean): Gift[] =>
      value === undefined ? [] : [{ ...STOCK, fairMarketValue: value, basis: 0, toPublicCharity }];
    const facts: GiftFacts = {
      ...NO_GIFTS,
      contributionBase: one.base,
      cashToPublicCharities: one.cash ?? 0,
      cashToOtherDonees: one.foundation ?? 0,
      propertyStatedAsTotal: one.property ?? 0,
      gifts: [...(one.gifts ?? []), ...shares(one.stock, true), ...shares(one.otherStock, false)],
      electsReduction: one.elects === true,
      carryovers: one.carried ?? {},
    };
    const next = M.NextYear.create_Stated(
      M.NextYearTotals.create_NextYearTotals(
        ...CATEGORIES.map((category) => cents(one.next?.[category] ?? 0)),
      ),
    );
    const found = check(facts, lines(...one.deducts), next);
    if (found.length === 0) tracker.recordPass();
    else
      tracker.recordFail(`26 CFR 1.170A-${one.name}: ${found.map(({ text }) => text).join("; ")}`);
  }
  return examples.length;
}

/*
 * The limits of § 170(b)(1), with a made-up taxpayer whom each one binds: income of $100,000 and one
 * gift. No scenario has such a taxpayer.
 */
interface Limit {
  name: string;
  pool: "cash" | "property" | "capitalGain" | "other" | "otherGain" | "conservation";
  taxpayer: string;
  facts: Partial<GiftFacts>;
  deducts: [number, number, number];
}

const LIMITS: Limit[] = [
  {
    name: "60%, cash to public charities, (G)",
    pool: "cash",
    taxpayer: "gives $70,000 in cash to a church and deducts $60,000",
    facts: { cashToPublicCharities: 70000 },
    deducts: [60000, 0, 0],
  },
  {
    name: "50%, property to public charities, (A)",
    pool: "property",
    taxpayer: "gives a museum a $55,000 painting that cost $55,000 and deducts $50,000",
    facts: { gifts: [{ ...PAINTING, fairMarketValue: 55000, basis: 55000 }] },
    deducts: [0, 50000, 0],
  },
  {
    name: "30%, capital gain property to public charities, (C)",
    pool: "capitalGain",
    taxpayer: "gives a church listed stock worth $40,000, held for years, and deducts $30,000",
    facts: { gifts: [{ ...STOCK, fairMarketValue: 40000 }] },
    deducts: [0, 30000, 0],
  },
  {
    name: "30%, other gifts to other donees, (B)",
    pool: "other",
    taxpayer: "gives $35,000 in cash to a private foundation and deducts $30,000",
    facts: { cashToOtherDonees: 35000 },
    deducts: [30000, 0, 0],
  },
  {
    name: "20%, capital gain property to other donees, (D)",
    pool: "otherGain",
    taxpayer: "gives a private foundation listed stock worth $25,000 and deducts $20,000",
    facts: {
      gifts: [
        { ...STOCK, fairMarketValue: 25000, toPublicCharity: false, toPrivateFoundation: true },
      ],
    },
    deducts: [0, 20000, 0],
  },
  {
    name: "50%, conservation contributions, (E)",
    pool: "conservation",
    taxpayer: "gives a land trust an easement worth $60,000 and deducts $50,000",
    facts: {
      gifts: [{ ...PAINTING, kind: "ConservationContribution", fairMarketValue: 60000, basis: 0 }],
    },
    deducts: [0, 50000, 0],
  },
];

/* The limit binds when the category deducts less than was given or carried into it. */
function binds(facts: GiftFacts, pool: Limit["pool"]): boolean {
  const built = factsOf(facts);
  const given = M.__default.PoolsOf(built)[`dtor_${pool}`];
  const taken = M.__default.Clause__170b1__Limits(
    M.__default.PoolsOf(built),
    built.dtor_contributionBase,
    int(2025),
  )[`dtor_${pool}`];
  const total = (one: typeof given) => one.dtor_now.plus(one.dtor_carried).toNumber();
  return total(taken) < total(given);
}

function reportLimits(tracker: SweepTracker, checked: CheckedReturn[]) {
  console.log("Scenarios on which each limit of section 170(b)(1) binds:");
  for (const limit of LIMITS) {
    const bound = checked.filter(({ facts }) => binds(facts, limit.pool)).map(({ name }) => name);
    console.log(
      `  - ${limit.name}: ${bound.length}${bound.length > 0 ? ` (${bound.join(", ")})` : ""}. Binds on a taxpayer with income of $100,000 who ${limit.taxpayer}.`,
    );
    const facts = { ...NO_GIFTS, contributionBase: 100000, ...limit.facts };
    const found = check(facts, lines(...limit.deducts));
    if (found.length === 0 && binds(facts, limit.pool)) tracker.recordPass();
    else tracker.recordFail(`limit ${limit.name}: ${found.map(({ text }) => text).join("; ")}`);
  }
}

/*
 * Where the engine differs from the module. No scenario reaches them, so no scenario fails. Each one
 * runs here on both sides, with income of $100,000. An entry that no longer differs fails: remove it.
 */
interface KnownDifference {
  what: string;
  why: string;
  gifts: Partial<NoncashGiftFactValue>[];
  /* The same gifts for the module, where a field differs from `foundationGift`. */
  module: Partial<Gift>;
  elects: boolean;
}

/* To a church, and held for years. */
const TO_CHURCH = { fiftyPercentOrganization: true, privateNonoperatingFoundation: false };
const RUG_FACT: Partial<NoncashGiftFactValue> = {
  ...TO_CHURCH,
  propertyType: "collectible",
  fairMarketValue: 4000,
  costBasis: 1000,
  preparedByDonor: false,
  unrelatedUse: false,
  disposedWithoutCertification: true,
  similarItemsGroup: "rugs",
};

const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    what: "land held for years, value $60,000, basis $25,000, to a private foundation",
    why: "section 170(b)(1)(D)(i): capital gain property to a foundation is under 20%, also when it deducts its basis. The engine uses 30% (giftCategories.ts isCapitalGainAtFmv)",
    gifts: [{ propertyType: "real_estate", fairMarketValue: 60000, costBasis: 25000 }],
    module: { kind: "OtherProperty" },
    elects: false,
  },
  {
    what: "a listed bond held for years, value $10,000, basis $2,000, to a private foundation",
    why: 'section 170(e)(5)(B): only "stock of a corporation" deducts its value. The engine treats every listed security as stock (reductions.ts toPrivateFoundation), and its fact does not tell them apart',
    gifts: [{ propertyType: "publicly_traded_security", fairMarketValue: 10000, costBasis: 2000 }],
    module: { kind: "OtherListedSecurity" },
    elects: false,
  },
  {
    what: "listed stock held for years, value $10,000, basis $2,000, to a private foundation, with the 50% election",
    why: "OPEN, for a tax professional (170-B1C3-ELECTION-SCOPE): the statute reduces all capital gain property, and Pub. 526 only gifts to 50% limit organizations",
    gifts: [{ propertyType: "publicly_traded_security", fairMarketValue: 10000, costBasis: 2000 }],
    module: { kind: "ListedStock" },
    elects: true,
  },
  {
    what: "a car worth $800 with a basis of $400, sold by the church for $300, no Form 1098-C",
    why: "170-F12A-CLAIMED-VALUE: a deduction of $500 or less needs no Form 1098-C. The engine compares the car's value with $500 and waits for the form (8283/deduction.ts vehicleLimit)",
    gifts: [
      {
        ...TO_CHURCH,
        propertyType: "vehicle",
        fairMarketValue: 800,
        costBasis: 400,
        vehicle: {
          vin: "X",
          acknowledgmentAttached: false,
          grossProceeds: 300,
          fmvException: false,
        },
      },
    ],
    module: { ...CAR, basis: 400, grossProceeds: 300 },
    elects: false,
  },
  {
    what: "two similar rugs, each worth $4,000 with a basis of $1,000, sold in the year by the museum with no certification",
    why: "section 6050L(a)(2)(A): the $5,000 counts all similar items, so each rug deducts its basis. The engine compares each rug alone (8283/reductions.ts disposedInYear)",
    gifts: [RUG_FACT, RUG_FACT],
    module: RUG,
    elects: false,
  },
];

const KNOWN_INCOME = 100000;

/* Schedule A line 12 as the engine figures it, to a private foundation unless the gift says another donee. */
function engineLine12({ gifts: stated, elects }: KnownDifference): number | undefined {
  const facts = stated.map((gift, index) => ({
    key: `${GIFT_KEY}known-${index}`,
    category: "charitable",
    value: {
      contributionDate: "06/01/2025",
      dateAcquired: "01/01/2010",
      depreciationRecapture: 0,
      fiftyPercentOrganization: false,
      privateNonoperatingFoundation: true,
      ...gift,
    },
  }));
  const inputs = {
    facts,
    factByKey: new Map<string, unknown>([
      ...facts.map((one) => [one.key, one.value] as const),
      [ALL_PUBLIC, false],
      ["charitable.cash", 0],
    ]),
    decisionByKey: new Map<string, unknown>([
      ["decisions.charitable.capital_gain_fifty_percent_election", elects],
    ]),
  } as unknown as Parameters<typeof giftLimitInputs>[0];
  const { gifts } = giftLimitInputs(inputs);
  return gifts && roundHalfUp(pub526Worksheet2(gifts, KNOWN_INCOME).noncash);
}

function moduleLine12({ gifts, module, elects }: KnownDifference): number {
  const foundationGift = { ...PAINTING, toPublicCharity: false, toPrivateFoundation: true };
  const facts = factsOf({
    ...NO_GIFTS,
    contributionBase: KNOWN_INCOME,
    electsReduction: elects,
    gifts: gifts.map((gift) => ({
      ...foundationGift,
      fairMarketValue: gift.fairMarketValue ?? 0,
      basis: gift.costBasis ?? 0,
      ...module,
    })),
  });
  const deduction = M.__default.Clause__170a1__Deduction(facts, int(2025));
  return M.__default.Line12(facts, deduction).toNumber();
}

function reportKnownDifferences(tracker: SweepTracker) {
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  for (const one of KNOWN_DIFFERENCES) {
    const [engine, law] = [engineLine12(one), moduleLine12(one)];
    const shown = engine === undefined ? "no amount" : `$${engine}`;
    console.log(`  - ${one.what}: engine ${shown}, module $${law}. ${one.why}.`);
    if (engine === law)
      tracker.recordFail(`known difference no longer differs, remove it: ${one.what}`);
  }
}

/* Every mix of these amounts, as a part of the base. The odd base gives limits with cents. */
const BASES = [0, 100000, 123457];
const PARTS = [0, 0.13, 0.35, 0.65];

/*
 * The engine's Pub. 526 Worksheet 2 (giftLimits.ts) against the module, on portfolios that no
 * scenario has. Each category of gifts takes each of the parts above.
 */
function worksheetPortfolios(tracker: SweepTracker): number {
  const mixes = (
    ["cash", "property", "gain", "otherCash", "otherProperty", "otherGain", "conservation"] as const
  ).reduce<Array<Record<string, number>>>(
    (all, name) => all.flatMap((mix) => PARTS.map((part) => ({ ...mix, [name]: part }))),
    [{}],
  );
  let count = 0;
  for (const contributionBase of BASES) {
    for (const mix of mixes) {
      const of = (name: string) => Math.round(mix[name] * 100000);
      const gifts: GiftsByLimit = {
        conservation: of("conservation"),
        capitalGainOther: of("otherGain"),
        cashOther: of("otherCash"),
        noncashOther: of("otherProperty"),
        capitalGainFifty: of("gain"),
        noncashFifty: of("property"),
        cashFifty: of("cash"),
      };
      const allowed = pub526Worksheet2(gifts, contributionBase);
      const land = (change: Partial<Gift>, similarItems: number): Gift => ({
        ...PAINTING,
        kind: "OtherProperty",
        ...change,
        appraisalAttached: true,
        similarItems,
      });
      const facts: GiftFacts = {
        ...NO_GIFTS,
        contributionBase,
        cashToPublicCharities: gifts.cashFifty,
        cashToOtherDonees: gifts.cashOther,
        propertyStatedAsTotal: gifts.noncashFifty,
        gifts: [
          land({ fairMarketValue: gifts.capitalGainFifty, basis: 0 }, 1),
          land(
            {
              fairMarketValue: gifts.noncashOther,
              basis: gifts.noncashOther,
              toPublicCharity: false,
            },
            2,
          ),
          land({ fairMarketValue: gifts.capitalGainOther, basis: 0, toPublicCharity: false }, 3),
          land(
            { kind: "ConservationContribution", fairMarketValue: gifts.conservation, basis: 0 },
            4,
          ),
        ].filter((gift) => gift.fairMarketValue > 0),
      };
      const found = check(facts, lines(roundHalfUp(allowed.cash), roundHalfUp(allowed.noncash), 0));
      count += 1;
      if (found.length > 0) {
        tracker.recordFail(
          `worksheet at income ${contributionBase}, ${JSON.stringify(gifts)}: ${found.map(({ text }) => text).join("; ")}`,
        );
      }
    }
  }
  return count;
}

/* As the engine rounds a line: to cents first, so that a float sum does not round the wrong way. */
const roundHalfUp = (value: number) => Math.floor(Math.round(value * 100) / 100 + 0.5);

async function main() {
  const tracker = new SweepTracker();
  const scenarios = (await loadScenarios()).filter((one) => one.taxYear === 2025 && !one.skip);
  const checked: CheckedReturn[] = [];
  const leftOut: string[] = [];
  let noScheduleA = 0;
  for (const scenario of scenarios) {
    const listsIt = scenario.forms.some((form) => form.formId === "schedule-a");
    const result = listsIt ? await evaluate(scenario) : undefined;
    if (!result || !files(result, "schedule-a")) {
      noScheduleA += 1;
      if (scenario.facts.some((one) => isGiftFact(one.key))) {
        leftOut.push(`${scenario.name}: states gifts and does not file Schedule A`);
      }
      continue;
    }
    const reason = whyLeftOut(scenario, result);
    if (reason) {
      leftOut.push(`${scenario.name}: ${reason}`);
      continue;
    }
    const passed = checkScenario(scenario, result, tracker);
    if (passed) checked.push(passed);
  }
  const returnsPassed = tracker.passed;
  console.log(`2025 scenarios: ${scenarios.length}. Do not file Schedule A: ${noScheduleA}.`);
  console.log(
    `Schedule A returns checked: ${returnsPassed + tracker.failed}, passed: ${returnsPassed}.`,
  );
  console.log(`  ${checked.map((one) => one.name).join(", ")}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const line of leftOut) console.log(`  - ${line}`);
  reportLimits(tracker, checked);
  const unlisted = checked.filter(({ facts }) => facts.propertyStatedAsTotal > 500);
  console.log(
    `Property over $500 stated as one total, so Form 8283 is not tested (the engine asks for each gift): ${unlisted.map((one) => one.name).join(", ") || "none"}`,
  );

  const beforeExamples = tracker.passed;
  workedExamples(tracker);
  console.log(`Worked examples passed: ${tracker.passed - beforeExamples}.`);
  console.log(`Regulation examples run: ${runRegulationExamples(tracker)}.`);
  console.log(`Worksheet 2 portfolios compared: ${worksheetPortfolios(tracker)}.`);
  negativeTests(tracker, checked);
  reportKnownDifferences(tracker);
  tracker.finish("IRC 170");
}

await main();
