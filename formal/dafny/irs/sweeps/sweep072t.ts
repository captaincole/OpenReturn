/*
 * Runs the module of §§ 72(t), 4973 and 4974 (Form 5329, Schedule 2 line 8) on every 2025 scenario.
 *
 * Each return is figured with every form that the engine says it must file. Two checks:
 *   - Schedule 2 line 8 on every return, also on one that holds no Form 5329. Most returns hold no fact
 *     that this module uses, and there the check only says that the line is blank. The output counts
 *     the returns that hold such a fact.
 *   - Every line of Form 5329 except Part II, when the return holds the form. Four scenarios do.
 *     Parts III to IX rest on one of them, `gabrelle`.
 *
 * Where each `Facts` field comes from:
 *   - Scenario facts: the 1099-Rs with box 7 code 1, 5 or S, their exceptions, the disaster
 *     answers, the IRA, Roth IRA, Coverdell ESA and ABLE account amounts, last year's excesses, the
 *     year-end values, the required distributions, the dates of birth and the W-2 wages. A 1099-R
 *     with another code is not an early distribution, or its payer already states the exception.
 *   - Engine lines, each with the module that checks it:
 *       adjustments               the facts of IRC_062_Adjustments (adjustmentFacts.ts): the module takes the
 *                                 income of § 219(g)(3)(A) from them. The header of sweep062.ts lists the lines
 *                                 that nothing checks.
 *       hsa*                      Form 8889 lines 2, 8, 9, 10 and 16 (IRC_223_HSA)
 *       archer*                   Form 8853 lines 1 to 4 and 8: nothing checks these
 *   - By the clauses of IRC_062_Adjustments: compensation and spouseCompensation (§ 219(f)(1)), and
 *     planDeduction, the deduction for a § 501(c)(18) plan (§ 219(b)(3)).
 *   - Not stated by any fact: that an employer's plan is not a defined benefit plan, and that last
 *     year's excess was taxed (the engine takes last year's excess only then).
 *
 * NOT CHECKED: the medical expense limit, § 72(t)(2)(B). No fact holds the expenses behind an exception
 * 05, only the excepted amount that the person states. The engine takes that amount as its input, and
 * the sweep gives the same amount to the module as the limit, so a wrong one passes.
 *
 * The output also lists the scenarios on which each limit binds, and the known differences between the
 * engine and the law.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import factsMod from "../../../../engine/src/facts/index.js";
import form8889Mod from "../../../../engine/src/federal/8889/results.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, hasField, num, SweepTracker } from "../../scripts/sweepHelpers.js";
import {
  adjustmentDatatypes,
  NO_FACTS,
  NOBODY,
  readerOf,
  readFacts,
  refiguredDistributions,
  STATUSES,
  type Person,
  type ReturnFacts,
} from "./adjustmentFacts.js";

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
/* The engine rounds the ratio of Worksheet 2-2 line 5 to three places (5329/iraLimits.ts). */
const ROTH_RATIO_PLACES = 3;
const LINE_8 = "schedule-2.0.line.8_additional_tax_iras_tax_favored_accounts";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ _dafny, BigNumber, TaxCore, law: IRC__072t__4973__RetirementPenalties, IRC__062__Adjustments })`,
  { require: createRequire(resolve(here, "../../../package.json")), console, process, Buffer },
);
const law = dafny.law;
const {
  factsOf: adjustmentFactsOf,
  compensationInCents,
  planDeductionInCents,
} = adjustmentDatatypes({
  M: dafny.IRC__062__Adjustments,
  T: dafny.TaxCore,
  BigNumber: dafny.BigNumber,
});
const { PlanKind, Exception } = law;

const text = (value: string): unknown => dafny._dafny.Seq.UnicodeFromString(value);
const toDafny = (value: unknown): unknown =>
  typeof value === "number" ? new dafny.BigNumber(Math.round(value)) : value;
const PLACES = toDafny(ROTH_RATIO_PLACES);
const listOf = (items: unknown[]): unknown => dafny._dafny.Seq.of(...items);

const FACT_FIELDS = [
  ...["distributions", "claims", "medicalDeduction", "firstHomeTreatedBefore"],
  ...["domesticAbuseTreatedBefore", "filingStatus", "livedApartAllYear", "attained50"],
  ...["compensation", "spouseCompensation", "spouseIraContributions", "planDeduction"],
  ...["adjustments", "conversionIncome", "conversionIncomeFiled"],
  ...["traditionalContributions", "traditionalPrior", "traditionalDistributionsInIncome"],
  ...["traditionalPriorReturned", "traditionalValue", "rothContributions", "rothPrior"],
  ...["rothDistributions", "rothEntireBalanceWithdrawn", "rothValue", "coverdellContributions"],
  ...["coverdellContributorsMaximum", "coverdellPrior", "coverdellDistributions", "coverdellValue"],
  ...[
    "archerMonthlyLimit",
    "archerCompensation",
    "archerOwnContributions",
    "archerEmployerContributions",
    "archerSpouseHasEmployerContributions",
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
  adjustments: NO_FACTS,
  filingStatus: dafny.TaxCore.FilingStatus.create_Single(),
  livedApartAllYear: false,
  attained50: false,
  rothEntireBalanceWithdrawn: false,
  archerSpouseHasEmployerContributions: false,
};

const LISTS = ["distributions", "claims"];
const PRIORS = FACT_FIELDS.filter((name) => name.endsWith("Prior"));

/* A return with one kind of income, wages for example, and no adjustment. */
const withIncome = (totalIncome: number): ReturnFacts => ({ ...NO_FACTS, totalIncome });

/* The person and the return have one filing status. The worked examples state it for the person only. */
function adjustmentsFor(input: FactsInput): unknown {
  const filingStatus = Object.values(STATUSES).find(
    (name) => (input.filingStatus as Record<string, boolean>)[`is_${name}`],
  );
  if (filingStatus === undefined) throw new Error("The filing status is not known");
  const adjustments = input.adjustments as ReturnFacts;
  return adjustmentFactsOf({
    ...adjustments,
    filingStatus,
    livedApartAllYear: input.livedApartAllYear === true,
    spouse: filingStatus === "MFJ" ? (adjustments.spouse ?? NOBODY) : undefined,
  });
}

function factsOf(input: FactsInput): unknown {
  const values = FACT_FIELDS.map((name) => {
    const value = input[name];
    if (name === "adjustments") return adjustmentsFor(input);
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
  violationsOf(law.__default.Check__IRC__072t__4973(factsOf(input), PLACES, snapshotOf(snapshot)));
const checkLine8 = (people: FactsInput[], line8: number): Violation[] =>
  violationsOf(
    law.__default.Check__IRC__072t__4973__Schedule2Line8(
      listOf(people.map(factsOf)),
      PLACES,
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
function exceptionOf(part: ExceptionPart, row: Early): unknown {
  const amount = (value: number | undefined) => toDafny(value ?? 0);
  const byNumber: Record<string, () => unknown> = {
    "02": () => (isIra(row) ? Exception.create_PeriodicPayments(false) : undefined),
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
    "22": () =>
      Exception.create_DomesticAbuse(
        text(row.payerSlug),
        amount(part.accountValue),
        amount(part.priorDomesticAbuseDistributions),
      ),
    "23": () =>
      Exception.create_EmergencyExpense(
        amount(part.accountValue),
        amount(part.unrepaidEarlierEmergencyDistribution),
      ),
  };
  return byNumber[part.number]?.();
}

const paid = (plan: unknown, amount: number, includible = amount, simple = false): unknown =>
  law.Distribution.create_Distribution(plan, toDafny(amount), toDafny(includible), simple);
const claimOf = (index: number, exception: unknown, amount: number, repaid = 0): unknown =>
  law.Claim.create_Claim(toDafny(index), exception, toDafny(amount), toDafny(repaid));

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

/* § 72(t)(8)(F) and § 402(c)(13): money for a home that the disaster stopped, paid back. */
const homeClaims = (rows: Early[], disasters: Disasters[]): unknown[] =>
  disasters
    .flatMap((each) => each.homePurchaseDistributions ?? [])
    .flatMap(({ distributionKey, repaid = 0 }) => {
      const index = rows.findIndex((row) => row.sourceFact.key === distributionKey);
      const exception = Exception.create_HomeNotBoughtInDisaster();
      return index < 0 ? [] : [claimOf(index, exception, repaid, repaid)];
    });

function exceptionClaims(scenario: Scenario, owner: Owner, rows: Early[]) {
  const map = factMap(scenario);
  return rows.flatMap((row, index) => {
    if (over59AndAHalf(scenario, owner))
      return [{ index, row, part: { number: "12", amount: inIncome(row) } as ExceptionPart }];
    const parts = facts.readEarlyDistributionExceptionParts(map, row.payerSlug, row.distributionId);
    return (parts ?? []).map((part) => ({ index, row, part }));
  });
}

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

/*
 * A first home paid from a Roth IRA. The Form 5329 instructions put it on lines 1 and 2 with exception 09, so it is a
 * distribution with a claim of its own, and it uses up the $10,000 before the claims on other IRAs. Form 8606 line 20:
 * the expenses, when the person put money in a Roth IRA for 2020 or earlier, and never more than was paid out.
 */
function firstHomeFromRoth(scenario: Scenario, owner: Owner, own: Early[]): number {
  const roth = facts.readRothIraFact(factMap(scenario), owner);
  if (roth?.contributionFor2020OrEarlier !== true) return 0;
  const rows = own.filter((row) => hasDistributionCode(row.distribution, ["J", "T"]));
  const distributed = total(rows.map((row) => row.distribution.box1)) - (roth.notOnLine19 ?? 0);
  const left = Math.max(0, 10_000 - (roth.priorFirstTimeHomebuyerDistributions ?? 0));
  return Math.min(roth.firstTimeHomebuyerExpenses ?? 0, left, Math.max(0, distributed));
}

function distributionFacts(scenario: Scenario, owner: Owner): FactsInput {
  const own = distributionsOf(scenario, owner);
  checkRothStaysInBasis(scenario, owner, own);
  const rows = own.filter(
    (row) => hasDistributionCode(row.distribution, EARLY_CODES) && !isRoth(row),
  );
  const disasters = disastersOf(scenario, owner);
  const moved = movedFromIra(scenario, owner, own, rows);
  const map = factMap(scenario);
  const distributions = rows.map((row) => {
    const rolledOver = facts.readPlanRollover(map, row.payerSlug, row.distributionId) ?? 0;
    return law.Distribution.create_Distribution(
      planOf(row),
      toDafny(row.distribution.box1),
      toDafny(Math.max(0, inIncome(row) - rolledOver - (isIra(row) ? moved : 0))),
      hasDistributionCode(row.distribution, ["S"]),
    );
  });
  const stated = exceptionClaims(scenario, owner, rows);
  const claims = stated.map(({ index, row, part }) => {
    const exception = exceptionOf(part, row);
    if (exception === undefined)
      throw new LeftOut(`exception ${part.number}: no fact shows the statute's condition`);
    return claimOf(index, exception, part.amount);
  });
  const largest = (read: (part: ExceptionPart) => number | undefined): number =>
    Math.max(0, ...stated.map(({ part }) => read(part) ?? 0));
  const roth = facts.readRothIraFact(map, owner);
  const home = firstHomeFromRoth(scenario, owner, own);
  if (home > 0) {
    claims.unshift(claimOf(distributions.length, Exception.create_FirstHome(), home));
    distributions.push(paid(PlanKind.create_IndividualRetirementPlan(), home));
  }
  return {
    distributions,
    claims: [...disasterClaims(rows, disasters), ...homeClaims(rows, disasters), ...claims],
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

const wagesOf = (scenario: Scenario, owner: Owner): Wages[] =>
  scenario.facts
    .filter((fact) => fact.category === "wages")
    .map((fact) => fact.value as Wages)
    .filter((w2) => typeof w2?.box1 === "number" && ownerOf(w2) === owner);

/* The facts of IRC_062_Adjustments for the whole return, by the reader that sweep062.ts uses. */
const adjustmentsOf = (scenario: Scenario, result: Evaluated): ReturnFacts =>
  readFacts(scenario, result, readerOf(result));

/* § 219(f)(1) and (b)(3), by the clauses of IRC_062_Adjustments. No one but a couple counts the spouse. */
const personOn = (adjustments: ReturnFacts, owner: Owner): Person =>
  (owner === "taxpayer" ? adjustments.taxpayer : adjustments.spouse) ?? NOBODY;
const compensationOf = (adjustments: ReturnFacts, owner: Owner): number =>
  compensationInCents(personOn(adjustments, owner)) / 100;
const planDeductionOf = (adjustments: ReturnFacts, owner: Owner): number =>
  planDeductionInCents(personOn(adjustments, owner)) / 100;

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

/*
 * § 408A(d)(3): the income of the conversions and of the plan rollovers to a Roth IRA. As filed: the engine reports a
 * gap on a conversion with basis, so a converted amount is all income there. Without the IRA deduction, a contribution
 * of the year is basis (Pub. 590-B, Worksheet 1-1), and less of a conversion is income.
 */
function conversionIncome(scenario: Scenario): { filed: number; withoutTheDeduction: number } {
  const converted = ownersOf(scenario).map(
    (owner) => facts.readTraditionalIraFact(factMap(scenario), owner)?.convertedToRoth,
  );
  const planToRoth = scenario.facts
    .flatMap((fact) => facts.parseRetirementDistributionFact(fact) ?? [])
    .filter((row) => !isIra(row) && hasDistributionCode(row.distribution, ["G"]))
    .map(inIncome);
  const refigured = refiguredDistributions(scenario.facts)?.converted ?? total(converted);
  return {
    filed: total(converted) + total(planToRoth),
    withoutTheDeduction: refigured + total(planToRoth),
  };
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
  const adjustments = adjustmentsOf(scenario, result);
  const conversions = conversionIncome(scenario);
  return {
    filingStatus: dafny.TaxCore.FilingStatus[`create_${STATUS_NAMES[statusOf(scenario)]}`](),
    livedApartAllYear: factValue(scenario, facts.SPOUSE_KEYS.livedApartAllYear) === true,
    attained50: (birthDate(scenario, owner) ?? Infinity) <= FIFTY_BY_YEAR_END,
    compensation: compensationOf(adjustments, owner),
    spouseCompensation: joint ? compensationOf(adjustments, other) : 0,
    spouseIraContributions: joint
      ? traditionalOf(scenario, other) +
        rothOf(scenario, other) +
        planDeductionOf(adjustments, other)
      : 0,
    planDeduction: planDeductionOf(adjustments, owner),
    adjustments,
    conversionIncome: conversions.withoutTheDeduction,
    conversionIncomeFiled: conversions.filed,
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

/* An employer's contributions to this person's Archer MSA: W-2 box 12 code R. */
const employerArcher = (scenario: Scenario, owner: Owner): number =>
  total(
    wagesOf(scenario, owner).flatMap((w2) =>
      (w2.box12 ?? []).filter(({ code }) => code === "R").map(({ amount }) => amount),
    ),
  );

/* Form 8853 Section A. The engine figures one, for the holder it names. */
function archerFacts(
  scenario: Scenario,
  result: Evaluated,
  owner: Owner,
  accounts: Accounts,
): FactsInput {
  const info = result.filingInfo as unknown as {
    form8853MsaHolder?: Owner;
    form8853EmployerLimit?: number;
  };
  const holds = files(result, "form-8853") && (info.form8853MsaHolder ?? "taxpayer") === owner;
  const amount = (suffix: string) => (holds ? line(result, "form-8853", `0.line.${suffix}`) : 0);
  const employer = amount("1_employer_contributions");
  // With an employer's contribution lines 3 and 4 stay blank; the engine keeps the smaller of the two.
  const limit = info.form8853EmployerLimit ?? 0;
  const other: Owner = owner === "taxpayer" ? "spouse" : "taxpayer";
  return {
    archerMonthlyLimit: employer > 0 ? limit : amount("3_limitation"),
    archerCompensation: employer > 0 ? limit : amount("4_compensation"),
    archerOwnContributions: amount("2_archer_msa_contributions"),
    archerEmployerContributions: employer,
    archerSpouseHasEmployerContributions:
      ownersOf(scenario).includes(other) && employerArcher(scenario, other) > 0,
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

/*
 * When the facts do not settle line 4b without the IRA deduction (Pub. 590-B, Worksheet 1-1), it is from 0 to line 4a. A
 * return whose Roth IRA lines depend on it cannot be checked.
 */
function requireKnownDistributions(input: FactsInput, result: Evaluated): void {
  const adjustments = input.adjustments as ReturnFacts;
  const contributed = [adjustments.taxpayer, adjustments.spouse].some(
    (person) => (person?.traditionalContributions ?? 0) > 0,
  );
  const paidOut = line(result, "form-1040", "line.4a");
  if (!contributed || paidOut === 0) return;
  const rothLines = (iraDistributionsWithoutTheDeduction: number): string => {
    const other = {
      ...input,
      adjustments: { ...adjustments, iraDistributionsWithoutTheDeduction },
    };
    const { dtor_roth: roth } = law.__default.ExpectedReturn(factsOf(other), PLACES);
    return [roth.dtor_room, roth.dtor_current].join("/");
  };
  if (rothLines(0) !== rothLines(paidOut))
    throw new LeftOut("The Roth IRA limit depends on line 4b without the IRA deduction");
}

function factsInput(scenario: Scenario, result: Evaluated, owner: Owner): FactsInput {
  const input = readInput(scenario, result, owner);
  if (refiguredDistributions(scenario.facts) === undefined)
    requireKnownDistributions(input, result);
  return input;
}

function readInput(scenario: Scenario, result: Evaluated, owner: Owner): FactsInput {
  const accounts = accountsFact(scenario, owner);
  return {
    ...NOTHING,
    ...distributionFacts(scenario, owner),
    ...iraFacts(scenario, result, owner),
    ...hsaFacts(result, owner, accounts),
    ...archerFacts(scenario, result, owner, accounts),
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
const counts = { returns: 0, withFacts: 0, withTax: 0, forms: 0, people: 0 };

/* The fields that are not an amount of this module's own: every return has them. */
const COMMON_FIELDS = [
  ...["filingStatus", "livedApartAllYear", "attained50", "compensation", "spouseCompensation"],
  ...[
    "adjustments",
    "conversionIncome",
    "conversionIncomeFiled",
    "coverdellContributorsMaximum",
    "hsaLimit",
    "archerMonthlyLimit",
  ],
  ...["archerCompensation", "traditionalDistributionsInIncome", "spouseIraContributions"],
  "planDeduction",
];
const holdsAFact = (input: FactsInput): boolean =>
  FACT_FIELDS.filter((name) => !COMMON_FIELDS.includes(name)).some((name) => {
    const value = input[name];
    if (Array.isArray(value)) return value.length > 0;
    return typeof value === "number" ? value !== 0 : value === true;
  });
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

/* === What the checked forms reach === */

const at = (snapshot: Snapshot, clause: string): number => snapshot[clause] ?? 0;
const amountsOf = (claim: any): number => claim.dtor_amount.toNumber();
const claimsFor = (input: FactsInput, name: string): any[] =>
  (input.claims as any[]).filter((claim) => claim.dtor_exception[`is_${name}`]);
const claimed = (input: FactsInput, name: string): number =>
  total(claimsFor(input, name).map(amountsOf));

type Reaches = (input: FactsInput, lines: Snapshot) => boolean;
const taxed =
  (clause: string): Reaches =>
  (_, lines) =>
    at(lines, clause) > 0;
const RATES: ReadonlyArray<[string, Reaches]> = [
  ["§ 72(t)(1) 10 percent", taxed("72(t)(1)/line4")],
  [
    "§ 72(t)(6) 25 percent",
    ({ distributions }) => (distributions as any[]).some((each) => each.dtor_simpleInFirstTwoYears),
  ],
  ["§ 4973(b) traditional IRA", taxed("4973(b)/tax")],
  ["§ 4973(f) Roth IRA", taxed("4973(f)/tax")],
  ["§ 4973(e) Coverdell ESA", taxed("4973(e)/tax")],
  ["§ 4973(d) Archer MSA", taxed("4973(d)/tax")],
  ["§ 4973(g) HSA", taxed("4973(g)/tax")],
  ["§ 4973(h) ABLE account", taxed("4973(h)/line51")],
  ["§ 4974(a) 25 percent", taxed("4974(a)/line54b")],
  ["§ 4974(e) 10 percent", taxed("4974(e)/line54a")],
  ["§ 4974(d) waiver of a part", ({ waivedOther }) => (waivedOther as number) > 0],
];

/* A limit binds when more is claimed or contributed than it allows. */
const overBalance = (claim: any, share: (vested: number) => number): boolean =>
  amountsOf(claim) > share(claim.dtor_exception.dtor_vestedBalance.toNumber());
const LIMITS: ReadonlyArray<[string, Reaches]> = [
  [
    "$10,000 for a first home, for life, § 72(t)(8)(B)",
    (input) => claimed(input, "FirstHome") > 10_000 - (input.firstHomeTreatedBefore as number),
  ],
  [
    "$5,000 for a birth or adoption, § 72(t)(2)(H)(ii)",
    (input) => claimsFor(input, "BirthOrAdoption").some((claim) => amountsOf(claim) > 5_000),
  ],
  [
    "$1,000 or the balance over $1,000 for an emergency, § 72(t)(2)(I)(iii)",
    (input) =>
      claimsFor(input, "EmergencyExpense").some((claim) =>
        overBalance(claim, (vested) => Math.min(1_000, vested - 1_000)),
      ),
  ],
  [
    "$10,300 for domestic abuse, § 72(t)(2)(K)(ii)(I)",
    (input) =>
      claimed(input, "DomesticAbuse") > 10_300 - (input.domesticAbuseTreatedBefore as number),
  ],
  [
    "half of the plan for domestic abuse, § 72(t)(2)(K)(ii)(II)",
    (input) =>
      claimsFor(input, "DomesticAbuse").some((claim) => overBalance(claim, (vested) => vested / 2)),
  ],
  [
    "$22,000 for a disaster, § 72(t)(11)(B)",
    (input) =>
      claimsFor(input, "DisasterRecovery").some(
        (claim) =>
          amountsOf(claim) > 22_000 - claim.dtor_exception.dtor_treatedInEarlierYears.toNumber(),
      ),
  ],
  ["the traditional IRA limit, § 219(b)", taxed("4973(b)/current")],
  ["the Roth IRA limit, § 408A(c)", taxed("4973(f)/current")],
  ["$2,000 for a Coverdell ESA, § 4973(e)", taxed("4973(e)/current")],
  ["the Archer MSA limit, § 4973(d)", taxed("4973(d)/current")],
  ["the HSA limit, § 4973(g)", taxed("4973(g)/current")],
  ["$19,000 for an ABLE account, § 4973(h)", taxed("4973(h)/line50")],
  [
    "6 percent of the value, § 4973(a)",
    (input, lines) =>
      PARTS.some(
        ([clause, name]) => at(lines, `${clause}/total`) > (input[`${name}Value`] as number),
      ),
  ],
];

function report(title: string, rows: ReadonlyArray<[string, Reaches]>): void {
  console.log(`\n${title}`);
  for (const [name, reaches] of rows) {
    const found = passing.filter(({ input, snapshot }) => reaches(input, snapshot));
    const names = found.map((each) => each.name).join(", ");
    console.log(`  - ${name}: ${found.length}${names === "" ? "" : ` (${names})`}`);
  }
}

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
  if (people.some(holdsAFact)) counts.withFacts += 1;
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
const abuse = (vested: number, treatedBefore = 0): unknown =>
  Exception.create_DomesticAbuse(text("a plan"), toDafny(vested), toDafny(treatedBefore));
const reservist = (days: number): unknown => Exception.create_Reservist(toDafny(days), false);
const disaster = Exception.create_DisasterRecovery(text("a disaster"), toDafny(0));
const firstHome = Exception.create_FirstHome();
const education = Exception.create_HigherEducation();
const single = { attained50: false, compensation: 100_000 };
const status = (name: string) => ({
  filingStatus: dafny.TaxCore.FilingStatus[`create_${name}`](),
});

const HALFWAY: FactsInput = {
  attained50: false,
  adjustments: withIncome(157_500),
  rothValue: 9_000,
};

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
  // Pub. 970, chapter 8: $3,200 paid from an IRA, $800 of expenses, and $500 or $1,000 taxable.
  [
    "Pub. 970, example 1",
    { distributions: [paid(ira, 3_200, 500)], claims: [claimOf(0, education, 800)] },
    0,
  ],
  [
    "Pub. 970, example 2",
    { distributions: [paid(ira, 3_200, 1_000)], claims: [claimOf(0, education, 800)] },
    20,
  ],
  [
    "birth, $6,000 paid with $1,500 of after-tax money",
    { distributions: [paid(plan401k, 6_000, 4_500)], claims: [claimOf(0, child("one"), 6_000)] },
    0,
  ],
  [
    "birth, $6,000 paid, $5,000 of it for the birth, $2,000 of that paid back",
    { distributions: [paid(plan401k, 6_000)], claims: [claimOf(0, child("one"), 5_000, 2_000)] },
    100,
  ],
  [
    "disaster, $30,000 paid, $22,000 paid back",
    { distributions: [paid(ira, 30_000)], claims: [claimOf(0, disaster, 30_000, 22_000)] },
    800,
  ],
  [
    "a first home, then a levy, from two IRAs",
    {
      distributions: [paid(ira, 5_000), paid(ira, 10_000)],
      claims: [
        claimOf(0, firstHome, 5_000),
        claimOf(0, Exception.create_Levy(), 5_000),
        claimOf(1, firstHome, 10_000),
      ],
    },
    0,
  ],
  [
    "domestic abuse, two draws of $4,000 with $8,000 in the plan",
    {
      distributions: [paid(plan401k, 4_000), paid(plan401k, 4_000)],
      claims: [claimOf(0, abuse(8_000), 4_000), claimOf(1, abuse(8_000), 4_000)],
    },
    400,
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
    "IRA, $7,000, and $1,000 to a § 501(c)(18) plan",
    { ...single, planDeduction: 1_000, traditionalContributions: 7_000, traditionalValue: 9_000 },
    60,
  ],
  [
    "IRA, exactly the $6,000 that the plan leaves",
    { ...single, planDeduction: 1_000, traditionalContributions: 6_000, traditionalValue: 9_000 },
    0,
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
    "Pub. 590-A, Worksheet 2-2: AGI of $151,000, $7,000 under a limit of $6,540",
    { ...single, adjustments: withIncome(151_000), rothContributions: 7_000, rothValue: 9_000 },
    28,
  ],
  /*
   * 408AC3-WORKSHEET-2-1: a separate filer who lived with the spouse. $3,000 of wages, $10,000 of benefits, $2,000
   * deducted for a traditional IRA. Without the deduction $6,800 of the benefits is income, so $9,800, and the limit
   * is $200. The return has $5,100, so $8,100 with the deduction added back, a limit of $570 and no excess.
   */
  [
    "Roth IRA, social security benefits and an IRA deduction",
    {
      ...status("MFS"),
      compensation: 3_000,
      adjustments: {
        ...withIncome(8_100),
        socialSecurityBenefits: 10_000,
        benefitsInTotalIncome: 5_100,
      },
      traditionalContributions: 2_000,
      rothContributions: 500,
      rothValue: 9_000,
    },
    18,
  ],
  /*
   * The income of a conversion is out before § 86 applies. $1,000 of other income and $5,100 of the benefits are left,
   * so the limit is $1,950. With the $8,500 of the return it would be $250.
   */
  [
    "Roth IRA, social security benefits and a conversion",
    {
      ...status("MFS"),
      compensation: 5_000,
      adjustments: {
        ...withIncome(59_500),
        socialSecurityBenefits: 10_000,
        benefitsInTotalIncome: 8_500,
      },
      conversionIncome: 50_000,
      conversionIncomeFiled: 50_000,
      rothContributions: 2_000,
      rothValue: 60_000,
    },
    3,
  ],
  /*
   * 408AC3-TEN-DOLLAR-ROUNDING: half of the range, and $3,339 of compensation. The reduction of $1,669.50 goes down
   * to $1,660, so the limit is $1,679. By the regulation and the worksheet it is $1,670.
   */
  [
    "Roth IRA, a limit of $1,679 on $3,339 of compensation",
    {
      ...HALFWAY,
      compensation: 3_339,
      rothContributions: 1_779,
    },
    6,
  ],
  [
    "Roth IRA, exactly that limit",
    { ...HALFWAY, compensation: 3_339, rothContributions: 1_679 },
    0,
  ],
  // § 219(g)(2)(B): the $200 does not lift a limit that the compensation sets lower.
  ["Roth IRA, $150 of compensation", { ...HALFWAY, compensation: 150, rothContributions: 250 }, 6],
  [
    "Roth IRA, a surviving spouse with $200,000",
    {
      ...single,
      ...status("QSS"),
      compensation: 200_000,
      adjustments: withIncome(200_000),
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
    "Archer MSA, an employer contributed for the spouse",
    {
      archerMonthlyLimit: 1_950,
      archerCompensation: 68_000,
      archerSpouseHasEmployerContributions: true,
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

/*
 * § 408A(c)(3)(A) by itself: the income reduces the limit and never lifts it. § 408A(c)(2) caps the limit again, so no
 * return shows this.
 */
function floorIsNotOverTheMaximum(): void {
  const ratio = law.__default.ACTIVE__ROTH__RATIO__RULE.dtor_chosen;
  const tens = law.__default.ACTIVE__ROTH__TEN__DOLLAR__RULE.dtor_chosen;
  const amounts: Array<[maximum: number, limit: number]> = [
    [0, 0],
    [150, 150],
    [300, 200],
    [3_339, 1_679],
  ];
  for (const [maximum, limit] of amounts) {
    const range = [157_500, 150_000, 15_000].map(toDafny);
    const found = law.__default
      .Clause__408A__c__3__A__ReducedLimit(toDafny(maximum), ...range, PLACES, ratio, tens)
      .toNumber();
    tracker.recordNeg(found === limit, `§ 408A(c)(3)(A) on $${maximum}: $${found}, not $${limit}`);
  }
}

/* === Negative tests: a wrong line or a wrong fact must break the clause that rules on it === */

/* `gabrelle` has an amount in every part; `riley` has an exception with a limit. */
const FULL_RETURN = "gabrelle";
const LIMITED_RETURN = "riley";

const BROKEN_FACTS: ReadonlyArray<[scenario: string, change: FactsInput, clause: string]> = [
  [LIMITED_RETURN, { medicalDeduction: 2_899 }, "72(t)(2)/line2"],
  [LIMITED_RETURN, { claims: [] }, "72(t)(2)/line2"],
  [FULL_RETURN, { distributions: [], claims: [] }, "72(t)(1)/line1"],
  [FULL_RETURN, { attained50: true }, "4973(b)/room"],
  [FULL_RETURN, { traditionalContributions: 1_501 }, "4973(b)/room"],
  [FULL_RETURN, { traditionalPrior: 8_001 }, "4973(b)/prior"],
  [FULL_RETURN, { traditionalValue: 1_000 }, "4973(b)/tax"],
  [FULL_RETURN, { adjustments: withIncome(155_000) }, "4973(f)/current"],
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

/* The amounts that can be below 0 on a real return: an income, and wages less the deferred pay in them. */
const SIGNED_FIELDS = ["compensation", "spouseCompensation"];
/* The fields that hold no plain amount. */
const OTHER_FIELDS = Object.keys(NOTHING).filter((name) => typeof NOTHING[name] !== "number");
const AMOUNT_FIELDS = FACT_FIELDS.filter(
  (name) => !SIGNED_FIELDS.includes(name) && !OTHER_FIELDS.includes(name),
);
const oneClaim = (claim: unknown): FactsInput => ({
  distributions: [paid(ira, 5_000)],
  claims: [claim],
});

const NOT_VALID: ReadonlyArray<[name: string, facts: FactsInput]> = [
  ...AMOUNT_FIELDS.map((name): [string, FactsInput] => [`${name} of -$1`, { [name]: -1 }]),
  ["a distribution of -$1", { distributions: [paid(ira, -1, 0)] }],
  ["an income of -$1 in a distribution", { distributions: [paid(ira, 100, -1)] }],
  ["a claim on a second distribution", oneClaim(claimOf(1, firstHome, 5_000))],
  ["a claim on distribution -1", oneClaim(claimOf(-1, firstHome, 5_000))],
  ["a claim of -$1", oneClaim(claimOf(0, firstHome, -1))],
  ["a repayment of -$1", oneClaim(claimOf(0, child("one"), 5_000, -1))],
  ["a separation at the age of -1", oneClaim(claimOf(0, separated(-1, 55), 5_000))],
  ["55 at the separation and 54 at the end of that year", oneClaim(claimOf(0, separated(55, 54), 5_000))], // prettier-ignore
  ["-1 years of service", oneClaim(claimOf(0, separated(50, 50, true, -1), 5_000))],
  ["-1 days of active duty", oneClaim(claimOf(0, reservist(-1), 5_000))],
  ["-$1 vested, emergency", oneClaim(claimOf(0, emergency(-1), 5_000))],
  ["-$1 not made up", oneClaim(claimOf(0, emergency(5_000, -1), 5_000))],
  ["-$1 vested, domestic abuse", oneClaim(claimOf(0, abuse(-1), 5_000))],
  ["-$1 of earlier abuse distributions", oneClaim(claimOf(0, abuse(5_000, -1), 5_000))],
  [
    "-$1 of earlier disaster distributions",
    oneClaim(claimOf(0, Exception.create_DisasterRecovery(text("a disaster"), toDafny(-1)), 5_000)),
  ],
];

/* Facts that are not valid: a return that repeats what the module figures from them must still be refused. */
function invalidFacts(): void {
  const ofBothChecks = (input: FactsInput): Violation[][] => {
    const people = listOf([factsOf(input)]);
    const line8: number = law.__default.Clause__5329__Schedule2Line8(people, PLACES).toNumber();
    const own = law.__default.ExpectedReturn(factsOf(input), PLACES);
    const form = law.__default.Check__IRC__072t__4973(factsOf(input), PLACES, own);
    return [violationsOf(form), checkLine8([NOTHING, input], line8)];
  };
  for (const [name, bad] of NOT_VALID)
    ofBothChecks({ ...NOTHING, ...bad }).forEach((found, index) =>
      tracker.recordNeg(breaks(found, "facts"), `${name}, check ${index + 1}: passes in silence`),
    );
  for (const name of SIGNED_FIELDS)
    for (const found of ofBothChecks({ ...NOTHING, [name]: -1 }))
      tracker.recordNeg(found.length === 0, `${name} of -$1 is refused`);
}

/* === Where the engine differs from the module === */

/*
 * No scenario reaches these, so no scenario fails. Each one runs here on both sides: the taxpayer of
 * `riley` with other distributions and accounts. An entry that no longer differs fails: remove it.
 */
interface KnownDifference {
  what: string;
  why: string;
  /* Box 1 of the W-2, when the case needs other wages. */
  wages?: number;
  /* Form W-2 box 12 code H: contributions to a § 501(c)(18) plan. */
  codeH?: number;
  facts: ReadonlyArray<readonly [category: string, key: string, value: unknown]>;
}

const PAYER = "known";
const form1099R = (id: string, box1: number, box7IraSepSimple: boolean, more = {}) =>
  [
    "retirement",
    facts.makeRetirementDistributionFactKey(PAYER, id),
    {
      payerName: PAYER,
      owner: "taxpayer",
      box1,
      box2a: box1,
      box7: "1",
      box7IraSepSimple,
      ...more,
    },
  ] as const;
const exceptionFact = (id: string, value: unknown) =>
  ["retirement", facts.makeEarlyDistributionExceptionKey(PAYER, id), value] as const;
const accountFact = (value: Accounts) =>
  ["retirement", facts.makeTaxFavoredAccountsFactKey("taxpayer"), value] as const;
const rothHome = (expenses: number, paidOut: number) =>
  [
    form1099R("roth", paidOut, false, { box2a: 0, box7: "J" }),
    ["retirement", facts.makeRothContributionFor2020OrEarlierKey("taxpayer"), true],
    [
      "retirement",
      facts.makeRothIraFactKey("taxpayer"),
      { contributionBasis: 20_000, firstTimeHomebuyerExpenses: expenses },
    ],
  ] as const;

const half = { number: "22", amount: 4_000, accountValue: 8_000 };

const ENGINE_ERRORS: readonly KnownDifference[] = [
  {
    what: "$6,000 of wages, $2,500 of it excluded Medicaid waiver pay, and $6,000 to an IRA",
    why: "§ 219(b)(1)(B) counts the compensation includible in gross income, $3,500, so $2,500 is excess. The engine counts all of box 1 (5329/iraCompensation.ts wagesOf)",
    wages: 6_000,
    facts: [
      ["other", facts.OTHER_INCOME_KEYS.medicaidWaiverInW2Box1, 2_500],
      ["retirement", "retirement.traditional_ira.taxpayer", { contributions: 6_000 }],
      accountFact({ traditionalIraYearEndValue: 9_000 }),
    ],
  },
  {
    what: "last year's Archer MSA excess of $400, and an employer puts in $500 of a $1,950 limit",
    why: "§ 4973(d)(2)(B) and line 35 both leave $1,450 of room, which takes up the excess. The engine enters 0 on line 35 with any employer contribution (5329/accounts.ts partVI)",
    facts: [
      ["hsa", facts.ARCHER_MSA_KEYS.ownContributions, 0],
      ["hsa", facts.ARCHER_MSA_KEYS.compensation, 68_000],
      [
        "hsa",
        facts.ARCHER_MSA_KEYS.coverage,
        [{ months: 12, coverage: "self-only", annualDeductible: 3_000 }],
      ],
      accountFact({ archerMsaPriorExcess: 400, archerMsaYearEndValue: 3_000 }),
    ],
  },
  {
    what: "$12,000 from an IRA, stated as $12,000 for a first home and $2,000 for tuition",
    why: "§ 72(t)(2)(F): a first home takes no dollar that education excepts, so $2,000 and $10,000 cover all of it. The engine gives all $12,000 to the first home and then cuts it to $10,000 (5329/exceptions.ts claimsOfRow)",
    facts: [
      form1099R("one", 12_000, true),
      exceptionFact("one", {
        number: "99",
        amount: 0,
        parts: [
          { number: "09", amount: 12_000 },
          { number: "08", amount: 2_000 },
        ],
      }),
    ],
  },
  {
    what: "domestic abuse, two draws of $4,000 from a plan with $8,000 vested",
    why: "§ 72(t)(2)(K)(ii) limits the aggregate amount to half of the benefit, $4,000. The engine applies the half to each draw (5329/exceptions.ts domesticAbuseAllowed)",
    facts: [
      form1099R("one", 4_000, false),
      form1099R("two", 4_000, false),
      exceptionFact("one", half),
      exceptionFact("two", half),
    ],
  },
];

/* Made returns on which both sides must agree: the lines of Form 5329 and Schedule 2 line 8. */
type MadeReturn = Omit<KnownDifference, "why"> & { tax: number };

const AGREE: readonly MadeReturn[] = [
  {
    what: "$1,000 to a § 501(c)(18) plan and $7,000 to a Roth IRA (408AC2-PLAN-CONTRIBUTIONS)",
    tax: 0,
    wages: 40_000,
    codeH: 1_000,
    facts: [accountFact({ rothIraContributions: 7_000, rothIraYearEndValue: 9_000 })],
  },
  {
    what: "a first home: $6,000 from a Roth IRA and $10,000 from an IRA, so $4,000 is left for the IRA",
    tax: 600,
    facts: [
      ...rothHome(6_000, 6_000),
      form1099R("one", 10_000, true),
      exceptionFact("one", { number: "09", amount: 10_000 }),
    ],
  },
];

/*
 * Made returns that the engine does not figure. The facts settle the law's tax, by hand in `tax`, and Form 1040 lines 4b
 * and 9, which are blank behind the gap. The run requires the engine's gap, and the module's tax.
 */
interface GapReturn extends MadeReturn {
  line4b: number;
  line9: number;
}

const ENGINE_REPORTS_A_GAP: readonly GapReturn[] = [
  {
    /*
     * The contribution is basis without its deduction: $47,000 of the conversion is income, and all of it comes out. The
     * limit at $158,000 is $3,270, and $730 is excess.
     */
    what: "$158,000 of wages, a whole IRA of $50,000 converted, $3,000 contributed and deducted, and $4,000 to a Roth IRA",
    tax: 44,
    line4b: 50_000,
    line9: 208_000,
    wages: 158_000,
    facts: [
      form1099R("conversion", 50_000, true, { box7: "2" }),
      [
        "retirement",
        "retirement.traditional_ira.taxpayer",
        { contributions: 3_000, convertedToRoth: 50_000, basisPriorYears: 0, yearEndValue: 0 },
      ],
      accountFact({ rothIraContributions: 4_000, rothIraYearEndValue: 60_000 }),
    ],
  },
];

async function runGaps(): Promise<void> {
  const base = (await loadScenarios()).find(({ name }) => name === LIMITED_RETURN);
  if (base === undefined) throw new Error(`no scenario ${LIMITED_RETURN}`);
  console.log("NOT FIGURED by the engine, and checked by hand:");
  for (const one of ENGINE_REPORTS_A_GAP) {
    const variant = variantOf(base, one);
    const result = await wholeReturn(variant);
    const read = line8Of(result);
    const asRead = factsInput(variant, result, "taxpayer");
    const input = {
      ...asRead,
      adjustments: {
        ...(asRead.adjustments as ReturnFacts),
        totalIncome: one.line9,
        iraDistributionsInTotalIncome: one.line4b,
      },
    };
    const people = listOf([factsOf(input)]);
    const tax: number = law.__default.Clause__5329__Schedule2Line8(people, PLACES).toNumber();
    const why = "why" in read ? read.why : "no gap";
    console.log(`  - ${one.what}: module $${tax}. ${why}`);
    tracker.recordNeg(tax === one.tax, `${one.what}: module $${tax}, by hand $${one.tax}`);
    if (!("why" in read)) tracker.recordFail(`${one.what}: the engine reports no gap`);
  }
}

const ENGINE_FOLLOWS_THE_FORM: readonly KnownDifference[] = [
  {
    what: "$150,500 of wages, $1,000 of it to a § 501(c)(18) plan, and $7,000 to a Roth IRA",
    why: "408AC3-WORKSHEET-2-1: the income is without the deductions of § 219, so $150,500, and the limit of $7,000 goes down to $6,770. Worksheet 2-1 leaves the plan deduction in, so $149,500",
    wages: 150_500,
    codeH: 1_000,
    facts: [accountFact({ rothIraContributions: 7_000, rothIraYearEndValue: 9_000 })],
  },
  {
    what: "$1,000 to a § 501(c)(18) plan and $7,000 to an IRA",
    why: "219B1-PLAN-CONTRIBUTIONS: the plan leaves $6,000 of the limit, so $1,000 is excess. Pub. 590-A says so; the instructions for line 15 do not name the plan",
    wages: 40_000,
    codeH: 1_000,
    facts: [
      ["retirement", "retirement.traditional_ira.taxpayer", { contributions: 7_000 }],
      accountFact({ traditionalIraYearEndValue: 9_000 }),
    ],
  },
  {
    what: "a first home of $10,000: $3,000 from a Roth IRA and $7,000 from an IRA",
    why: "§ 72(t)(8)(A): a homebuyer distribution is what was paid out and used, so the Roth IRA's is $3,000 and $7,000 is left. The instructions for Form 8606 line 20 say to enter the expenses, and the engine enters all $10,000 (8606/partIII.ts line20Of)",
    facts: [
      ...rothHome(10_000, 3_000),
      form1099R("one", 7_000, true),
      exceptionFact("one", { number: "09", amount: 7_000 }),
    ],
  },
  {
    what: "half of the Roth IRA range, $3,339 of wages and $1,679 contributed",
    why: "408AC3-TEN-DOLLAR-ROUNDING: the statute rounds the reduction down and leaves $1,679, the worksheet rounds the limit to $1,670",
    wages: 3_339,
    facts: [
      ["other", facts.OTHER_INCOME_KEYS.prizesAndAwards, 154_161],
      accountFact({ rothIraContributions: 1_679, rothIraYearEndValue: 9_000 }),
    ],
  },
  {
    what: "last year's Roth IRA excess of $1,000, the last $800 withdrawn, then $7,000 contributed",
    why: "4973F2A-ROTH-ENTIRE-BALANCE: the statute takes off the $800, the instructions for line 20 all $1,000",
    facts: [
      form1099R("one", 800, false, { box2a: 0, box7: "J" }),
      ["retirement", facts.makeRothIraFactKey("taxpayer"), { contributionBasis: 1_000 }],
      accountFact({
        rothIraPriorExcess: 1_000,
        rothIraContributions: 7_000,
        rothIraEntireBalanceWithdrawn: true,
        rothIraYearEndValue: 7_000,
      }),
    ],
  },
  {
    what: "$5,000 for a birth, and the child died before a TIN was obtained",
    why: "72T2H-TIN-OF-A-CHILD-WHO-DIED: the statute requires the TIN, the instructions for exception 19 take a statement",
    facts: [
      form1099R("one", 5_000, false),
      exceptionFact("one", {
        number: "19",
        amount: 5_000,
        childName: "a child",
        childAge: 0,
        childDiedBeforeTin: true,
      }),
    ],
  },
];

function variantOf(
  base: Scenario,
  { facts: added, wages: box1, codeH }: Pick<KnownDifference, "facts" | "wages" | "codeH">,
): Scenario {
  const kept = base.facts.filter(
    ({ key }) =>
      !facts.isRetirementDistributionFactKey(key) &&
      !key.startsWith("retirement.early_distribution_exception."),
  );
  const employerPays = added.some(([, key]) => key === facts.ARCHER_MSA_KEYS.compensation);
  const change = {
    ...(employerPays ? { box12: [{ code: "R", amount: 500 }] } : {}),
    ...(codeH === undefined ? {} : { box12: [{ code: "H", amount: codeH }] }),
    ...(box1 === undefined ? {} : { box1, box3: box1, box5: box1 }),
  };
  const wages = kept.map((fact) =>
    fact.category === "wages" ? { ...fact, value: { ...(fact.value as Wages), ...change } } : fact,
  );
  const template = base.facts[0];
  const rows = added.map(([category, key, value]) => ({
    ...template,
    id: key,
    category,
    key,
    value,
  }));
  return { ...base, facts: [...wages, ...rows] as Scenario["facts"] };
}

async function runAgreements(): Promise<void> {
  const base = (await loadScenarios()).find(({ name }) => name === LIMITED_RETURN);
  if (base === undefined) throw new Error(`no scenario ${LIMITED_RETURN}`);
  for (const one of AGREE) {
    const { what, tax } = one;
    const variant = { ...variantOf(base, one), name: `made: ${what}` };
    const result = await wholeReturn(variant);
    const read = line8Of(result);
    if ("why" in read) {
      tracker.recordFail(`${variant.name}: ${read.why}`);
      continue;
    }
    const input = factsInput(variant, result, "taxpayer");
    const found = [
      ...checkLine8([input], read.line8),
      ...checkForm(input, readSnapshot(linesOf(result, FORM))),
      ...checkLine8([input], tax),
    ];
    record(variant.name, found);
    tracker.recordNeg(checkLine8([input], tax + 1).length > 0, `${variant.name}, $1 more`);
  }
}

async function runKnownDifferences(title: string, all: readonly KnownDifference[]): Promise<void> {
  const base = (await loadScenarios()).find(({ name }) => name === LIMITED_RETURN);
  if (base === undefined) throw new Error(`no scenario ${LIMITED_RETURN}`);
  console.log(`\n${title}`);
  for (const one of all) {
    const variant = variantOf(base, one);
    const result = await wholeReturn(variant);
    const read = line8Of(result);
    if ("why" in read) {
      tracker.recordFail(`known difference: ${one.what}: ${read.why}`);
      continue;
    }
    const input = factsInput(variant, result, "taxpayer");
    const people = listOf([factsOf(input)]);
    const tax: number = law.__default.Clause__5329__Schedule2Line8(people, PLACES).toNumber();
    if (checkLine8([input], tax).length > 0)
      tracker.recordFail(`known difference with facts that are not valid: ${one.what}`);
    console.log(`  - ${one.what}: engine $${read.line8}, module $${tax}. ${one.why}.`);
    if (tax === read.line8)
      tracker.recordFail(`known difference no longer differs, remove it: ${one.what}`);
  }
}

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
  const twoPlaces = law.__default.Check__IRC__072t__4973(
    factsOf(full.input),
    toDafny(ROTH_RATIO_PLACES - 1),
    snapshotOf(full.snapshot),
  );
  tracker.recordNeg(breaks(violationsOf(twoPlaces), "408A(c)(3)/places"), "two decimal places");
  for (const [name, change, clause] of BROKEN_FACTS) {
    const { input, snapshot } = name === FULL_RETURN ? full : limited;
    const found = checkForm({ ...input, ...change }, snapshot);
    tracker.recordNeg(breaks(found, clause), `${name}: ${Object.keys(change).join()} (${clause})`);
  }
}

await sweepScenarios();
checkExamples();
negativeTests();
floorIsNotOverTheMaximum();
invalidFacts();
await runAgreements();
await runGaps();

console.log(
  `Returns checked: ${counts.returns} (${counts.people} people). ${counts.withFacts} hold a fact that this module uses; ` +
    `on the others the check only says that Schedule 2 line 8 is blank. ${counts.withTax} have a tax there.`,
);
console.log(
  `Forms 5329 checked line by line: ${counts.forms} (${passing.map(({ name }) => name).join(", ")}). ` +
    `Parts III to IX rest on ${FULL_RETURN} alone.`,
);
console.log(`\nLeft out (${leftOut.length}):`);
for (const each of leftOut) console.log(`  - ${each}`);
report("Forms 5329 with each tax above 0:", RATES);
report("Forms 5329 on which each limit binds (0: only the worked examples bind it):", LIMITS);
const withMedical = passing.filter(({ input }) => claimed(input, "MedicalExpenses") > 0);
console.log(
  "\nNot checked: the medical expense limit, § 72(t)(2)(B). The person states the excepted amount " +
    `(${withMedical.map(({ name }) => name).join(", ")}), and no fact holds the expenses.`,
);
await runKnownDifferences(
  "KNOWN DIFFERENCES: the engine is wrong. No scenario reaches them:",
  ENGINE_ERRORS,
);
await runKnownDifferences(
  "KNOWN DIFFERENCES: the engine follows the form, the module the statute:",
  ENGINE_FOLLOWS_THE_FORM,
);

tracker.finish("IRC 72(t), 4973, 4974");
