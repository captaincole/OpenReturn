/*
 * IRC § 24, the child tax credit, the credit for other dependents and the additional child tax credit:
 * checks Schedule 8812, Credit Limit Worksheets A and B, Form 1040 lines 19 and 28 and Form 8862 of each
 * 2025 scenario with the module IRC_024_ChildTaxCredit compiled to JavaScript.
 *
 *   npx tsx formal/dafny/irs/irc-024/sweep.ts
 *
 * Where each field of `Facts` comes from:
 *   - Scenario facts and decisions: taxYear, filingStatus, filerNumbers, barredByEarlierClaim,
 *     deniedBefore, residence, electsToExcludeForeignIncome, each dependent's dates of birth and death,
 *     citizenship, adoption and number, the income excluded under §§ 931 and 933 with its denied
 *     deductions, the combat pay, and the taxes withheld on Forms W-2, 499R-2/W-2PR and CT-2.
 *   - Engine amounts, because another section computes them:
 *       dependents[].status: the engine's `dependentStatus` and list of claimed dependents (§ 152,
 *       IRC_152_DependentEligibility, which is not in this folder yet).
 *       agi: Form 1040 line 11a (§ 62; IRC_062_Adjustments checks parts of it).
 *       excluded.under911, housingDeduction and the deductions denied by § 911(d)(6): Form 2555 lines
 *       43, 50 and 44 (IRC_911_ForeignEarnedIncome). filesForm2555: whether the form files.
 *       taxBeforeCredits: Form 1040 line 18 (§ 26(a); IRC_001j_RateSchedule and IRC_055_AMT check parts).
 *       otherCredits: Schedule 3 lines 1 to 6m. IRC_025A_Education and other modules check some of them.
 *       earned: Form 1040 line 1z less a partner's community wages, the engine's Earned Income
 *       Worksheet lines 2a to 2c (from Schedule 8812's resolver `info.schedule8812EarnedIncome`,
 *       with Schedule SE line 15), and Schedule 1 line 15. § 24(d)(1)(B)(i) takes earned income
 *       from § 32(c)(2), so it is treated as an input from another section and NOT checked here.
 *       dependents (list of claimed dependents & status): taken from the engine's § 152 resolver
 *       as an input from another section and NOT checked here.
 *       payrollTaxes: Form 8959 lines 7, 13, 17 and 22, Schedule 2 lines 5, 6 and 13, Schedule 1
 *       line 15, Schedule 3 line 11, and which railroad amounts of W-2 box 14 count.
 *       earnedIncomeCredit: Form 1040 line 27a (§ 32).
 *     UNCHECKED here: an error in one of these passes when it does not show in a checked line. No module
 *     in this folder checks line 1z, line 27a, Schedule 3 lines 1, 2, 4 to 6m and 11, or Schedule 2 lines
 *     5, 6 and 13.
 *   - Constants, because no fact states them: the tax year had 12 months; no possession with a mirror
 *     code allows the credit; each number was issued before the due date of the return.
 *
 * What is checked (`ReturnSnapshot`) comes from the engine's lines. Worksheet B prints on no form, so
 * its line 14 comes from the engine's function, on each return with a child on line 4.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import factsMod from "../../../../engine/src/facts/index.js";
import form2555Mod from "../../../../engine/src/federal/2555/results.js";
import worksheetBMod from "../../../../engine/src/federal/schedule-8812/worksheetB.js";
import eicMod from "../../../../engine/src/federal/schedule-eic/outcome.js";
import filingInfoMod from "../../../../engine/src/filingInfo.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { puertoRicoIncome, rounded, samoaIncome } from "../../scripts/excludedIncome.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { resolveFilingInfo } =
  filingInfoMod as typeof import("../../../../engine/src/filingInfo.js");
const { claimantOf, dependentStatus, getClaimedDependentFacts, isW2FactKey } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");
const { exclusionTotal, housingDeductionTotal, line43ByOwner } =
  form2555Mod as typeof import("../../../../engine/src/federal/2555/results.js");
const { scheduleOneAndTwoTaxes, withheldSocialSecurityAndMedicare, worksheetBLine14 } =
  worksheetBMod as typeof import("../../../../engine/src/federal/schedule-8812/worksheetB.js");
const { ownLine1z } =
  eicMod as typeof import("../../../../engine/src/federal/schedule-eic/outcome.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;

/*
 * A scenario can leave a form out of its list. The run adds the forms that this check reads, so that a
 * line is blank only when the return does not have it.
 */
const FORMS_READ = [
  "schedule-8812",
  "form-8862",
  "schedule-1",
  "schedule-2",
  "schedule-3",
  "form-8959",
  "form-2555",
  "form-4563",
];
function evaluate(scenario: Scenario): Promise<Evaluated> {
  const listed = scenario.forms.map((form) => form.formId);
  const hasDependent = scenario.facts.some((row) => row.category === "dependents");
  return evaluateScenarioForms(scenario, [
    ...new Set([...listed, ...(hasDependent ? FORMS_READ : [])]),
  ]);
}

const here = dirname(fileURLToPath(import.meta.url));
const formalRequire = createRequire(resolve(here, "../../../package.json"));

const { M, T, _dafny, BigNumber } = vm.runInNewContext(
  `${readFileSync(resolve(here, "../../generated/irs/irc-024.js"), "utf8")}
  ;({ M: IRC__024__ChildTaxCredit, T: TaxCore, _dafny, BigNumber })`,
  { require: formalRequire, console, process, Buffer },
);

const seq = (items: unknown[]) => _dafny.Seq.of(...items);

function int(value: number) {
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole number`);
  return new BigNumber(value);
}

/* The module takes the amounts of the wage statements in cents. */
function cents(dollars: number) {
  const amount = Math.round(dollars * 100);
  if (Math.abs(amount - dollars * 100) > 1e-6) {
    throw new Error(`${dollars} is not a whole number of cents`);
  }
  return int(amount);
}

/*
 * ---------------------------------------------------------------------------
 * Facts and lines, first as plain values in dollars, then as the module's datatypes
 * ---------------------------------------------------------------------------
 */

type Issued = "BeforeDueDate" | "OnDueDate" | "AfterDueDate";
interface IdNumber {
  validForWork: boolean;
  issued: Issued;
}

/* Year, month and day. */
type Day = [number, number, number];

interface Person {
  status: "QualifyingChildUnder152c" | "QualifyingRelativeUnder152d";
  born: Day;
  died?: Day;
  citizenNationalOrResident: boolean;
  adoptedByCitizen: boolean;
  number?: IdNumber;
}

type Status = "Single" | "MFJ" | "MFS" | "HOH" | "QSS";
type Residence = "None" | "PuertoRico" | "SamoaWithNoPlan" | "SamoaWithPlan";

const EXCLUDED = [
  "under911",
  "housingDeduction",
  "under931",
  "under933",
  "deductionsDenied",
] as const;
const CREDITS = [
  ["foreignTax", "1"],
  ["dependentCare", "2"],
  ["education", "3"],
  ["retirementSavings", "4"],
  ["cleanEnergy", "5a"],
  ["homeImprovement", "5b"],
  ["adoption", "6c"],
  ["elderlyOrDisabled", "6d"],
  ["cleanVehicle", "6f"],
  ["mortgageInterest", "6g"],
  ["firstTimeHomebuyer", "6h"],
  ["partnerAudit", "6l"],
  ["previouslyOwnedVehicle", "6m"],
] as const;
const EARNED = [
  "employeePay",
  "combatPayExcluded",
  "selfEmploymentIncome",
  "selfEmploymentTaxDeduction",
] as const;
const PAYROLL = [
  "withheldFromWages",
  "railroadTierOne",
  "additionalMedicareOnWages",
  "additionalMedicareOnRailroadPay",
  "additionalMedicareWithheld",
  "uncollectedOnTipsAndWages",
  "halfOfSelfEmploymentTax",
  "additionalMedicareOnSelfEmployment",
  "representativeTierOne",
  "additionalMedicareOfRepresentative",
  "specialRefund",
] as const;
const IN_CENTS: ReadonlySet<string> = new Set([
  "withheldFromWages",
  "railroadTierOne",
  "representativeTierOne",
]);

type Amounts<Names extends readonly string[]> = Record<Names[number], number>;
type Credits = Record<(typeof CREDITS)[number][0], number>;

const zeros = <Name extends string>(names: readonly Name[]) =>
  Object.fromEntries(names.map((name) => [name, 0])) as Record<Name, number>;

interface CreditFacts {
  taxYear: number;
  filingStatus: Status;
  filerNumbers: Array<IdNumber | undefined>;
  fullTaxYear: boolean;
  barredByEarlierClaim: boolean;
  deniedBefore: boolean;
  creditInMirrorCodePossession: boolean;
  residence: Residence;
  dependents: Person[];
  agi: number;
  excluded: Amounts<typeof EXCLUDED>;
  filesForm2555: boolean;
  electsToExcludeForeignIncome: boolean;
  taxBeforeCredits: number;
  otherCredits: Credits;
  earned: Amounts<typeof EARNED>;
  payrollTaxes: Amounts<typeof PAYROLL>;
  earnedIncomeCredit: number;
}

interface PartIIA {
  line16a: number;
  line16b: number;
  line17: number;
  line18a: number;
  line18b: number;
  line20: number;
  /* Lines 21 to 26; undefined when the form skips the part. */
  partIIB?: number[];
  line27: number;
}

interface Form8812 {
  /* Lines 3 to 14. */
  partI: number[];
  partIIA?: PartIIA;
}

interface Lines {
  schedule8812?: Form8812;
  worksheetB?: number;
  form1040Line19: number;
  form1040Line28: number;
  form8862: boolean;
}

const idNumber = (number: IdNumber | undefined) =>
  number === undefined
    ? M.IdNumber.create_NoNumber()
    : M.IdNumber.create_IdNumber(number.validForWork, M.Issued[`create_${number.issued}`]());

const dateOf = (day: Day) => M.Date.create_Date(...day.map(int));

const personOf = (person: Person) =>
  M.Dependent.create_Dependent(
    M.DependentIs[`create_${person.status}`](),
    dateOf(person.born),
    person.died === undefined ? M.Life.create_Living() : M.Life.create_DiedOn(dateOf(person.died)),
    person.citizenNationalOrResident,
    person.adoptedByCitizen,
    idNumber(person.number),
  );

const RESIDENCES: Record<Residence, () => unknown> = {
  None: () => M.Residence.create_NoPossession(),
  PuertoRico: () => M.Residence.create_PuertoRico(),
  SamoaWithNoPlan: () => M.Residence.create_AmericanSamoa(false),
  SamoaWithPlan: () => M.Residence.create_AmericanSamoa(true),
};

const factsOf = (facts: CreditFacts) =>
  M.Facts.create_Facts(
    int(facts.taxYear),
    T.FilingStatus[`create_${facts.filingStatus}`](),
    seq(facts.filerNumbers.map(idNumber)),
    facts.fullTaxYear,
    facts.barredByEarlierClaim,
    facts.deniedBefore,
    facts.creditInMirrorCodePossession,
    RESIDENCES[facts.residence](),
    seq(facts.dependents.map(personOf)),
    int(facts.agi),
    M.ExcludedIncome.create_ExcludedIncome(...EXCLUDED.map((name) => int(facts.excluded[name]))),
    facts.filesForm2555,
    facts.electsToExcludeForeignIncome,
    int(facts.taxBeforeCredits),
    M.OtherCredits.create_OtherCredits(...CREDITS.map(([name]) => int(facts.otherCredits[name]))),
    M.EarnedIncome.create_EarnedIncome(...EARNED.map((name) => int(facts.earned[name]))),
    M.PayrollTaxes.create_PayrollTaxes(
      ...PAYROLL.map((name) => (IN_CENTS.has(name) ? cents : int)(facts.payrollTaxes[name])),
    ),
    int(facts.earnedIncomeCredit),
  );

function partIIAOf(part: PartIIA | undefined) {
  if (part === undefined) return M.PartIIA.create_NotOpened();
  return M.PartIIA.create_Opened(
    int(part.line16a),
    int(part.line16b),
    int(part.line17),
    int(part.line18a),
    int(part.line18b),
    int(part.line20),
    part.partIIB === undefined
      ? M.PartIIB.create_Skipped()
      : M.PartIIB.create_Completed(...part.partIIB.map(int)),
    int(part.line27),
  );
}

const snapshotOf = (lines: Lines) =>
  M.ReturnSnapshot.create_ReturnSnapshot(
    lines.schedule8812 === undefined
      ? M.Schedule8812.create_NotFiled()
      : M.Schedule8812.create_Filed(
          ...lines.schedule8812.partI.map(int),
          partIIAOf(lines.schedule8812.partIIA),
        ),
    lines.worksheetB === undefined
      ? M.WorksheetB.create_NotFigured()
      : M.WorksheetB.create_Figured(int(lines.worksheetB)),
    int(lines.form1040Line19),
    int(lines.form1040Line28),
    lines.form8862,
  );

interface Violation {
  clause: string;
  text: string;
}

const describe = (clause: string, module: number, engine: number) =>
  `${clause}: module ${module}, engine ${engine}`;

function check(facts: CreditFacts, lines: Lines): Violation[] {
  const found = M.__default.Check__IRC__024(factsOf(facts), snapshotOf(lines));
  return Array.from({ length: found.length }, (_, index) => {
    const one = found[index];
    const clause = one.dtor_clause.toVerbatimString(false);
    return {
      clause,
      text: describe(clause, one.dtor_expected.toNumber(), one.dtor_actual.toNumber()),
    };
  });
}

/*
 * ---------------------------------------------------------------------------
 * The engine's lines
 * ---------------------------------------------------------------------------
 */

interface FieldResult {
  ok: boolean;
  value?: unknown;
  reason?: string;
  unsupported?: boolean;
  behindGap?: unknown;
}

const PART_I = "schedule-8812.0.line.";
const PART_II = "schedule-8812.1.line.";
/* Lines 3 to 14, in the order of the module's `Filed`. */
const PART_I_LINES = [
  "3_modified_agi",
  "4_qualifying_children_under_17",
  "5_qualifying_children_times_2200",
  "6_other_dependents",
  "7_other_dependents_times_500",
  "8_total_credit_before_limit",
  "9_filing_status_threshold",
  "10_excess_over_threshold",
  "11_phaseout_amount",
  "12_credit_after_phaseout",
  "13_credit_limit_worksheet_a",
  "14_child_tax_credit_and_other_dependents",
].map((name) => PART_I + name);
const PART_I_NAMES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const PART_IIB_LINES = [
  "21_withheld_ss_medicare_taxes",
  "22_schedule_1_and_2_taxes",
  "23_total_lines_21_22",
  "24_eic_and_schedule_3_line_11",
  "25_line23_minus_line24",
  "26_larger_of_line20_line25",
].map((name) => PART_II + name);

const readerOf = (result: Evaluated) =>
  readerOfFields(
    new Map(
      [...result.forms.values()].flatMap((form) =>
        form.fields.map((field) => [field.fieldId, field.result as FieldResult] as const),
      ),
    ),
  );

function readerOfFields(fields: ReadonlyMap<string, FieldResult>) {
  const read = (id: string): unknown => {
    assertCatalogFieldId(id);
    const found = fields.get(id);
    return found?.ok ? found.value : undefined;
  };
  const must = (id: string): number => {
    const value = read(id);
    if (typeof value !== "number") throw new Error(`${id} is blank`);
    return value;
  };
  const skipped = (id: string): number => (read(id) === undefined ? 0 : must(id));
  const accessor = new Proxy({}, { get: (_, id) => read(String(id)) }) as Record<string, unknown>;
  return { fields, read, must, skipped, accessor };
}

type Reader = ReturnType<typeof readerOf>;

function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile !== undefined && mustFile.ok && mustFile.value === true;
}

function readPartIIA({ read, must, skipped }: Reader): PartIIA | undefined {
  /* The form stops at line 16a or 16b when it is zero, and at Form 2555. */
  const goesOn =
    read(`${PART_II}16a_line12_minus_line14`) !== undefined &&
    must(`${PART_II}16b_qualifying_children_times_1700`) > 0;
  if (!goesOn) {
    if (read(`${PART_II}27_additional_child_tax_credit`) !== undefined) {
      throw new Error("Schedule 8812 line 27 has an amount, and line 16 stops the form");
    }
    return undefined;
  }
  return {
    line16a: must(`${PART_II}16a_line12_minus_line14`),
    line16b: must(`${PART_II}16b_qualifying_children_times_1700`),
    line17: must(`${PART_II}17_smaller_of_16a_16b`),
    line18a: must(`${PART_II}18a_earned_income`),
    line18b: skipped(`${PART_II}18b_nontaxable_combat_pay`),
    line20: must(`${PART_II}20_line19_times_15_percent`),
    partIIB: read(PART_IIB_LINES[0]) === undefined ? undefined : PART_IIB_LINES.map(must),
    line27: must(`${PART_II}27_additional_child_tax_credit`),
  };
}

/* The engine's Worksheet B line 14; undefined with no child on line 4, or when it has a gap. */
function readWorksheetB(result: Evaluated, reader: Reader): number | undefined {
  if (!files(result, "schedule-8812") || files(result, "form-2555")) return undefined;
  if (reader.skipped(PART_I_LINES[1]) === 0) return undefined;
  const line14 = worksheetBLine14(
    reader.accessor as Parameters<typeof worksheetBLine14>[0],
    result.filingInfo as Parameters<typeof worksheetBLine14>[1],
  );
  return typeof line14 === "number" ? line14 : undefined;
}

const readLines = (result: Evaluated, reader: Reader): Lines => ({
  schedule8812: files(result, "schedule-8812")
    ? { partI: PART_I_LINES.map(reader.must), partIIA: readPartIIA(reader) }
    : undefined,
  worksheetB: readWorksheetB(result, reader),
  form1040Line19: reader.skipped("form-1040.line.19"),
  form1040Line28: reader.skipped("form-1040.line.28"),
  form8862: files(result, "form-8862"),
});

/* The first line of the schedule, or of Form 1040 line 18, that the engine does not compute. */
function gapOf(result: Evaluated, reader: Reader): string | undefined {
  if (!files(result, "schedule-8812")) return undefined;
  const lines = [...reader.fields].filter(
    ([id]) => id.startsWith("schedule-8812.") || id === "form-1040.line.18",
  );
  const gap = lines.find(([, one]) => one.unsupported === true || one.behindGap !== undefined);
  return gap && `${gap[0]}: ${gap[1].reason}`;
}

/*
 * ---------------------------------------------------------------------------
 * The facts of one return
 * ---------------------------------------------------------------------------
 */

type FactRow = Scenario["facts"][number];
type Dependent = ReturnType<typeof getClaimedDependentFacts>[number]["dependent"];

/*
 * Answers that the engine does not ask for. Each default is what the engine takes; the other value is a
 * known difference below.
 */
interface Reading {
  samoaPlan: boolean;
  /* `ssn_not_valid_for_employment` also covers a number issued after the due date. */
  notValidMeansLate: boolean;
}
const DEFAULT: Reading = { samoaPlan: false, notValidMeansLate: false };

const STATUSES: Record<string, Status> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

function dayOf(date: string | undefined): Day {
  const parts = (date ?? "").split(/[/-]/).map(Number);
  if (parts.length !== 3) throw new Error("A dependent's date of birth or death is not stated");
  const [first, second, third] = parts;
  return first > 1000 ? [first, second, third] : [third, first, second];
}

function socialSecurityNumber(notValid: boolean, reading: Reading): IdNumber {
  if (!notValid) return { validForWork: true, issued: "BeforeDueDate" };
  return reading.notValidMeansLate
    ? { validForWork: true, issued: "AfterDueDate" }
    : { validForWork: false, issued: "BeforeDueDate" };
}

const OTHER_NUMBER: IdNumber = { validForWork: false, issued: "BeforeDueDate" };

function dependentNumber(dependent: Dependent, reading: Reading): IdNumber | undefined {
  if (dependent.ssn !== undefined) {
    return socialSecurityNumber(dependent.ssnNotValidForEmployment === true, reading);
  }
  return dependent.tin === undefined ? undefined : OTHER_NUMBER;
}

function filerNumber(
  byKey: ReadonlyMap<string, unknown>,
  who: string,
  reading: Reading,
): IdNumber | undefined {
  if (byKey.get(`${who}.ssn`) === undefined) return undefined;
  if (byKey.get(`${who}.ssn_is_itin`) === true) return OTHER_NUMBER;
  return socialSecurityNumber(byKey.get(`${who}.ssn_not_valid_for_employment`) === true, reading);
}

const sumOf = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);

interface Wages {
  box4?: number;
  box6?: number;
  box12?: Array<{ code: string; amount: number }>;
}

type Info = Evaluated["filingInfo"];

/* Form 2555: every person's lines 43, 44 and 50, and whether someone elects an exclusion. */
function foreignIncome(rows: FactRow[], result: Evaluated, reader: Reader) {
  const filesForm2555 = files(result, "form-2555");
  if (!filesForm2555) return { filesForm2555, elects: false, line43: 0, line44: 0, line50: 0 };
  const info = result.filingInfo as Parameters<typeof exclusionTotal>[1];
  const owners = line43ByOwner(info);
  const line45 = exclusionTotal(reader.accessor, info);
  const line50 = housingDeductionTotal(info) ?? 0;
  if (typeof owners !== "object" || "unsupported" in owners || typeof line45 !== "number") {
    throw new Error("Form 2555 is not figured");
  }
  if (typeof line50 !== "number") throw new Error("Form 2555 line 50 is not figured");
  const line43 = owners.taxpayer + owners.spouse;
  const claims = rows
    .filter((row) => row.key.startsWith("foreign_earned_income."))
    .some(
      (row) => (row.value as { claimsIncomeExclusion?: boolean }).claimsIncomeExclusion !== false,
    );
  return { filesForm2555, elects: claims || line43 > 0, line43, line44: line43 - line45, line50 };
}

/* The Earned Income Worksheet. */
function earnedIncome(rows: FactRow[], info: Info, reader: Reader): CreditFacts["earned"] {
  const parts = info.schedule8812EarnedIncome;
  if (parts === undefined || parts.gap !== undefined || parts.waits) {
    throw new Error(`The Earned Income Worksheet is not figured: ${parts?.gap ?? "it waits"}`);
  }
  const own = ownLine1z(
    reader.accessor as Parameters<typeof ownLine1z>[0],
    info as Parameters<typeof ownLine1z>[1],
  );
  if (own === undefined) throw new Error("Form 1040 line 1z is blank");
  const combatPay = w2sOf(rows)
    .flatMap((w2) => w2.box12 ?? [])
    .filter((entry) => entry.code.toUpperCase() === "Q");
  const optional = (info.scheduleSEPeople ?? [])
    .map((person) => person.lines["1.line.15"])
    .filter((line) => typeof line === "number");
  const farm = parts.farmNetProfit ?? 0;
  const farmLine2e = optional.length > 0 && farm > 0 ? Math.min(farm, sumOf(optional)) : farm;
  return {
    employeePay: own,
    combatPayExcluded: rounded(sumOf(combatPay.map((entry) => entry.amount))),
    selfEmploymentIncome:
      parts.statutoryEmployeeIncome + (parts.businessNetProfit ?? 0) + farmLine2e,
    selfEmploymentTaxDeduction: reader.skipped("schedule-1.1.line.15"),
  };
}

const w2sOf = (rows: FactRow[]) =>
  rows
    .filter((row) => row.category === "wages" && isW2FactKey(row.key))
    .map((row) => row.value as Wages);

interface PuertoRicoFact {
  excludedIncome: number;
  excludedGrossIncome: number;
  socialSecurityTaxWithheld: number;
  medicareTaxWithheld: number;
}

const F8959 = "form-8959.0.line.";

function payrollTaxes(
  rows: FactRow[],
  byKey: ReadonlyMap<string, unknown>,
  info: Info,
  { skipped }: Reader,
): CreditFacts["payrollTaxes"] {
  const puertoRico = byKey.get("puerto_rico.residence") as PuertoRicoFact | undefined;
  const representative = byKey.get("railroad.employee_representative_ct2") as
    { tier1Tax?: number; tier1MedicareTax?: number } | undefined;
  const railroad = info.schedule8812RailroadTier1;
  const line17 = skipped(`${F8959}17_additional_medicare_tax_rrta`);
  const withheld = [
    ...w2sOf(rows).flatMap((w2) => [w2.box4 ?? 0, w2.box6 ?? 0]),
    puertoRico?.socialSecurityTaxWithheld ?? 0,
    puertoRico?.medicareTaxWithheld ?? 0,
  ];
  return {
    withheldFromWages: sumOf(withheld),
    railroadTierOne: (railroad?.tier1Tax ?? 0) + (railroad?.medicareTax ?? 0),
    additionalMedicareOnWages: skipped(`${F8959}7_additional_medicare_tax_wages`),
    additionalMedicareOnRailroadPay: representative ? 0 : line17,
    additionalMedicareWithheld: skipped(`${F8959}22_additional_medicare_tax_withholding_wages`),
    uncollectedOnTipsAndWages:
      skipped("schedule-2.0.line.5_ss_medicare_tax_unreported_tips") +
      skipped("schedule-2.0.line.6_uncollected_ss_medicare_tax_wages") +
      skipped("schedule-2.0.line.13_uncollected_ss_medicare_rrta_tax_w2"),
    halfOfSelfEmploymentTax: skipped("schedule-1.1.line.15"),
    additionalMedicareOnSelfEmployment: skipped(`${F8959}13_additional_medicare_tax_se`),
    representativeTierOne:
      (representative?.tier1Tax ?? 0) + (representative?.tier1MedicareTax ?? 0),
    additionalMedicareOfRepresentative: representative ? line17 : 0,
    specialRefund: skipped("schedule-3.0.line.11"),
  };
}

function readDependents(scenario: Scenario, byKey: ReadonlyMap<string, unknown>, reading: Reading) {
  const decisions = new Map(scenario.decisions.map((one) => [one.decisionKey, one.decision]));
  const claimant = claimantOf({ factByKey: byKey, decisionByKey: decisions });
  return getClaimedDependentFacts(scenario.facts, scenario.taxYear, claimant).map(
    ({ dependent }): Person => {
      const status = dependentStatus(dependent, scenario.taxYear, claimant);
      if (status === undefined) throw new Error("An answer about a dependent is not stated");
      return {
        status:
          status === "qualifying_child"
            ? "QualifyingChildUnder152c"
            : "QualifyingRelativeUnder152d",
        born: dayOf(dependent.dob),
        died: dependent.dateOfDeath === undefined ? undefined : dayOf(dependent.dateOfDeath),
        citizenNationalOrResident: dependent.usCitizenOrResident === true,
        adoptedByCitizen: dependent.adoptedByCitizen === true,
        number: dependentNumber(dependent, reading),
      };
    },
  );
}

function readFacts(
  scenario: Scenario,
  result: Evaluated,
  reader: Reader,
  reading: Reading,
): CreditFacts {
  const rows = scenario.facts;
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const { filingInfo: info } = result;
  const status = STATUSES[info.filingStatus ?? ""];
  if (status === undefined) throw new Error("The filing status is not known");
  const samoa = samoaIncome(rows);
  const puertoRico = puertoRicoIncome(rows);
  const foreign = foreignIncome(rows, result, reader);
  const filers = status === "MFJ" ? ["identity", "identity.spouse"] : ["identity"];
  return {
    taxYear: scenario.taxYear,
    filingStatus: status,
    filerNumbers: filers.map((who) => filerNumber(byKey, who, reading)),
    fullTaxYear: true,
    barredByEarlierClaim: byKey.get("ctc.barred_by_irs") === true,
    deniedBefore: byKey.get("ctc.denied_in_earlier_year") === true,
    creditInMirrorCodePossession: false,
    residence:
      puertoRico !== undefined
        ? "PuertoRico"
        : samoa === undefined
          ? "None"
          : reading.samoaPlan
            ? "SamoaWithPlan"
            : "SamoaWithNoPlan",
    dependents: readDependents(scenario, byKey, reading),
    agi: reader.must("form-1040.line.11a"),
    excluded: {
      under911: foreign.line43,
      housingDeduction: foreign.line50,
      under931: samoa?.excluded ?? 0,
      under933: puertoRico?.excluded ?? 0,
      deductionsDenied: foreign.line44 + (samoa?.denied ?? 0) + (puertoRico?.denied ?? 0),
    },
    filesForm2555: foreign.filesForm2555,
    electsToExcludeForeignIncome: foreign.elects,
    taxBeforeCredits: reader.must("form-1040.line.18"),
    otherCredits: Object.fromEntries(
      CREDITS.map(([name, line]) => [name, reader.skipped(`schedule-3.0.line.${line}`)]),
    ) as Credits,
    earned: earnedIncome(rows, info, reader),
    payrollTaxes: payrollTaxes(rows, byKey, info, reader),
    earnedIncomeCredit: reader.skipped("form-1040.line.27a"),
  };
}

interface CheckedReturn {
  name: string;
  facts: CreditFacts;
  lines: Lines;
}

const readReturn = (scenario: Scenario, result: Evaluated, reading = DEFAULT): CheckedReturn => {
  const reader = readerOf(result);
  return {
    name: scenario.name,
    facts: readFacts(scenario, result, reader, reading),
    lines: readLines(result, reader),
  };
};

/*
 * ---------------------------------------------------------------------------
 * Made-up returns: a scenario with other answers, through the whole engine
 * ---------------------------------------------------------------------------
 */

type Changes = Record<string, unknown>;

const CATEGORIES: Record<string, FactRow["category"]> = {
  dependent: "dependents",
  identity: "identity",
  employer: "wages",
  puerto_rico: "foreign",
  american_samoa_exclusion: "foreign",
  foreign_earned_income: "foreign",
  mortgage: "mortgage",
  home_energy: "home_energy",
  account: "investment_income",
  business: "self_employment",
  filing_status: "filing_status",
};

/* A change to undefined takes the fact away. */
function variantOf(base: Scenario, name: string, changes: Changes, status?: string): Scenario {
  const kept = base.facts.map((row) =>
    row.key in changes ? { ...row, value: changes[row.key] } : row,
  );
  const known = new Set(base.facts.map((row) => row.key));
  const added = Object.entries(changes)
    .filter(([key]) => !known.has(key))
    .map(([key, value]) => ({
      ...base.facts[0],
      id: `f-${key}`,
      key,
      value,
      category: CATEGORIES[key.split(".")[0]] ?? "other",
    }));
  return {
    ...base,
    name,
    facts: [...kept, ...added].filter((row) => row.value !== undefined) as Scenario["facts"],
    decisions: base.decisions.map((one) =>
      status !== undefined && one.decisionKey === "decisions.scope.filing_status"
        ? { ...one, decision: status }
        : one,
    ),
    knownMismatches: undefined,
  };
}

function valueOf(base: Scenario, key: string) {
  const found = base.facts.find((row) => row.key === key);
  if (!found) throw new Error(`The scenario ${base.name} has no fact ${key}`);
  return found.value as Record<string, unknown>;
}

let nextNumber = 0;
/* A daughter who lived with the filer all year, with a social security number. */
const child = (dob: string, change: Partial<Dependent> = {}): Dependent => ({
  firstName: "A",
  lastName: "Child",
  ssn: `400-01-${String((nextNumber += 1)).padStart(4, "0")}`,
  relationship: "Daughter",
  dob,
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: true,
  permanentlyDisabled: false,
  ...change,
});

/* A parent of the filer: a qualifying relative. */
const parent = (change: Partial<Dependent> = {}): Dependent =>
  child("04/04/1950", {
    relationship: "Parent",
    fullTimeStudent: false,
    grossIncome: 0,
    ...change,
  });

const dependents = (list: Dependent[]): Changes =>
  Object.fromEntries(list.map((value, index) => [`dependent.d${index}`, value]));

const W2 = "employer.cascade-ferryworks";
const OWN_CHILD = "dependent.oren-brannock";
const HOMEBUYER = "prior_year.dc_homebuyer_credit_carryforward";
const NO_EIC: Changes = {
  "eic.nonresident_alien": false,
  "eic.main_home_in_us": true,
  "eic.claimable_as_dependent": false,
  "eic.qualifying_child_of_another": false,
  "eic.denied_in_earlier_year": false,
  "eic.barred_by_irs": true,
};
const SPOUSE: Changes = {
  "identity.spouse.name.first": "Sam",
  "identity.spouse.name.last": "Brannock",
  "identity.spouse.ssn": "400-00-8861",
  "identity.spouse.dob": "05/05/1980",
  "identity.spouse.occupation": "Teacher",
};

/* Social security tax of 6.2 percent up to $176,100, and Medicare tax of 1.45 percent, in cents. */
const wages = (w2: Record<string, unknown>, amount: number, more: Changes = {}) => {
  const base = Math.min(amount, 176100);
  return {
    ...w2,
    box1: amount,
    box2: 0,
    box3: base,
    box4: Math.round(base * 6.2) / 100,
    box5: amount,
    box6: Math.round(amount * 1.45) / 100,
    ...more,
  };
};

interface Bases {
  takima: Scenario;
  berylla: Scenario;
  romanda: Scenario;
  lini: Scenario;
  linnea: Scenario;
}

function makeReturns({ takima, berylla, romanda, lini, linnea }: Bases) {
  const w2 = valueOf(takima, W2);
  /* A head of household with one Form W-2 and these dependents. */
  const plain = (name: string, wage: number, list: Dependent[], more: Changes = {}, as?: string) =>
    variantOf(
      takima,
      name,
      {
        [OWN_CHILD]: undefined,
        [HOMEBUYER]: undefined,
        [W2]: wages(w2, wage),
        ...dependents(list),
        ...more,
      },
      as,
    );
  const young = () => child("03/03/2015");
  const puertoRico = (excluded: number, withheld = 0) => ({
    "puerto_rico.residence": {
      excludedIncome: excluded,
      excludedGrossIncome: excluded,
      socialSecurityTaxWithheld: withheld,
      medicareTaxWithheld: 0,
    },
  });
  return { w2, plain, young, puertoRico, takima, berylla, romanda, lini, linnea };
}

type Makers = ReturnType<typeof makeReturns>;

/* Returns on which the engine and the module must agree. */
function returnsThatPass({
  w2,
  plain,
  young,
  puertoRico,
  takima,
  lini,
  linnea,
}: Makers): Scenario[] {
  const itin = { "identity.ssn_is_itin": true, "identity.ssn": "900-70-0001" };
  const secondJob = {
    [`${W2}-2`]: wages(
      { ...w2, employerName: "Second Employer", employerEin: "00-0008899" },
      120000,
    ),
  };
  return [
    plain("a filer with an ITIN and a child with a social security number", 30000, [young()], itin),
    plain("a child whose number is not valid for work", 60000, [
      child("03/03/2015", { ssnNotValidForEmployment: true }),
    ]),
    plain("a child with an ATIN", 60000, [
      child("03/03/2015", { ssn: undefined, tin: "900-93-0001" }),
    ]),
    plain("a child who turns 17 on December 30, 2025", 60000, [child("12/30/2008")]),
    plain("a child who turns 17 on January 1, 2026", 60000, [child("01/01/2009")]),
    plain("a child who lives in Mexico", 60000, [
      child("03/03/2015", {
        usCitizenOrResident: false,
        residentOfCanadaOrMexico: true,
        livedInUs: false,
        adoptedByCitizen: false,
      }),
    ]),
    plain("the adopted child of a citizen, not a citizen", 60000, [
      child("03/03/2015", { usCitizenOrResident: false, adoptedByCitizen: true }),
    ]),
    plain("a parent with a number", 60000, [parent()]),
    plain("income of $200,425, one step", 200425, [young()]),
    plain("income of $201,025, two steps", 201025, [young()]),
    plain(
      "a joint return with income of $410,500",
      410500,
      [young(), young()],
      SPOUSE,
      "married_filing_jointly",
    ),
    plain(
      "a joint return, one spouse with an ITIN",
      50000,
      [young()],
      { ...SPOUSE, "identity.spouse.ssn": "900-70-0002", "identity.spouse.ssn_is_itin": true },
      "married_filing_jointly",
    ),
    plain(
      "three children, wages of $4,000, no earned income credit",
      4000,
      [young(), young(), young()],
      NO_EIC,
    ),
    plain(
      "three children, wages of $12,000, with the earned income credit",
      12000,
      [young(), young(), young()],
      {
        ...NO_EIC,
        "eic.barred_by_irs": false,
      },
    ),
    plain(
      "three children, two employers and too much social security tax",
      120000,
      [young(), young(), young()],
      secondJob,
    ),
    plain("combat pay of $9,000", 3000, [young()], {
      ...NO_EIC,
      [W2]: wages(w2, 3000, { box12: [{ code: "Q", amount: 9000 }] }),
    }),
    plain("a filer under the ban", 60000, [young()], { "ctc.barred_by_irs": true }),
    plain("denied before, and claimed again", 60000, [young()], {
      "ctc.denied_in_earlier_year": true,
    }),
    plain("a resident of Puerto Rico, one child, $4,000 of U.S. wages", 4000, [young()], {
      ...NO_EIC,
      "eic.barred_by_irs": false,
      "eic.main_home_in_us": false,
      ...puertoRico(30000, 1860),
    }),
    variantOf(takima, "a homebuyer credit and wages of $40,000", { [W2]: wages(w2, 40000) }),
    plain("a clean energy credit carried from 2024, and little tax", 45000, [young(), young()], {
      "home_energy.clean_energy_carryforward_from_2024": 5000,
      "home_energy.main_home_in_us": true,
    }),
    variantOf(linnea, "a mortgage credit certificate and one child", { "dependent.d0": young() }),
    variantOf(lini, "a mother with a student and no earlier denial", {
      "ctc.denied_in_earlier_year": false,
    }),
  ];
}

/*
 * Where the engine differs from the module. An entry that no longer differs fails: remove it.
 */
interface KnownDifference {
  what: string;
  why: string;
  scenario: Scenario;
  reading?: Partial<Reading>;
  /* Every clause that must report a violation: the module's amount, then the engine's. */
  differs: Record<string, [number, number]>;
}

function knownDifferences(makers: Makers): KnownDifference[] {
  const { plain, young, puertoRico, berylla, romanda, w2 } = makers;
  const seventeen = () => child("03/03/2008");
  const itinChild = () => child("03/03/2015", { ssn: undefined, tin: "900-70-0003" });
  const samoaKey = "american_samoa_exclusion.taxpayer";
  const samoa = valueOf(berylla, samoaKey);
  const foreignKey = "foreign_earned_income.taxpayer";
  const { housing, priorYearHousing, ...foreign } = valueOf(romanda, foreignKey);
  const pensionKey = "payer.morro-bay-retirement.distributions.code-7";
  const pension = (amount: number) => ({
    [pensionKey]: { ...valueOf(romanda, pensionKey), box1: amount, box2a: amount },
  });
  /*
   * A consultant in Portugal with a daughter. No form for the business income deduction files: income from
   * a business abroad is not qualified business income, and the engine reports a gap with the form.
   */
  const abroad = (name: string, form2555: Changes, amount: number, more: Changes = {}) => {
    const made = variantOf(
      romanda,
      name,
      {
        "dependent.d0": young(),
        [foreignKey]: { ...foreign, ...form2555 },
        ...pension(amount),
        ...more,
      },
      "head_of_household",
    );
    return {
      ...made,
      decisions: [
        ...made.decisions,
        { decisionKey: "decisions.scope.must_file_8995", decision: false },
        { decisionKey: "decisions.scope.must_file_8995_a", decision: false },
      ],
    } as Scenario;
  };
  const small = { grossIncome: 30000, expenses: 0, capitalMaterial: false };
  const businessKey = "business.cassalane-water";
  return [
    {
      what: "one child, four other dependents, income of $220,000 with $206,000 of it excluded",
      why: "24-H5-OTHER-DEPENDENTS: section 24(h)(5) figures the refundable amount without the $500 credits, so the reduction of $1,000 comes off the $2,200 first. The form starts from line 12",
      scenario: plain(
        "ordering",
        14000,
        [young(), seventeen(), seventeen(), seventeen(), seventeen()],
        { ...NO_EIC, ...puertoRico(206000) },
      ),
      differs: {
        "8812 line 17": [1200, 1700],
        "8812 line 27": [1200, 1700],
        "Worksheet B line 14": [2000, 1500],
        "1040 line 28": [1200, 1700],
      },
    },
    {
      what: "a parent with no number",
      why: "24-H4-DEPENDENT-NUMBER: section 24(e)(1) asks for a number only for a qualifying child under 17. The instructions and the engine ask for one for every dependent",
      scenario: plain("no number", 60000, [parent({ ssn: undefined })]),
      differs: {
        "1040 line 19": [500, 0],
      },
    },
    {
      what: "a child who was born and died in 2025 without a number",
      why: "24-H7-BORN-AND-DIED: section 24(h)(7) has no exception. The instructions and the engine take a certificate instead of the number",
      scenario: plain("born and died", 60000, [
        child("02/02/2025", { ssn: undefined, dateOfDeath: "02/05/2025" }),
      ]),
      differs: {
        "8812 line 4": [0, 1],
        "8812 line 5": [0, 2200],
        "8812 line 8": [0, 2200],
        "8812 line 12": [0, 2200],
        "8812 line 14": [0, 2200],
        "Worksheet B line 14": [0, 500],
        "1040 line 19": [0, 2200],
      },
    },
    {
      what: "a child born on December 12, 2008 who died on March 1, 2025",
      why: "24-C1-DIED-BEFORE-17: section 24(c)(1) asks for a child who has not attained age 17, and this child never did. The engine takes the year of birth only",
      scenario: plain("died before 17", 60000, [
        child("12/12/2008", { dateOfDeath: "03/01/2025", monthsLivedWithYou: 2 }),
      ]),
      differs: {
        "8812 line 4": [1, 0],
        "8812 line 5": [2200, 0],
        "8812 line 6": [0, 1],
        "8812 line 7": [0, 500],
        "8812 line 8": [2200, 500],
        "8812 line 12": [2200, 500],
        "8812 line 14": [2200, 500],
        "1040 line 19": [2200, 500],
      },
    },
    {
      what: "three children, one with an ITIN, wages of $4,000",
      why: "24-D1B-THREE-CHILDREN: the third child is a qualifying child under section 24(c), so (d)(1)(B)(ii) applies. The form counts only children with a social security number",
      scenario: plain("two with a number", 4000, [young(), young(), itinChild()], NO_EIC),
      differs: {
        "8812 line 27": [306, 225],
        "Worksheet B line 14": [4594, 4675],
        "1040 line 28": [306, 225],
      },
    },
    {
      what: "excluded business income with $21,197 of denied deductions",
      why: "24-B1-DENIED-DEDUCTIONS: section 24(b)(1) adds the amount excluded (Form 2555 line 43). The form adds line 45, which is less by the denied deductions",
      scenario: abroad("denied deductions", {}, 90000),
      differs: {
        "8812 line 3": [234012, 212815],
        "8812 line 10": [35000, 13000],
        "8812 line 11": [1750, 650],
        "8812 line 12": [450, 1550],
        "8812 line 14": [450, 1550],
        "1040 line 19": [450, 1550],
      },
    },
    {
      what: "a foreign housing deduction and no exclusion",
      why: "24-B1-HOUSING-DEDUCTION: the housing deduction is not excluded income. The form adds Form 2555 line 50",
      scenario: abroad(
        "housing deduction",
        { housing, priorYearHousing, claimsIncomeExclusion: false },
        90000,
      ),
      differs: {
        "8812 line 3": [195058, 212815],
        "8812 line 10": [0, 13000],
        "8812 line 11": [0, 650],
        "8812 line 12": [2200, 1550],
        "8812 line 14": [2200, 1550],
        "1040 line 19": [2200, 1550],
      },
    },
    {
      what: "a foreign housing deduction, no exclusion and little tax",
      why: "24-D3-FORM-2555: section 24(d)(3) stops a taxpayer who elects to exclude income. The form stops everyone who files Form 2555. Line 3 differs by 24-B1-HOUSING-DEDUCTION",
      scenario: abroad(
        "housing only",
        { housing, priorYearHousing: undefined, claimsIncomeExclusion: false, business: small },
        0,
        {
          [pensionKey]: undefined,
          [businessKey]: { ...valueOf(romanda, businessKey), grossReceipts: 30000, expenses: {} },
          ...NO_EIC,
        },
      ),
      differs: {
        "8812 line 3": [14624, 29881],
        "8812 line 27": [1700, 0],
        "1040 line 28": [1700, 0],
      },
    },
    {
      what: "a resident of American Samoa, when a plan is approved for the year",
      why: "24-K3-AMERICAN-SAMOA: section 24(k)(3)(C)(i) gives no credit here to a person who is eligible under the plan. Missing question: the engine does not ask about a plan",
      scenario: berylla,
      reading: { samoaPlan: true },
      differs: {
        "8812 line 3": [101474, 96024],
        "8812 line 4": [0, 1],
        "8812 line 5": [0, 2200],
        "8812 line 8": [0, 2200],
        "8812 line 12": [0, 2200],
        "8812 line 14": [0, 2200],
        "Worksheet B line 14": [0, 2200],
        "1040 line 19": [0, 2200],
      },
    },
    {
      what: "a resident of American Samoa with $4,000 of U.S. wages, and no approved plan",
      why: "24-K3-AMERICAN-SAMOA: section 24(k)(3)(C)(ii)(II) lets the resident use the social security taxes with one child, as in Puerto Rico. The engine opens Part II-B only for Puerto Rico",
      scenario: variantOf(berylla, "Samoa, social security taxes", {
        ...Object.fromEntries(
          berylla.facts
            .filter((row) => !/^(identity|dependent|american_samoa)/.test(row.key))
            .map((row) => [row.key, undefined]),
        ),
        [samoaKey]: {
          ...samoa,
          business: undefined,
          rentalAndRoyalties: undefined,
          farm: undefined,
        },
        [W2]: wages(w2, 4000),
        ...NO_EIC,
      }),
      differs: {
        "8812 line 27": [306, 225],
        "Worksheet B line 14": [1894, 1975],
        "1040 line 28": [306, 225],
      },
    },
    {
      what: "a filer whose number was issued after the due date",
      why: "section 24(e)(2) then gives no credit at all, also not the $500. Missing question: one answer covers a number that is not valid for work and a number issued late (decision facts-3)",
      scenario: plain("late number", 60000, [young()], {
        "identity.ssn_not_valid_for_employment": true,
      }),
      reading: { notValidMeansLate: true },
      differs: {
        "8812 line 6": [0, 1],
        "8812 line 7": [0, 500],
        "8812 line 8": [0, 500],
        "8812 line 12": [0, 500],
        "8812 line 14": [0, 500],
        "1040 line 19": [0, 500],
      },
    },
  ];
}

/* Differences on a line of a scenario that change no credit. An entry that no longer differs fails. */
const KNOWN_ON_SCENARIOS: Record<
  string,
  { why: string; differs: Record<string, [number, number]> }
> = {
  berylla: {
    why: "24-B1-DENIED-DEDUCTIONS: the engine puts the net income of the business, the rental and the farm on Form 4563, which does not say net. The $5,450 more is their denied deductions. The income is under the threshold, so no credit changes",
    differs: { "8812 line 3": [101474, 96024] },
  },
};

/* What is found and not stated, and what is stated and no longer found. */
function unstated(found: Violation[], differs: Record<string, [number, number]>): string[] {
  const texts = found.map(({ text }) => text);
  const stated = Object.entries(differs).map(([clause, amounts]) => describe(clause, ...amounts));
  return [
    ...texts.filter((one) => !stated.includes(one)),
    ...stated.filter((one) => !texts.includes(one)).map((one) => `no longer so: ${one}`),
  ];
}

/*
 * ---------------------------------------------------------------------------
 * The engine's Schedule 8812, on many made-up filers
 * ---------------------------------------------------------------------------
 */

const SSN: IdNumber = { validForWork: true, issued: "BeforeDueDate" };
const LATE: IdNumber = { validForWork: true, issued: "AfterDueDate" };
const ON_DUE_DATE: IdNumber = { validForWork: true, issued: "OnDueDate" };

const CHILD: Person = {
  status: "QualifyingChildUnder152c",
  born: [2015, 3, 3],
  citizenNationalOrResident: true,
  adoptedByCitizen: false,
  number: SSN,
};
const RELATIVE: Person = { ...CHILD, status: "QualifyingRelativeUnder152d", born: [1950, 4, 4] };

const FILER: CreditFacts = {
  taxYear: 2025,
  filingStatus: "Single",
  filerNumbers: [SSN],
  fullTaxYear: true,
  barredByEarlierClaim: false,
  deniedBefore: false,
  creditInMirrorCodePossession: false,
  residence: "None",
  dependents: [CHILD],
  agi: 60000,
  excluded: zeros(EXCLUDED),
  filesForm2555: false,
  electsToExcludeForeignIncome: false,
  taxBeforeCredits: 10000,
  otherCredits: zeros(CREDITS.map(([name]) => name)),
  earned: { ...zeros(EARNED), employeePay: 60000 },
  payrollTaxes: zeros(PAYROLL),
  earnedIncomeCredit: 0,
};

/* The amounts that the module requires. */
function required(facts: CreditFacts) {
  const rules = M.__default;
  const law = factsOf(facts);
  return {
    children: rules.ChildrenWithCredit(law).toNumber(),
    others: rules.OtherDependentsWithCredit(law).toNumber(),
    income: rules.Clause__24__b__1__ModifiedAgi(law).toNumber(),
    reduction: rules.Clause__24__b__1__Reduction(law).toNumber(),
    line12: rules.Clause__24__b__1__CreditAfterReduction(law).toNumber(),
    line14: rules.Clause__24__26__a__CreditAgainstTax(law).toNumber(),
    line17: rules.Clause__24__d__1__UpToTheMaximum(law).toNumber(),
    line21: rules.Clause__24__d__2__A__Line21(law.dtor_payrollTaxes).toNumber(),
    line22: rules.Clause__24__d__2__A__Line22(law.dtor_payrollTaxes).toNumber(),
    line27: rules.Clause__24__d__1__RefundablePart(law).toNumber(),
    worksheetB: rules.Clause__24__d__1__WorksheetB(law).toNumber(),
  };
}

type Required = ReturnType<typeof required>;

const STATUS_FACTS: Record<Status, string> = {
  Single: "single",
  MFJ: "married_filing_jointly",
  MFS: "married_filing_separately",
  HOH: "head_of_household",
  QSS: "qualifying_surviving_spouse",
};
const INCOMES = [0, 60000, 200000, 200001, 201000, 201001, 220000, 243500, 400000, 400425, 444000];
const TAX_LEFT = [0, 250, 700, 1700, 3100, 50000];
/* Earned income, social security tax withheld and special refund. */
const EARNINGS: Array<[number, number, number]> = [
  [0, 0, 0],
  [2500, 191.25, 0],
  [2503, 191.48, 0],
  [4000, 306, 0],
  [12345, 4944.4, 1200],
  [17000, 1300.5, 0],
  [40000, 9000, 500],
  [300000, 15000, 0],
];

/* What one made-up filer is, before the income, the tax and the pay. */
interface Family {
  name: string;
  status: Status;
  persons: Person[];
  info: Info;
}

/* The lines that Form 8812 takes from the rest of the return. */
interface Rest {
  agi: number;
  taxLeft: number;
  earned: number;
  withheld: number;
  refund: number;
}

/*
 * The engine's own form, as it files it (schedule-8812/bindings.ts), with these lines of the other forms.
 * The two lines of Form 1040 copy it here: the returns above check them.
 */
function schedule8812(base: Evaluated, { info }: Family, rest: Rest): Lines {
  const others: Record<string, number> = {
    "form-1040.line.11a": rest.agi,
    "form-1040.line.11b": rest.agi,
    "form-1040.line.1z": rest.earned,
    "form-1040.line.18": rest.taxLeft + 400,
    "schedule-3.0.line.3": 400,
    "schedule-3.0.line.11": rest.refund,
  };
  Object.keys(others).forEach(assertCatalogFieldId);
  const fields = new Map<string, FieldResult>(
    Object.entries(others).map(([id, value]) => [id, { ok: true, value }]),
  );
  const filingInfo = { ...info, w2SocialSecurityTaxWithheld: rest.withheld } as Info;
  const form = evaluateForm(
    "schedule-8812",
    { ...base.ctx, filingInfo } as DerivationContext,
    base.catalog,
    { fieldResults: fields, formMustFiles: new Map(), settling: true } as unknown as Parameters<
      typeof evaluateForm
    >[3],
  );
  for (const field of form.fields) fields.set(field.fieldId, field.result as FieldResult);
  const reader = readerOfFields(fields);
  const partI = PART_I_LINES.map(reader.must);
  const partIIA = readPartIIA(reader);
  const result = { forms: new Map([["schedule-8812", form]]), filingInfo } as unknown as Evaluated;
  return {
    schedule8812: { partI, partIIA },
    worksheetB: readWorksheetB(result, reader),
    form1040Line19: partI[PART_I_NAMES.indexOf(14)],
    form1040Line28: partIIA?.line27 ?? 0,
    form8862: false,
  };
}

const factsOfFiler = ({ status, persons }: Family, rest: Rest): CreditFacts => ({
  ...FILER,
  filingStatus: status,
  filerNumbers: status === "MFJ" ? [SSN, SSN] : [SSN],
  dependents: persons,
  agi: rest.agi,
  taxBeforeCredits: rest.taxLeft + 400,
  otherCredits: { ...FILER.otherCredits, education: 400 },
  earned: { ...zeros(EARNED), employeePay: rest.earned },
  payrollTaxes: { ...zeros(PAYROLL), withheldFromWages: rest.withheld, specialRefund: rest.refund },
});

/*
 * Where 24-H5-OTHER-DEPENDENTS changes an amount: the module's amount, and the amount by the reading that
 * the form follows. Empty when the two readings agree.
 */
function byTheFormsReading(facts: CreditFacts): Record<string, [number, number]> {
  const rules = M.__default;
  const law = factsOf(facts);
  const need = required(facts);
  const amount = rules
    .Clause__24__d__1__A__CreditWithoutTaxLimit(law, M.RefundableAmount.create_OtherDependentsToo())
    .toNumber();
  const added = rules.Clause__24__d__1__B__AddedToTheLimit(law).toNumber();
  const line17 = Math.min(amount, need.line12 - need.line14);
  const line27 = Math.min(line17, added);
  const pairs: Array<[string, number, number]> = [
    ["8812 line 17", need.line17, line17],
    ["8812 line 27", need.line27, line27],
    ["1040 line 28", need.line27, line27],
    ["Worksheet B line 14", need.worksheetB, Math.max(0, need.line12 - Math.min(amount, added))],
  ];
  return Object.fromEntries(
    pairs
      .filter(([, module, form]) => module !== form)
      .map(([clause, module, form]) => [clause, [module, form]]),
  );
}

function families({ plain, young }: Makers): Family[] {
  const older = () => child("03/03/2008");
  const counts = [0, 1, 2, 3].flatMap((children) => [0, 1, 3].map((others) => [children, others]));
  return (Object.keys(STATUS_FACTS) as Status[]).flatMap((status) =>
    counts
      .filter(([children, others]) => children + others > 0)
      .map(([children, others]) => {
        const name = `${status}, ${children} children, ${others} others`;
        const list = [
          ...Array.from({ length: children }, young),
          ...Array.from({ length: others }, older),
        ];
        const more = {
          ...NO_EIC,
          ...(status === "MFJ" ? SPOUSE : {}),
          ...(status === "MFS"
            ? { "filing_status.lived_apart_from_spouse_last_6_months": true }
            : {}),
        };
        const scenario = plain(name, 0, list, more, STATUS_FACTS[status]);
        const byKey = new Map(scenario.facts.map((row) => [row.key, row.value]));
        return {
          name,
          status,
          persons: readDependents(scenario, byKey, DEFAULT),
          info: resolveFilingInfo({
            facts: scenario.facts,
            decisions: scenario.decisions,
          } as Parameters<typeof resolveFilingInfo>[0]) as Info,
        };
      }),
  );
}

async function manyFilers(makers: Makers, tracker: SweepTracker) {
  const base = await evaluate(makers.takima);
  let count = 0;
  let partIIB = 0;
  const ordering: Array<{ facts: CreditFacts; lines: Lines }> = [];
  const failures: string[] = [];
  for (const [at, family] of families(makers).entries()) {
    for (const agi of INCOMES) {
      for (const [index, taxLeft] of TAX_LEFT.entries()) {
        const [earned, withheld, refund] = EARNINGS[(index + at) % EARNINGS.length];
        const rest = { agi, taxLeft, earned, withheld, refund };
        const facts = factsOfFiler(family, rest);
        const lines = schedule8812(base, family, rest);
        const differs = byTheFormsReading(facts);
        const wrong = unstated(check(facts, lines), differs);
        count += 1;
        if (lines.schedule8812?.partIIA?.partIIB) partIIB += 1;
        if ("8812 line 27" in differs) ordering.push({ facts, lines });
        if (wrong.length > 0) {
          failures.push(
            `${family.name}, income ${agi}, tax ${taxLeft}, pay ${earned}: ${wrong.join("; ")}`,
          );
        }
      }
    }
  }
  if (failures.length === 0) tracker.recordPass();
  for (const failure of failures.slice(0, 20)) tracker.recordFail(`made-up filer, ${failure}`);
  if (failures.length > 20) tracker.recordFail(`and ${failures.length - 20} more made-up filers`);
  if (partIIB === 0) tracker.recordFail("no made-up filer completes Part II-B");
  if (ordering.length === 0) throw new Error("No made-up filer shows 24-H5-OTHER-DEPENDENTS");
  console.log(
    `Made-up filers through the engine's Schedule 8812 and Worksheet B, every line to the dollar: ${count}, ${partIIB} with Part II-B. On ${ordering.length} of them line 27 is the form's amount, and the module's is less by 24-H5-OTHER-DEPENDENTS.`,
  );
  /* An error of $1 on a row where the two readings differ. */
  const { facts, lines } = ordering[0];
  const form = lines.schedule8812!;
  const partIIA = { ...form.partIIA!, line27: form.partIIA!.line27 + 1 };
  const found = unstated(
    check(facts, { ...lines, schedule8812: { ...form, partIIA } }),
    byTheFormsReading(facts),
  );
  tracker.recordNeg(found.length > 0, "line 27 + $1 on a row with the form's reading");
}

/* Lines 21 and 22 with every kind of payroll tax, through the engine's functions. */
function manyPayrolls(tracker: SweepTracker) {
  let count = 0;
  const before = tracker.failed;
  const wage = [0, 1234.5, 9876.54];
  const small = [0, 77, 301];
  for (const [first, boxes] of wage.entries()) {
    for (const [second, medicare] of small.entries()) {
      for (const [third, selfEmployed] of small.entries()) {
        for (const railroad of ["none", "employee", "representative"] as const) {
          const [tier1, tierMedicare] = [5000.25 + second, 725.5];
          const line17 = railroad === "none" ? 0 : small[(second + third) % 3];
          const [uncollected, half, withheld] = [
            small[(first + third) % 3],
            100 * third + 13,
            medicare,
          ];
          const form = {
            "form-8959.0.line.7_additional_medicare_tax_wages": medicare,
            "form-8959.0.line.13_additional_medicare_tax_se": selfEmployed,
            "form-8959.0.line.17_additional_medicare_tax_rrta": line17,
            "form-8959.0.line.22_additional_medicare_tax_withholding_wages": withheld,
            "schedule-1.1.line.15": half,
            "schedule-2.0.line.5_ss_medicare_tax_unreported_tips": uncollected,
            "schedule-2.0.line.6_uncollected_ss_medicare_tax_wages": 0,
            "schedule-2.0.line.13_uncollected_ss_medicare_rrta_tax_w2": 5,
          };
          Object.keys(form).forEach(assertCatalogFieldId);
          const lines = form as unknown as Parameters<typeof withheldSocialSecurityAndMedicare>[0];
          const line21 = withheldSocialSecurityAndMedicare(lines, {
            w2SocialSecurityTaxWithheld: boxes,
            schedule8812MedicareTaxWithheld: 500,
            schedule8812RailroadTier1:
              railroad === "employee" ? { tier1Tax: tier1, medicareTax: tierMedicare } : undefined,
            schedule8812EmployeeRepresentative:
              railroad === "representative"
                ? { tier1Tax: tier1, tier1MedicareTax: tierMedicare }
                : undefined,
          } as unknown as Parameters<typeof withheldSocialSecurityAndMedicare>[1]);
          const need = required({
            ...FILER,
            payrollTaxes: {
              ...zeros(PAYROLL),
              withheldFromWages: boxes + 500,
              railroadTierOne: railroad === "employee" ? tier1 + tierMedicare : 0,
              additionalMedicareOnWages: medicare,
              additionalMedicareOnRailroadPay: railroad === "employee" ? line17 : 0,
              additionalMedicareWithheld: withheld,
              uncollectedOnTipsAndWages: uncollected + 5,
              halfOfSelfEmploymentTax: half,
              additionalMedicareOnSelfEmployment: selfEmployed,
              representativeTierOne: railroad === "representative" ? tier1 + tierMedicare : 0,
              additionalMedicareOfRepresentative: railroad === "representative" ? line17 : 0,
            },
          });
          count += 1;
          if (need.line21 !== line21 || need.line22 !== scheduleOneAndTwoTaxes(lines)) {
            tracker.recordFail(
              `made-up payroll taxes ${boxes}, ${medicare}, ${selfEmployed}, ${railroad}: ${describe("line 21", need.line21, Number(line21))}; ${describe("line 22", need.line22, scheduleOneAndTwoTaxes(lines))}`,
            );
          }
        }
      }
    }
  }
  if (tracker.failed === before) tracker.recordPass();
  console.log(
    `Made-up payroll taxes through the two functions that fill lines 21 and 22: ${count}.`,
  );
}

/*
 * ---------------------------------------------------------------------------
 * Worked examples of the texts, and the rules that no return through the engine reaches
 * ---------------------------------------------------------------------------
 */

interface Example {
  source: string;
  facts: Partial<CreditFacts>;
  gives: Partial<Required>;
}

const ITIN = OTHER_NUMBER;
const joint = (first: IdNumber, second: IdNumber): Partial<CreditFacts> => ({
  filingStatus: "MFJ",
  filerNumbers: [first, second],
});
const withTaxes = (withheld: number, refund: number, credit: number): Partial<CreditFacts> => ({
  dependents: [CHILD, CHILD, CHILD],
  taxBeforeCredits: 0,
  earned: { ...zeros(EARNED), employeePay: 12000 },
  payrollTaxes: { ...zeros(PAYROLL), withheldFromWages: withheld, specialRefund: refund },
  earnedIncomeCredit: credit,
});

const EXAMPLES: Example[] = [
  {
    source:
      "2025 Schedule 8812 instructions, example 1: a child who turned 17 on December 30, 2025",
    facts: { dependents: [{ ...CHILD, born: [2008, 12, 30] }] },
    gives: { children: 0, others: 1, line14: 500 },
  },
  {
    source: "2025 Schedule 8812 instructions, example 2: a sibling's child who lives in Mexico",
    facts: { dependents: [{ ...CHILD, citizenNationalOrResident: false }] },
    gives: { children: 0, others: 0, line14: 0 },
  },
  {
    source: "2025 Schedule 8812, line 10: $425 over the threshold is $1,000",
    facts: { agi: 200425 },
    gives: { reduction: 50 },
  },
  {
    source: "2025 Schedule 8812, line 10: $1,025 over the threshold is $2,000",
    facts: { agi: 201025 },
    gives: { reduction: 100 },
  },
  {
    source: "Rev. Rul. 2003-72: born on January 1, 2009, so 17 on January 1, 2026",
    facts: { dependents: [{ ...CHILD, born: [2009, 1, 1] }] },
    gives: { children: 1, line14: 2200 },
  },
];

const RULES: Example[] = [
  {
    source: "24-H5-OTHER-DEPENDENTS: one child, one parent, income $220,000, no tax",
    facts: {
      dependents: [CHILD, RELATIVE],
      agi: 220000,
      taxBeforeCredits: 0,
      earned: { ...zeros(EARNED), employeePay: 100000 },
    },
    gives: { line12: 1700, line14: 0, line27: 1200 },
  },
  {
    source: "24-C1-DIED-BEFORE-17: born on December 12, 2008, died on March 1, 2025",
    facts: { dependents: [{ ...CHILD, born: [2008, 12, 12], died: [2025, 3, 1] }] },
    gives: { children: 1, others: 0, line14: 2200 },
  },
  {
    source: "24-C1-DIED-BEFORE-17: the same child, who died on the 17th birthday",
    facts: { dependents: [{ ...CHILD, born: [2008, 12, 12], died: [2025, 12, 12] }] },
    gives: { children: 0, others: 1, line14: 500 },
  },
  {
    source: "24-H5-SUCH-SUBSECTION: one child, one parent, tax $1,000",
    facts: { dependents: [CHILD, RELATIVE], taxBeforeCredits: 1000 },
    gives: { line14: 1000, line27: 1700 },
  },
  {
    source: "(e)(2): a joint return, and one spouse's number was issued after the due date",
    facts: joint(SSN, LATE),
    gives: { children: 0, others: 0, line14: 0, line27: 0 },
  },
  {
    source: "(h)(7)(A)(i): a joint return, one spouse with an ITIN",
    facts: joint(ITIN, SSN),
    gives: { children: 1, line14: 2200 },
  },
  {
    source: "(h)(4)(C): a joint return, both spouses with an ITIN",
    facts: { ...joint(ITIN, ITIN), taxBeforeCredits: 0 },
    gives: { children: 0, others: 1, line12: 500, line14: 0, line27: 0 },
  },
  {
    source: "(h)(7)(B)(ii) and (e): a filer's number issued on the due date itself",
    facts: { filerNumbers: [ON_DUE_DATE] },
    gives: { children: 0, others: 1, line14: 500 },
  },
  {
    source: "(e)(1): a child's number issued after the due date",
    facts: { dependents: [{ ...CHILD, number: LATE }] },
    gives: { children: 0, others: 0, line14: 0 },
  },
  {
    source: "(d)(1)(B)(ii): $4,000 of social security taxes, three children",
    facts: withTaxes(4000, 0, 500),
    gives: { line27: 3500, worksheetB: 3100 },
  },
  {
    source: "(d)(2)(B): the same with a special refund of $1,200",
    facts: withTaxes(4000, 1200, 500),
    gives: { line27: 2300, worksheetB: 4300 },
  },
  {
    source: "(f): a tax year of less than 12 months",
    facts: { fullTaxYear: false },
    gives: { line14: 0, line27: 0 },
  },
  {
    source: "(k)(1)(B): the credit is allowable in the Virgin Islands",
    facts: { creditInMirrorCodePossession: true },
    gives: { line14: 0, line27: 0 },
  },
  {
    source: "Worksheet B: one child, tax $1,000, a homebuyer credit of the $500 it leaves",
    facts: {
      taxBeforeCredits: 1000,
      otherCredits: { ...zeros(CREDITS.map(([name]) => name)), firstTimeHomebuyer: 500 },
    },
    gives: { worksheetB: 500, line14: 500, line27: 1700 },
  },
];

function runExamples(examples: Example[], tracker: SweepTracker) {
  for (const { source, facts, gives } of examples) {
    const need = required({ ...FILER, ...facts });
    const wrong = (Object.keys(gives) as Array<keyof Required>).filter(
      (line) => need[line] !== gives[line],
    );
    if (wrong.length === 0) tracker.recordPass();
    else {
      tracker.recordFail(
        `${source}: ${wrong.map((line) => `${line} is ${need[line]}, not ${gives[line]}`).join("; ")}`,
      );
    }
  }
}

/*
 * ---------------------------------------------------------------------------
 * Which limits the returns reach
 * ---------------------------------------------------------------------------
 */

const LIMITS: Array<{ name: string; binds: (one: CheckedReturn, need: Required) => boolean }> = [
  { name: "the reduction for income, (b)(1)", binds: (_, need) => need.reduction > 0 },
  {
    name: "the reduction takes the whole credit, (b)(1)",
    binds: (_, need) => need.reduction > 0 && need.line12 === 0,
  },
  {
    name: "the threshold of a joint return, (h)(3)",
    binds: ({ facts }, need) => facts.filingStatus === "MFJ" && need.income > 200000,
  },
  { name: "the tax left, § 26(a)", binds: (_, need) => need.line14 < need.line12 },
  {
    name: "the maximum of $1,700 for each child, (h)(5)",
    binds: (_, need) => need.children > 0 && need.line27 === need.children * 1700,
  },
  {
    name: "15 percent of the earned income, (d)(1)(B)(i)",
    binds: ({ lines }, need) =>
      need.line27 > 0 && need.line27 === lines.schedule8812?.partIIA?.line20,
  },
  {
    name: "the social security taxes, (d)(1)(B)(ii)",
    binds: ({ lines }, need) => {
      const part = lines.schedule8812?.partIIA;
      return (
        part?.partIIB !== undefined && part.partIIB[4] > part.line20 && need.line27 > part.line20
      );
    },
  },
  {
    name: "credits that Worksheet B leaves room for",
    binds: ({ facts: { otherCredits: other } }, need) =>
      need.children > 0 &&
      need.line14 < need.line12 &&
      other.cleanEnergy + other.adoption + other.mortgageInterest + other.firstTimeHomebuyer > 0,
  },
  { name: "combat pay, (d)(1)", binds: ({ facts }) => facts.earned.combatPayExcluded > 0 },
  {
    name: "a filer without a social security number, (h)(7)",
    binds: ({ facts }) => facts.filerNumbers.some((number) => number?.validForWork === false),
  },
  {
    name: "income excluded under §§ 911, 931 or 933",
    binds: ({ facts: { excluded } }) =>
      excluded.under911 + excluded.under931 + excluded.under933 > 0,
  },
  { name: "the ban, (g)(1)", binds: ({ facts }) => facts.barredByEarlierClaim },
  { name: "an earlier denial, (g)(2)", binds: ({ facts }) => facts.deniedBefore },
];

function reportLimits(checked: CheckedReturn[], madeUp: CheckedReturn[], tracker: SweepTracker) {
  console.log("Returns on which each limit binds (scenarios; made-up returns):");
  const names = (all: CheckedReturn[], limit: (typeof LIMITS)[number]) =>
    all.filter((one) => limit.binds(one, required(one.facts))).map(({ name }) => name);
  for (const limit of LIMITS) {
    const found = names(checked, limit);
    const made = names(madeUp, limit).length;
    console.log(`  - ${limit.name}: ${found.length} (${found.join(", ") || "none"}); ${made}`);
    if (found.length + made === 0) {
      tracker.recordFail(`no return reaches the limit: ${limit.name}`);
    }
  }
}

/*
 * ---------------------------------------------------------------------------
 * Returns that must fail
 * ---------------------------------------------------------------------------
 */

function negativeTests(tracker: SweepTracker, base: CheckedReturn, late: CheckedReturn) {
  const mustReject = (what: string, clause: string, facts: CreditFacts, lines: Lines) => {
    const clauses = check(facts, lines).map((violation) => violation.clause);
    tracker.recordNeg(
      clauses.includes(clause),
      `${what}: found [${clauses.join(", ")}], not ${clause}`,
    );
  };
  /* Three children with the refundable part and Part II-B, and nothing wrong. */
  const { facts, lines } = base;
  const form = lines.schedule8812;
  const part = form?.partIIA;
  if (form === undefined || part?.partIIB === undefined) {
    throw new Error("The base of the negative tests has no Part II-B");
  }
  const withForm = (change: Partial<Form8812>): Lines => ({
    ...lines,
    schedule8812: { ...form, ...change },
  });
  PART_I_NAMES.forEach((line, index) =>
    [1000, 1].forEach((more) =>
      mustReject(
        `line ${line} + ${more}`,
        `8812 line ${line}`,
        facts,
        withForm({
          partI: form.partI.map((amount, at) => (at === index ? amount + more : amount)),
        }),
      ),
    ),
  );
  for (const line of ["16a", "16b", "17", "18a", "18b", "20", "27"] as const) {
    const key = `line${line}` as const;
    mustReject(
      `line ${line} + $1,000`,
      `8812 line ${line}`,
      facts,
      withForm({ partIIA: { ...part, [key]: part[key] + 1000 } }),
    );
  }
  part.partIIB.forEach((_, index) =>
    mustReject(
      `line ${21 + index} + $1,000`,
      `8812 line ${21 + index}`,
      facts,
      withForm({
        partIIA: {
          ...part,
          partIIB: part.partIIB!.map((amount, at) => (at === index ? amount + 1000 : amount)),
        },
      }),
    ),
  );
  mustReject("Part II-A left out", "8812 line 27", facts, withForm({ partIIA: undefined }));
  mustReject("Worksheet B line 14 + $1,000", "Worksheet B line 14", facts, {
    ...lines,
    worksheetB: (lines.worksheetB ?? 0) + 1000,
  });
  for (const line of [19, 28] as const) {
    const key = `form1040Line${line}` as const;
    mustReject(`Form 1040 line ${line} + $1,000`, `1040 line ${line}`, facts, {
      ...lines,
      [key]: lines[key] + 1000,
    });
  }
  mustReject("no Schedule 8812, and no credit", "1040 line 28", facts, {
    ...lines,
    schedule8812: undefined,
    form1040Line28: 0,
  });
  const denied = { ...facts, deniedBefore: true };
  mustReject("denied before, no Form 8862", "24(g)(2)", denied, { ...lines, form8862: false });

  /* The same lines, with one fact broken. */
  const breaks: Array<[string, string, Partial<CreditFacts>]> = [
    ["a return for 2024", "24(i) year", { taxYear: 2024 }],
    ["a return for 2026", "24(i) year", { taxYear: 2026 }],
    ["tax below zero", "facts", { taxBeforeCredits: -1 }],
    ["a joint return with one number", "facts", { filingStatus: "MFJ" }],
    ["a filer's number issued late", "8812 line 4", { filerNumbers: [LATE] }],
    ["a filer with an ITIN", "8812 line 4", { filerNumbers: [ITIN] }],
    ["a filer with no number", "8812 line 4", { filerNumbers: [undefined] }],
    ["a filer under the ban", "8812 line 4", { barredByEarlierClaim: true }],
    ["a short tax year", "8812 line 4", { fullTaxYear: false }],
    ["the credit in a possession", "8812 line 4", { creditInMirrorCodePossession: true }],
    ["one child fewer", "8812 line 4", { dependents: facts.dependents.slice(1) }],
    ["one parent more", "8812 line 6", { dependents: [...facts.dependents, RELATIVE] }],
    ["$1,000 more income", "8812 line 3", { agi: facts.agi + 1000 }],
    [
      "$1,000 of excluded income",
      "8812 line 3",
      { excluded: { ...facts.excluded, under933: 1000 } },
    ],
    ["$1,000 more tax", "8812 line 13", { taxBeforeCredits: facts.taxBeforeCredits + 1000 }],
    [
      "an exclusion under § 911",
      "8812 line 27",
      { filesForm2555: true, electsToExcludeForeignIncome: true },
    ],
    [
      "$1,000 more pay",
      "8812 line 18a",
      { earned: { ...facts.earned, employeePay: facts.earned.employeePay + 1000 } },
    ],
    [
      "$1,000 more tax withheld",
      "8812 line 21",
      {
        payrollTaxes: {
          ...facts.payrollTaxes,
          withheldFromWages: facts.payrollTaxes.withheldFromWages + 1000,
        },
      },
    ],
    [
      "a special refund of $100",
      "8812 line 24",
      { payrollTaxes: { ...facts.payrollTaxes, specialRefund: 100 } },
    ],
    [
      "$100 more earned income credit",
      "8812 line 24",
      { earnedIncomeCredit: facts.earnedIncomeCredit + 100 },
    ],
  ];
  for (const [what, clause, change] of breaks)
    mustReject(what, clause, { ...facts, ...change }, lines);
  /* A joint return, one spouse with an ITIN: the same lines when that number came late. */
  const [first, second] = late.facts.filerNumbers;
  if (first === undefined || second === undefined) throw new Error("Not a joint return");
  mustReject(
    "a joint return, one spouse's number issued late",
    "1040 line 19",
    { ...late.facts, filerNumbers: [first, { ...second, issued: "AfterDueDate" }] },
    late.lines,
  );
}

async function reportDifferences(list: KnownDifference[], tracker: SweepTracker) {
  for (const { what, why, scenario, reading, differs } of list) {
    const { facts, lines } = readReturn(scenario, await evaluate(scenario), {
      ...DEFAULT,
      ...reading,
    });
    const need = required(facts);
    console.log(
      `  - ${what}: line 19, engine $${lines.form1040Line19}, module $${need.line14}; line 28, engine $${lines.form1040Line28}, module $${need.line27}. ${why}.`,
    );
    const wrong = unstated(check(facts, lines), differs);
    if (wrong.length === 0) tracker.recordPass();
    else tracker.recordFail(`known difference, ${what}: ${wrong.join("; ")}`);
  }
}

/* A scenario with no dependent: no form, and no credit on Form 1040. No module runs. */
function checkNoDependent(scenario: Scenario, result: Evaluated, tracker: SweepTracker) {
  const reader = readerOf(result);
  const lines = ["form-1040.line.19", "form-1040.line.28"].map(reader.skipped);
  if (files(result, "schedule-8812") || lines.some((amount) => amount !== 0)) {
    tracker.recordFail(`${scenario.name}: a credit with no dependent`);
  }
}

/* Reads and checks one return. A blank key line throws, and that is a failure. */
function checkReturn(
  scenario: Scenario,
  result: Evaluated,
  tracker: SweepTracker,
  differs: Record<string, [number, number]> = {},
): CheckedReturn | undefined {
  try {
    const one = readReturn(scenario, result);
    const wrong = unstated(check(one.facts, one.lines), differs);
    if (wrong.length === 0) tracker.recordPass();
    else tracker.recordFail(`${scenario.name}: ${wrong.join("; ")}`);
    return one;
  } catch (error) {
    tracker.recordFail(`${scenario.name}: ${(error as Error).message}`);
    return undefined;
  }
}

const EXPECTED_LEFT_OUT: ReadonlySet<string> = new Set(["ila", "tcb-ca-007"]);
const MIN_CHECKED_WITH_DEPENDENT = 35;

async function checkScenarios(scenarios: Scenario[], tracker: SweepTracker) {
  const checked: CheckedReturn[] = [];
  const leftOut: string[] = [];
  const leftOutNames: string[] = [];
  let noDependent = 0;
  for (const scenario of scenarios) {
    if (!scenario.forms.some((form) => form.formId === "form-1040")) {
      leftOut.push(`${scenario.name}: does not test Form 1040`);
      leftOutNames.push(scenario.name);
      continue;
    }
    const result = await evaluate(scenario);
    const claims = scenario.facts.some((row) => row.key.startsWith("dependent."));
    if (!claims && !files(result, "schedule-8812")) {
      noDependent += 1;
      checkNoDependent(scenario, result, tracker);
      continue;
    }
    const gap = gapOf(result, readerOf(result));
    if (gap !== undefined) {
      leftOut.push(`${scenario.name}: the engine reports a gap: ${gap}`);
      leftOutNames.push(scenario.name);
      continue;
    }
    const known = KNOWN_ON_SCENARIOS[scenario.name];
    const one = checkReturn(scenario, result, tracker, known?.differs);
    if (one) checked.push(one);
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
  if (checked.length < MIN_CHECKED_WITH_DEPENDENT) {
    tracker.recordFail(
      `Checked only ${checked.length} scenarios with dependents (minimum floor is ${MIN_CHECKED_WITH_DEPENDENT})`,
    );
  }
  console.log(`2025 scenarios: ${scenarios.length}.`);
  console.log(
    `With a dependent, checked: ${checked.length} (${checked.map((one) => one.name).join(", ")}).`,
  );
  console.log(
    `With no dependent: ${noDependent}. The module does not run on them. The sweep only looks that no credit prints.`,
  );
  console.log(`Left out (${leftOut.length}):`);
  for (const line of leftOut) console.log(`  - ${line}`);
  const noWorksheet = checked.filter(
    ({ lines }) =>
      lines.schedule8812 && lines.schedule8812.partI[1] > 0 && lines.worksheetB === undefined,
  );
  console.log(
    `With a child on line 4 and no Worksheet B: ${noWorksheet.map(({ name }) => name).join(", ") || "none"} (Form 2555 files).`,
  );
  console.log("Known differences on a scenario:");
  for (const [name, { why }] of Object.entries(KNOWN_ON_SCENARIOS))
    console.log(`  - ${name}: ${why}.`);
  return checked;
}

async function main() {
  const tracker = new SweepTracker();
  const scenarios = (await loadScenarios()).filter((one) => one.taxYear === 2025 && !one.skip);
  const checked = await checkScenarios(scenarios, tracker);

  const named = (name: string) => {
    const found = scenarios.find((one) => one.name === name);
    if (!found) throw new Error(`The scenario ${name} is missing`);
    return found;
  };
  const makers = makeReturns({
    takima: named("takima"),
    berylla: named("berylla"),
    romanda: named("romanda"),
    lini: named("lini"),
    linnea: named("linnea"),
  });
  console.log("Made-up returns through the whole engine (line 19, line 28):");
  const madeUp: CheckedReturn[] = [];
  for (const scenario of returnsThatPass(makers)) {
    const one = checkReturn(scenario, await evaluate(scenario), tracker);
    if (!one) continue;
    madeUp.push(one);
    console.log(`  - ${one.name}: $${one.lines.form1040Line19}, $${one.lines.form1040Line28}`);
  }

  await manyFilers(makers, tracker);
  manyPayrolls(tracker);
  reportLimits(checked, madeUp, tracker);
  runExamples(EXAMPLES, tracker);
  runExamples(RULES, tracker);
  console.log(`Worked examples run: ${EXAMPLES.length}. Rule cases run: ${RULES.length}.`);

  const madeUpNamed = (name: string) => {
    const found = madeUp.find((one) => one.name === name);
    if (!found) throw new Error(`The made-up return "${name}" is missing`);
    return found;
  };
  negativeTests(
    tracker,
    madeUpNamed("three children, wages of $12,000, with the earned income credit"),
    madeUpNamed("a joint return, one spouse with an ITIN"),
  );
  console.log("NOT REACHED by any return through the engine:");
  console.log(
    "  - the adoption credit with a child under 17: the engine reports a gap, because its Form 8839 does not read Worksheet B.",
  );
  console.log(
    "  - a special refund on Part II-B, (d)(2)(B): it needs wages over $176,100 and almost no tax. The made-up filers check it on Schedule 8812 alone.",
  );
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  await reportDifferences(knownDifferences(makers), tracker);
  tracker.finish("IRC 024");
}

await main();
