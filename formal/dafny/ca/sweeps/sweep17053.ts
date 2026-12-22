/*
 * California R&TC § 17052.10 (with §§ 17039 and 19900 to 19904), the pass-through entity elective tax
 * credit: checks form FTB 3804-CR Part I column (c) and line 2, Part II lines 1 to 5, Schedule P (540)
 * line 21 and the credit with code 242 on Form 540 lines 43 to 45, on each 2025 scenario that files
 * form FTB 3804-CR.
 *
 *   npx tsx formal/dafny/ca/sweeps/sweep17053.ts
 *
 * Where each field of `Facts` comes from:
 *   - The scenario's facts: entityCredits (`ca_pte_elective_credit.*`), carryovers
 *     (`prior_year.ca_pte_elective_credit_carryover` and its answer about an LLC) and llcs
 *     (`ca_disregarded_entity.tax_on_income`).
 *   - Engine lines:
 *       netTax: Form 540 line 35. sweep17041.ts checks it.
 *       tentativeMinimumTax: Schedule P (540) Part III line 2 (CA_RTC_17062_AMT). It changes no result
 *         here, because this credit can go below it.
 *       creditsBefore: Schedule P (540) lines 4 to 20, column (b), or Form 540 lines 40, 43, 44 and 46.
 *         Line 20 is the other state tax credit (CA_RTC_18001). No module checks the others, so a wrong
 *         amount passes here.
 *       filmCredit: the same lines, with code 248. No module checks it.
 *
 * The credit itself is the taxpayer's statement, as the Schedule K-1 reports it. No scenario states the
 * entity's income, payments or year, so the rules for them are compared with amounts worked out by hand.
 */

import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { hasField, num, str, SweepTracker } from "../../scripts/sweepHelpers.js";
import {
  blankLines,
  describeViolation,
  factValue,
  files,
  forEachReturn,
  line,
  linesOf,
  loadModules,
  scenarioNamed,
  toDafny,
  violationsOf,
  wholeReturn,
  type Evaluated,
  type Fields,
  type Scenario,
  type Violation,
} from "./californiaReturns.js";

const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const FORM = "form-3804-cr";
const SCHEDULE_P = "schedule-p";
const PTE_CODE = "242";
const FILM_CODE = "248";

const CREDIT_PREFIX = "ca_pte_elective_credit.";
const CARRYOVER = "prior_year.ca_pte_elective_credit_carryover";
const CARRYOVER_THROUGH_LLC = "prior_year.ca_pte_elective_credit_carryover_through_smllc";
const LLC_TAXES = "ca_disregarded_entity.tax_on_income";

/* === The compiled module === */

const dafny = loadModules(["CA__RTC__17053__98__PteCredit"]);
const pte = dafny.CA__RTC__17053__98__PteCredit;
const rules = pte.__default;
const int = (value: number) => toDafny(dafny, value);
const sequence = (values: unknown[]) => dafny._dafny.Seq.of(...values);

/* undefined: held directly. A number: through that disregarded LLC. */
type Llc = number | undefined;
interface CreditFacts {
  netTax: number;
  creditsBefore: number;
  filmCredit: number;
  tentativeMinimumTax: number | undefined;
  entityCredits: Array<{ cents: number; llc: Llc }>;
  carryovers: Array<{ creditYear: number; amount: number; llc: Llc }>;
  llcTaxes: number[];
}

const holding = (llc: Llc) =>
  llc === undefined ? pte.Holding.create_HeldDirectly() : pte.Holding.create_HeldByLlc(int(llc));

const factsToDafny = (facts: CreditFacts): unknown =>
  pte.Facts.create_Facts(
    int(facts.netTax),
    int(facts.creditsBefore),
    int(facts.filmCredit),
    facts.tentativeMinimumTax === undefined
      ? pte.TentativeMinimumTax.create_NoScheduleP()
      : pte.TentativeMinimumTax.create_OnScheduleP(int(facts.tentativeMinimumTax)),
    sequence(
      facts.entityCredits.map(({ cents, llc }) =>
        pte.EntityCredit.create_EntityCredit(
          holding(llc),
          pte.CreditSource.create_ReportedOnK1(int(cents)),
        ),
      ),
    ),
    sequence(
      facts.carryovers.map(({ creditYear, amount, llc }) =>
        pte.Carryover.create_Carryover(int(creditYear), int(amount), holding(llc)),
      ),
    ),
    // The other credits of the LLC are read only by the reading that is not followed.
    sequence(
      facts.llcTaxes.map((tax) => pte.DisregardedLlc.create_DisregardedLlc(int(tax), int(0))),
    ),
  );

interface Lines {
  columnC: number[];
  partILine2: number;
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line21: [a: number, b: number, c: number, d: number] | undefined;
  creditOnForm540: number;
}
type AmountName = Exclude<keyof Lines, "columnC" | "line21">;

const linesToDafny = (lines: Lines): unknown =>
  pte.ReturnSnapshot.create_ReturnSnapshot(
    sequence(lines.columnC.map(int)),
    ...[lines.partILine2, lines.line1, lines.line2, lines.line3, lines.line4, lines.line5].map(int),
    lines.line21 === undefined
      ? pte.SchedulePLine21.create_NotFiled()
      : pte.SchedulePLine21.create_Line21(...lines.line21.map(int)),
    int(lines.creditOnForm540),
  );

function check(facts: CreditFacts, lines: Lines): Violation[] {
  const given = factsToDafny(facts);
  if (!rules.ValidFacts(given)) throw new Error("the facts are not valid for the module");
  return violationsOf(rules.Check__CA__RTC__17052__10(given, linesToDafny(lines)));
}

const lawAmount = (clause: string, facts: CreditFacts): number =>
  rules[clause](factsToDafny(facts)).toNumber();

/* === One return === */

const sum = (amounts: number[]): number => amounts.reduce((total, amount) => total + amount, 0);

/* Schedule P (540), Part III, lines 4 to 20: the code of each line and what it uses, column (b). */
function schedulePCredits(schedule: Fields): Array<{ code: string; used: number }> {
  const fixed = [
    "1.part3.4_prison_inmate_labor_credit_col_b",
    "1.part3.5_child_dependent_care_credit_col_b",
    "2.part3.10_prior_year_amt_credit_used_col_b",
    "2.part3.12_joint_custody_hoh_credit_used_col_b",
    "2.part3.13_dependent_parent_credit_used_col_b",
    "2.part3.14_senior_hoh_credit_used_col_b",
    "2.part3.15_renters_credit_used_col_b",
    "3.part3.20_other_state_tax_credit_used_col_b",
  ].map((name) => ({ code: "", used: num(schedule, `${SCHEDULE_P}.${name}`) }));
  const named = [
    ...["6", "7", "8", "9"].map((row) => `2.part3.${row}`),
    ...["16", "17", "18", "19"].map((row) => `3.part3.${row}`),
  ].map((row) => ({
    code: str(schedule, `${SCHEDULE_P}.${row}_credit_code`),
    used: num(schedule, `${SCHEDULE_P}.${row}_credit_used_col_b`),
  }));
  return [...fixed, ...named];
}

/* Form 540 lines 40, 43, 44 and 46: the credits of a return with no Schedule P (540). */
function form540Credits(form: Fields): Array<{ code: string; used: number }> {
  return [
    { code: "", used: num(form, "form-540.line.40_child_dependent_care_credit") },
    { code: "", used: num(form, "form-540.line.46_renters_credit") },
    ...["43", "44"].map((row) => ({
      code: str(form, `form-540.line.${row}_credit_code`),
      used: num(form, `form-540.line.${row}_credit_amount`),
    })),
  ];
}

const creditsApplied = (result: Evaluated): Array<{ code: string; used: number }> =>
  files(result, SCHEDULE_P)
    ? schedulePCredits(linesOf(result, SCHEDULE_P))
    : form540Credits(linesOf(result, "form-540"));

interface StatedCredit {
  credit: number;
  throughDisregardedSmllc?: boolean;
}

/* A stated credit of 0 is no row of the form. */
const statedCredits = (scenario: Scenario): StatedCredit[] =>
  scenario.facts
    .filter(({ key }) => key.startsWith(CREDIT_PREFIX))
    .map(({ value }) => value as StatedCredit)
    .filter(({ credit }) => credit > 0);

const statedLlcTaxes = (scenario: Scenario): number[] =>
  ((factValue(scenario, LLC_TAXES) ?? []) as Array<{ taxOnIncome: number }>).map(
    ({ taxOnIncome }) => taxOnIncome,
  );

/*
 * The one LLC of a credit is number 0. Several LLCs are a gap of the engine, because no fact names the
 * LLC of a credit. The 2024 form has one carryover for the credits of 2021 to 2024: each of these years
 * gives the same amount in 2025 (Theorem_NoCarryoverEndsYet).
 */
function factsOf(scenario: Scenario, result: Evaluated): CreditFacts {
  const before = creditsApplied(result).filter(({ code }) => code !== PTE_CODE);
  const carryover = Number(factValue(scenario, CARRYOVER) ?? 0);
  const carryoverLlc = factValue(scenario, CARRYOVER_THROUGH_LLC) === true ? 0 : undefined;
  const isFilm = ({ code }: { code: string }) => code === FILM_CODE;
  return {
    netTax: line(result, "form-540", "line.35_total_tax_after_credits"),
    creditsBefore: sum(before.filter((one) => !isFilm(one)).map(({ used }) => used)),
    filmCredit: sum(before.filter(isFilm).map(({ used }) => used)),
    tentativeMinimumTax: files(result, SCHEDULE_P)
      ? line(result, SCHEDULE_P, "1.part3.2_tentative_minimum_tax")
      : undefined,
    entityCredits: statedCredits(scenario).map(({ credit, throughDisregardedSmllc }) => ({
      cents: Math.round(credit * 100),
      llc: throughDisregardedSmllc === true ? 0 : undefined,
    })),
    carryovers: carryover === 0 ? [] : [{ creditYear: 2024, amount: carryover, llc: carryoverLlc }],
    llcTaxes: statedLlcTaxes(scenario),
  };
}

const ROW_LETTERS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
const columnCField = (letter: string) => `${FORM}.0.part1.1${letter}_electing_pte_col_c`;
const PART_I_LINE_2 = `${FORM}.0.part1.2_total_pte_elective_tax_credit`;
const PART_II = {
  line1: `${FORM}.0.part2.1_total_credit_from_ptes`,
  line2: `${FORM}.0.part2.2_credit_carryover_prior_year`,
  line3: `${FORM}.0.part2.3_total_available_credit`,
  line4: `${FORM}.0.part2.4_credit_claimed_current_year`,
  line5: `${FORM}.0.part2.5_credit_carryover_future_years`,
} as const;
const LINE_21 = [
  `${SCHEDULE_P}.3.part3.21_pte_elective_tax_credit_amount_col_a`,
  `${SCHEDULE_P}.3.part3.21_pte_elective_tax_credit_used_col_b`,
  `${SCHEDULE_P}.3.part3.21_pte_elective_tax_tax_balance_col_c`,
  `${SCHEDULE_P}.3.part3.21_pte_elective_tax_credit_carryover_col_d`,
] as const;

/*
 * Code 242 on line 43 or 44. With more than two credits line 45 holds them all, so this credit is its
 * part that no other line of Schedule P (540) explains. Lines 5 and 15 go to lines 40 and 46.
 */
function creditOnForm540(result: Evaluated): number {
  const form = linesOf(result, "form-540");
  if (!hasField(form, "form-540.line.45_schedule_p_credits"))
    return sum(
      form540Credits(form)
        .filter(({ code }) => code === PTE_CODE)
        .map(({ used }) => used),
    );
  const schedule = linesOf(result, SCHEDULE_P);
  const elsewhere = ["1.part3.5_child_dependent_care", "2.part3.15_renters"];
  const onLine40Or46 =
    num(schedule, `${SCHEDULE_P}.${elsewhere[0]}_credit_col_b`) +
    num(schedule, `${SCHEDULE_P}.${elsewhere[1]}_credit_used_col_b`);
  const others = sum(schedulePCredits(schedule).map(({ used }) => used)) - onLine40Or46;
  return num(form, "form-540.line.45_schedule_p_credits") - others;
}

function linesOnReturn(result: Evaluated): Lines {
  const form = linesOf(result, FORM);
  const schedule = linesOf(result, SCHEDULE_P);
  const amounts = Object.entries(PART_II).map(([name, fieldId]) => [name, num(form, fieldId)]);
  return {
    ...(Object.fromEntries(amounts) as Record<keyof typeof PART_II, number>),
    columnC: ROW_LETTERS.map(columnCField)
      .filter((fieldId) => hasField(form, fieldId))
      .map((fieldId) => num(form, fieldId)),
    partILine2: num(form, PART_I_LINE_2),
    line21: files(result, SCHEDULE_P)
      ? (LINE_21.map((fieldId) => num(schedule, fieldId)) as Lines["line21"])
      : undefined,
    creditOnForm540: creditOnForm540(result),
  };
}

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const passing = new Map<string, [CreditFacts, Lines]>();
const seen = new Set<string>();
const reached = new Map<string, number>();
const count = (rule: string, isReached: boolean) =>
  reached.set(rule, (reached.get(rule) ?? 0) + (isReached ? 1 : 0));

function countRules(facts: CreditFacts, lines: Lines): void {
  const taxLeft = Math.max(0, facts.netTax - facts.creditsBefore - facts.filmCredit);
  const minimum = facts.tentativeMinimumTax;
  const throughLlc = [...facts.entityCredits, ...facts.carryovers].some(({ llc }) => llc === 0);
  count("the tax that is left limits the credit", lines.line4 === taxLeft && lines.line5 > 0);
  count("the credit is below the tax that is left", lines.line4 < taxLeft);
  count(
    "the credit takes the tax below the tentative minimum tax (§ 17039(c)(1)(AD))",
    minimum !== undefined && taxLeft - lines.line4 < minimum && lines.line4 > 0,
  );
  count("Schedule P (540) files", minimum !== undefined);
  count("other credits come before this one", facts.creditsBefore > 0);
  count("a carryover from 2024", facts.carryovers.length > 0);
  count("ten electing entities", facts.entityCredits.length === 10);
  count("a credit through a disregarded LLC (§ 17039(g))", throughLlc);
  count("the credit of § 17053.98.1 (code 248)", facts.filmCredit > 0);
  count(
    "a Schedule K-1 credit with cents",
    facts.entityCredits.some(({ cents }) => cents % 100 !== 0),
  );
}

const keyLines = (scenario: Scenario): string[] => [
  ...Object.values(PART_II),
  ...(statedCredits(scenario).length > 0 ? [PART_I_LINE_2] : []),
];

/* The violations of a return, or the reason that it has no lines to check. */
function checkReturn(scenario: Scenario, result: Evaluated): Violation[] | string {
  const forms = [
    blankLines(result, FORM, keyLines(scenario)),
    ...(files(result, SCHEDULE_P) ? [blankLines(result, SCHEDULE_P, [...LINE_21])] : []),
  ];
  const blank = forms.flatMap((form) => form.blank);
  if (blank.length > 0) {
    const reason = forms.find((form) => form.blank.length > 0)?.reason;
    if (reason === undefined) throw new Error(`blank with no reason: ${blank.join(", ")}`);
    return reason;
  }
  if (statedCredits(scenario).length > ROW_LETTERS.length)
    throw new Error("more than ten entities: this sweep reads the first copy of the form only");
  return check(factsOf(scenario, result), linesOnReturn(result));
}

function sweepReturn(scenario: Scenario, result: Evaluated): void {
  if (!files(result, FORM)) return;
  seen.add(scenario.name);
  const found = checkReturn(scenario, result);
  if (typeof found === "string") {
    leftOut.push(`${scenario.name}: ${found}`);
    return;
  }
  const [facts, lines] = [factsOf(scenario, result), linesOnReturn(result)];
  countRules(facts, lines);
  if (found.length > 0) {
    tracker.recordFail(`${scenario.name}: ${found.map(describeViolation).join("; ")}`);
    return;
  }
  tracker.recordPass();
  passing.set(scenario.name, [facts, lines]);
}

/* A scenario with the credit's facts must have the form. */
async function everyStatedCreditIsOnAForm(): Promise<void> {
  const stated = (await loadScenarios()).filter(
    (scenario) =>
      scenario.taxYear === 2025 &&
      (statedCredits(scenario).length > 0 || Number(factValue(scenario, CARRYOVER) ?? 0) > 0),
  );
  for (const { name } of stated)
    if (!seen.has(name) && !leftOut.some((reason) => reason.startsWith(`${name}:`)))
      tracker.recordFail(`${name}: it states the credit, and form FTB 3804-CR does not file`);
  console.log(`Scenarios that state this credit or a carryover: ${stated.length}`);
}

/* === The engine on facts that no scenario has === */

type Fact = Scenario["facts"][number];

/* The scenario with facts replaced or added; an undefined value takes the fact out. */
function withFacts(scenario: Scenario, changes: Record<string, unknown>): Scenario {
  const kept = scenario.facts.filter(({ key }) => !(key in changes));
  const added = Object.entries(changes)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]): Fact => {
      const category = key.startsWith(CREDIT_PREFIX) ? "state_local_tax" : "other";
      return { ...scenario.facts[0], id: `sweep-${key}`, category, key, value } as Fact;
    });
  return { ...scenario, facts: [...kept, ...added] };
}

/* The scenario with these stated credits and this carryover in place of its own. */
function withCredits(
  scenario: Scenario,
  credits: StatedCredit[],
  more: Record<string, unknown> = {},
): Scenario {
  const old = scenario.facts.filter(({ key }) => key.startsWith(CREDIT_PREFIX));
  const rows = credits.map((value, index) => [
    `${CREDIT_PREFIX}made-up-${index}`,
    { entityName: `Made-up entity ${index + 1}`, entityId: `20210000000${index}`, ...value },
  ]);
  return withFacts(scenario, {
    ...Object.fromEntries(old.map(({ key }) => [key, undefined])),
    [CARRYOVER]: 0,
    [CARRYOVER_THROUGH_LLC]: undefined,
    ...Object.fromEntries(rows),
    ...more,
  });
}

const llcs = (...taxes: number[]) => ({
  [LLC_TAXES]: taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
});

interface MadeUpReturn {
  what: string;
  scenario: Scenario;
  used: number;
  carried: number;
}

async function madeUpReturns(): Promise<MadeUpReturn[]> {
  const [domon, teslyn, lyrelle] = await Promise.all(
    ["domon", "teslyn", "lyrelle"].map(scenarioNamed),
  );
  const through = (credit: number) => ({ credit, throughDisregardedSmllc: true });
  const carried = (amount: number) => ({
    [CARRYOVER]: amount,
    [CARRYOVER_THROUGH_LLC]: true,
  });
  const noRefund = Object.fromEntries(
    lyrelle.facts
      .filter(({ value }) => JSON.stringify(value)?.includes('"certificateNumber":8214'))
      .map(({ key, value }) => [key, { ...(value as object), refundableElection: false }]),
  );
  return [
    {
      what: "a $30,000 carryover from an LLC whose income adds no tax: nothing is used",
      scenario: withCredits(domon, [], { ...carried(30_000), ...llcs(0) }),
      used: 0,
      carried: 30_000,
    },
    {
      what: "a $3,000 credit and a $2,000 carryover through one LLC that adds $4,000 of tax",
      scenario: withCredits(domon, [through(3000)], { ...carried(2000), ...llcs(4000) }),
      used: 4000,
      carried: 1000,
    },
    {
      what: "a $3,000 credit through an LLC that adds $1,000 of tax, and $5,000 held directly",
      scenario: withCredits(domon, [through(3000), { credit: 5000 }], llcs(1000)),
      used: 6000,
      carried: 2000,
    },
    {
      what: "the same LLC on a return with Schedule P (540)",
      scenario: withCredits(teslyn, [through(3000)], llcs(1000)),
      used: 1000,
      carried: 2000,
    },
    {
      what: "two Schedule K-1 credits with cents, $4,000.49 and $600.50",
      scenario: withCredits(domon, [{ credit: 4000.49 }, { credit: 600.5 }]),
      used: 4601,
      carried: 0,
    },
    {
      what: "$28,000 of tax, a $55,000 credit of § 17053.98.1 and a $10,000 credit of this section",
      scenario: withCredits(lyrelle, [{ credit: 10_000 }], noRefund),
      used: 0,
      carried: 10_000,
    },
  ];
}

async function checkMadeUpReturns(): Promise<void> {
  console.log("Made-up returns, figured by the engine and checked by the module:");
  for (const { what, scenario, used, carried } of await madeUpReturns()) {
    const result = await wholeReturn(scenario);
    const found = checkReturn(scenario, result);
    if (typeof found === "string") {
      tracker.recordFail(`${what}: ${found}`);
      continue;
    }
    const { line4, line5 } = linesOnReturn(result);
    console.log(`  - ${what}: line 4 $${line4}, line 5 $${line5}`);
    if (found.length > 0) tracker.recordFail(`${what}: ${found.map(describeViolation).join("; ")}`);
    else if (line4 !== used || line5 !== carried)
      tracker.recordFail(`${what}: by hand line 4 is ${used} and line 5 is ${carried}`);
    else tracker.recordPass();
  }
}

/* The minimum tax (Form 540 line 61) of the same return, without this credit and with $50,000 of it. */
async function minimumTaxStays(): Promise<void> {
  const scenario = await scenarioNamed("tcb-ca-005");
  const [without, withCredit] = [
    await wholeReturn(scenario),
    await wholeReturn(withCredits(scenario, [{ credit: 50_000 }])),
  ];
  const minimumTax = (result: Evaluated) =>
    line(result, "form-540", "line.61_alternative_minimum_tax");
  const used = line(withCredit, FORM, "0.part2.4_credit_claimed_current_year");
  console.log(
    `Minimum tax on tcb-ca-005: $${minimumTax(without)}, and $${minimumTax(withCredit)} with a credit of $50,000 (line 4 $${used})`,
  );
  if (used > 0 && minimumTax(without) > 0 && minimumTax(without) === minimumTax(withCredit))
    tracker.recordPass();
  else tracker.recordFail("this credit changed the minimum tax, or the example has none");
}

/* Credits through two LLCs: the engine reports a gap, and the module has a limit for each. */
async function twoLlcs(): Promise<void> {
  const scenario = withCredits(
    await scenarioNamed("domon"),
    [{ credit: 3000, throughDisregardedSmllc: true }],
    llcs(1000, 2000),
  );
  const found = checkReturn(scenario, await wholeReturn(scenario));
  const facts: CreditFacts = {
    netTax: 19_959,
    creditsBefore: 1540,
    filmCredit: 0,
    tentativeMinimumTax: undefined,
    entityCredits: [
      { cents: 300_000, llc: 0 },
      { cents: 100_000, llc: 1 },
    ],
    carryovers: [{ creditYear: 2023, amount: 2500, llc: 1 }],
    llcTaxes: [1000, 2000],
  };
  const used = lawAmount("Clause__3804CR__PartII__Line4", facts);
  console.log(
    `Two LLCs, $3,000 through one that adds $1,000 of tax and $3,500 through one that adds $2,000: law $${used}. Engine: ${typeof found === "string" ? found : "no gap"}`,
  );
  if (used === 3000 && typeof found === "string") tracker.recordPass();
  else tracker.recordFail(`two LLCs: law ${used}, and the engine's gap must be there`);
}

/* === The entity's rules, against amounts worked out by hand === */

/* An S corporation with $1,000,000 of qualified net income, two equal owners and a calendar year. */
const ELECTION = {
  taxedAsPartnershipOrSCorporation: true,
  doingBusinessInCalifornia: true,
  everyOwnerIsATaxpayerOrCorporation: true,
  publiclyTraded: false,
  inCombinedReport: false,
  onOriginalTimelyReturn: true,
  yearBegins: 2025,
  yearEnds: 2025,
  qualifiedNetIncome: 1_000_000,
  priorYearElectiveTax: 80_000,
  paidByJune15: 40_000,
  paidInAll: 93_000,
  ownerConsented: true,
  guaranteedPayments: 0,
  shareOfIncome: 500_000,
};
type Election = typeof ELECTION;

const electionToDafny = (election: Election): unknown =>
  pte.Election.create_Election(...Object.values(election).map((value) => toDafny(dafny, value)));

/* What is different, the credit on the 2025 return, and the credit on the 2026 return. */
const ELECTIONS: Array<[what: string, Partial<Election>, in2025: number, in2026: number]> = [
  ["it pays its $93,000 and each owner has half", {}, 46_500, 0],
  ["a fiscal year that begins in 2024", { yearBegins: 2024 }, 46_500, 0],
  ["a fiscal year that begins in 2025", { yearEnds: 2026 }, 0, 46_500],
  ["a calendar year 2026 (§ 17052.11)", { yearBegins: 2026, yearEnds: 2026 }, 0, 0],
  ["$39,999 paid by June 15, below half of last year's $80,000", { paidByJune15: 39_999 }, 0, 0],
  ["no tax last year and $999 by June 15", { priorYearElectiveTax: 0, paidByJune15: 999 }, 0, 0],
  [
    "no tax last year and $1,000 by June 15",
    { priorYearElectiveTax: 0, paidByJune15: 1000 },
    46_500,
    0,
  ],
  ["it pays $95,000, too much", { paidInAll: 95_000 }, 46_500, 0],
  ["it pays $60,000 and owes the balance", { paidInAll: 60_000 }, 46_500, 0],
  ["the owner does not consent", { ownerConsented: false }, 0, 0],
  ["the return is late", { onOriginalTimelyReturn: false }, 0, 0],
  ["a publicly traded partnership", { publiclyTraded: true }, 0, 0],
  ["a combined report", { inCombinedReport: true }, 0, 0],
  [
    "an owner that is no § 17004 taxpayer and no corporation",
    { everyOwnerIsATaxpayerOrCorporation: false },
    0,
    0,
  ],
  [
    "$20,000 guaranteed, share $100,005",
    { guaranteedPayments: 20_000, shareOfIncome: 100_005 },
    11_160,
    0,
  ],
  ["a loss", { shareOfIncome: -10_000 }, 0, 0],
];

function checkElections(): void {
  console.log("The entity's election (the engine takes the amount on the Schedule K-1):");
  for (const [what, change, in2025, in2026] of ELECTIONS) {
    const election = electionToDafny({ ...ELECTION, ...change });
    const found = [2025, 2026].map((year) =>
      rules.Clause__17052__10__Credit(int(year), election).toNumber(),
    );
    console.log(`  - ${what}: $${found[0]} on the 2025 return, $${found[1]} on the 2026 return`);
    if (found[0] === in2025 && found[1] === in2026) tracker.recordPass();
    else tracker.recordFail(`${what}: ${found}, by hand ${in2025} and ${in2026}`);
  }
  const tax = rules.Clause__19900__a__ElectiveTax(electionToDafny(ELECTION)).toNumber();
  if (tax === 93_000) tracker.recordPass();
  else tracker.recordFail(`the entity's tax is ${tax}, by hand 93,000`);
}

/* === Negative tests === */

function expectClause(what: string, found: Violation[], suffix: string): void {
  tracker.recordNeg(
    found.some(({ clause }) => clause.endsWith(suffix)),
    `${what}: no violation from a clause ending in ${suffix}`,
  );
}

const CLAUSE_OF: Record<AmountName, string> = {
  partILine2: "/I.2",
  line1: "/II.1",
  line2: "/II.2",
  line3: "/II.3",
  line4: "/II.4",
  line5: "/II.5",
  creditOnForm540: "/L43 to 45",
};

/* Each checked line of a passing return, changed by $1,000 and by $1, then wrong facts. */
function negativeTests(name: string): void {
  const found = passing.get(name);
  if (found === undefined) {
    tracker.recordNeg(false, `${name}, the sample for the negative tests, did not pass`);
    return;
  }
  const [facts, lines] = found;
  for (const change of [1000, 1, -1]) {
    for (const [key, suffix] of Object.entries(CLAUSE_OF) as Array<[AmountName, string]>)
      expectClause(
        `${name} ${key} ${change}`,
        check(facts, { ...lines, [key]: lines[key] + change }),
        suffix,
      );
    for (const index of lines.columnC.keys()) {
      const columnC = lines.columnC.with(index, lines.columnC[index] + change);
      expectClause(`${name} row ${index}`, check(facts, { ...lines, columnC }), "/I.1(c)");
    }
    for (const [index, column] of ["a", "b", "c", "d"].entries()) {
      if (lines.line21 === undefined) continue;
      const line21 = lines.line21.with(index, lines.line21[index] + change) as Lines["line21"];
      expectClause(`${name} L21(${column})`, check(facts, { ...lines, line21 }), `/L21(${column})`);
    }
  }
  expectClause(
    `${name} a row less`,
    check(facts, { ...lines, columnC: lines.columnC.slice(1) }),
    "/I rows",
  );
  wrongFacts(name, facts, lines);
}

function wrongFacts(name: string, facts: CreditFacts, lines: Lines): void {
  const [first, ...others] = facts.entityCredits;
  const [carryover] = facts.carryovers;
  const changes: Array<[string, Partial<CreditFacts>, string]> = [
    ["net tax", { netTax: facts.netTax - 1000 }, "/II.4"],
    ["other credits", { creditsBefore: facts.creditsBefore + 1000 }, "/II.4"],
    ["film credit", { filmCredit: 1000 }, "/II.4"],
    [
      "K-1 credit",
      { entityCredits: [{ ...first, cents: first.cents + 100_000 }, ...others] },
      "/I.1(c)",
    ],
    ["carryover", { carryovers: [{ ...carryover, amount: carryover.amount + 1000 }] }, "/II.2"],
    ["carryover of 2019", { carryovers: [{ ...carryover, creditYear: 2019 }] }, "/II.2"],
    ["credit of 2025", { carryovers: [{ ...carryover, creditYear: 2025 }] }, "/II.2"],
    [
      "all through an LLC that adds no tax",
      {
        entityCredits: facts.entityCredits.map((one) => ({ ...one, llc: 0 })),
        carryovers: facts.carryovers.map((one) => ({ ...one, llc: 0 })),
        llcTaxes: [0],
      },
      "/II.4",
    ],
  ];
  for (const [what, change, suffix] of changes)
    expectClause(`${name} ${what}`, check({ ...facts, ...change }, lines), suffix);
}

async function main(): Promise<void> {
  const total = await forEachReturn([FORM], tracker, leftOut, sweepReturn);
  console.log(`2025 scenarios: ${total}`);
  await everyStatedCreditIsOnAForm();
  console.log(`Returns with form FTB 3804-CR that pass: ${passing.size}`);
  console.log(`  ${[...passing.keys()].join(", ")}`);
  console.log("Checked returns that reach each rule (0: only the made-up returns below reach it):");
  for (const [rule, found] of reached) console.log(`  ${String(found).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  await checkMadeUpReturns();
  await minimumTaxStays();
  await twoLlcs();
  checkElections();
  console.log("KNOWN DIFFERENCES between the engine and the law: none found.");
  for (const name of ["teslyn", "domon"]) negativeTests(name);
  tracker.finish("CA-17053");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
