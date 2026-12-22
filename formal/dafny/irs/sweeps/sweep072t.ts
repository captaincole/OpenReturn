/*
 * Runs the module of §§ 72(t), 4973 and 4974 (Form 5329, Schedule 2 line 8) on every 2025 scenario.
 *
 * Each return is figured with every form that the engine says it must file. Two checks:
 *   - Schedule 2 line 8 on every return, also on one that holds no Form 5329: the module must then
 *     find the tax that the line holds, or none.
 *   - Every line of Form 5329 except Part II, when the return holds the form.
 *
 * Where each `Facts` field comes from:
 *   - Scenario facts: the 1099-Rs with box 7 code 1, 5 or S, their exceptions, the disaster
 *     answers, the IRA, Roth IRA, Coverdell ESA and ABLE account amounts, last year's excesses, the
 *     year-end values, the required distributions, the dates of birth and the W-2 wages. A 1099-R
 *     with another code is not an early distribution, or its payer already states the exception.
 *   - Engine lines, each with the module that checks it:
 *       rothAdjustedGrossIncome   Form 1040 line 11a, Schedule 1 lines 20 and 21, Form 8815 line 14,
 *                                 Form 8839 line 30 (IRC_062; nothing checks 8815 and 8839)
 *       compensation              Schedule SE line 3, Schedule 1 lines 15 and 16 (IRC_1401, IRC_062)
 *       hsa*                      Form 8889 lines 2, 8, 9, 10 and 16 (IRC_223_HSA)
 *       archer*                   Form 8853 lines 1 to 4 and 8: nothing checks these
 *   - Not stated by any fact: that an employer's plan is not a defined benefit plan, and that last
 *     year's excess was taxed (the engine takes last year's excess only then).
 *
 * The medical expense behind an exception 05 is not a fact of its own, so the sweep takes the
 * excepted amount as stated. A wrong stated amount passes here, and the engine does not test it.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import factsMod from "../../../../engine/src/facts/index.js";
import form8889Mod from "../../../../engine/src/federal/8889/results.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { assertCatalogFieldId, hasField, num, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");
const facts = factsMod as typeof import("../../../../engine/src/facts/index.js");
const { form8889Lines } =
  form8889Mod as typeof import("../../../../engine/src/federal/8889/results.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;
type Owner = "taxpayer" | "spouse";
type Fields = Record<string, unknown>;
type Early = import("../../../../engine/src/facts/index.js").RetirementDistributionFact;
type ExceptionPart = import("../../../../engine/src/facts/index.js").EarlyDistributionExceptionPart;
type Accounts = import("../../../../engine/src/facts/index.js").TaxFavoredAccountsFactValue;
/* The facts and the lines, by the names of the Dafny fields. */
type FactsInput = Record<string, unknown>;
type Snapshot = Record<string, number>;

const TAX_YEAR = 2025;
const FORM = "form-5329";
const LINE_8 = "schedule-2.0.line.8_additional_tax_iras_tax_favored_accounts";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ _dafny, BigNumber, TaxCore, law: IRC__072t__4973__RetirementPenalties })`,
  { require: createRequire(resolve(here, "../../../package.json")), console, process, Buffer },
);
const law = dafny.law;
const { PlanKind, Exception } = law;

const text = (value: string): unknown => dafny._dafny.Seq.UnicodeFromString(value);
const toDafny = (value: unknown): unknown =>
  typeof value === "number" ? new dafny.BigNumber(Math.round(value)) : value;
const listOf = (items: unknown[]): unknown => dafny._dafny.Seq.of(...items);

const FACT_FIELDS = [
  ...["distributions", "claims", "medicalDeduction", "firstHomeTreatedBefore"],
  ...["domesticAbuseTreatedBefore", "filingStatus", "livedApartAllYear", "attained50"],
  ...["compensation", "spouseCompensation", "spouseIraContributions", "rothAdjustedGrossIncome"],
  ...["traditionalContributions", "traditionalPrior", "traditionalDistributionsInIncome"],
  ...["traditionalPriorReturned", "traditionalValue", "rothContributions", "rothPrior"],
  ...["rothDistributions", "rothEntireBalanceWithdrawn", "rothValue", "coverdellContributions"],
  ...["coverdellContributorsMaximum", "coverdellPrior", "coverdellDistributions", "coverdellValue"],
  ...[
    "archerMonthlyLimit",
    "archerCompensation",
    "archerOwnContributions",
    "archerEmployerContributions",
    "archerPrior",
  ],
  ...["archerDistributionsInIncome", "archerValue", "hsaLimit", "hsaFundingDistribution"],
  ...["hsaOwnContributions", "hsaEmployerContributions", "hsaPrior", "hsaDistributionsInIncome"],
  ...["hsaValue", "ableContributions", "ableEmployedAmount", "ableValue", "requiredCorrected"],
  ...["distributedCorrected", "waivedCorrected", "requiredOther", "distributedOther"],
  ...["waivedOther"],
];

/* The facts of a person with no account and no distribution. */
const NOTHING: FactsInput = {
  ...Object.fromEntries(FACT_FIELDS.map((name) => [name, 0])),
  distributions: [],
  claims: [],
  filingStatus: dafny.TaxCore.FilingStatus.create_Single(),
  livedApartAllYear: false,
  attained50: false,
  rothEntireBalanceWithdrawn: false,
};

const LISTS = ["distributions", "claims"];
const PRIORS = FACT_FIELDS.filter((name) => name.endsWith("Prior"));

function factsOf(input: FactsInput): unknown {
  const values = FACT_FIELDS.map((name) => {
    const value = input[name];
    if (LISTS.includes(name)) return listOf(value as unknown[]);
    if (PRIORS.includes(name)) return law.PriorExcess.create_PriorExcess(toDafny(value), true);
    return toDafny(value);
  });
  return law.Facts.create_Facts(...values);
}

/* === The lines of the form, by the Dafny snapshot === */

type Part = readonly [clause: string, name: string, lines: Record<string, string>];
const PARTS: readonly Part[] = [
  [
    "4973(b)",
    "traditional",
    {
      prior: "0.line.9_traditional_ira_prior_excess",
      room: "0.line.10_traditional_ira_contribution_shortfall",
      distributions: "0.line.11_traditional_ira_distributions_in_income",
      returned: "0.line.12_traditional_ira_prior_excess_distributions",
      absorbed: "0.line.13_traditional_ira_add_lines_10_12",
      remaining: "0.line.14_traditional_ira_prior_year_excess",
      current: "0.line.15_traditional_ira_excess_2025",
      total: "0.line.16_traditional_ira_total_excess",
      tax: "0.line.17_additional_tax_traditional_ira",
    },
  ],
  [
    "4973(f)",
    "roth",
    {
      prior: "0.line.18_roth_ira_prior_excess",
      room: "0.line.19_roth_ira_contribution_shortfall",
      distributions: "0.line.20_roth_ira_distributions",
      absorbed: "0.line.21_roth_ira_add_lines_19_20",
      remaining: "0.line.22_roth_ira_prior_year_excess",
      current: "0.line.23_roth_ira_excess_2025",
      total: "0.line.24_roth_ira_total_excess",
      tax: "0.line.25_additional_tax_roth_ira",
    },
  ],
  [
    "4973(e)",
    "coverdell",
    {
      prior: "1.line.26_coverdell_prior_excess_contributions",
      room: "1.line.27_coverdell_contributions_under_maximum",
      distributions: "1.line.28_coverdell_distributions",
      absorbed: "1.line.29_coverdell_add_lines_27_28",
      remaining: "1.line.30_coverdell_prior_year_excess",
      current: "1.line.31_coverdell_excess_contributions_2025",
      total: "1.line.32_coverdell_total_excess_contributions",
      tax: "1.line.33_coverdell_additional_tax",
    },
  ],
  [
    "4973(d)",
    "archer",
    {
      prior: "1.line.34_archer_msa_prior_excess_contributions",
      room: "1.line.35_archer_msa_contributions_under_maximum",
      distributions: "1.line.36_archer_msa_distributions",
      absorbed: "1.line.37_archer_msa_add_lines_35_36",
      remaining: "1.line.38_archer_msa_prior_year_excess",
      current: "1.line.39_archer_msa_excess_contributions_2025",
      total: "1.line.40_archer_msa_total_excess_contributions",
      tax: "1.line.41_archer_msa_additional_tax",
    },
  ],
  [
    "4973(g)",
    "hsa",
    {
      prior: "1.line.42_hsa_prior_excess_contributions",
      room: "1.line.43_hsa_contributions_under_maximum",
      distributions: "1.line.44_hsa_distributions",
      absorbed: "1.line.45_hsa_add_lines_43_44",
      remaining: "1.line.46_hsa_prior_year_excess",
      current: "1.line.47_hsa_excess_contributions_2025",
      total: "1.line.48_hsa_total_excess_contributions",
      tax: "1.line.49_hsa_additional_tax",
    },
  ],
];
const PART_KEYS = [
  ...["prior", "room", "distributions", "returned", "absorbed", "remaining"],
  ...["current", "total", "tax"],
];

/* The other lines, with the clause that a wrong amount breaks. */
const LINES_1_TO_4: ReadonlyArray<[clause: string, suffix: string]> = [
  ["72(t)(1)/line1", "0.line.1_early_distributions_in_income"],
  ["72(t)(2)/line2", "0.line.2_early_distributions_not_subject"],
  ["72(t)(2)/line3", "0.line.3_amount_subject_to_tax"],
  ["72(t)(1)/line4", "0.line.4_additional_tax_early_distributions"],
];
const LINES_50_TO_55: ReadonlyArray<[clause: string, suffix: string]> = [
  ["4973(h)/line50", "1.line.50_able_excess_contributions_2025"],
  ["4973(h)/line51", "1.line.51_able_additional_tax"],
  ["4974(b)/line52a", "2.line.52a_minimum_required_distribution_corrected"],
  ["4974(b)/line52b", "2.line.52b_minimum_required_distribution_other"],
  ["4974(a)/line53a", "2.line.53a_amount_distributed_corrected"],
  ["4974(a)/line53b", "2.line.53b_amount_distributed_other"],
  ["4974(e)/line54a", "2.line.54a_tax_10_percent_corrected"],
  ["4974(a)/line54b", "2.line.54b_tax_25_percent_other"],
  ["4974/line55", "2.line.55_excess_accumulation_additional_tax"],
];
const PART_LINES = PARTS.flatMap(([clause, , lines]) =>
  Object.entries(lines).map(([key, suffix]): [string, string] => [`${clause}/${key}`, suffix]),
);
const ALL_LINES = [...LINES_1_TO_4, ...PART_LINES, ...LINES_50_TO_55];

const readSnapshot = (fields: Fields): Snapshot =>
  Object.fromEntries(
    ALL_LINES.map(([clause, suffix]) => [clause, num(fields, `${FORM}.${suffix}`)]),
  );

function snapshotOf(snapshot: Snapshot): unknown {
  const line = (clause: string) => toDafny(snapshot[clause] ?? 0);
  const part = ([clause]: Part) =>
    law.ExcessLines.create_ExcessLines(...PART_KEYS.map((key) => line(`${clause}/${key}`)));
  return law.ReturnSnapshot.create_ReturnSnapshot(
    ...LINES_1_TO_4.map(([clause]) => line(clause)),
    ...PARTS.map(part),
    ...LINES_50_TO_55.map(([clause]) => line(clause)),
  );
}

interface Violation {
  clause: string;
  text: string;
}

function violationsOf(found: { length: number; [index: number]: any }): Violation[] {
  return Array.from({ length: found.length }, (_unused, index) => {
    const each = found[index];
    const clause: string = each.dtor_clause.toVerbatimString(false);
    return {
      clause,
      text: `${clause}: statute ${each.dtor_expected.toString()}, return ${each.dtor_actual.toString()}`,
    };
  });
}

const checkForm = (input: FactsInput, snapshot: Snapshot): Violation[] =>
  violationsOf(law.__default.Check__IRC__072t__4973(factsOf(input), snapshotOf(snapshot)));
const checkLine8 = (people: FactsInput[], line8: number): Violation[] =>
  violationsOf(
    law.__default.Check__IRC__072t__4973__Schedule2Line8(
      listOf(people.map(factsOf)),
      toDafny(line8),
    ),
  );

/* === Readers of a scenario and of its figured return === */

/* A return that cannot be checked, with the reason. */
class LeftOut extends Error {}

const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;
const factAmount = (scenario: Scenario, key: string): number => {
  const value = factValue(scenario, key);
  return typeof value === "number" ? value : 0;
};
const factMap = (scenario: Scenario): Map<string, unknown> =>
  new Map(scenario.facts.map((fact) => [fact.key, fact.value]));
const total = (amounts: Array<number | undefined>): number =>
  amounts.reduce((sum: number, amount) => sum + (amount ?? 0), 0);

function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
}

/* The lines of a form that files; a form that does not file has none. */
function linesOf(result: Evaluated, formId: string): Fields {
  if (formId !== "form-1040" && !files(result, formId)) return {};
  const fields = result.forms.get(formId)?.fields ?? [];
  return Object.fromEntries(
    fields.flatMap((field) => (field.result?.ok ? [[field.fieldId, field.result.value]] : [])),
  );
}

const line = (result: Evaluated, formId: string, suffix: string): number =>
  num(linesOf(result, formId), `${formId}.${suffix}`);

function lineOnEveryCopy(result: Evaluated, formId: string, suffix: string): number {
  assertCatalogFieldId(`${formId}.0.${suffix}`);
  return total(
    Object.entries(linesOf(result, formId))
      .filter(([fieldId, value]) => fieldId.endsWith(suffix) && typeof value === "number")
      .map(([, value]) => value as number),
  );
}

const STATUS_NAMES: Record<string, string> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};
const statusOf = (scenario: Scenario): string =>
  String(
    scenario.decisions.find((each) => each.decisionKey === "decisions.scope.filing_status")
      ?.decision,
  );
const ownersOf = (scenario: Scenario): Owner[] =>
  statusOf(scenario) === "married_filing_jointly" ? ["taxpayer", "spouse"] : ["taxpayer"];

/* The date of birth as a number that sorts: 19650701. Undefined when no fact states it. */
function birthDate(scenario: Scenario, owner: Owner): number | undefined {
  const dob = factValue(scenario, owner === "spouse" ? "identity.spouse.dob" : "identity.dob");
  const parts = typeof dob === "string" ? dob.match(/\d+/g) : null;
  if (parts === null) return undefined;
  const [year, month, day] = parts[0].length === 4 ? parts : [parts[2], parts[0], parts[1]];
  return Number(year) * 10_000 + Number(month) * 100 + Number(day);
}
/* 59 years and 6 months on January 1, 2025, so on every date of a 2025 distribution. */
const OVER_59_AND_A_HALF_ALL_YEAR = 19650701;
const over59AndAHalf = (scenario: Scenario, owner: Owner): boolean =>
  (birthDate(scenario, owner) ?? Infinity) <= OVER_59_AND_A_HALF_ALL_YEAR;
/* The 50th birthday in 2025 or before. */
const FIFTY_BY_YEAR_END = 19751231;

/* === § 72(t): the distributions and their exceptions === */

const EARLY_CODES = ["1", "5", "S"];
const { hasDistributionCode, ROTH_IRA_CODES } = facts;
const ownerOf = (value: { owner?: Owner }): Owner => value.owner ?? "taxpayer";

const distributionsOf = (scenario: Scenario, owner: Owner): Early[] =>
  scenario.facts
    .flatMap((fact) => facts.parseRetirementDistributionFact(fact) ?? [])
    .filter(({ distribution }) => ownerOf(distribution) === owner);
const isRoth = ({ distribution }: Early): boolean =>
  hasDistributionCode(distribution, ["J", "Q", "T"]);
const isIra = ({ distribution }: Early): boolean =>
  distribution.box7IraSepSimple && !hasDistributionCode(distribution, ROTH_IRA_CODES);
const inIncome = ({ distribution }: Early): number => distribution.box2a ?? distribution.box1;

/*
 * The exception by the form's number. Undefined: the engine takes the number with no fact that
 * shows whether the statute's own condition is met, so the claim cannot be checked.
 */
function exceptionOf(part: ExceptionPart, isIraRow: boolean): unknown {
  const amount = (value: number | undefined) => toDafny(value ?? 0);
  const byNumber: Record<string, () => unknown> = {
    "02": () => (isIraRow ? Exception.create_PeriodicPayments(false) : undefined),
    "03": () => Exception.create_Disability(),
    "04": () => Exception.create_Death(),
    "05": () => Exception.create_MedicalExpenses(),
    "06": () => Exception.create_DomesticRelationsOrder(),
    "07": () => Exception.create_HealthInsuranceWhileUnemployed(),
    "08": () => Exception.create_HigherEducation(),
    "09": () => Exception.create_FirstHome(),
    "10": () => Exception.create_Levy(),
    "12": () => Exception.create_AgeFiftyNineAndAHalf(),
    "13": () => Exception.create_EligibleDeferredCompensationPlan(),
    "14": () => Exception.create_PaymentsElectedByMarch1986(),
    "15": () => Exception.create_EmployerStockDividends(),
    "16": () => Exception.create_AnnuityInvestmentBeforeAugust1982(),
    "17": () => Exception.create_PhasedRetirement(),
    "18": () => Exception.create_WithdrawalFromAutomaticEnrollment(),
    "19": () =>
      Exception.create_BirthOrAdoption(
        text(part.childTin ?? part.childName ?? ""),
        [part.childName, part.childAge, part.childTin].every((each) => each !== undefined),
        part.childDiedBeforeTin === true,
      ),
    "20": () => Exception.create_TerminalIllness(),
    "21": () => Exception.create_IncomeOnReturnedContribution(),
    "22": () => Exception.create_DomesticAbuse(amount(part.accountValue)),
    "23": () =>
      Exception.create_EmergencyExpense(
        amount(part.accountValue),
        amount(part.unrepaidEarlierEmergencyDistribution),
      ),
  };
  return byNumber[part.number]?.();
}

const claimOf = (index: number, exception: unknown, amount: number): unknown =>
  law.Claim.create_Claim(toDafny(index), exception, toDafny(amount));

function planOf(row: Early): unknown {
  if (hasDistributionCode(row.distribution, ["D"])) return PlanKind.create_AnnuityContract();
  return isIra(row)
    ? PlanKind.create_IndividualRetirementPlan()
    : PlanKind.create_EmployerPlan(false);
}

type Disasters = import("../../../../engine/src/facts/index.js").DisasterRetirementFactValue;
const disastersOf = (scenario: Scenario, owner: Owner): Disasters[] =>
  scenario.facts
    .filter(({ key }) => facts.isDisasterRetirementFactKey(key))
    .map(({ value }) => value as Disasters)
    .filter((value) => ownerOf(value) === owner);

/* § 72(t)(11): each distribution the person treats as made for a disaster, under each disaster in turn. */
const disasterClaims = (rows: Early[], disasters: Disasters[]): unknown[] =>
  disasters.flatMap(({ qualifiedDisasterDistributions = [], disasters: declared }) =>
    qualifiedDisasterDistributions.flatMap(({ distributionKey, amount }) => {
      const index = rows.findIndex((row) => row.sourceFact.key === distributionKey);
      if (index < 0) return [];
      return declared
        .filter((each) => each.mainHomeInAreaWithLoss === true)
        .map((each) =>
          claimOf(
            index,
            Exception.create_DisasterRecovery(
              text(each.femaNumber),
              toDafny(each.earlierQualifiedDisasterDistributions ?? 0),
            ),
            amount ?? rows[index].distribution.box1,
          ),
        );
    }),
  );

function exceptionClaims(scenario: Scenario, owner: Owner, rows: Early[]) {
  const map = factMap(scenario);
  return rows.flatMap((row, index) => {
    if (over59AndAHalf(scenario, owner))
      return [{ index, row, part: { number: "12", amount: inIncome(row) } as ExceptionPart }];
    const parts = facts.readEarlyDistributionExceptionParts(map, row.payerSlug, row.distributionId);
    return (parts ?? []).map((part) => ({ index, row, part }));
  });
}

/* The engine states an excepted amount in taxable dollars; the statute's limits count dollars distributed. */
const distributedPart = (row: Early, amount: number): number =>
  inIncome(row) > 0 ? (amount * row.distribution.box1) / inIncome(row) : 0;

/* What the person rolled over within 60 days or converted to a Roth IRA leaves § 72(t). */
function movedFromIra(scenario: Scenario, owner: Owner, own: Early[], early: Early[]): number {
  const ira = facts.readTraditionalIraFact(factMap(scenario), owner);
  const direct = own.filter((row) => isIra(row) && hasDistributionCode(row.distribution, ["G"]));
  const indirect = (ira?.rolledOver ?? 0) - total(direct.map((row) => row.distribution.box1));
  const moved = Math.max(0, indirect) + (ira?.convertedToRoth ?? 0);
  const others = own.filter((row) => isIra(row) && !direct.includes(row));
  if (moved > 0 && early.some(isIra) && others.length > 1)
    throw new LeftOut("a rollover or conversion that cannot be placed on one of several IRA rows");
  return moved;
}

/* § 408A(d)(4)(B): a Roth IRA pays out the person's own contributions first, and those are not taxed. */
function checkRothStaysInBasis(scenario: Scenario, owner: Owner, own: Early[]): void {
  if (over59AndAHalf(scenario, owner)) return;
  const rows = own.filter((row) => hasDistributionCode(row.distribution, ["J", "T"]));
  if (rows.length === 0) return;
  const roth = facts.readRothIraFact(factMap(scenario), owner);
  const distributed = total(rows.map((row) => row.distribution.box1)) - (roth?.notOnLine19 ?? 0);
  if (distributed > (roth?.contributionBasis ?? 0))
    throw new LeftOut("a Roth IRA distribution over the contributions: Form 8606 Part III");
}

function distributionFacts(scenario: Scenario, owner: Owner): FactsInput {
  const own = distributionsOf(scenario, owner);
  checkRothStaysInBasis(scenario, owner, own);
  const rows = own.filter(
    (row) => hasDistributionCode(row.distribution, EARLY_CODES) && !isRoth(row),
  );
  const disasters = disastersOf(scenario, owner);
  const homes = disasters.flatMap((each) => each.homePurchaseDistributions ?? []);
  const moved = movedFromIra(scenario, owner, own, rows);
  const map = factMap(scenario);
  const distributions = rows.map((row) => {
    const rolledOver = facts.readPlanRollover(map, row.payerSlug, row.distributionId) ?? 0;
    const repaid = homes.find((each) => each.distributionKey === row.sourceFact.key)?.repaid ?? 0;
    return law.Distribution.create_Distribution(
      planOf(row),
      toDafny(row.distribution.box1),
      toDafny(Math.max(0, inIncome(row) - rolledOver - (isIra(row) ? moved : 0))),
      toDafny(repaid),
      hasDistributionCode(row.distribution, ["S"]),
    );
  });
  const stated = exceptionClaims(scenario, owner, rows);
  const claims = stated.map(({ index, row, part }) => {
    const exception = exceptionOf(part, isIra(row));
    if (exception === undefined)
      throw new LeftOut(`exception ${part.number}: no fact shows the statute's condition`);
    return claimOf(index, exception, distributedPart(row, part.amount));
  });
  const largest = (read: (part: ExceptionPart) => number | undefined): number =>
    Math.max(0, ...stated.map(({ part }) => read(part) ?? 0));
  const roth = facts.readRothIraFact(map, owner);
  return {
    distributions,
    claims: [...disasterClaims(rows, disasters), ...claims],
    medicalDeduction: total(
      stated.filter(({ part }) => part.number === "05").map(({ part }) => part.amount),
    ),
    firstHomeTreatedBefore: Math.max(
      roth?.priorFirstTimeHomebuyerDistributions ?? 0,
      largest((part) => part.priorFirstTimeHomebuyerDistributions),
    ),
    domesticAbuseTreatedBefore: largest((part) => part.priorDomesticAbuseDistributions),
  };
}

/* === § 4973: contributions, limits and accounts === */

interface Wages {
  owner?: Owner;
  box1: number;
  box11?: number;
  box12?: Array<{ code: string; amount: number }>;
}

/* § 219(f)(1): wages less deferred pay, combat pay, and the profit of the person's own business. */
function compensationOf(scenario: Scenario, result: Evaluated, owner: Owner): number {
  const wages = scenario.facts
    .filter((fact) => fact.category === "wages")
    .map((fact) => fact.value as Wages)
    .filter((w2) => typeof w2?.box1 === "number" && ownerOf(w2) === owner)
    .map(
      (w2) =>
        w2.box1 -
        (w2.box11 ?? 0) +
        total((w2.box12 ?? []).filter(({ code }) => code === "Q").map(({ amount }) => amount)),
    );
  if (owner === "spouse") return total(wages);
  const profit = lineOnEveryCopy(result, "schedule-se", "line.3");
  const adjustments = ["15", "16"].map((name) => line(result, "schedule-1", `1.line.${name}`));
  const alimony = factAmount(scenario, facts.OTHER_INCOME_KEYS.alimonyReceived);
  return total(wages) + Math.max(0, profit - total(adjustments)) + alimony;
}

const accountsFact = (scenario: Scenario, owner: Owner): Accounts =>
  facts.readTaxFavoredAccountsFact(factMap(scenario), owner) ?? {};
const saverFact = (scenario: Scenario, owner: Owner) =>
  facts.readSaversCreditFact(factMap(scenario), owner);

const traditionalOf = (scenario: Scenario, owner: Owner): number => {
  const ira = facts.readTraditionalIraFact(factMap(scenario), owner);
  return ira?.contributions ?? ira?.nondeductibleContributions ?? 0;
};
const rothOf = (scenario: Scenario, owner: Owner): number =>
  accountsFact(scenario, owner).rothIraContributions ??
  saverFact(scenario, owner)?.rothIraContributions ??
  0;

/* § 408A(c)(3)(B)(i): AGI less conversion income, with the exclusions and the IRA deduction added back. */
function rothIncome(scenario: Scenario, result: Evaluated): number {
  const converted = ownersOf(scenario).map(
    (owner) => facts.readTraditionalIraFact(factMap(scenario), owner)?.convertedToRoth,
  );
  const planToRoth = scenario.facts
    .flatMap((fact) => facts.parseRetirementDistributionFact(fact) ?? [])
    .filter((row) => !isIra(row) && hasDistributionCode(row.distribution, ["G"]))
    .map(inIncome);
  return (
    line(result, "form-1040", "line.11a") -
    total(converted) -
    total(planToRoth) +
    line(result, "schedule-1", "1.line.20") +
    line(result, "schedule-1", "1.line.21") +
    line(result, "form-8815", "0.line.14_excludable_bond_interest") +
    line(result, "form-8839", "1.line.30_total_excluded_benefits")
  );
}

function iraFacts(scenario: Scenario, result: Evaluated, owner: Owner): FactsInput {
  const other: Owner = owner === "taxpayer" ? "spouse" : "taxpayer";
  const joint = statusOf(scenario) === "married_filing_jointly";
  const accounts = accountsFact(scenario, owner);
  const own = distributionsOf(scenario, owner);
  const returned = accounts.traditionalIraPriorExcessReturned ?? 0;
  const ira = own.filter((row) => isIra(row) && !hasDistributionCode(row.distribution, ["4"]));
  const notCounted = facts.readRothIraFact(factMap(scenario), owner)?.notOnLine19 ?? 0;
  if (rothOf(scenario, owner) > 0 && files(result, "form-2555"))
    throw new LeftOut("Roth IRA contributions with Form 2555: § 911 amounts are not read here");
  return {
    filingStatus: dafny.TaxCore.FilingStatus[`create_${STATUS_NAMES[statusOf(scenario)]}`](),
    livedApartAllYear: factValue(scenario, facts.SPOUSE_KEYS.livedApartAllYear) === true,
    attained50: (birthDate(scenario, owner) ?? Infinity) <= FIFTY_BY_YEAR_END,
    compensation: compensationOf(scenario, result, owner),
    spouseCompensation: joint ? compensationOf(scenario, result, other) : 0,
    spouseIraContributions: joint ? traditionalOf(scenario, other) + rothOf(scenario, other) : 0,
    rothAdjustedGrossIncome: rothIncome(scenario, result),
    traditionalContributions: traditionalOf(scenario, owner),
    traditionalPrior: accounts.traditionalIraPriorExcess ?? 0,
    traditionalDistributionsInIncome: Math.max(0, total(ira.map(inIncome)) - returned),
    traditionalPriorReturned: returned,
    traditionalValue: accounts.traditionalIraYearEndValue ?? 0,
    rothContributions: rothOf(scenario, owner),
    rothPrior: accounts.rothIraPriorExcess ?? 0,
    rothDistributions: Math.max(
      0,
      total(own.filter(isRoth).map((row) => row.distribution.box1)) - notCounted,
    ),
    rothEntireBalanceWithdrawn: accounts.rothIraEntireBalanceWithdrawn === true,
    rothValue: accounts.rothIraYearEndValue ?? 0,
  };
}

/* Form 8889 of this person: lines 2, 8, 9, 10 and 16. */
function hsaFacts(result: Evaluated, owner: Owner, accounts: Accounts): FactsInput {
  type HsaInfo = Parameters<typeof form8889Lines>[0];
  const info = result.filingInfo as unknown as HsaInfo;
  const holder = files(result, "form-8889")
    ? info.hsaHolders?.find((each) => each.owner === owner)
    : undefined;
  const lines = (holder ? form8889Lines(info, holder) : {}) as Record<string, unknown>;
  const amount = (suffix: string): number => {
    assertCatalogFieldId(`form-8889.${suffix}`);
    return typeof lines[suffix] === "number" ? lines[suffix] : 0;
  };
  return {
    hsaLimit: amount("0.line.8_add_lines_6_and_7"),
    hsaFundingDistribution: amount("0.line.10_qualified_hsa_funding_distributions"),
    hsaOwnContributions: amount("0.line.2_hsa_contributions"),
    hsaEmployerContributions: amount("0.line.9_employer_contributions"),
    hsaPrior: accounts.hsaPriorExcess ?? 0,
    hsaDistributionsInIncome: amount("0.line.16_taxable_hsa_distributions"),
    hsaValue: accounts.hsaYearEndValue ?? 0,
  };
}

/* Form 8853 Section A. The engine figures one, for the holder it names. */
function archerFacts(result: Evaluated, owner: Owner, accounts: Accounts): FactsInput {
  const info = result.filingInfo as unknown as { form8853MsaHolder?: Owner };
  const holds = files(result, "form-8853") && (info.form8853MsaHolder ?? "taxpayer") === owner;
  const amount = (suffix: string) => (holds ? line(result, "form-8853", `0.line.${suffix}`) : 0);
  const employer = amount("1_employer_contributions");
  if (employer > 0)
    throw new LeftOut("an employer's Archer MSA contributions: no line has the limit");
  return {
    archerMonthlyLimit: amount("3_limitation"),
    archerCompensation: amount("4_compensation"),
    archerOwnContributions: amount("2_archer_msa_contributions"),
    archerEmployerContributions: employer,
    archerPrior: accounts.archerMsaPriorExcess ?? 0,
    archerDistributionsInIncome: amount("8_taxable_archer_msa_distributions"),
    archerValue: accounts.archerMsaYearEndValue ?? 0,
  };
}

function otherAccounts(scenario: Scenario, owner: Owner, accounts: Accounts): FactsInput {
  return {
    coverdellContributions: accounts.coverdellContributions ?? 0,
    // The answer is given only when a contributor's income lowered the $2,000.
    coverdellContributorsMaximum: accounts.coverdellContributorsMaximum ?? 2000,
    coverdellPrior: accounts.coverdellPriorExcess ?? 0,
    coverdellDistributions: accounts.coverdellDistributions ?? 0,
    coverdellValue: accounts.coverdellYearEndValue ?? 0,
    ableContributions:
      accounts.ableContributions ?? saverFact(scenario, owner)?.ableContributions ?? 0,
    ableEmployedAmount: accounts.ableEmployedBeneficiaryAmount ?? 0,
    ableValue: accounts.ableYearEndValue ?? 0,
    requiredCorrected: accounts.minimumRequiredCorrected ?? 0,
    distributedCorrected: accounts.distributedCorrected ?? 0,
    waivedCorrected: accounts.waivedCorrected ?? 0,
    requiredOther: accounts.minimumRequiredOther ?? 0,
    distributedOther: accounts.distributedOther ?? 0,
    waivedOther: accounts.waivedOther ?? 0,
  };
}

function factsInput(scenario: Scenario, result: Evaluated, owner: Owner): FactsInput {
  const accounts = accountsFact(scenario, owner);
  return {
    ...NOTHING,
    ...distributionFacts(scenario, owner),
    ...iraFacts(scenario, result, owner),
    ...hsaFacts(result, owner, accounts),
    ...archerFacts(result, owner, accounts),
    ...otherAccounts(scenario, owner, accounts),
  };
}

/* === Returns that cannot be checked, each with its reason === */

/* The gap that the engine reports on one of the lines. */
function gapOn(result: Evaluated, formId: string, fieldIds: string[]): string | undefined {
  for (const { fieldId, result: found } of result.forms.get(formId)?.fields ?? []) {
    if (!fieldIds.includes(fieldId) || found === undefined || found.ok) continue;
    const { unsupported, behindGap, reason } = found as {
      unsupported?: boolean;
      behindGap?: unknown;
      reason?: string;
    };
    if (unsupported === true || behindGap !== undefined)
      return `engine gap at ${fieldId}: ${(reason ?? "no reason").slice(0, 160)}`;
  }
  return undefined;
}

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = { returns: 0, withTax: 0, forms: 0, people: 0 };
interface Passing {
  name: string;
  input: FactsInput;
  snapshot: Snapshot;
}
const passing: Passing[] = [];

function record(name: string, violations: Violation[]): boolean {
  if (violations.length === 0) tracker.recordPass();
  else tracker.recordFail(`${name}: ${violations.map((each) => each.text).join("; ")}`);
  return violations.length === 0;
}

/* Which rules the checked people reach. A rule with 0 rests on the theorems and the examples below. */
const claimsOf = (input: FactsInput): any[] =>
  (input.claims as any[]).map((claim) => claim.dtor_exception);
const has = (name: string) => (input: FactsInput) =>
  claimsOf(input).some((each) => each[`is_${name}`]);
const at = (snapshot: Snapshot, clause: string): number => snapshot[clause] ?? 0;
const RULES: ReadonlyArray<[string, (input: FactsInput, lines: Snapshot) => boolean]> = [
  ["§ 72(t)(1) 10 percent", (_, lines) => at(lines, "72(t)(1)/line4") > 0],
  [
    "§ 72(t)(6) 25 percent",
    ({ distributions }) => (distributions as any[]).some((each) => each.dtor_simpleInFirstTwoYears),
  ],
  ["§ 72(t)(2)(A)(v) and (10) age 55", has("SeparationFromService")],
  ["§ 72(t)(2)(B) medical expenses", has("MedicalExpenses")],
  ["§ 72(t)(2)(E) education", has("HigherEducation")],
  ["§ 72(t)(8)(B) first home, $10,000 for life", has("FirstHome")],
  ["§ 72(t)(2)(G) reservist", has("Reservist")],
  ["§ 72(t)(2)(H) birth or adoption, $5,000", has("BirthOrAdoption")],
  ["§ 72(t)(2)(I) emergency expense, $1,000", has("EmergencyExpense")],
  ["§ 72(t)(2)(K) domestic abuse, $10,300", has("DomesticAbuse")],
  ["§ 72(t)(11)(B) disaster, $22,000", has("DisasterRecovery")],
  ["§ 4973(b)(1) traditional IRA excess", (_, lines) => at(lines, "4973(b)/current") > 0],
  ["§ 4973(b)(2) traditional IRA carryover", (_, lines) => at(lines, "4973(b)/prior") > 0],
  ["§ 4973(f)(1) Roth IRA excess", (_, lines) => at(lines, "4973(f)/current") > 0],
  ["§ 4973(f)(2) Roth IRA carryover", (_, lines) => at(lines, "4973(f)/prior") > 0],
  ["§ 4973(f)(2)(B) Roth IRA room", (_, lines) => at(lines, "4973(f)/room") > 0],
  ["§ 4973(e)(1)(A) Coverdell ESA excess, $2,000", (_, lines) => at(lines, "4973(e)/current") > 0],
  ["§ 4973(d)(1) Archer MSA excess", (_, lines) => at(lines, "4973(d)/current") > 0],
  ["§ 4973(g)(1) HSA excess", (_, lines) => at(lines, "4973(g)/current") > 0],
  ["§ 4973(h) ABLE account excess, $19,000", (_, lines) => at(lines, "4973(h)/line50") > 0],
  [
    "§ 4973(a) cap at 6 percent of the value",
    (input, lines) =>
      PARTS.some(
        ([clause, name]) => at(lines, `${clause}/total`) > (input[`${name}Value`] as number),
      ),
  ],
  ["§ 4974(a) 25 percent", (_, lines) => at(lines, "4974(a)/line54b") > 0],
  ["§ 4974(e) 10 percent", (_, lines) => at(lines, "4974(e)/line54a") > 0],
  ["§ 4974(d) waiver of a part", ({ waivedOther }) => (waivedOther as number) > 0],
];
const reached = new Map<string, number>(RULES.map(([rule]) => [rule, 0]));

/*
 * Schedule 2 line 8, 0 when it is blank. `why`: the engine reports a gap on it, or Form 5329 still
 * waits for an answer. A blank line on a return that waits for another form's answer is a 0 to check.
 */
function line8Of(result: Evaluated): { line8: number } | { why: string } {
  if (!files(result, "form-1040")) return { why: "the return holds no Form 1040" };
  const lines = linesOf(result, "schedule-2");
  if (hasField(lines, LINE_8)) return { line8: num(lines, LINE_8) };
  const gap = gapOn(result, "schedule-2", [LINE_8]);
  if (gap !== undefined) return { why: gap };
  const { missingInputs = {} } = result.filingInfo as unknown as {
    missingInputs?: Record<string, readonly string[]>;
  };
  const waiting = missingInputs[FORM] ?? [];
  return waiting.length > 0 ? { why: `Form 5329 waits for ${waiting.join(", ")}` } : { line8: 0 };
}

function checkLines(name: string, result: Evaluated, people: FactsInput[]): void {
  const info = result.filingInfo as unknown as { form5329Filers?: Array<{ owner: Owner }> };
  const filers = info.form5329Filers ?? [];
  if (filers.length !== 1) {
    tracker.recordFail(`${name}: ${filers.length} Forms 5329; the sweep reads the lines of one`);
    return;
  }
  const input = people[filers[0].owner === "spouse" ? 1 : 0];
  const lines = linesOf(result, FORM);
  const snapshot = readSnapshot(lines);
  const blank = LINES_1_TO_4.filter(([, suffix]) => !hasField(lines, `${FORM}.${suffix}`));
  if ((input.distributions as unknown[]).length > 0 && blank.length > 0)
    tracker.recordFail(`${name}: blank with no reason: ${blank.map(([clause]) => clause).join()}`);
  counts.forms += 1;
  if (record(`${name} (Form 5329)`, checkForm(input, snapshot)))
    passing.push({ name, input, snapshot });
  for (const [rule, isReached] of RULES)
    if (isReached(input, snapshot)) reached.set(rule, (reached.get(rule) ?? 0) + 1);
}

function checkReturn(scenario: Scenario, result: Evaluated): void {
  const read = line8Of(result);
  if ("why" in read) {
    leftOut.push(`${scenario.name}: ${read.why}`);
    return;
  }
  const gap = files(result, FORM)
    ? gapOn(
        result,
        FORM,
        ALL_LINES.map(([, suffix]) => `${FORM}.${suffix}`),
      )
    : undefined;
  if (gap !== undefined) {
    leftOut.push(`${scenario.name}: ${gap}`);
    return;
  }
  const people = ownersOf(scenario).map((owner) => factsInput(scenario, result, owner));
  counts.returns += 1;
  counts.people += people.length;
  if (read.line8 !== 0) counts.withTax += 1;
  record(`${scenario.name} (Schedule 2 line 8)`, checkLine8(people, read.line8));
  if (files(result, FORM)) checkLines(scenario.name, result, people);
}

/* A scenario lists the forms it locks. The return also holds each form that the engine must file. */
async function wholeReturn(scenario: Scenario): Promise<Evaluated> {
  const listed = scenario.forms.map(({ formId }) => formId);
  const first = await evaluateScenarioForms(scenario);
  const { mustFile = {} } = first.filingInfo as unknown as {
    mustFile?: Record<string, { value?: unknown }>;
  };
  const required = Object.entries(mustFile)
    .filter(([, resolution]) => resolution.value === true)
    .map(([formId]) => formId);
  const formIds = [...new Set([...listed, ...required])];
  return formIds.length === listed.length ? first : evaluateScenarioForms(scenario, formIds);
}

async function sweepScenarios(): Promise<void> {
  for (const scenario of await loadScenarios()) {
    if (scenario.taxYear !== TAX_YEAR) {
      leftOut.push(`${scenario.name}: tax year ${scenario.taxYear}`);
      continue;
    }
    try {
      checkReturn(scenario, await wholeReturn(scenario));
    } catch (error) {
      if (error instanceof LeftOut) leftOut.push(`${scenario.name}: ${error.message}`);
      else tracker.recordFail(`${scenario.name}: ${String(error)}`);
    }
  }
}

/* === Worked examples: the rules that no scenario reaches, and official examples === */

const plan401k = PlanKind.create_EmployerPlan(false);
const pension = PlanKind.create_EmployerPlan(true);
const ira = PlanKind.create_IndividualRetirementPlan();

const paid = (plan: unknown, amount: number, includible = amount, simple = false): unknown =>
  law.Distribution.create_Distribution(
    plan,
    toDafny(amount),
    toDafny(includible),
    toDafny(0),
    simple,
  );
const one = (plan: unknown, exception: unknown, amount: number): FactsInput => ({
  distributions: [paid(plan, amount)],
  claims: [claimOf(0, exception, amount)],
});
const separated = (age: number, ageAtYearEnd: number, publicSafety = false, years = 0): unknown =>
  Exception.create_SeparationFromService(
    toDafny(age),
    toDafny(ageAtYearEnd),
    publicSafety,
    toDafny(years),
  );
const child = (name: string, identified = true, died = false): unknown =>
  Exception.create_BirthOrAdoption(text(name), identified, died);
const emergency = (vested: number, notMadeUp = 0): unknown =>
  Exception.create_EmergencyExpense(toDafny(vested), toDafny(notMadeUp));
const abuse = (vested: number): unknown => Exception.create_DomesticAbuse(toDafny(vested));
const reservist = (days: number): unknown => Exception.create_Reservist(toDafny(days), false);
const disaster = Exception.create_DisasterRecovery(text("a disaster"), toDafny(0));
const firstHome = Exception.create_FirstHome();
const education = Exception.create_HigherEducation();
const single = { attained50: false, compensation: 100_000 };
const status = (name: string) => ({
  filingStatus: dafny.TaxCore.FilingStatus[`create_${name}`](),
});

const EXAMPLES: ReadonlyArray<[name: string, input: FactsInput, tax: number]> = [
  // Age 55: Notice 87-13, Q&A-20, and the example at age 52 in the 1986 conference report.
  ["leaves at 54 in the year of the 55th birthday", one(plan401k, separated(54, 55), 40_000), 0],
  ["leaves at 52, paid after 55", one(plan401k, separated(52, 52), 40_000), 4_000],
  ["age 55 from an IRA", one(ira, separated(56, 56), 40_000), 4_000],
  ["police officer, 49 with 25 years", one(pension, separated(48, 49, true, 25), 40_000), 0],
  ["police officer, 49 with 24 years", one(pension, separated(48, 49, true, 24), 40_000), 4_000],
  [
    "first home, $6,000 used before",
    { ...one(ira, firstHome, 10_000), firstHomeTreatedBefore: 6_000 },
    600,
  ],
  ["first home from a 401(k)", one(plan401k, firstHome, 10_000), 1_000],
  [
    "$12,000 from an IRA: a first home, then $2,000 of tuition",
    {
      distributions: [paid(ira, 12_000)],
      claims: [claimOf(0, firstHome, 12_000), claimOf(0, education, 2_000)],
    },
    0,
  ],
  // Notice 2020-68, Q&A D-8: $10,000 for twins.
  [
    "twins",
    {
      distributions: [paid(plan401k, 10_000)],
      claims: [claimOf(0, child("one"), 5_000), claimOf(0, child("two"), 5_000)],
    },
    0,
  ],
  ["$10,000 for one child", one(plan401k, child("one"), 10_000), 500],
  ["birth, from a defined benefit plan", one(pension, child("one"), 5_000), 500],
  ["birth, the child died with no TIN", one(plan401k, child("one", false, true), 5_000), 500],
  [
    "birth, $6,000 paid with $1,500 of after-tax money",
    {
      distributions: [paid(plan401k, 6_000, 4_500)],
      claims: [claimOf(0, child("one"), 6_000)],
    },
    75,
  ],
  // Notice 2024-55, Q&A A-5: $1,500 vested, so $500; and B-4: half of $15,000.
  ["emergency, $500 of $1,500", one(plan401k, emergency(1_500), 500), 0],
  ["emergency, $800 of $1,500", one(plan401k, emergency(1_500), 800), 30],
  ["emergency, an earlier one not made up", one(plan401k, emergency(50_000, 1), 1_000), 100],
  [
    "two emergency distributions",
    {
      distributions: [paid(plan401k, 600), paid(ira, 900)],
      claims: [claimOf(0, emergency(50_000), 600), claimOf(1, emergency(50_000), 900)],
    },
    60,
  ],
  ["domestic abuse, half of $15,000", one(plan401k, abuse(15_000), 7_500), 0],
  ["domestic abuse, $12,000 of $100,000", one(plan401k, abuse(100_000), 12_000), 170],
  ["reservist, 180 days", one(ira, reservist(180), 5_000), 0],
  ["reservist, 179 days", one(ira, reservist(179), 5_000), 500],
  ["disaster, $30,000", one(ira, disaster, 30_000), 800],
  ["SIMPLE IRA in the first 2 years", { distributions: [paid(ira, 4_000, 4_000, true)] }, 1_000],
  // Pub. 590-A: $7,500 under a $7,000 limit.
  ["IRA, $7,500", { ...single, traditionalContributions: 7_500, traditionalValue: 9_000 }, 30],
  [
    "IRA, $8,000 at age 50",
    { ...single, attained50: true, traditionalContributions: 8_000, traditionalValue: 9_000 },
    0,
  ],
  [
    "IRA, value under the excess",
    { ...single, traditionalContributions: 9_000, traditionalValue: 400 },
    24,
  ],
  [
    "IRA on the spouse's wages, § 219(c)",
    {
      ...status("MFJ"),
      spouseCompensation: 10_000,
      spouseIraContributions: 6_000,
      traditionalContributions: 7_000,
      traditionalValue: 9_000,
    },
    180,
  ],
  // The Form 5329 instructions for line 20: $1,000 of excess, and the whole $800 left is withdrawn.
  [
    "Roth IRA emptied after a loss",
    { ...single, rothPrior: 1_000, rothDistributions: 800, rothEntireBalanceWithdrawn: true },
    0,
  ],
  [
    "Roth IRA emptied after a loss, then $7,000 contributed",
    {
      ...single,
      rothPrior: 1_000,
      rothDistributions: 800,
      rothEntireBalanceWithdrawn: true,
      rothContributions: 7_000,
      rothValue: 7_000,
    },
    12,
  ],
  // 26 CFR § 1.408A-3, A-7: the excess counts as contributed when the owner contributes nothing else.
  [
    "Roth IRA room, with a traditional IRA contribution",
    { ...single, traditionalContributions: 1_500, rothPrior: 5_000, rothValue: 9_000 },
    0,
  ],
  [
    "Roth IRA, AGI of $150,022",
    { ...single, rothAdjustedGrossIncome: 150_022, rothContributions: 7_000, rothValue: 9_000 },
    1,
  ],
  [
    "Roth IRA, a surviving spouse with $200,000",
    {
      ...single,
      ...status("QSS"),
      compensation: 200_000,
      rothAdjustedGrossIncome: 200_000,
      rothContributions: 7_000,
      rothValue: 9_000,
    },
    0,
  ],
  [
    "Coverdell ESA, $3,000",
    { coverdellContributions: 3_000, coverdellContributorsMaximum: 4_000, coverdellValue: 5_000 },
    60,
  ],
  [
    "Archer MSA, an employer contributed",
    {
      archerMonthlyLimit: 1_950,
      archerCompensation: 68_000,
      archerEmployerContributions: 500,
      archerPrior: 400,
      archerValue: 3_000,
    },
    0,
  ],
  [
    "Archer MSA, both contributed",
    {
      archerMonthlyLimit: 1_950,
      archerCompensation: 68_000,
      archerEmployerContributions: 500,
      archerOwnContributions: 1_000,
      archerValue: 3_000,
    },
    60,
  ],
  [
    "required distribution, $4,000 of $10,000 waived",
    { requiredOther: 10_000, waivedOther: 4_000 },
    1_500,
  ],
];

function checkExamples(): void {
  for (const [name, input, tax] of EXAMPLES) {
    const person = { ...NOTHING, ...input };
    record(`example: ${name}`, checkLine8([person], tax));
    tracker.recordNeg(checkLine8([person], tax + 1).length > 0, `example: ${name}, $1 more`);
  }
}

/* === Negative tests: a wrong line or a wrong fact must break the clause that rules on it === */

/* `gabrelle` has an amount in every part; `riley` has an exception with a limit. */
const FULL_RETURN = "gabrelle";
const LIMITED_RETURN = "riley";

const BROKEN_FACTS: ReadonlyArray<[scenario: string, change: FactsInput, clause: string]> = [
  [LIMITED_RETURN, { medicalDeduction: 2_899 }, "72(t)(2)/line2"],
  [LIMITED_RETURN, { claims: [] }, "72(t)(2)/line2"],
  [FULL_RETURN, { distributions: [] }, "72(t)(1)/line1"],
  [FULL_RETURN, { attained50: true }, "4973(b)/room"],
  [FULL_RETURN, { traditionalContributions: 1_501 }, "4973(b)/room"],
  [FULL_RETURN, { traditionalPrior: 8_001 }, "4973(b)/prior"],
  [FULL_RETURN, { traditionalValue: 1_000 }, "4973(b)/tax"],
  [FULL_RETURN, { rothAdjustedGrossIncome: 155_000 }, "4973(f)/current"],
  [FULL_RETURN, { rothDistributions: 601 }, "4973(f)/distributions"],
  [FULL_RETURN, { coverdellContributorsMaximum: 100 }, "4973(e)/room"],
  [FULL_RETURN, { archerMonthlyLimit: 100 }, "4973(d)/room"],
  [FULL_RETURN, { hsaEmployerContributions: 100 }, "4973(g)/current"],
  [FULL_RETURN, { ableEmployedAmount: 1 }, "4973(h)/line50"],
  [FULL_RETURN, { waivedOther: 0 }, "4974(a)/line54b"],
  [FULL_RETURN, { distributedCorrected: 210 }, "4974(e)/line54a"],
];

const breaks = (violations: Violation[], clause: string): boolean =>
  violations.some((each) => each.clause === clause);

function negativeTests(): void {
  const byName = new Map(passing.map((each) => [each.name, each]));
  const full = byName.get(FULL_RETURN);
  const limited = byName.get(LIMITED_RETURN);
  if (full === undefined || limited === undefined) {
    tracker.recordNeg(
      false,
      `${FULL_RETURN} or ${LIMITED_RETURN} did not pass: no negative test ran`,
    );
    return;
  }
  for (const [clause] of ALL_LINES)
    for (const change of [1, 1_000]) {
      const wrong = { ...full.snapshot, [clause]: at(full.snapshot, clause) + change };
      tracker.recordNeg(breaks(checkForm(full.input, wrong), clause), `${clause} + $${change}`);
    }
  for (const [name, change, clause] of BROKEN_FACTS) {
    const { input, snapshot } = name === FULL_RETURN ? full : limited;
    const found = checkForm({ ...input, ...change }, snapshot);
    tracker.recordNeg(breaks(found, clause), `${name}: ${Object.keys(change).join()} (${clause})`);
  }
}

await sweepScenarios();
checkExamples();
negativeTests();

console.log(
  `Returns checked: ${counts.returns} (${counts.people} people), ${counts.withTax} with a tax on Schedule 2 line 8; ` +
    `Forms 5329 checked line by line: ${counts.forms}.`,
);
console.log(`\nLeft out (${leftOut.length}):`);
for (const each of leftOut) console.log(`  - ${each}`);
console.log("\nForms 5329 that reach each rule (0: only the worked examples and the theorems do):");
for (const [rule, times] of reached) console.log(`  ${String(times).padStart(3)}  ${rule}`);

tracker.finish("IRC 72(t), 4973, 4974");
