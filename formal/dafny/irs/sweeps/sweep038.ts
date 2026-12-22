/*
 * Checks Form 3800 of every TY 2025 scenario against IRC_038_GeneralBusinessCredit.dfy.
 *
 * Facts that come from scenario.facts:
 *   filingStatus; in each credit: kind, originYear, sold, purchased, recapturedOrAdjusted,
 *   payrollTaxElected, businessTaxableIncome, facilityPlacedAfter2022 and passive. amount too, for a stated
 *   credit, a carryover and a Schedule K-1 credit.
 *
 * Facts that come from a line of the engine, because the amount belongs to another section:
 *   alternativeMinimumTax          Form 6251 line 11. sweep055 checks it
 *   minimumTaxBeforeForeignCredit  Form 6251 line 7. sweep055 checks it
 *
 * Nothing in this folder checks these amounts. They can be wrong here and in the engine alike:
 *   foreignTaxCredit               Schedule 3 line 1 (§ 901 and Form 1116)
 *   regularTaxLiability            Form 1040 line 16 + Schedule 2 line 1z (§ 26(b))
 *   amtForeignTaxCredit            Form 6251 line 8 (§ 59(a))
 *   otherSubpartAandBCredits       Form 1040 line 19 and Schedule 3 lines 2 to 7, less 6a, 6b and 6k. Only
 *                                  line 19 (sweep024) and Schedule 3 line 3 (sweep025a) are checked
 *   taxableIncome                  Form 1040 line 15 (§ 63)
 *   credits[].amount               a credit of the taxpayer's own business: the line of its credit form before the
 *                                  Schedule K-1 credits (§§ 40 to 51)
 *   credits[].allowedUnder469      each passive credit allowed. Only Form 3800 prints it, in Part III column (g)
 *                                  and Part IV column (e). So those columns, and lines 3, 24 and 33, are not
 *                                  checked for one passive credit: they add up, and their sum is Form 8582-CR
 *                                  line 37, which nothing here checks
 *
 * credits[].payrollTaxPortion is Form 6765 line 36. The module figures it from the election and compares.
 *
 * Constants: spouseHasBusinessCredit is true. No fact states it, and it matters on a separate return only,
 * where the engine reports a gap. A credit of the taxpayer's own business is not passive, but for two: a
 * low-income housing building is, and a research credit is when its Schedule C fact says that the taxpayer did
 * not materially participate. The engine must agree, or lines 1 and 2 (30 and 32) differ.
 *
 * The snapshot comes from the engine's Form 3800, Schedule 3 line 6a and Form 6765 line 35.
 *
 * Form 3800 lines that nothing here checks:
 *   - the header and its boxes, and the boxes "changed or revised" on lines 4 and 34
 *   - Part III columns (a), (b) and (c), and Part IV columns (a) and (c): counts, numbers and EINs
 *   - Part III columns (h) and (j), and Part V (h)(1), (i)(2) and (j): the elective payment, a gap in the engine
 *   - each row of Part V alone. The rows of one credit are checked by their sum
 *   - what one credit with one source left unused: no line prints it
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import registryMod from "../../../../engine/src/registry.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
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
const KIND_OF_LINE: Readonly<Record<string, (originYear: number) => any>> = {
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
  // Section 38(b) lists these credits. Their years are before § 38(c)(4)(B) counts them.
  "2j": () => gbc.CreditKind.create_WorkOpportunity51(),
  "2k": () => gbc.CreditKind.create_Biofuel40(),
  "2l": () => gbc.CreditKind.create_EmployerSocialSecurity45B(),
  "2m": () => gbc.CreditKind.create_RailroadTrack45G(),
  "2x": () => gbc.CreditKind.create_AlternativeMotorVehicle30B(),
  "3": () => gbc.CreditKind.create_EmpowermentZone1396(),
  // § 38(c)(4)(B)(x): years beginning after October 3, 2008 (Pub. L. 110-343 § 103(f)(2)).
  "4a": (originYear) => gbc.CreditKind.create_Energy48(originYear > 2008),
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
  sources: number;
  amount: number;
  sold: number;
  purchased: number;
  recaptured: number;
  elected: number;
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
  sources: 1,
  sold: 0,
  purchased: 0,
  recaptured: 0,
  elected: 0,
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
  const passive = factOf(scenario, fact.businessKey)?.materiallyParticipated === false;
  if (passive && fact.payrollTaxElection !== undefined) {
    throw new LeftOut("a payroll tax credit election on a passive research credit is not covered");
  }
  const receipts: number[] =
    fact.section448cGrossReceiptsPriorYears ?? fact.grossReceiptsPriorYears;
  const small = sumOf(receipts) / receipts.length <= SMALL_BUSINESS_RECEIPTS;
  return [
    credit(small ? "4i" : "1c", amountOf(lines, "form-6765.1.line.28_subtract_27_from_13_or_26"), {
      businessIncome: fact.attributableTaxableIncome,
      passive,
      elected: Math.round(fact.payrollTaxElection?.amount ?? 0),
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

/* Lines whose credit form prints one amount for each investment. */
const COUNT_ROWS = ["1i"];
/* Form 8586 line 1: the number of buildings (Forms 8609-A). */
const SOURCES_OF_LINE: Readonly<Record<string, (copies: Lines[]) => number>> = {
  "4d": (copies) =>
    sumOf(copies.map((lines) => amountOf(lines, "form-8586.0.line.1_forms_8609a_attached"))),
};

function ownCredits(scenario: Scenario, result: Result): Credit[] {
  const fromForms = OWN_CREDIT_LINES.map(({ line, form, plus, less = [] }) => {
    const copies = copiesOf(result, form).map(linesOf);
    const total = (ids: string[]) =>
      sumOf(copies.flatMap((lines) => ids.map((id) => amountOf(lines, `${form}.${id}`))));
    const filled = copies.map((lines) => plus.filter((id) => amountOf(lines, `${form}.${id}`)));
    const rows = COUNT_ROWS.includes(line);
    const counted = sumOf(filled.map((ids) => (rows ? ids.length : Math.min(ids.length, 1))));
    return credit(line, total(plus) - total(less), {
      sources: SOURCES_OF_LINE[line]?.(copies) ?? counted,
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
      sources: sumOf(group.map((each) => each.sources)),
      amount: sumOf(group.map((each) => each.amount)),
      sold: sumOf(group.map((each) => each.sold)),
      purchased: sumOf(group.map((each) => each.purchased)),
      recaptured: sumOf(group.map((each) => each.recaptured)),
      allowedUnder469: typeof allowed === "number" ? allowed : 0,
    };
  });
  return [...nonpassive, ...passive];
}

const kindOf = (line: string, originYear: number) => {
  const kind = KIND_OF_LINE[line];
  if (kind === undefined) {
    throw new LeftOut(`line ${line}: the module has no kind for this credit (see KIND_OF_LINE)`);
  }
  return kind(originYear);
};

const dafnyCredit = (each: Credit) =>
  gbc.BusinessCredit.create_BusinessCredit(
    kindOf(each.line, each.originYear),
    bn(each.originYear),
    bn(each.sources),
    bn(each.amount),
    bn(each.sold),
    bn(each.purchased),
    bn(each.recaptured),
    bn(each.elected),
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
      rule(kindOf(each.line, each.originYear)).toNumber(),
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

/* The columns of the module's `Columns` type. */
const COLUMNS = [
  "beforePassiveLimit",
  "afterPassiveLimit",
  "notPassive",
  "transferred",
  "combined",
  "recaptured",
  "used",
  "left",
] as const;
type Column = (typeof COLUMNS)[number];
type Cells = Partial<Record<Column, Entry>>;

/* The column letters of each part of Form 3800, and the clause that checks each one. */
const PART_III: Cells3800 = {
  beforePassiveLimit: "d",
  notPassive: "e",
  transferred: "f",
  combined: "g",
  used: "i",
};
const PART_IV: Cells3800 = {
  beforePassiveLimit: "d",
  afterPassiveLimit: "e",
  notPassive: "f",
  recaptured: "h",
  used: "g",
  left: "i",
};
type Cells3800 = Partial<Record<Column, string>>;
const CLAUSES: Readonly<Record<"now" | "carried", Partial<Record<Column, RegExp>>>> = {
  now: {
    beforePassiveLimit: /\/III\(d\)$/,
    notPassive: /\/III\(e\)$/,
    transferred: /\/III\(f\)$/,
    combined: /\/III\(g\)$/,
    used: /\/III\(i\)$/,
    left: /\/V\(k\)$/,
  },
  carried: {
    beforePassiveLimit: /\/IV\(d\)$/,
    afterPassiveLimit: /\/IV\(e\)$/,
    notPassive: /\/IV\(f\)$/,
    recaptured: /\/IV\(h\)$/,
    used: /\/IV\(g\)$/,
    left: /\/IV\(i\)$/,
  },
};

type Tier = "General" | "EmpowermentZone" | "Specified";
/* The class that the form gives a line: lines 1 and 2, line 3, and lines 4a to 4z. */
const tierOf = (line: string): Tier =>
  line === "3" ? "EmpowermentZone" : line.startsWith("4") ? "Specified" : "General";

type Selection =
  | { of: "line"; now: boolean; line: string; year: number }
  | { of: "year"; line: string; year: number }
  | { of: "class"; now: boolean; tier: Tier }
  | { of: "all"; now: boolean };

interface Row {
  selection: Selection;
  cells: Cells;
}

interface Snapshot {
  lines: Record<string, Entry>;
  schedule3Line6a: Entry;
  rows: Row[];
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

const isNow = (selection: Selection): boolean =>
  selection.of === "year" ? selection.year === TAX_YEAR : selection.now;

const nameOf = (selection: Selection): string => {
  const part = isNow(selection) ? "this year" : "carryovers";
  if (selection.of === "all") return `all, ${part}`;
  if (selection.of === "class") return `${selection.tier}, ${part}`;
  return `line ${selection.line}, ${selection.of === "year" ? selection.year : part}`;
};

function printedLine(lines: Lines, line: string): Entry {
  const id = new RegExp(`^${FORM}\\.[01]\\.line\\.${line}_`);
  const found = [...lines].filter(([key]) => id.test(key) && !key.endsWith("_changed_or_revised"));
  if (found.length !== 1) throw new Error(`Form 3800 line ${line}: ${found.length} fields`);
  return found[0][1];
}

/* A gap in a table is a gap of the engine: the return is left out, and the reason is printed. */
const notGap = (entry: Entry, where: string): Entry => {
  if (entry === "gap") throw new LeftOut(`the engine reports a gap on ${where}`);
  return entry;
};

const plus = (first: Entry, second: Entry): Entry =>
  typeof first === "number" && typeof second === "number"
    ? first + second
    : typeof first === "number"
      ? first
      : second;

const isEmpty = (cells: Cells) => Object.values(cells).every((entry) => entry === "blank");

/* One row or total of Part III or Part IV. */
function tableRow(lines: Lines, part: string, letters: Cells3800, line: string): Cells {
  return Object.fromEntries(
    Object.entries(letters).map(([column, letter]) => {
      const id = new RegExp(`^${FORM}\\.\\d\\.${part}\\.${line}_.*_col_${letter}$`);
      const found = [...lines].filter(([key]) => id.test(key));
      // Shaded cells have no field: column (f) of a credit that cannot be transferred.
      if (found.length > 1) throw new Error(`${part} line ${line} (${letter}): ${found.length}`);
      return [column, found.length === 0 ? "blank" : notGap(found[0][1], found[0][0])];
    }),
  );
}

/* The rows of Part V or Part VI, on every copy of the form, added by line and year. */
function breakdownRows(copies: EvaluatedForm[]): Row[] {
  const read = (page: string, count: number, cellsOf: (cell: (column: string) => Entry) => Cells) =>
    copies.flatMap((form) => {
      const lines = linesOf(form);
      return Array.from({ length: count }, (_, index) => {
        const row = `${FORM}.${page}.${index + 1}_breakdown_col`;
        const line = textOf(form, `${row}_a`);
        if (line === undefined) return undefined;
        const year = page.endsWith("part6") ? Number(textOf(form, `${row}_b`)) : TAX_YEAR;
        const cell = (column: string) =>
          notGap(lines.get(`${row}_${column}`) ?? "blank", `${row}_${column}`);
        return { line, year, cells: cellsOf(cell) };
      }).filter((row) => row !== undefined);
    });
  const less = (bought: Entry, sold: Entry): Entry =>
    bought === "blank" && sold === "blank" ? "blank" : Number(bought || 0) - Number(sold || 0);
  const amount = (entry: Entry): Entry => (entry === "blank" ? 0 : entry);
  const partV = read("7.part5", 15, (cell) => ({
    beforePassiveLimit: cell("d1"),
    notPassive: cell("e"),
    transferred: less(
      plus(amount(cell("d3")), amount(cell("f2"))),
      plus(amount(cell("d2")), amount(cell("f1"))),
    ),
    combined: cell("g"),
    used: cell("i1"),
    left: cell("k"),
  }));
  const partVI = read("8.part6", 35, (cell) =>
    Object.fromEntries(Object.entries(PART_IV).map(([column, letter]) => [column, cell(letter)])),
  );
  const added = new Map<string, Row>();
  for (const { line, year, cells } of [...partV, ...partVI]) {
    const key = `${line}|${year}`;
    const before = added.get(key)?.cells ?? {};
    const sum = Object.entries(cells).map(([column, entry]) => [
      column,
      plus(before[column as Column] ?? "blank", entry),
    ]);
    added.set(key, { selection: { of: "year", line, year }, cells: Object.fromEntries(sum) });
  }
  return [...added.values()];
}

function rowsOf(copies: EvaluatedForm[]): Row[] {
  const [first] = copies;
  const lines = linesOf(first);
  const linesOfPart = (part: string) => {
    const names = [...lines.keys()].flatMap((id) => {
      const match = id.match(new RegExp(`\\.${part}\\.([0-9a-z]+)_(.*)_col_`));
      return match === null || match[2].startsWith("add_lines") ? [] : [match[1]];
    });
    return [...new Set(names)];
  };
  const yearOf = (line: string) => {
    const [, entry] = first.fields
      .filter(({ fieldId }) => new RegExp(`\\.part4\\.${line}_.*_col_b$`).test(fieldId))
      .map(({ fieldId }) => ["", textOf(first, fieldId)])[0];
    return Number(entry);
  };
  const table = (part: "part3" | "part4") => {
    const now = part === "part3";
    const letters = now ? PART_III : PART_IV;
    const printed = linesOfPart(part)
      .map((line) => ({ line, cells: tableRow(lines, part, letters, line) }))
      .filter(({ cells }) => !isEmpty(cells))
      .map(({ line, cells }): Row => ({
        selection: { of: "line", now, line, year: now ? TAX_YEAR : yearOf(line) },
        cells,
      }));
    const totals: [string, Selection][] = now
      ? [
          ["2", { of: "class", now, tier: "General" }],
          ["5", { of: "class", now, tier: "Specified" }],
          ["6", { of: "all", now }],
        ]
      : [
          ["6", { of: "class", now, tier: "General" }],
          ["3", { of: "class", now, tier: "EmpowermentZone" }],
          ["5", { of: "class", now, tier: "Specified" }],
          ["7", { of: "all", now }],
        ];
    return [
      ...printed,
      ...totals.map(([line, selection]) => ({
        selection,
        cells: tableRow(lines, part, letters, line),
      })),
    ];
  };
  return [...table("part3"), ...table("part4"), ...breakdownRows(copies)];
}

function snapshotOf(result: Result): Snapshot {
  const copies = copiesOf(result, FORM);
  const lines = linesOf(copies[0]);
  const schedule3 = result.forms.get("schedule-3");
  const [form6765] = copiesOf(result, "form-6765");
  return {
    lines: Object.fromEntries(PART_I_AND_II_LINES.map((line) => [line, printedLine(lines, line)])),
    schedule3Line6a: schedule3
      ? (linesOf(schedule3).get("schedule-3.0.line.6a") ?? "blank")
      : "blank",
    rows: rowsOf(copies),
    form6765Line35: form6765 ? (linesOf(form6765).get(FORM_6765_LINE_35) ?? "blank") : "blank",
  };
}

function dafnySelection(selection: Selection) {
  const tierValue = (tier: Tier) => gbc.CreditClass[`create_${tier}`]();
  switch (selection.of) {
    case "line":
      return gbc.Selection.create_KindOnReturn(
        selection.now,
        kindOf(selection.line, selection.year),
        tierValue(tierOf(selection.line)),
      );
    case "year":
      return gbc.Selection.create_KindOfYear(
        kindOf(selection.line, selection.year),
        bn(selection.year),
      );
    case "class":
      return gbc.Selection.create_TotalOfClass(selection.now, tierValue(selection.tier));
    default:
      return gbc.Selection.create_TotalOfAll(selection.now);
  }
}

const dafnySnapshot = (snapshot: Snapshot) =>
  gbc.ReturnSnapshot.create_ReturnSnapshot(
    ...PART_I_AND_II_LINES.map((line) => dafnyEntry(snapshot.lines[line])),
    dafnyEntry(snapshot.schedule3Line6a),
    bundle._dafny.Seq.of(
      ...snapshot.rows.map(({ selection, cells }) =>
        gbc.TableRow.create_TableRow(
          dafnySelection(selection),
          gbc.Columns.create_Columns(
            ...COLUMNS.map((column) => dafnyEntry(cells[column] ?? "blank")),
          ),
        ),
      ),
    ),
    dafnyEntry(snapshot.form6765Line35),
  );

interface Violation {
  clause: string;
  expected: number;
  actual: number;
  text: string;
}

function check(facts: CheckFacts, snapshot: Snapshot): Violation[] {
  const found = gbc.__default.Check__IRC__038(dafnyFacts(facts), dafnySnapshot(snapshot));
  return Array.from({ length: found.length }, (_, index) => {
    const violation = found[index];
    const clause = violation.dtor_clause.toVerbatimString(false);
    const reason = violation.dtor_reason.toVerbatimString(false);
    const [expected, actual] = [violation.dtor_expected, violation.dtor_actual].map(Number);
    const text = `${clause}: ${reason}, expected ${expected}, return has ${actual}`;
    return { clause, expected, actual, text };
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
    throw new Error(`passive credits allowed: Form 3800 ${allowed}, Form 8582-CR ${line37}`);
  }
  return { ...taxFactsOf(scenario, result), credits };
}

interface Checked {
  name: string;
  facts: CheckFacts;
  snapshot: Snapshot;
}

type Outcome = { filed: false } | { filed: true; leftOut: string } | ({ filed: true } & Checked);

async function evaluate(scenario: Scenario, more: string[] = []): Promise<Outcome> {
  const formIds = [...new Set([...scenario.forms.map(({ formId }) => formId), ...more])];
  const result = await evaluateScenarioForms(scenario, formIds);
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

/* A scenario with some facts changed or added. No scenario file changes. */
interface Edit {
  what: string;
  base: string;
  /* A new value for a fact of the scenario, by its key. */
  change?: Record<string, (value: any) => unknown>;
  add?: Record<string, unknown>;
}

const editedScenario = (scenarios: Scenario[], { base, change = {}, add = {} }: Edit): Scenario => {
  const scenario = scenarios.find(({ name }) => name === base);
  if (scenario === undefined) throw new Error(`no scenario ${base}`);
  const [template] = scenario.facts;
  const facts = scenario.facts.map((fact) =>
    change[fact.key] ? { ...fact, value: change[fact.key](fact.value) } : fact,
  );
  const added = Object.entries(add).map(([key, value]) => ({
    ...template,
    id: key,
    category: "other",
    key,
    value,
  }));
  return { ...scenario, facts: [...facts, ...added] as Scenario["facts"] };
};

async function evaluateEdit(scenarios: Scenario[], edit: Edit): Promise<Checked> {
  const outcome = await evaluate(editedScenario(scenarios, edit), ["form-6251", FORM]);
  if (!outcome.filed || "leftOut" in outcome) {
    throw new Error(`${edit.what}: ${outcome.filed ? outcome.leftOut : "Form 3800 does not file"}`);
  }
  return outcome;
}

const carryover = (line: string, sourceForm: string, originYear: number, amount: number) => ({
  [`general_business_credit.carryover.sweep-${line}-${originYear}`]: {
    ...{ line, sourceForm, originYear, amount },
    passive: false,
  },
});
const ELECTION = {
  amount: 20_000,
  differentEin: false,
  grossReceipts: 3_900_000,
  firstYearWithGrossReceipts: 2022,
  priorElections: 0,
};

/* A second K-1 research credit for renald, with the taxable income that belongs to its business. */
const secondResearchCredit = (
  amount: number,
  attributableTaxableIncome: number,
): Pick<Edit, "change" | "add"> => ({
  change: {
    "k1.partnership.riverbend-clinic-partners": (value) => ({
      ...value,
      boxes: [...value.boxes, { box: "15", code: "M", amount }],
    }),
  },
  add: {
    "general_business_credit.k1_research.k1.partnership.riverbend-clinic-partners": {
      eligibleSmallBusiness: false,
      attributableTaxableIncome,
    },
  },
});

/* Rules that no scenario reaches. The engine and the module must agree on each. */
const EDITS: Edit[] = [
  {
    what: "a general carryforward that the minimum tax stops, next to a specified credit",
    base: "ragan",
    add: carryover("1h", "8820", 2024, 30_000),
  },
  {
    what: "a section 48 credit of 2028, carried back 3 years and then on to 2026",
    base: "kenly",
    add: carryover("4a", "3468 Part VI", 2028, 80_000),
  },
  {
    what: "a work opportunity credit of 2006, which is a general credit (line 2j)",
    base: "eward",
    add: carryover("2j", "5884 pre-2007", 2006, 9_000),
  },
  {
    what: "a payroll tax credit election of a business with no taxable income",
    base: "dena",
    change: { research_credit: (value) => ({ ...value, attributableTaxableIncome: 0 }) },
  },
  {
    what: "a research credit of the taxpayer's own passive business",
    base: "dena",
    change: {
      "business.tarrowfield-battery-works": (value) => ({
        ...value,
        materiallyParticipated: false,
        priorYearUnallowedLoss: 0,
      }),
      research_credit: (value) => ({ ...value, payrollTaxElection: undefined }),
    },
  },
  {
    what: "an empowerment zone carryforward over its limit",
    base: "jaret",
    add: carryover("3", "8844", 2023, 40_000),
  },
  {
    what: "a specified carryforward over the net income tax",
    base: "daved",
    add: carryover("4b", "5884", 2022, 30_000),
  },
  {
    what: "a credit bought under section 6418",
    base: "eward",
    add: {
      "general_business_credit.current.sweep-bought": {
        ...{ line: "1q", sourceForm: "7218 Part II", amount: 0, passive: false },
        transfer: {
          direction: "purchased",
          amount: 7_000,
          registrationNumber: "TEST-1",
          transferorEin: "00-0000001",
        },
      },
    },
  },
];

/* Where the engine differs from the law. An entry that no longer differs fails: remove it. */
interface KnownDifference extends Edit {
  clause: RegExp;
  why: string;
  /* No other clause may report a violation. */
  only?: boolean;
}
const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    what: "a payroll tax credit of $20,000, a specified research credit, and a general carryforward of $30,000",
    base: "ragan",
    add: carryover("1h", "8820", 2024, 30_000),
    change: { research_credit: (value) => ({ ...value, payrollTaxElection: ELECTION }) },
    clause: /form 6765 line 36$/,
    why: "38-CARRYOVER-SCOPE and 38-PAYROLL-PORTION: the Form 6765 worksheet counts the unused carryforward, so the same research credit offsets income tax and payroll tax",
  },
  {
    what: "a carryforward of 2005, in its last year",
    base: "eward",
    add: carryover("1h", "8820", 2005, 30_000),
    clause: /\/IV\(i\)$/,
    why: "39-COLUMN-I-LAST-YEAR: § 39(a)(1)(B) stops after 20 years",
  },
  {
    what: "a carryback from 2026 that 2025 cannot use",
    base: "eward",
    add: carryover("1h", "8820", 2026, 30_000),
    clause: /\/IV\(i\)$/,
    why: "39-COLUMN-I-LAST-YEAR: a credit of 2026 is not carried to 2026. It goes on to 2027",
  },
  {
    what: "a work opportunity credit of 2006, stated on line 4b and not on line 2j",
    base: "eward",
    add: carryover("4b", "5884", 2006, 9_000),
    clause: /line 34$/,
    why: "Pub. L. 110-28 § 8214(b): a credit of a year before 2007 is a general credit. The engine takes the line as stated",
  },
  {
    what: "two research credits, both over the tax on their business",
    base: "renald",
    ...secondResearchCredit(9_000, 24_000),
    clause: /\/V\(k\)$/,
    only: true,
    why: "§ 41(g), second sentence, carries the excess to other years. The engine drops it from Part V column (k)",
  },
  {
    what: "two research credits, on businesses whose incomes add to more than the taxable income",
    base: "renald",
    ...secondResearchCredit(60_000, 480_000),
    clause: /\/V\(k\)$/,
    only: true,
    why: "the same excess. Both cut the two limits in proportion (41G-SUM-OF-FRACTIONS), so lines 1c, 6 and 38 agree",
  },
];

/* Limits that neither a scenario nor the engine reaches: the module against amounts worked by hand. */
function handWorkedLimits(tracker: SweepTracker) {
  const facts: CheckFacts = {
    status: "single",
    spouseHasCredit: true,
    regularTax: 125_000,
    amt: 0,
    minimumTax: 20_000,
    amtForeignTaxCredit: 0,
    foreignTaxCredit: 0,
    otherCredits: 0,
    taxableIncome: 500_000,
    credits: [credit("1h", 110_000)],
  };
  const separate = { ...facts, status: "married_filing_separately", regularTax: 32_500 };
  const childcare = { ...facts, credits: [credit("1k", 80_000), credit("1k", 80_000)] };
  /*
   * A passive carryover of $10,000, $4,000 of it recaptured. Form 8582-CR starts from the $6,000 that is left
   * (prior-year-unallowed-credits::b01) and allows all of it. The engine reports a gap for such a return.
   */
  const recapturedCarryover = credit("1h", 10_000, {
    ...{ originYear: 2023, passive: true, recaptured: 4_000, allowedUnder469: 6_000 },
  });
  const passive = { ...facts, credits: [recapturedCarryover] };
  const noLimit = { ...passive, minimumTax: 125_000 };
  /*
   * Two businesses with $300,000 of taxable income each and a loss elsewhere: taxable income of $500,000,
   * tax of $125,000. In proportion each limit is $62,500. Each fraction by itself gives $75,000.
   */
  const research = (attributable: number) => credit("1c", 70_000, { businessIncome: attributable });
  const two = { ...facts, credits: [research(300_000), research(300_000)] };
  const rules = gbc.__default;
  const limitBy = (reading: string) =>
    rules.ResearchLimitByReading(
      dafnyFacts(two),
      dafnyCredit(two.credits[0]),
      gbc.FractionReading[`create_${reading}`](),
    );
  const cases: [string, any, number][] = [
    // $125,000 less 25% of $100,000.
    [
      "the 25 percent limit on general credits",
      rules.Clause__38c1__Limit(dafnyFacts(facts)),
      100_000,
    ],
    // 25% of ($32,500 less $12,500).
    [
      "line 13 on a separate return",
      rules.Clause__38c1B__QuarterOfExcess(dafnyFacts(separate)),
      5_000,
    ],
    // 25% of ($32,500 less $25,000).
    [
      "line 13 on a separate return, spouse with no credit",
      rules.Clause__38c1B__QuarterOfExcess(dafnyFacts({ ...separate, spouseHasCredit: false })),
      1_875,
    ],
    // $160,000 of childcare credit from two entities.
    [
      "line 1k over $150,000",
      rules.Clause__38a__EnteredInClass(dafnyFacts(childcare), gbc.CreditClass.create_General()),
      150_000,
    ],
    [
      "a passive carryover after its recapture, allowed",
      rules.Clause__38c1__AllowedGeneral(dafnyFacts(passive)),
      6_000,
    ],
    [
      "the same carryover on line 6",
      rules.Clause__38a__EnteredInClass(dafnyFacts(passive), gbc.CreditClass.create_General()),
      6_000,
    ],
    [
      "the same carryover with no limit left for it, carried to 2026",
      rules.Clause__39a2__CarriedToNextYear(dafnyFacts(noLimit), bn(0)),
      6_000,
    ],
    ["41G-SUM-OF-FRACTIONS, in proportion", limitBy("PartsOfOneIncome"), 62_500],
    ["41G-SUM-OF-FRACTIONS, each by itself", limitBy("EachFractionAlone"), 75_000],
    [
      "41G-SUM-OF-FRACTIONS, two credits of $70,000 on line 1",
      rules.Clause__38a__EnteredInClass(dafnyFacts(two), gbc.CreditClass.create_General()),
      125_000,
    ],
  ];
  console.log("Limits worked by hand, on the module only:");
  for (const [what, value, expected] of cases) {
    console.log(`  - ${what}: $${value}`);
    if (Number(value) === expected) tracker.recordPass();
    else tracker.recordFail(`${what}: module ${value}, by hand ${expected}`);
  }
}

async function editedReturns(tracker: SweepTracker, scenarios: Scenario[]) {
  console.log("Rules that no scenario reaches, on a scenario with changed facts:");
  for (const edit of EDITS) {
    const { facts, snapshot } = await evaluateEdit(scenarios, edit);
    const violations = check(facts, snapshot);
    const { 38: allowed } = snapshot.lines;
    const next = snapshot.rows.find(({ selection }) => selection.of === "all" && !selection.now);
    console.log(
      `  - ${edit.base} with ${edit.what}: credit allowed $${allowed}, carryovers to 2026 $${next?.cells.left}`,
    );
    if (violations.length === 0) tracker.recordPass();
    else tracker.recordFail(`${edit.what}: ${violations.map((each) => each.text).join("; ")}`);
  }
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  for (const { clause, why, only, ...edit } of KNOWN_DIFFERENCES) {
    const { facts, snapshot } = await evaluateEdit(scenarios, edit);
    const violations = check(facts, snapshot);
    const found = violations.find((violation) => clause.test(violation.clause));
    if (found === undefined) {
      tracker.recordFail(`known difference no longer differs, remove it: ${edit.what}`);
      continue;
    }
    const others = violations.filter((violation) => !clause.test(violation.clause));
    if (only && others.length > 0) {
      tracker.recordFail(`${edit.what}: ${others.map((each) => each.text).join("; ")}`);
    }
    console.log(
      `  - ${edit.what}: engine $${found.actual}, module $${found.expected} (${found.clause}). ${why}.`,
    );
  }
}

// Which rules and limits the scenarios reach

const amountIn = (snapshot: Snapshot, line: string): number => Number(snapshot.lines[line]) || 0;
const isResearch = ({ line }: Credit) => line === "1c" || line === "4i";
const totalOnLine = ({ credits }: CheckFacts, line: string) =>
  sumOf(
    credits
      .filter((each) => each.line === line && each.originYear === TAX_YEAR)
      .map(({ amount }) => amount),
  );

interface Limit {
  name: string;
  binds: (checked: Checked) => boolean;
  taxpayer: string;
}
const LIMITS: Limit[] = [
  {
    name: "§ 38(c)(1)(A), the tentative minimum tax, on general credits",
    binds: ({ snapshot }) =>
      amountIn(snapshot, "14") > amountIn(snapshot, "13") &&
      amountIn(snapshot, "6") > amountIn(snapshot, "16"),
    taxpayer: "has general credits above regular tax less minimum tax",
  },
  {
    name: "§ 38(c)(1)(B), 25 percent of the excess, on general credits",
    binds: ({ snapshot }) =>
      amountIn(snapshot, "13") >= amountIn(snapshot, "14") &&
      amountIn(snapshot, "13") > 0 &&
      amountIn(snapshot, "6") > amountIn(snapshot, "16"),
    taxpayer:
      "has a tentative minimum tax below line 13, from an AMT foreign tax credit (regular tax $125,000, minimum tax $20,000, general credits above $100,000; worked by hand below)",
  },
  {
    name: "§ 38(c)(2), the empowerment zone limit",
    binds: ({ snapshot }) => amountIn(snapshot, "25") > amountIn(snapshot, "21"),
    taxpayer:
      "has an empowerment zone credit above line 21 (jaret with a $40,000 carryforward, run below)",
  },
  {
    name: "§ 38(c)(4) with 25 percent of the excess, on specified credits",
    binds: ({ snapshot }) =>
      amountIn(snapshot, "13") > 0 && amountIn(snapshot, "36") > amountIn(snapshot, "29"),
    taxpayer: "has specified credits above line 29",
  },
  {
    name: "§ 38(c)(4) with no excess: the net income tax, on specified credits",
    binds: ({ snapshot }) =>
      amountIn(snapshot, "13") === 0 && amountIn(snapshot, "36") > amountIn(snapshot, "29"),
    taxpayer:
      "has a tax of $25,000 or less and larger specified credits (daved with a $30,000 carryforward, run below)",
  },
  {
    name: "§ 38(c)(6)(A), $12,500 on a separate return",
    binds: ({ facts }) => facts.status === "married_filing_separately",
    taxpayer:
      "is married, files separately, and has a spouse with a business credit (worked by hand below; the engine reports a gap)",
  },
  {
    name: "§ 41(g), the tax on the research business",
    binds: ({ facts, snapshot }) => {
      const entered = snapshot.rows
        .filter(({ selection: row }) => row.of === "line" && row.now && isResearch(row as never))
        .map(({ cells }) => Number(cells.notPassive) || 0);
      return totalOnLine(facts, "1c") + totalOnLine(facts, "4i") > sumOf(entered);
    },
    taxpayer: "has a research credit above the tax on that business",
  },
  {
    name: "§ 44(a), $5,000 of disabled access credit",
    binds: ({ facts }) => totalOnLine(facts, "1e") > 5_000,
    taxpayer: "has disabled access credits above $5,000 from more than one source",
  },
  {
    name: "§ 45F(b), $150,000 of childcare credit",
    binds: ({ facts }) => totalOnLine(facts, "1k") > 150_000,
    taxpayer: "has childcare credits of $160,000 from two entities (worked by hand below)",
  },
  {
    name: "§ 41(h)(2), the least of the election, the credit and the unused credit",
    binds: ({ facts }) => facts.credits.some(({ elected, payroll }) => payroll < elected),
    taxpayer: "elects more payroll tax credit than the unused credit of the year",
  },
  {
    name: "§ 39(a), a carryforward that the limit leaves for 2026",
    binds: ({ snapshot }) =>
      snapshot.rows.some(({ selection, cells }) => !isNow(selection) && Number(cells.left) > 0),
    taxpayer: "has a carryforward above the limit (ragan with $30,000, run below)",
  },
];

const REACHED: ReadonlyArray<[string, (checked: Checked) => boolean]> = [
  ["a general credit", ({ snapshot }) => amountIn(snapshot, "17") > 0],
  ["an empowerment zone credit (Section B)", ({ snapshot }) => snapshot.lines["18"] !== "blank"],
  ["a specified credit", ({ snapshot }) => amountIn(snapshot, "37") > 0],
  ["a carryforward", ({ facts }) => facts.credits.some((each) => each.originYear < TAX_YEAR)],
  ["a carryback", ({ facts }) => facts.credits.some((each) => each.originYear > TAX_YEAR)],
  ["a recaptured carryover", ({ facts }) => facts.credits.some((each) => each.recaptured > 0)],
  ["a passive credit", ({ facts }) => facts.credits.some((each) => each.passive)],
  ["a credit sold under § 6418", ({ facts }) => facts.credits.some((each) => each.sold > 0)],
  ["a credit bought under § 6418", ({ facts }) => facts.credits.some((each) => each.purchased > 0)],
  ["alternative minimum tax", ({ facts }) => facts.amt > 0],
  ["a foreign tax credit", ({ facts }) => facts.foreignTaxCredit > 0],
  ["another subpart A or B credit", ({ facts }) => facts.otherCredits > 0],
  ["no net income tax (lines 12 to 15 skipped)", ({ snapshot }) => snapshot.lines["11"] === 0],
];

function reportReach(checked: Checked[]) {
  console.log("Scenarios with:");
  for (const [rule, test] of REACHED) {
    console.log(`  - ${rule}: ${checked.filter(test).length || "NONE"}`);
  }
  console.log("Scenarios on which each limit binds:");
  for (const { name, binds, taxpayer } of LIMITS) {
    const names = checked.filter(binds).map((each) => each.name);
    const found =
      names.length > 0
        ? `${names.length} (${names.join(", ")})`
        : `NONE. It binds on a taxpayer who ${taxpayer}`;
    console.log(`  - ${name}: ${found}`);
  }
}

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

  /*
   * Every cell of Parts III to VI: $1,000 more, then blank. renald has carryforwards and breakdowns,
   * dain and nela sell credits, and arram has passive credits.
   */
  for (const table of ["renald", "dain", "nela", "arram"].map(find)) {
    table.snapshot.rows.forEach(({ selection, cells }, at) => {
      const clauses = CLAUSES[isNow(selection) ? "now" : "carried"];
      for (const [column, clause] of Object.entries(clauses) as [Column, RegExp][]) {
        // Part III has no column for the unused credit.
        if (column === "left" && isNow(selection) && selection.of !== "year") continue;
        const change = (entry: Entry): Snapshot => ({
          ...table.snapshot,
          rows: table.snapshot.rows.map((row, index) =>
            index === at ? { selection, cells: { ...cells, [column]: entry } } : row,
          ),
        });
        const entry = cells[column] ?? "blank";
        const what = `${table.name} ${nameOf(selection)} ${column}`;
        expectClause(`${what} +1000`, table.facts, change(wrong(entry, 1000)), clause);
        if (typeof entry === "number" && entry !== 0) {
          expectClause(`${what} blank`, table.facts, change("blank"), clause);
        }
      }
      const without = table.snapshot.rows.filter((_, index) => index !== at);
      const single = selection.of === "year" && !isNow(selection);
      if (!single) {
        const what = `${table.name} without ${nameOf(selection)}`;
        expectClause(what, table.facts, { ...table.snapshot, rows: without }, /^39\(a\)\/rows$/);
      }
    });
  }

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
  const old = facts.credits.map((each) =>
    each.originYear === 2021 ? { ...each, originYear: 2006 } : each,
  );
  expectClause(
    `${name} work opportunity credit of 2006`,
    { ...facts, credits: old },
    snapshot,
    /line 34$/,
  );

  // Facts that the module does not take must be a violation, not a pass.
  const refuse = (what: string, refused: Credit) =>
    expectClause(what, { ...facts, credits: [refused] }, snapshot, /^facts$/);
  const passiveCarryover = { originYear: 2023, passive: true, recaptured: 4_000 };
  refuse(
    "a passive carryover allowed before its recapture",
    credit("1h", 10_000, { ...passiveCarryover, allowedUnder469: 10_000 }),
  );
  refuse(
    "a payroll tax credit election on a passive credit",
    credit("1c", 20_000, { passive: true, allowedUnder469: 20_000, elected: 5_000 }),
  );
  refuse(
    "more of a passive credit allowed than there is",
    credit("1h", 10_000, { passive: true, allowedUnder469: 10_001 }),
  );

  // Lines the form says to skip, on a return with no empowerment zone credit.
  const skipping = find("elam");
  for (const line of ["18", "19", "20", "21", "25"]) {
    const lines = { ...skipping.snapshot.lines, [line]: 0 };
    const filled = { ...skipping.snapshot, lines };
    expectClause(`elam fills line ${line}`, skipping.facts, filled, CLAUSE_OF_LINE(line));
  }

  // The payroll tax credit election.
  const payroll = find("dena");
  for (const form6765Line35 of [wrong(payroll.snapshot.form6765Line35, 1000), "blank" as const]) {
    const changed = { ...payroll.snapshot, form6765Line35 };
    const what = `dena Form 6765 line 35 ${form6765Line35}`;
    expectClause(what, payroll.facts, changed, /form 6765 line 35$/);
  }
  const credits = payroll.facts.credits.map((each) => ({ ...each, payroll: each.payroll + 1000 }));
  expectClause(
    "dena line 36",
    { ...payroll.facts, credits },
    payroll.snapshot,
    /form 6765 line 36$/,
  );
  const unelected = wrong(snapshot.form6765Line35, 1000);
  expectClause(`${name} line 35`, facts, { ...snapshot, form6765Line35: unelected }, /line 35$/);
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
  reportReach(checked);
  handWorkedLimits(tracker);
  await editedReturns(tracker, active);
  negativeTests(tracker, checked);
  tracker.finish("IRC 038");
}

await main();
