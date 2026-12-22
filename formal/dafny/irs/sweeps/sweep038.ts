/*
 * Checks Form 3800 of every TY 2025 scenario against IRC_038_GeneralBusinessCredit.dfy.
 *
 * Facts that come from scenario.facts:
 *   filingStatus; in each credit: kind, originYear, sold, purchased,
 *   recapturedOrAdjusted, businessTaxableIncome, facilityPlacedAfter2022, and passive. amount too, for a
 *   stated credit, a carryover and a Schedule K-1 credit.
 *
 * Facts that come from a line of the engine, because the amount belongs to another section:
 *   regularTaxLiability            Form 1040 line 16 + Schedule 2 line 1z (§ 26(b); no module)
 *   alternativeMinimumTax          Form 6251 line 11 (IRC_055_AMT)
 *   minimumTaxBeforeForeignCredit  Form 6251 line 7 (IRC_055_AMT)
 *   amtForeignTaxCredit            Form 6251 line 8 (IRC_901_904_ForeignTaxCredit)
 *   foreignTaxCredit               Schedule 3 line 1 (IRC_901_904_ForeignTaxCredit)
 *   otherSubpartAandBCredits       Form 1040 line 19 and Schedule 3 lines 2 to 7, less 6a, 6b and 6k
 *                                  (IRC_021, IRC_024, IRC_025A, IRC_025B, IRC_025C_025D and others)
 *   taxableIncome                  Form 1040 line 15 (§ 63)
 *   credits[].amount               a credit of the taxpayer's own business: the line of its credit form
 *                                  before the Schedule K-1 credits (§§ 40 to 51; no modules yet)
 *   credits[].allowedUnder469      Form 3800 Part III column (g) and Part IV column (e), which hold what
 *                                  Form 8582-CR allows (IRC_469_PassiveCredits). Form 8582-CR prints the
 *                                  total only, and the sweep checks the sum against its line 37.
 *   credits[].payrollTaxPortion    Form 6765 line 36 (§ 41(h); no module)
 *
 * Constants: spouseHasBusinessCredit is true. No fact states it, and it matters on a separate return only,
 * where the engine reports a gap. A credit of the taxpayer's own business is not passive, and a low-income
 * housing building is. The engine must agree, or lines 1 and 2 (30 and 32) differ.
 *
 * The snapshot comes from the engine's Form 3800, Schedule 3 line 6a and Form 6765 line 35.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import registryMod from "../../../../engine/src/registry.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

const TAX_YEAR = 2025;
const FORM = "form-3800";
const FORM_6251_LINE_8 = "form-6251.0.line.8_amt_foreign_tax_credit";
const FORM_6765_LINE_35 = "form-6765.1.line.35_gbc_carryforward_current_year";

// The compiled module

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../..");
const bundle: Record<string, any> = vm.runInNewContext(
  `${readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8")}
;({ _dafny, BigNumber, TaxCore, IRC__038__GeneralBusinessCredit })`,
  { require: createRequire(resolve(root, "formal/package.json")), console, process, Buffer },
);
const gbc = bundle.IRC__038__GeneralBusinessCredit;
const bn = (value: number) => new bundle.BigNumber(value);

type Entry = "blank" | "gap" | number;

const dafnyEntry = (entry: Entry) =>
  entry === "blank"
    ? gbc.Entry.create_Blank()
    : entry === "gap"
      ? gbc.Entry.create_NotFigured()
      : gbc.Entry.create_Amount(bn(entry));

// Form 3800 lines and Schedule K-1 codes

/* The credit of each Part III and Part IV line (irs-3800-face-2025, Parts III and IV). */
const KIND_OF_LINE: Readonly<Record<string, () => any>> = {
  "1a": () => gbc.CreditKind.create_AdvancedCoal48A(),
  "1b": () => gbc.CreditKind.create_AdvancedManufacturingProduction45X(),
  "1c": () => gbc.CreditKind.create_Research41(false),
  "1d": () => gbc.CreditKind.create_AdvancedEnergyProject48C(),
  "1e": () => gbc.CreditKind.create_DisabledAccess44(),
  "1f": () => gbc.CreditKind.create_RenewableElectricity45(false),
  "1g": () => gbc.CreditKind.create_CleanHydrogen45V(),
  "1h": () => gbc.CreditKind.create_OrphanDrug45C(),
  "1i": () => gbc.CreditKind.create_NewMarkets45D(),
  "1j": () => gbc.CreditKind.create_PensionPlanStartup45E(),
  "1k": () => gbc.CreditKind.create_EmployerChildCare45F(),
  "1l": () => gbc.CreditKind.create_Biodiesel40A(),
  "1m": () => gbc.CreditKind.create_LowSulfurDiesel45H(),
  "1n": () => gbc.CreditKind.create_DistilledSpirits5011(),
  "1o": () => gbc.CreditKind.create_AdvancedManufacturingInvestment48D(),
  "1p": () => gbc.CreditKind.create_EnergyEfficientHome45L(),
  "1q": () => gbc.CreditKind.create_CleanFuelProduction45Z(),
  "1s": () => gbc.CreditKind.create_RefuelingProperty30C(),
  "1t": () => gbc.CreditKind.create_EnhancedOilRecovery43(),
  "1u": () => gbc.CreditKind.create_ZeroEmissionNuclear45U(),
  "1v": () => gbc.CreditKind.create_CleanElectricityInvestment48E(),
  "1w": () => gbc.CreditKind.create_DifferentialWage45P(),
  "1x": () => gbc.CreditKind.create_CarbonOxide45Q(),
  "1y": () => gbc.CreditKind.create_CleanVehicle30D(),
  "1aa": () => gbc.CreditKind.create_CommercialCleanVehicle45W(),
  "1bb": () => gbc.CreditKind.create_MarginalWells45I(),
  "1cc": () => gbc.CreditKind.create_AdvancedNuclear45J(),
  "1dd": () => gbc.CreditKind.create_AutoEnrollment45T(),
  "1ee": () => gbc.CreditKind.create_MilitarySpousePlan45AA(),
  "1ff": () => gbc.CreditKind.create_SustainableAviationFuel40B(),
  "1gg": () => gbc.CreditKind.create_CleanElectricityProduction45Y(),
  "2b": () => gbc.CreditKind.create_LowIncomeHousing42(false),
  "2c": () => gbc.CreditKind.create_IndianEmployment45A(),
  "2d": () => gbc.CreditKind.create_NonconventionalSource45K(),
  "2f": () => gbc.CreditKind.create_MineRescueTraining45N(),
  "2h": () => gbc.CreditKind.create_AgriculturalChemicals45O(),
  "2x": () => gbc.CreditKind.create_AlternativeMotorVehicle30B(),
  "3": () => gbc.CreditKind.create_EmpowermentZone1396(),
  "4a": () => gbc.CreditKind.create_Energy48(),
  "4b": () => gbc.CreditKind.create_WorkOpportunity51(),
  "4c": () => gbc.CreditKind.create_Biofuel40(),
  "4d": () => gbc.CreditKind.create_LowIncomeHousing42(true),
  "4e": () => gbc.CreditKind.create_RenewableElectricity45(true),
  "4f": () => gbc.CreditKind.create_EmployerSocialSecurity45B(),
  "4g": () => gbc.CreditKind.create_RailroadTrack45G(),
  "4h": () => gbc.CreditKind.create_SmallEmployerHealth45R(),
  "4i": () => gbc.CreditKind.create_Research41(true),
  "4j": () => gbc.CreditKind.create_PaidFamilyLeave45S(),
  "4k": () => gbc.CreditKind.create_Rehabilitation47(true),
};

/*
 * Schedule K-1 (Form 1065) box 15 and (Form 1120-S) box 13: the Form 3800 line of each code
 * (irs-1065k1-inst-2025::sec::box-15-credits::b02 to ::b12). Code M goes by the owner's answer, and
 * code AC by the entity's statement. Codes E, F, G, BC and ZZ need a statement that names the credit.
 */
const LINE_OF_K1_CODE: Readonly<Record<string, string>> = {
  A: "1u",
  B: "1cc",
  C: "4d",
  D: "4d",
  I: "4c",
  J: "4b",
  K: "1e",
  L: "3",
  N: "4f",
  P: "1a",
  Q: "1d",
  R: "1o",
  S: "1v",
  T: "4a",
  U: "4k",
  V: "1b",
  W: "1gg",
  X: "1q",
  Y: "1g",
  Z: "1h",
  AA: "1t",
  AB: "1f",
  AD: "1i",
  AE: "1j",
  AF: "1dd",
  AG: "1ee",
  AH: "1k",
  AI: "1m",
  AJ: "4g",
  AK: "1bb",
  AL: "1n",
  AM: "1p",
  AO: "1s",
  AV: "1w",
  AW: "1x",
  AY: "1y",
  AZ: "1aa",
  BA: "4h",
  BB: "4j",
};
/* Credits of box 15 (13) that are not general business credits, and the recapture code. */
const NOT_ON_FORM_3800 = ["H", "O", "AP", "AQ", "AR", "AS", "AT", "AU", "AX"];
const RENTAL_REAL_ESTATE_CODES = ["C", "D"];

/* The line of each credit form that holds the taxpayer's own credit, before the K-1 credits. */
interface OwnCreditLine {
  line: string;
  form: string;
  plus: string[];
  less?: string[];
}
const OWN_CREDIT_LINES: ReadonlyArray<OwnCreditLine> = [
  { line: "1a", form: "form-3468", plus: ["1.part2.7_total_add_lines"] },
  { line: "1b", form: "form-7207", plus: ["1.line.8a_total_credit"] },
  { line: "1d", form: "form-3468", plus: ["2.part3.3_add_lines"] },
  { line: "1e", form: "form-8826", plus: ["0.line.6_multiply_5_by_50_percent_dollars"] },
  { line: "1g", form: "form-7210", plus: ["0.line.10_increased_credit_amount"] },
  { line: "1h", form: "form-8820", plus: ["0.line.2c_subtract_2b_from_2a_dollars"] },
  {
    line: "1i",
    form: "form-8874",
    plus: [1, 2, 3, 4, 5, 6].map((row) => `0.line.1_row${row}_credit_col_f`),
  },
  {
    line: "1j",
    form: "form-8881",
    plus: ["0.line.8_total_part_i_credits"],
    less: ["0.line.7_credit_from_partnerships_s_corps"],
  },
  {
    line: "1k",
    form: "form-8882",
    plus: [
      "0.line.2_multiply_1_by_25_percent_dollars",
      "0.line.4_multiply_3_by_10_percent_dollars",
    ],
  },
  { line: "1l", form: "form-8864", plus: ["0.line.9_total_agri_biodiesel_credit"] },
  { line: "1m", form: "form-8896", plus: ["0.line.6_smaller_of_line_5_or_2"] },
  { line: "1n", form: "form-8906", plus: ["0.line.3_cases_times_cost"] },
  { line: "1o", form: "form-3468", plus: ["2.part4.3_add_lines"] },
  {
    line: "1p",
    form: "form-8908",
    plus: [
      "0.line.1b_single_family_credit",
      "0.line.2b_zero_energy_ready_credit",
      "0.line.3b_multifamily_wage_credit",
      "0.line.4b_multifamily_wage_zero_energy_credit",
      "0.line.5b_multifamily_no_wage_credit",
      "1.line.6b_multiply_line_6a_by_1000",
    ],
  },
  { line: "1q", form: "form-7218", plus: ["0.part2.1_amount_from_part3_line25h"] },
  { line: "1s", form: "form-8911", plus: ["0.line.1_business_credit_from_schedule_a"] },
  { line: "1u", form: "form-7213", plus: ["1.part2_sec2.11_increased_credit_amount"] },
  { line: "1v", form: "form-3468", plus: ["3.part5.11_total_clean_electricity_credit"] },
  { line: "1w", form: "form-8932", plus: ["0.line.2_line1_times_20_percent"] },
  {
    line: "1x",
    form: "form-8933",
    plus: ["3.part3.6_subtract_5d_from_4", "3.part3.7f_add_lines_7d_7e"],
  },
  { line: "1y", form: "form-8936", plus: ["0.line.6_business_use_credit_schedule_a"] },
  { line: "1aa", form: "form-8936", plus: ["0.line.19_commercial_vehicle_credit_schedule_a"] },
  { line: "1cc", form: "form-7213", plus: ["0.part1_sec2.7_smaller_of_5b_or_6b"] },
  { line: "1dd", form: "form-8881", plus: ["0.line.9_auto_enrollment_credit"] },
  {
    line: "1ee",
    form: "form-8881",
    plus: ["0.line.15_total_military_spouse_credit"],
    less: ["0.line.14_military_spouse_from_partnerships_s_corps"],
  },
  { line: "1gg", form: "form-7211", plus: ["1.part2.9_elective_payment_phaseout"] },
  { line: "3", form: "form-8844", plus: ["0.line.2_multiply_1_by_20_percent"] },
  { line: "4a", form: "form-3468", plus: ["10.part6.32_total_energy_credit"] },
  { line: "4b", form: "form-5884", plus: ["0.line.2_add_lines"] },
  { line: "4c", form: "form-6478", plus: ["0.line.2_amount_from_line_1"] },
  { line: "4d", form: "form-8586", plus: ["0.line.3_current_year_credit_8609a"] },
  { line: "4f", form: "form-8846", plus: ["0.line.4_multiply_3_by_7_65_percent"] },
  { line: "4g", form: "form-8900", plus: ["0.line.5_smaller_of_line2_or_line4"] },
  { line: "4h", form: "form-8941", plus: ["0.line.12_smaller_of_9_or_11"] },
  { line: "4j", form: "form-8994", plus: ["0.line.1_paid_leave_credit_figured"] },
  { line: "4k", form: "form-3468", plus: ["11.part7.3_add_lines"] },
];

// Reading the engine's return

type Result = Awaited<ReturnType<typeof evaluateScenarioForms>>;
type EvaluatedForm = NonNullable<ReturnType<Result["forms"]["get"]>>;
type Lines = Map<string, Entry>;

function entryOf(result: any): Entry {
  if (result?.ok === true && typeof result.value === "number") return Math.round(result.value);
  return result?.ok !== true && result?.unsupported === true ? "gap" : "blank";
}

const linesOf = (form: EvaluatedForm): Lines =>
  new Map(form.fields.map((field) => [field.fieldId, entryOf(field.result)]));

const textOf = (form: EvaluatedForm, fieldId: string): string | undefined => {
  assertCatalogFieldId(fieldId);
  const result: any = form.fields.find((field) => field.fieldId === fieldId)?.result;
  return result?.ok === true && result.value !== undefined ? String(result.value) : undefined;
};

/* Every copy of a form, evaluated as renderFormCopies does (engine/src/render/renderCopies.ts). */
function copiesOf(result: Result, formId: string): EvaluatedForm[] {
  const first = result.forms.get(formId);
  const { filingInfo, ctx, catalog } = result as any;
  if (first === undefined || filingInfo.mustFile?.[formId]?.value !== true) return [];
  const { copies } = getFormSpec(formId);
  const count = copies?.count(filingInfo) ?? 1;
  const others = [...result.forms];
  const shared = {
    fieldResults: new Map(
      others.flatMap(([id, form]) =>
        id === formId ? [] : form.fields.map((field) => [field.fieldId, field.result] as const),
      ),
    ),
    formMustFiles: new Map(others.map(([id, form]) => [id, form.mustFile] as const)),
    settling: true,
  };
  const later = Array.from({ length: Math.max(0, count - 1) }, (_, index) =>
    evaluateForm(formId, { ...ctx, filingInfo: copies!.select(filingInfo, index + 1) }, catalog, {
      ...shared,
      fieldResults: new Map(shared.fieldResults),
    } as any),
  );
  return [first, ...(later as EvaluatedForm[])];
}

/* A return the sweep cannot build the facts of. The reason is printed. */
class LeftOut extends Error {}

const amountOf = (lines: Lines, fieldId: string): number => {
  assertCatalogFieldId(fieldId);
  const entry = lines.get(fieldId) ?? "blank";
  if (entry === "gap") throw new LeftOut(`the engine reports a gap on ${fieldId}`);
  return entry === "blank" ? 0 : entry;
};

const sumOf = (values: number[]): number => values.reduce((total, value) => total + value, 0);

// Facts

interface Credit {
  line: string;
  originYear: number;
  amount: number;
  sold: number;
  purchased: number;
  recaptured: number;
  payroll: number;
  businessIncome: number;
  after2022: boolean;
  passive: boolean;
  allowedUnder469: number;
}

const credit = (line: string, amount: number, more: Partial<Credit> = {}): Credit => ({
  line,
  amount: Math.round(amount),
  originYear: TAX_YEAR,
  sold: 0,
  purchased: 0,
  recaptured: 0,
  payroll: 0,
  businessIncome: 0,
  after2022: false,
  passive: false,
  allowedUnder469: 0,
  ...more,
});

const factOf = (scenario: Scenario, key: string): any =>
  scenario.facts.find((fact) => fact.key === key)?.value;

const factsUnder = (scenario: Scenario, prefix: string): any[] =>
  scenario.facts.filter((fact) => fact.key.startsWith(prefix)).map((fact) => fact.value as any);

const transferOf = (transfer: any): Partial<Credit> =>
  transfer === undefined
    ? {}
    : transfer.direction === "purchased"
      ? { purchased: Math.round(transfer.amount) }
      : { sold: Math.round(transfer.amount) };

function statedCredits(scenario: Scenario): Credit[] {
  return [
    ...factsUnder(scenario, "general_business_credit.current.").map((value) => {
      if (value.electivePayment) throw new LeftOut("an elective payment (§ 6417) is not covered");
      return credit(value.line, value.amount, {
        ...transferOf(value.transfer),
        passive: value.passive,
        businessIncome: value.attributableTaxableIncome ?? 0,
      });
    }),
    ...factsUnder(scenario, "general_business_credit.carryover.").map((value) =>
      credit(value.line, value.amount, {
        originYear: value.originYear,
        passive: value.passive,
        recaptured: Math.round(value.recapturedOrAdjusted ?? 0),
      }),
    ),
  ];
}

function k1Credits(scenario: Scenario): Credit[] {
  return scenario.facts
    .filter(({ key }) => /^k1\.(partnership|s_corporation)\./.test(key))
    .flatMap(({ key, value }) => {
      const k1 = value as any;
      const holding = factOf(scenario, `k1.holding.${key.split(".").slice(2).join(".")}`) ?? {};
      const creditBox = k1.form === "1065" ? "15" : "13";
      return (k1.boxes ?? [])
        .filter((box: any) => box.box === creditBox && !NOT_ON_FORM_3800.includes(box.code))
        .flatMap((box: any): Credit[] => {
          const rental = RENTAL_REAL_ESTATE_CODES.includes(box.code);
          const passive = rental
            ? holding.realEstateProfessional !== true
            : holding.materiallyParticipated !== true;
          if (box.code === "AC") {
            const saf = factOf(scenario, `k1_biodiesel_credit.${key}`)?.safCredit ?? 0;
            return [
              credit("1l", box.amount - saf, { passive }),
              ...(saf > 0 ? [credit("1ff", saf, { passive })] : []),
            ];
          }
          if (box.code === "M") {
            const answer = factOf(scenario, `general_business_credit.k1_research.${key}`);
            if (answer === undefined) throw new LeftOut(`${key} has no research credit answer`);
            return [
              credit(answer.eligibleSmallBusiness ? "4i" : "1c", box.amount, {
                passive,
                businessIncome: answer.attributableTaxableIncome,
              }),
            ];
          }
          const line = LINE_OF_K1_CODE[box.code];
          if (line === undefined) {
            throw new LeftOut(`code ${box.code} of ${key} needs the entity's statement`);
          }
          return [credit(line, box.amount, { passive })];
        });
    });
}

/* § 38(c)(5)(A): average gross receipts of the three years before of $50,000,000 or less. */
const SMALL_BUSINESS_RECEIPTS = 50_000_000;

function ownResearchCredit(scenario: Scenario, result: Result): Credit[] {
  const fact = factOf(scenario, "research_credit");
  const [form] = copiesOf(result, "form-6765");
  if (fact === undefined || form === undefined) return [];
  const lines = linesOf(form);
  const receipts: number[] =
    fact.section448cGrossReceiptsPriorYears ?? fact.grossReceiptsPriorYears;
  const small = sumOf(receipts) / receipts.length <= SMALL_BUSINESS_RECEIPTS;
  return [
    credit(small ? "4i" : "1c", amountOf(lines, "form-6765.1.line.28_subtract_27_from_13_or_26"), {
      businessIncome: fact.attributableTaxableIncome,
      payroll: amountOf(lines, "form-6765.1.line.36_payroll_tax_credit_amount"),
    }),
  ];
}

/* § 38(c)(4)(B)(iv)(II): "during the 4-year period beginning on the date" of service. */
function renewableElectricityCredits(result: Result): Credit[] {
  return copiesOf(result, "form-8835").map((form) => {
    const placed = textOf(form, "form-8835.0.part1.5_date_placed_in_service") ?? "";
    const year = Number(placed.slice(-4));
    // A period that ends inside 2025 puts one facility's credit on two lines.
    if (!(year > 0) || year === TAX_YEAR - 4) {
      throw new LeftOut(`the 4-year period of a Form 8835 facility (${placed}) ends in 2025`);
    }
    const amount = amountOf(linesOf(form), "form-8835.1.part2.13_elective_payment_adjusted_credit");
    return credit(year > TAX_YEAR - 4 ? "4e" : "1f", amount, { after2022: year > 2022 });
  });
}

/* The part of each own credit sold under § 6418, by the fact that states the sale. */
const SOLD_BY_FACT: Readonly<Record<string, string>> = {
  "advanced_manufacturing_facility.": "1b",
  "clean_hydrogen.facility.": "1g",
  "agri_biodiesel.": "1l",
  "clean_fuel_facility.": "1q",
  "nuclear_facility.": "1u",
  "carbon_oxide.facility.": "1x",
  "clean_electricity.facility.": "1gg",
};
const soldOnLine = (scenario: Scenario, line: string): number =>
  sumOf(
    Object.entries(SOLD_BY_FACT)
      .filter(([, soldLine]) => soldLine === line)
      .flatMap(([prefix]) => factsUnder(scenario, prefix))
      .map((value) => Math.round((value.transfer ?? value.credit?.transfer)?.amount ?? 0)),
  );

function ownCredits(scenario: Scenario, result: Result): Credit[] {
  const fromForms = OWN_CREDIT_LINES.map(({ line, form, plus, less = [] }) => {
    const copies = copiesOf(result, form).map(linesOf);
    const total = (ids: string[]) =>
      sumOf(copies.flatMap((lines) => ids.map((id) => amountOf(lines, `${form}.${id}`))));
    return credit(line, total(plus) - total(less), {
      sold: soldOnLine(scenario, line),
      // A building the taxpayer rents out is passive, unless they are a real estate professional.
      passive: line === "4d",
    });
  });
  return [
    ...fromForms,
    ...ownResearchCredit(scenario, result),
    ...renewableElectricityCredits(result),
  ];
}

const tableField = (lines: Lines, part: string, line: string, column: string): Entry => {
  const row = new RegExp(`^${FORM}\\.\\d\\.${part}\\.${line}_.*_col_${column}$`);
  const found = [...lines].filter(([id]) => row.test(id));
  if (found.length !== 1) throw new Error(`${part} line ${line} column ${column}: ${found.length}`);
  return found[0][1];
};

/* Passive credits of one line and year become one credit, with what Form 8582-CR allows of them. */
function withPassiveAllowed(credits: Credit[], form3800: Lines): Credit[] {
  const nonpassive = credits.filter((each) => !each.passive);
  const groups = new Map<string, Credit[]>();
  for (const each of credits.filter((item) => item.passive)) {
    const key = `${each.line}|${each.originYear}`;
    groups.set(key, [...(groups.get(key) ?? []), each]);
  }
  const passive = [...groups.values()].map((group): Credit => {
    const { line, originYear } = group[0];
    const sameLine = credits.filter(
      (each) => each.line === line && (each.originYear === TAX_YEAR) === (originYear === TAX_YEAR),
    );
    if (sameLine.length !== group.length) {
      throw new LeftOut(`line ${line} mixes passive credits with others, or with other years`);
    }
    const allowed =
      originYear === TAX_YEAR
        ? tableField(form3800, "part3", line, "g")
        : tableField(form3800, "part4", line, "e");
    return {
      ...group[0],
      amount: sumOf(group.map((each) => each.amount)),
      sold: sumOf(group.map((each) => each.sold)),
      purchased: sumOf(group.map((each) => each.purchased)),
      recaptured: sumOf(group.map((each) => each.recaptured)),
      allowedUnder469: typeof allowed === "number" ? allowed : 0,
    };
  });
  return [...nonpassive, ...passive];
}

const kindOf = (line: string) => {
  const kind = KIND_OF_LINE[line];
  if (kind === undefined)
    throw new LeftOut(`line ${line} holds a credit that § 38(b) does not list`);
  return kind();
};

const dafnyCredit = (each: Credit) =>
  gbc.BusinessCredit.create_BusinessCredit(
    kindOf(each.line),
    bn(each.originYear),
    bn(each.amount),
    bn(each.sold),
    bn(each.purchased),
    bn(each.recaptured),
    bn(each.payroll),
    bn(each.businessIncome),
    each.after2022,
    each.passive,
    bn(each.allowedUnder469),
  );

/* The order of use, by the module's own § 38(d) places. */
function inOrderOfUse(credits: Credit[]): Credit[] {
  const place = (each: Credit) =>
    [gbc.__default.Clause__38d1__Place, gbc.__default.Clause__38d2__PlaceInSection46].map((rule) =>
      rule(kindOf(each.line)).toNumber(),
    );
  const keyed = credits.map((each) => ({ each, key: [each.originYear, ...place(each)] }));
  return keyed
    .sort((left, right) => {
      const at = [0, 1, 2].find((place) => left.key[place] !== right.key[place]);
      return at === undefined ? 0 : left.key[at] - right.key[at];
    })
    .map(({ each }) => each);
}

interface TaxFacts {
  status: string;
  spouseHasCredit: boolean;
  regularTax: number;
  amt: number;
  minimumTax: Entry;
  amtForeignTaxCredit: number;
  foreignTaxCredit: number;
  otherCredits: number;
  taxableIncome: number;
}

interface CheckFacts extends TaxFacts {
  credits: Credit[];
}

const STATUS: Readonly<Record<string, string>> = {
  single: "create_Single",
  married_filing_jointly: "create_MFJ",
  married_filing_separately: "create_MFS",
  head_of_household: "create_HOH",
  qualifying_surviving_spouse: "create_QSS",
};

const dafnyFacts = (facts: CheckFacts) =>
  gbc.Facts.create_Facts(
    bundle.TaxCore.FilingStatus[STATUS[facts.status]](),
    facts.spouseHasCredit,
    bn(facts.regularTax),
    bn(facts.amt),
    dafnyEntry(facts.minimumTax),
    bn(facts.amtForeignTaxCredit),
    bn(facts.foreignTaxCredit),
    bn(facts.otherCredits),
    bn(facts.taxableIncome),
    bundle._dafny.Seq.of(...facts.credits.map(dafnyCredit)),
  );

/* Schedule 3 lines 2 to 7, less the general business credit (6a), the prior year minimum tax credit (6b) and Form 8912 (6k). */
const OTHER_CREDIT_LINES = [
  "2",
  "3",
  "4",
  "5a",
  "5b",
  "6c",
  "6d",
  "6e",
  "6f",
  "6g",
  "6h",
  "6i",
  "6j",
  "6l",
  "6m",
  "6z_amount",
].map((line) => `schedule-3.0.line.${line}`);

function taxFactsOf(scenario: Scenario, result: Result): TaxFacts {
  const info = (result as any).filingInfo;
  const files = (formId: string) => info.mustFile?.[formId]?.value === true;
  const linesFor = (formId: string): Lines => {
    const form = result.forms.get(formId);
    return form === undefined ? new Map() : linesOf(form);
  };
  // Form 3800 line 7 leaves these taxes out. § 26(b) belongs to no module, so they are not checked.
  const leftOutOfLine7 = ["form-8621", "form-965-a"].filter(files);
  if (leftOutOfLine7.length > 0 || factOf(scenario, "federal_return.education_credit_recapture")) {
    throw new LeftOut("line 16 holds a tax that Form 3800 line 7 leaves out (§ 26(b))");
  }
  const f1040 = linesFor("form-1040");
  const schedule2 = linesFor("schedule-2");
  const schedule3 = linesFor("schedule-3");
  const f6251 = files("form-6251") ? linesFor("form-6251") : undefined;
  const foreignTaxCredit = amountOf(schedule3, "schedule-3.0.line.1");
  if (f6251 && foreignTaxCredit > 0 && f6251.get(FORM_6251_LINE_8) === "blank") {
    throw new LeftOut(
      "Form 6251 line 8 is blank, so the AMT foreign tax credit is not on the return",
    );
  }
  return {
    status: info.filingStatus,
    spouseHasCredit: true,
    regularTax:
      amountOf(f1040, "form-1040.line.16") +
      amountOf(schedule2, "schedule-2.0.line.1z_total_lines_1a_through_1y"),
    amt: f6251 ? amountOf(f6251, "form-6251.0.line.11_amt") : 0,
    minimumTax: f6251 ? (f6251.get("form-6251.0.line.7_tax_on_line_6") ?? "blank") : "gap",
    amtForeignTaxCredit: f6251 ? amountOf(f6251, FORM_6251_LINE_8) : 0,
    foreignTaxCredit,
    otherCredits:
      amountOf(f1040, "form-1040.line.19") +
      sumOf(OTHER_CREDIT_LINES.map((id) => amountOf(schedule3, id))),
    taxableIncome: amountOf(f1040, "form-1040.line.15"),
  };
}

// The snapshot

interface Use {
  line: string;
  year: number;
  used: number;
  left: Entry;
}

interface Snapshot {
  lines: Record<string, Entry>;
  schedule3Line6a: Entry;
  columnG: Entry[];
  columnI: Entry[];
  uses: Use[];
  form6765Line35: Entry;
}

const PART_I_AND_II_LINES = [
  ...["1", "2", "3", "4", "5", "6", "7", "8", "9", "10a", "10b", "10c"],
  ...[
    "11",
    "12",
    "13",
    "14",
    "15",
    "16",
    "17",
    "18",
    "19",
    "20",
    "21",
    "22",
    "23",
    "24",
    "25",
    "26",
  ],
  ...["27", "28", "29", "30", "32", "33", "34", "35", "36", "37", "38"],
];

function printedLine(lines: Lines, line: string): Entry {
  const id = new RegExp(`^${FORM}\\.[01]\\.line\\.${line}_`);
  const found = [...lines].filter(([key]) => id.test(key) && !key.endsWith("_changed_or_revised"));
  if (found.length !== 1) throw new Error(`Form 3800 line ${line}: ${found.length} fields`);
  return found[0][1];
}

const addUse = (uses: Use[], next: Use): Use[] => {
  const same = uses.find((use) => use.line === next.line && use.year === next.year);
  if (same === undefined) return [...uses, next];
  const merged: Use = {
    ...same,
    used: same.used + next.used,
    left:
      typeof same.left === "number" && typeof next.left === "number"
        ? same.left + next.left
        : "blank",
  };
  return uses.map((use) => (use === same ? merged : use));
};

const numberIn = (entry: Entry, where: string): number => {
  if (entry === "gap") throw new LeftOut(`the engine reports a gap on ${where}`);
  if (entry === "blank") throw new Error(`${where} is blank`);
  return entry;
};

/* Rows of the breakdown parts, on every copy of the form. */
function breakdownRows(copies: EvaluatedForm[], page: string, count: number, columns: string[]) {
  return copies.flatMap((form) => {
    const lines = linesOf(form);
    return Array.from({ length: count }, (_, index) => `${FORM}.${page}.${index + 1}_breakdown_col`)
      .map((row) => ({
        line: textOf(form, `${row}_a`),
        year: page.endsWith("part6") ? Number(textOf(form, `${row}_b`)) : TAX_YEAR,
        cells: columns.map((column) => lines.get(`${row}_${column}`) ?? "blank"),
      }))
      .filter((row): row is typeof row & { line: string } => row.line !== undefined);
  });
}

/* What the return says each credit used and left (Parts III to VI). */
function usesOf(copies: EvaluatedForm[]): Use[] {
  const [first] = copies;
  const lines = linesOf(first);
  const partV = breakdownRows(copies, "7.part5", 15, ["i1", "k"]);
  const partVI = breakdownRows(copies, "8.part6", 35, ["g", "i"]);
  const rowsOf = (part: string, column: string) =>
    [...lines].flatMap(([id, entry]) => {
      const match = id.match(new RegExp(`\\.${part}\\.([0-9a-z]+)_(.*)_col_${column}$`));
      return match === null || match[2].startsWith("add_lines") || entry === "blank"
        ? []
        : [{ line: match[1], entry, id }];
    });
  const single = rowsOf("part4", "g")
    .filter(({ line }) => !partVI.some((row) => row.line === line))
    .map(({ line, entry, id }): Use => ({
      line,
      year: Number(textOf(first, id.replace(/_g$/, "_b"))),
      used: numberIn(entry, id),
      left: lines.get(id.replace(/_g$/, "_i")) ?? "blank",
    }));
  const elected = rowsOf("part3", "i")
    .filter(({ line }) => !partV.some((row) => row.line === line))
    .map(({ line, entry, id }): Use => ({
      line,
      year: TAX_YEAR,
      used: numberIn(entry, id),
      left: "blank",
    }));
  const broken = [...partV, ...partVI].map(({ line, year, cells }): Use => ({
    line,
    year,
    used: numberIn(cells[0], `the breakdown of line ${line}`),
    left: cells[1],
  }));
  return [...single, ...elected, ...broken].reduce(addUse, [] as Use[]);
}

function snapshotOf(result: Result): Snapshot {
  const copies = copiesOf(result, FORM);
  const lines = linesOf(copies[0]);
  const total = (line: string, column: string) => tableField(lines, "part4", line, column);
  const column = (name: string) => ["6", "3", "5", "7"].map((line) => total(line, name));
  const schedule3 = result.forms.get("schedule-3");
  const [form6765] = copiesOf(result, "form-6765");
  return {
    lines: Object.fromEntries(PART_I_AND_II_LINES.map((line) => [line, printedLine(lines, line)])),
    schedule3Line6a: schedule3
      ? (linesOf(schedule3).get("schedule-3.0.line.6a") ?? "blank")
      : "blank",
    columnG: column("g"),
    columnI: column("i"),
    uses: usesOf(copies),
    form6765Line35: form6765 ? (linesOf(form6765).get(FORM_6765_LINE_35) ?? "blank") : "blank",
  };
}

const dafnySnapshot = (snapshot: Snapshot) =>
  gbc.ReturnSnapshot.create_ReturnSnapshot(
    ...PART_I_AND_II_LINES.map((line) => dafnyEntry(snapshot.lines[line])),
    dafnyEntry(snapshot.schedule3Line6a),
    gbc.PartIVColumn.create_PartIVColumn(...snapshot.columnG.map(dafnyEntry)),
    gbc.PartIVColumn.create_PartIVColumn(...snapshot.columnI.map(dafnyEntry)),
    bundle._dafny.Seq.of(
      ...snapshot.uses.map((use) =>
        gbc.CreditUse.create_CreditUse(
          kindOf(use.line),
          bn(use.year),
          bn(use.used),
          dafnyEntry(use.left),
        ),
      ),
    ),
    dafnyEntry(snapshot.form6765Line35),
  );

interface Violation {
  clause: string;
  text: string;
}

function check(facts: CheckFacts, snapshot: Snapshot): Violation[] {
  const found = gbc.__default.Check__IRC__038(dafnyFacts(facts), dafnySnapshot(snapshot));
  return Array.from({ length: found.length }, (_, index) => {
    const violation = found[index];
    const clause = violation.dtor_clause.toVerbatimString(false);
    const reason = violation.dtor_reason.toVerbatimString(false);
    return {
      clause,
      text: `${clause}: ${reason}, expected ${violation.dtor_expected}, return has ${violation.dtor_actual}`,
    };
  });
}

// The sweep

function factsOf(scenario: Scenario, result: Result): CheckFacts {
  const copies = copiesOf(result, FORM);
  const stated = [
    ...statedCredits(scenario),
    ...k1Credits(scenario),
    ...ownCredits(scenario, result),
  ].filter((each) => each.amount > 0 || each.purchased > 0);
  const credits = inOrderOfUse(withPassiveAllowed(stated, linesOf(copies[0])));
  const allowed = sumOf(credits.map((each) => each.allowedUnder469));
  const f8582cr = result.forms.get("form-8582-cr");
  const line37 = f8582cr
    ? amountOf(linesOf(f8582cr), "form-8582-cr.1.line.37_passive_activity_credit_allowed")
    : 0;
  if (allowed !== line37) {
    throw new Error(
      `passive credits allowed: Form 3800 has ${allowed}, Form 8582-CR has ${line37}`,
    );
  }
  return { ...taxFactsOf(scenario, result), credits };
}

interface Checked {
  name: string;
  facts: CheckFacts;
  snapshot: Snapshot;
}

type Outcome = { filed: false } | { filed: true; leftOut: string } | ({ filed: true } & Checked);

async function evaluate(scenario: Scenario): Promise<Outcome> {
  const result = await evaluateScenarioForms(scenario);
  if ((result as any).filingInfo.mustFile?.[FORM]?.value !== true) return { filed: false };
  if (!result.forms.has(FORM))
    return { filed: true, leftOut: "the scenario does not list the form" };
  try {
    const facts = factsOf(scenario, result);
    return { filed: true, name: scenario.name, facts, snapshot: snapshotOf(result) };
  } catch (error) {
    if (error instanceof LeftOut) return { filed: true, leftOut: error.message };
    throw error;
  }
}

/* Every reached rule, so that the output says which ones no scenario reaches. */
const REACHED: ReadonlyArray<[string, (checked: Checked) => boolean]> = [
  ["a general credit", ({ snapshot }) => Number(snapshot.lines["17"]) > 0],
  ["Section B, the empowerment zone credit", ({ snapshot }) => snapshot.lines["18"] !== "blank"],
  ["a specified credit", ({ snapshot }) => Number(snapshot.lines["37"]) > 0],
  ["a carryforward", ({ facts }) => facts.credits.some((each) => each.originYear < TAX_YEAR)],
  [
    "a carryforward that is not fully used",
    ({ snapshot }) => snapshot.columnI.some((entry) => Number(entry) > 0),
  ],
  ["a carryback", ({ facts }) => facts.credits.some((each) => each.originYear > TAX_YEAR)],
  ["a recaptured carryover", ({ facts }) => facts.credits.some((each) => each.recaptured > 0)],
  ["a passive credit", ({ facts }) => facts.credits.some((each) => each.passive)],
  ["a credit sold under § 6418", ({ facts }) => facts.credits.some((each) => each.sold > 0)],
  ["a credit bought under § 6418", ({ facts }) => facts.credits.some((each) => each.purchased > 0)],
  ["a payroll tax credit portion", ({ facts }) => facts.credits.some((each) => each.payroll > 0)],
  ["alternative minimum tax", ({ facts }) => facts.amt > 0],
  ["a foreign tax credit", ({ facts }) => facts.foreignTaxCredit > 0],
  ["another subpart A or B credit", ({ facts }) => facts.otherCredits > 0],
  ["no net income tax (lines 12 to 15 skipped)", ({ snapshot }) => snapshot.lines["11"] === 0],
  ["a separate return", ({ facts }) => facts.status === "married_filing_separately"],
];

// Negative tests

/* The clause that must report a wrong line. */
const CLAUSE_OF_LINE = (line: string) => new RegExp(`/line ${line}$`);

function negativeTests(tracker: SweepTracker, checked: Checked[]) {
  const find = (name: string) => {
    const found = checked.find((each) => each.name === name);
    if (found === undefined) throw new Error(`negative tests need the scenario ${name}`);
    return found;
  };
  const expectClause = (what: string, facts: CheckFacts, snapshot: Snapshot, clause: RegExp) => {
    const clauses = check(facts, snapshot).map((violation) => violation.clause);
    tracker.recordNeg(
      clauses.some((each) => clause.test(each)),
      `${what}: wanted ${clause}, got ${clauses.join("; ") || "no violation"}`,
    );
  };
  const wrong = (entry: Entry, by: number): Entry => (typeof entry === "number" ? entry + by : by);

  // renald fills Sections A, B and C and has a carryforward in each class.
  const { name, facts, snapshot } = find("renald");
  for (const line of PART_I_AND_II_LINES) {
    for (const by of [1000, 1]) {
      const lines = { ...snapshot.lines, [line]: wrong(snapshot.lines[line], by) };
      expectClause(
        `${name} line ${line} +${by}`,
        facts,
        { ...snapshot, lines },
        CLAUSE_OF_LINE(line),
      );
    }
  }
  const schedule3Line6a = wrong(snapshot.schedule3Line6a, 1000);
  expectClause(`${name} 6a`, facts, { ...snapshot, schedule3Line6a }, /schedule 3 line 6a$/);
  ["6", "3", "5", "7"].forEach((line, index) => {
    const change = (column: Entry[]) =>
      column.map((entry, at) => (at === index ? wrong(entry, 1000) : entry));
    const used = { ...snapshot, columnG: change(snapshot.columnG) };
    const left = { ...snapshot, columnI: change(snapshot.columnI) };
    expectClause(`${name} part IV line ${line}(g)`, facts, used, new RegExp(`line ${line}\\(g\\)`));
    expectClause(`${name} part IV line ${line}(i)`, facts, left, new RegExp(`line ${line}\\(i\\)`));
  });
  snapshot.uses.forEach((use, index) => {
    const change = (next: Partial<Use>) => ({
      ...snapshot,
      uses: snapshot.uses.map((each, at) => (at === index ? { ...each, ...next } : each)),
    });
    const what = `${name} line ${use.line} of ${use.year}`;
    expectClause(`${what} used`, facts, change({ used: use.used + 1000 }), /^38\(d\)\/used$/);
    expectClause(`${what} left`, facts, change({ left: wrong(use.left, 1000) }), /^39\(a\)\/left$/);
  });
  expectClause(`${name} with no rows`, facts, { ...snapshot, uses: [] }, /^39\(a\)\/rows$/);

  // One wrong input fact at a time.
  const minimumTax = wrong(facts.minimumTax, 1000);
  expectClause(`${name} minimum tax`, { ...facts, minimumTax }, snapshot, CLAUSE_OF_LINE("14"));
  const regularTax = facts.regularTax + 1000;
  expectClause(`${name} regular tax`, { ...facts, regularTax }, snapshot, CLAUSE_OF_LINE("11"));
  const reversed = { ...facts, credits: [...facts.credits].reverse() };
  expectClause(`${name} order of the credits`, reversed, snapshot, /^facts$/);
  const expired = facts.credits.map((each) =>
    each.originYear < TAX_YEAR ? { ...each, originYear: 1999 } : each,
  );
  expectClause(
    `${name} expired carryforwards`,
    { ...facts, credits: expired },
    snapshot,
    /line 4$/,
  );

  // Lines the form says to skip, on a return with no empowerment zone credit.
  const skipping = find("elam");
  for (const line of ["18", "19", "20", "21", "25"]) {
    const lines = { ...skipping.snapshot.lines, [line]: 0 };
    const filled = { ...skipping.snapshot, lines };
    expectClause(`elam fills line ${line}`, skipping.facts, filled, CLAUSE_OF_LINE(line));
  }

  // The unused credit of the year, with a payroll tax credit election.
  const payroll = find("dena");
  const form6765Line35 = wrong(payroll.snapshot.form6765Line35, 1000);
  const changed = { ...payroll.snapshot, form6765Line35 };
  expectClause("dena Form 6765 line 35", payroll.facts, changed, /form 6765 line 35$/);
}

/*
 * A made-up return with the defect that this module had: regular tax and minimum tax $100,000, a general
 * carryforward of $10,000 and a specified credit of the year of $5,000. The general limit is 0, so the
 * carryforward stays, and the specified credit is used. One pool for all classes gives $5,000.
 */
function separateClassesExample(tracker: SweepTracker) {
  const facts: CheckFacts = {
    status: "single",
    spouseHasCredit: false,
    regularTax: 100_000,
    amt: 0,
    minimumTax: 100_000,
    amtForeignTaxCredit: 0,
    foreignTaxCredit: 0,
    otherCredits: 0,
    taxableIncome: 400_000,
    credits: [credit("1h", 10_000, { originYear: 2024 }), credit("4b", 5_000)],
  };
  const amounts: Record<string, Entry> = {
    ...{ 4: 10_000, 6: 10_000, 7: 100_000, 9: 100_000, 11: 100_000, 12: 100_000, 13: 18_750 },
    ...{ 14: 100_000, 15: 100_000, 16: 0, 17: 0, 26: 0, 27: 81_250, 28: 0, 29: 81_250 },
    ...{ 30: 5_000, 36: 5_000, 37: 5_000, 38: 5_000 },
  };
  const withCarryforward = (left: number): Snapshot => ({
    lines: Object.fromEntries(PART_I_AND_II_LINES.map((line) => [line, amounts[line] ?? "blank"])),
    schedule3Line6a: 5_000,
    columnG: [10_000 - left, 0, 0, 10_000 - left],
    columnI: [left, 0, 0, left],
    uses: [{ line: "1h", year: 2024, used: 10_000 - left, left }],
    form6765Line35: "blank",
  });
  const right = check(facts, withCarryforward(10_000));
  if (right.length === 0) tracker.recordPass();
  else tracker.recordFail(`separate classes: ${right.map((each) => each.text).join("; ")}`);
  tracker.recordNeg(
    check(facts, withCarryforward(5_000)).some((each) => each.clause === "39(a)/left"),
    "one pool for all classes",
  );
}

async function main() {
  const scenarios = (await loadScenarios()).filter((scenario) => scenario.taxYear === TAX_YEAR);
  const active = scenarios.filter((scenario) => !scenario.skip);
  for (const { name } of scenarios.filter((scenario) => scenario.skip)) {
    console.log(`Left out: ${name}: the scenario is marked skip`);
  }
  const tracker = new SweepTracker();
  const checked: Checked[] = [];
  let notFiled = 0;
  let leftOut = 0;
  for (const scenario of active) {
    const outcome = await evaluate(scenario);
    if (!outcome.filed) {
      notFiled += 1;
    } else if ("leftOut" in outcome) {
      leftOut += 1;
      console.log(`Left out: ${scenario.name}: ${outcome.leftOut}`);
    } else {
      checked.push(outcome);
      const violations = check(outcome.facts, outcome.snapshot);
      if (violations.length === 0) tracker.recordPass();
      else tracker.recordFail(`${outcome.name}: ${violations.map((each) => each.text).join("; ")}`);
    }
  }
  console.log(
    `${active.length} scenarios: ${checked.length} returns with Form 3800 checked, ` +
      `${leftOut} left out, ${notFiled} without Form 3800.`,
  );
  for (const [rule, test] of REACHED) {
    const names = checked.filter(test).map((each) => each.name);
    console.log(`  ${rule}: ${names.length === 0 ? "NO SCENARIO" : names.length}`);
  }
  separateClassesExample(tracker);
  negativeTests(tracker, checked);
  tracker.finish("IRC 038");
}

await main();
