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
 * What is checked (`ReturnSnapshot`) comes from the engine's lines, and from whether Form 8283 files.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import type { NoncashGiftFactValue } from "../../../../engine/src/facts/index.js";
import receiptsMod from "../../../../engine/src/federal/passThrough/receipts.js";
import type { GiftsByLimit } from "../../../../engine/src/federal/schedule-a/giftLimits.js";
import giftLimitsMod from "../../../../engine/src/federal/schedule-a/giftLimits.js";
import filingInfoMod from "../../../../engine/src/filingInfo.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");
const { resolveFilingInfo } =
  filingInfoMod as typeof import("../../../../engine/src/filingInfo.js");
const { pub526Worksheet2 } =
  giftLimitsMod as typeof import("../../../../engine/src/federal/schedule-a/giftLimits.js");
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

interface GiftFacts {
  contributionBase: number;
  cashToPublicCharities: number;
  cashToOtherDonees: number;
  cashFromEntities: number;
  propertyStatedAsTotal: number;
  gifts: Gift[];
  electsReduction: boolean;
  carryovers: Partial<Record<Category, number>>;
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
const CARRYOVER_YEAR = 2024;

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
  const list = (category: Category) => {
    const amount = carryovers[category] ?? 0;
    if (amount === 0) return seq([]);
    if (category !== "capitalGain") {
      return seq([M.Carryover.create_Carryover(int(CARRYOVER_YEAR), cents(amount))]);
    }
    /* The last two amounts are read only with the election, which no scenario makes. */
    return seq([
      M.CapitalGainCarryover.create_CapitalGainCarryover(
        int(CARRYOVER_YEAR),
        cents(amount),
        cents(amount),
        int(0),
      ),
    ]);
  };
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
  carryover: Category;
}

const READINGS: Reading[] = [true, false].flatMap((donee) =>
  [true, false].flatMap((basisIsValue) =>
    [true, false].flatMap((held) =>
      CATEGORIES.map((carryover) => ({ donee, basisIsValue, held, carryover })),
    ),
  ),
);

const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;

function amount(scenario: Scenario, key: string): number {
  const value = factValue(scenario, key);
  return typeof value === "number" ? value : 0;
}

const KINDS: Record<NoncashGiftFactValue["propertyType"], string> = {
  publicly_traded_security: "PubliclyTradedSecurity",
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
        kind: KINDS[gift.propertyType],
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
    carryovers: {
      [reading.carryover]:
        factValue(scenario, "charitable.carryover_after_nol_carryback") === undefined
          ? amount(scenario, "charitable.carryover")
          : amount(scenario, "charitable.carryover_after_nol_carryback"),
    },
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
  kind: "PubliclyTradedSecurity",
  fairMarketValue: 30000,
  basis: 0,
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
    carryovers: { capitalGain: 5000 },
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
  const small = { ...base, cashToPublicCharities: 5000, carryovers: { property: 10000 } };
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
    carryovers: { property: 20000 },
  };
  accepts("stock $30,000, carryover $20,000", withStock, lines(0, 40000, 10000));

  /* The carryover comes before this year's gift to a foundation. */
  const foundation = { ...base, cashToOtherDonees: 30000, carryovers: { property: 40000 } };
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
  const over = checked.filter(
    ({ facts, lines: printed }) => printed.line14 > facts.contributionBase * 0.2,
  );
  console.log(
    `Above 20% of income, where a limit can apply: ${over.map((one) => one.name).join(", ")}`,
  );

  const unlisted = checked.filter(({ facts }) => facts.propertyStatedAsTotal > 500);
  console.log(
    `Property over $500 stated as one total, so Form 8283 is not tested (the engine asks for each gift): ${unlisted.map((one) => one.name).join(", ") || "none"}`,
  );

  workedExamples(tracker);
  console.log(`Worked examples passed: ${tracker.passed - returnsPassed}.`);
  console.log(`Worksheet 2 portfolios compared: ${worksheetPortfolios(tracker)}.`);
  negativeTests(tracker, checked);
  tracker.finish("IRC 170");
}

await main();
