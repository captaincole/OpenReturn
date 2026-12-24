/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import {
  isStatutoryEmployeeBusiness,
  type BusinessExpenses,
  type BusinessFactValue,
  type BusinessVehicle,
  type InventoryMethod,
  type ScopedDepreciation,
} from "../../facts/index.js";
import { isUnsupported } from "../../lineAmount.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { heldByMethodChange } from "../3115/receivers.js";
import { accrualCreditGap } from "../4136/receivers.js";
import { homeOfficeActualGap, sharedHomeGap } from "../8829/lines.js";
import { biodieselIncomeGap } from "../8864/receivers.js";
import { businessInterestGap } from "../8990/receivers.js";
import { figureBusinessForm6198 } from "./atRisk.js";
import { line13Depreciation, partVEntries } from "./attachments.js";
import {
  costOfGoodsSold,
  costOfGoodsSoldLines,
  type CostOfGoodsSoldLines,
} from "./costOfGoodsSold.js";
import type { ScheduleCFilingInfo } from "./filingInfo.js";
import {
  carAndTruckExpenses,
  grossIncome,
  grossProfit,
  HOME_OFFICE_GAP,
  homeOfficeExpenses,
  homeOfficeGap,
  netProfit,
  netReceipts,
  otherExpensesTotal,
  PASSIVE_LOSS_GAP,
  passiveLimitApplies,
  profitBeforeLossRules,
  tentativeProfit,
  totalExpenses,
} from "./lines.js";
import { withSection280E } from "./section280EBindings.js";
import { deniedBy280E } from "./subjectTo280E.js";
import type { ScheduleC } from "./types.js";
import { carAndTruckGap, form4562Required } from "./vehicles.js";

// MANUAL EDIT: Part V has nine rows; the engine writes no attached statement for more.
const PART_V_ROWS = 9;

/* The business this copy is for. */
export function businessOf(info: ScheduleCFilingInfo): BusinessFactValue | undefined {
  return info.businesses?.[info.scheduleCCopyIndex ?? 0];
}

// A business with no owner belongs to the taxpayer (Schedule SE reads it the same way).
function ownerOf(info: ScheduleCFilingInfo): "taxpayer" | "spouse" | undefined {
  const business = businessOf(info);
  return business ? (business.owner ?? "taxpayer") : undefined;
}

const yes = (value: boolean | undefined) => value;
const no = (value: boolean | undefined) => (value === undefined ? undefined : !value);

// IRC 280E applies to this copy's business (subjectTo280E.ts).
function copyDeniedBy280E(info: ScheduleCFilingInfo): boolean {
  const business = businessOf(info);
  return business !== undefined && deniedBy280E(business);
}

// A computed Part I line, from this copy's business (lines.ts, each line rounded).
function partI(
  info: ScheduleCFilingInfo,
  line: (business: BusinessFactValue) => number | undefined,
) {
  const business = businessOf(info);
  return business ? line(business) : undefined;
}

/*
 * MANUAL EDIT: Part II waits for the "sells goods" answer: a business with
 * Part III states its Part II amounts net of the costs it puts in Part III
 * (line 22, "Supplies (not included in Part III)"; line 13, "(not included in Part III)").
 */
function partIIKnown(info: ScheduleCFilingInfo): BusinessFactValue | undefined {
  const business = businessOf(info);
  // A business subject to IRC 280E claims no Part II, IV or V amount (section280EBindings.ts).
  if (business?.sellsGoods === undefined || deniedBy280E(business)) return undefined;
  return business;
}

// A Part II line: the deductible amount the business fact states.
function expense(info: ScheduleCFilingInfo, key: keyof BusinessExpenses) {
  return roundDollars(partIIKnown(info)?.expenses?.[key]);
}

// MANUAL EDIT: lines 16a and 16b wait on, or carry the gap of, Form 8990's limit.
function interest(info: ScheduleCFilingInfo, key: "mortgageInterest" | "otherInterest") {
  return heldByInterestLimit(info, () => expense(info, key));
}

// MANUAL EDIT: lines 16a, 16b and 28 to 31 wait while Form 8990's limit waits, and carry its gap.
function heldByInterestLimit<T>(
  info: ScheduleCFilingInfo,
  line: () => T,
): T | Unsupported | undefined {
  const limit = businessInterestGap(businessOf(info));
  if (limit === "waits") return undefined;
  return limit ?? line();
}

// MANUAL EDIT: a computed Part II line (lines.ts); it waits for "sells goods" (partIIKnown).
function partII(
  info: ScheduleCFilingInfo,
  line: (business: BusinessFactValue) => number | undefined,
) {
  const business = partIIKnown(info);
  return business ? line(business) : undefined;
}

/*
 * MANUAL EDIT: "Simplified method filers only" (irs-1040sc-face-2025::sec::face-part-ii::b02):
 * the entry spaces take homeOffice; a home office by Form 8829 (homeOfficeActual) leaves them blank.
 */
function squareFeet(info: ScheduleCFilingInfo, which: "homeSquareFeet" | "businessSquareFeet") {
  return businessOf(info)?.homeOffice?.[which];
}

/*
 * A loss reaches line 31 (then Schedule 1 line 3, Schedule SE line 2) only after the at-risk
 * (Form 6198) and passive (Form 8582) limits; line G "No" can bring prior-year passive losses,
 * and Form 8582 then decides line 31 (a gap: lines.ts PASSIVE_LOSS_GAP).
 */
function line31(info: ScheduleCFilingInfo) {
  const business = businessOf(info);
  if (!business) return undefined;
  const onReturn = info.businesses ?? [];
  // IRC 280E: no expense, line 30 or interest limit reaches line 31; the loss rules still apply.
  if (deniedBy280E(business)) {
    const limited = passiveUnsupported(business, onReturn) ?? notAtRiskLoss(business, onReturn);
    return incomeUnsupported(info) ?? limited ?? netProfit(business, onReturn);
  }
  return (
    attachmentUnsupported(business, onReturn) ??
    homeOfficeUnsupported(business, info) ??
    heldByInterestLimit(
      info,
      () =>
        passiveUnsupported(business, onReturn) ??
        notAtRiskLoss(business, onReturn) ??
        netProfit(business, onReturn),
    )
  );
}

/*
 * Why the businesses' profits have no total for Schedule 1 line 3: each reason that makes
 * line 31 of a copy a gap. The engine evaluates one Schedule C copy, so Schedule 1 does not
 * see the line 31 of a later business.
 */
export function businessIncomeGap(info: ScheduleCFilingInfo): Unsupported | undefined {
  const gaps = (info.businesses ?? [])
    .map((_, scheduleCCopyIndex) => line31({ ...info, scheduleCCopyIndex }))
    .filter(isUnsupported);
  const reasons = new Set(gaps.map((gap) => gap.reason));
  return reasons.size > 0 ? unsupported([...reasons].join(" ")) : undefined;
}

/*
 * MANUAL EDIT: a Form 4562 or Form 8829 case the engine does not handle makes
 * the lines that read it unsupported, with the reason.
 */
function attachmentUnsupported(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): Unsupported | undefined {
  const line13 = line13Depreciation(business);
  const gap =
    (line13.kind === "gap" ? line13.reason : undefined) ??
    (business.homeOfficeActual ? homeOfficeActualGap(business.homeOfficeActual) : undefined) ??
    sharedHomeGap(business, onReturn) ??
    carAndTruckGap(business) ??
    business.wageCreditGap ??
    business.otherIncomeGap;
  return gap ? unsupported(gap) : undefined;
}

/*
 * MANUAL EDIT: a loss with some investment not at risk (box 32b) takes the loss
 * Form 6198 allows (irs-1040sc-inst-2025::sec::line-32::b03, schedule-c/atRisk.ts);
 * a case Form 6198 does not handle makes line 31 unsupported with its reason.
 * A profit with some investment not at risk is checked for recapture too
 * (irs-6198-inst-2025::sec::line-5::b01; figure.ts profitYearRecapture).
 */
function notAtRiskLoss(business: BusinessFactValue, onReturn: readonly BusinessFactValue[]) {
  const beforeAtRisk = profitBeforeLossRules(business, onReturn);
  if (beforeAtRisk === undefined || business.allInvestmentAtRisk !== false) return undefined;
  const outcome = figureBusinessForm6198(business, beforeAtRisk);
  return outcome.kind === "unsupported" ? unsupported(outcome.reason) : undefined;
}

// MANUAL EDIT: line 7 adds line 6, so a line 6 amount the engine cannot add holds it (otherIncomeGap.ts).
function incomeUnsupported(info: ScheduleCFilingInfo): Unsupported | undefined {
  const gap = businessOf(info)?.otherIncomeGap;
  return gap ? unsupported(gap) : undefined;
}

// MANUAL EDIT: line 9 with vehicles of both kinds of evidence (vehicles.ts) is a gap.
function vehicleUnsupported(info: ScheduleCFilingInfo): Unsupported | undefined {
  const business = businessOf(info);
  const gap = business ? carAndTruckGap(business) : undefined;
  return gap ? unsupported(gap) : undefined;
}

// MANUAL EDIT: a passive business's loss, or prior year loss, needs Form 8582 (lines.ts passiveLimitApplies).
function passiveUnsupported(business: BusinessFactValue, onReturn: readonly BusinessFactValue[]) {
  const beforeLimits = profitBeforeLossRules(business, onReturn);
  if (business.materiallyParticipated !== false || beforeLimits === undefined) return undefined;
  return passiveLimitApplies(business, beforeLimits) ? unsupported(PASSIVE_LOSS_GAP) : undefined;
}

// MANUAL EDIT: a Form 7205 deduction the engine cannot place (federal/7205/figures.ts) stops line 27a.
function buildingDeductionGap(info: ScheduleCFilingInfo): Unsupported | undefined {
  const gap = (businessOf(info)?.depreciation as ScopedDepreciation | undefined)?.section179dGap;
  return gap ? unsupported(gap) : undefined;
}

// MANUAL EDIT: a line that reads line 13 (Form 4562 line 22) carries its gap.
function afterDepreciation(
  info: ScheduleCFilingInfo,
  line: (business: BusinessFactValue) => number | undefined,
) {
  const business = businessOf(info);
  if (!business) return undefined;
  const line13 = line13Depreciation(business);
  return line13.kind === "gap" ? unsupported(line13.reason) : partII(info, line);
}

// MANUAL EDIT: line 26 held by a declined wage-credit form (federal/5884/declined.ts) is a gap.
function wagesUnsupported(info: ScheduleCFilingInfo): Unsupported | undefined {
  const gap = businessOf(info)?.wageCreditGap;
  return gap ? unsupported(gap) : undefined;
}

// MANUAL EDIT: lines 28 and 29 add line 9 and line 26 too, and carry their gaps.
function afterExpenses(
  info: ScheduleCFilingInfo,
  line: (business: BusinessFactValue) => number | undefined,
) {
  return wagesUnsupported(info) ?? vehicleUnsupported(info) ?? afterDepreciation(info, line);
}

/*
 * MANUAL EDIT: line 32 only for a loss (irs-1040sc-inst-2025::sec::line-32::b01:
 * "You don't need to complete line 32 if line 7 is more than the total of lines
 * 28 and 30"). Box 32a when all investment is at risk, 32b when some is not.
 */
function atRiskBox(info: ScheduleCFilingInfo, box: "all" | "some") {
  const business = businessOf(info);
  if (!business || business.allInvestmentAtRisk === undefined) return undefined;
  const line29 = tentativeProfit(business);
  const line30 = homeOfficeExpenses(business, info.businesses ?? []) ?? 0;
  if (line29 === undefined || line29 - line30 >= 0) return undefined;
  return box === "all" ? business.allInvestmentAtRisk : !business.allInvestmentAtRisk;
}

// MANUAL EDIT: the 300 square-foot cap is shared by the owner's other businesses, so line 30 reads them all.
function line30(info: ScheduleCFilingInfo) {
  const business = businessOf(info);
  if (!business) return undefined;
  return (
    attachmentUnsupported(business, info.businesses ?? []) ??
    homeOfficeUnsupported(business, info) ??
    heldByInterestLimit(info, () => homeOfficeExpenses(business, info.businesses ?? []))
  );
}

// MANUAL EDIT: a home office case the engine does not handle makes lines 30 and 31 unsupported, with the reason.
function homeOfficeUnsupported(business: BusinessFactValue, info: ScheduleCFilingInfo) {
  const gap = homeOfficeGap(business, info.businesses ?? []);
  return gap ? unsupported(HOME_OFFICE_GAP[gap]) : undefined;
}

/*
 * MANUAL EDIT: Part IV shows the first vehicle (the others go on an attached statement,
 * irs-1040sc-inst-2025::sec::line-9::b03) when line 9 claims car or truck expenses and
 * the business is "not required to file Form 4562" (irs-1040sc-face-2025::sec::face-part-iv::b01).
 * Form 4562 is required for 2025 property, a section 179 deduction, amortization that
 * begins in 2025, listed property of any year, or a depreciated vehicle; its Part V
 * then takes the vehicle (line-9::b04, line-13::b01; vehicles.ts form4562Required).
 * Part IV waits for the "sells goods" answer, as line 9 does, and for the vehicle's
 * depreciation answer.
 */
function partIVVehicle(info: ScheduleCFilingInfo): BusinessVehicle | undefined {
  const business = businessOf(info);
  const vehicle = business?.vehicles?.[0];
  const line9 = partII(info, carAndTruckExpenses) ?? 0;
  if (!business || line9 <= 0) return undefined;
  return form4562Required(business) === false ? vehicle : undefined;
}

// MANUAL EDIT: line 43 is placedInService (YYYY-MM-DD); the year box takes four digits.
function placedInService(info: ScheduleCFilingInfo, part: "year" | "month" | "day") {
  const [year, month, day] = partIVVehicle(info)?.placedInService?.split("-") ?? [];
  return { year, month, day }[part];
}

// MANUAL EDIT: line 47b asks only after a Yes on line 47a; otherwise both boxes stay unchecked.
function evidenceWritten(info: ScheduleCFilingInfo, box: "yes" | "no") {
  const vehicle = partIVVehicle(info);
  if (vehicle?.hasEvidence === undefined) return undefined;
  if (!vehicle.hasEvidence) return false;
  return box === "yes" ? yes(vehicle.evidenceIsWritten) : no(vehicle.evidenceIsWritten);
}

/*
 * MANUAL EDIT: Part V lists each other expense on its own row, in the order recorded
 * (irs-1040sc-inst-2025::sec::part-v::b01). Line 48 is line 27b's amount, so the rows
 * wait for the same "sells goods" answer. More than nine expenses leave the rows blank.
 */
function otherExpenseRow(info: ScheduleCFilingInfo, row: number) {
  const business = partIIKnown(info);
  const entries = business ? partVEntries(business) : [];
  if (!business || entries.length > PART_V_ROWS) return undefined;
  return entries[row - 1];
}

type Bindings = Partial<{ [K in keyof ScheduleC]: BindingFn<ScheduleC, ScheduleCFilingInfo, K> }>;
type RowBinding = BindingFn<ScheduleC, ScheduleCFilingInfo, keyof ScheduleC>;

function partVRowBindings(): Bindings {
  const bindings: Record<string, RowBinding> = {};
  for (let row = 1; row <= PART_V_ROWS; row++) {
    bindings[`1.line.48_description_${row}`] = (_, info) => otherExpenseRow(info, row)?.description;
    bindings[`1.line.48_amount_${row}`] = (_, info) =>
      roundDollars(otherExpenseRow(info, row)?.amount);
  }
  return bindings as Bindings;
}

function method(info: ScheduleCFilingInfo, which: "cash" | "accrual" | "other") {
  const chosen = businessOf(info)?.accountingMethod;
  return chosen === undefined ? undefined : chosen === which;
}

// Line F (3): the name of the other method; blank for cash or accrual (the form face, face-header::b01).
function otherMethodName(info: ScheduleCFilingInfo) {
  const business = businessOf(info);
  return business?.accountingMethod === "other" ? business.otherAccountingMethod : undefined;
}

/*
 * Line J: "If 'Yes,' did you or will you file required Form(s) 1099?"
 * (irs-1040sc-face-2025::sec::face-header::b01). Asked only after line I
 * "Yes"; after line I "No" both boxes stay unchecked, as on line 47b.
 */
function filedRequired1099(info: ScheduleCFilingInfo, box: "yes" | "no") {
  const business = businessOf(info);
  if (business?.paymentsRequire1099 === undefined) return undefined;
  if (!business.paymentsRequire1099) return false;
  return box === "yes" ? yes(business.filedRequired1099) : no(business.filedRequired1099);
}

/*
 * Line 1's box: "check the box if this income was reported to you on Form W-2
 * and the 'Statutory employee' box on that form was checked" (the form face).
 * A statutory employee's W-2 is a copy of its own, whose line 1 is box 1
 * (irs-1040sc-inst-2025::sec::line-1::b01; facts/kinds/statutoryEmployee.ts);
 * every other business's box is unchecked.
 */
function statutoryEmployeeBox(info: ScheduleCFilingInfo) {
  const business = businessOf(info);
  return business ? isStatutoryEmployeeBusiness(business) : undefined;
}

/* MANUAL EDIT: Part III, for a business that sells goods; blank for one that sells none (costOfGoodsSold.ts). */
function partIII(info: ScheduleCFilingInfo, line: keyof CostOfGoodsSoldLines) {
  const business = businessOf(info);
  return business ? costOfGoodsSoldLines(business)?.[line] : undefined;
}

/*
 * Line 33: one box for each method used to value closing inventory
 * ("Method(s)", the form face; irs-1040sc-inst-2025::sec::line-33::b01).
 * "Other (attach explanation)": the box is checked, and the explanation is a
 * required attachment of the return (requiredAttachments.ts; decision facts-7).
 */
function inventoryMethod(info: ScheduleCFilingInfo, which: InventoryMethod) {
  const business = businessOf(info);
  const methods = business?.sellsGoods === true ? business.costOfGoodsSold?.inventoryMethods : [];
  if (methods === undefined || methods.length === 0) return undefined;
  return methods.includes(which);
}

// Line 34: "If 'Yes,' attach explanation" (the form face): the explanation is a required attachment (requiredAttachments.ts).
function inventoryChange(info: ScheduleCFilingInfo, box: "yes" | "no") {
  const business = businessOf(info);
  const changed =
    business?.sellsGoods === true ? business.costOfGoodsSold?.inventoryChange : undefined;
  if (changed === undefined) return undefined;
  return box === "yes" ? changed : !changed;
}

export function register(): void {
  defineForm<ScheduleC, ScheduleCFilingInfo>("schedule-c", {
    // MANUAL EDIT: the lines a business subject to IRC 280E does not claim are blank.
    bindings: withSection280E(businessOf, {
      // A joint return names only the spouse who owns this business.
      "0.header.name": (_, info) => {
        const owner = ownerOf(info);
        const first = owner === "spouse" ? info.spouseFirstName : info.taxpayerFirstName;
        const last = owner === "spouse" ? info.spouseLastName : info.taxpayerLastName;
        return owner && first && last ? `${first} ${last}` : undefined;
      },
      "0.header.ssn": (_, info) => {
        const owner = ownerOf(info);
        if (!owner) return undefined;
        return owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
      },
      "0.line.a_principal_business": (_, info) => businessOf(info)?.activity,
      "0.line.b_business_code": (_, info) => businessOf(info)?.code,
      "0.line.c_business_name": (_, info) => businessOf(info)?.name,
      // The EIN widget is a 9-box comb: digits only.
      "0.line.d_ein": (_, info) => businessOf(info)?.ein?.replace(/\D/g, ""),
      "0.line.e_business_address": (_, info) => businessOf(info)?.address?.street,
      "0.line.e_city_state_zip": (_, info) => {
        const address = businessOf(info)?.address;
        return address ? `${address.city}, ${address.state} ${address.zip}` : undefined;
      },
      "0.line.f_cash": (_, info) => method(info, "cash"),
      "0.line.f_accrual": (_, info) => method(info, "accrual"),
      "0.line.f_other": (_, info) => method(info, "other"),
      "0.line.f_other_specify": (_, info) => otherMethodName(info),
      "0.line.g_yes": (_, info) => yes(businessOf(info)?.materiallyParticipated),
      "0.line.g_no": (_, info) => no(businessOf(info)?.materiallyParticipated),
      "0.line.h_started_or_acquired": (_, info) => businessOf(info)?.startedThisYear,
      "0.line.i_yes": (_, info) => yes(businessOf(info)?.paymentsRequire1099),
      "0.line.i_no": (_, info) => no(businessOf(info)?.paymentsRequire1099),
      "0.line.j_yes": (_, info) => filedRequired1099(info, "yes"),
      "0.line.j_no": (_, info) => filedRequired1099(info, "no"),
      "0.line.1_statutory_employee": (_, info) => statutoryEmployeeBox(info),
      "0.line.1": (_, info) => roundDollars(businessOf(info)?.grossReceipts),
      "0.line.2": (_, info) => roundDollars(businessOf(info)?.returnsAndAllowances),
      "0.line.3": (_, info) => partI(info, netReceipts),
      "0.line.4": (_, info) => partI(info, costOfGoodsSold),
      "0.line.5": (_, info) => partI(info, grossProfit),
      /*
       * MANUAL EDIT: an accrual-method business's own Form 4136 credit is this year's income (federal/4136/receivers.ts).
       * MANUAL EDIT: so is Form 8864 line 9, added to the stated other income (federal/8864/receivers.ts).
       * MANUAL EDIT: a Form 3115 change that waits for an answer holds the line (federal/3115/receivers.ts).
       */
      "0.line.6": (_, info) =>
        accrualCreditGap(info, info.businessKeys?.[info.scheduleCCopyIndex ?? 0]) ??
        biodieselIncomeGap(info, info.businessKeys?.[info.scheduleCCopyIndex ?? 0]) ??
        incomeUnsupported(info) ??
        heldByMethodChange(businessOf(info)?.methodChangeHold, () =>
          roundDollars(businessOf(info)?.otherIncome),
        ),
      "0.line.7": (_, info) => incomeUnsupported(info) ?? partI(info, grossIncome),
      "0.line.8": (_, info) => expense(info, "advertising"),
      "0.line.9": (_, info) => vehicleUnsupported(info) ?? partII(info, carAndTruckExpenses),
      "0.line.10": (_, info) => expense(info, "commissionsAndFees"),
      "0.line.11": (_, info) => expense(info, "contractLabor"),
      "0.line.12": (_, info) => expense(info, "depletion"),
      // MANUAL EDIT: line 13 is Form 4562 line 22 when the business has depreciation answers.
      "0.line.13": (_, info) =>
        afterDepreciation(info, (business) => {
          const line13 = line13Depreciation(business);
          return line13.kind === "amount" ? line13.amount : undefined;
        }),
      "0.line.14": (_, info) => expense(info, "employeeBenefitPrograms"),
      "0.line.15": (_, info) => expense(info, "insurance"),
      // MANUAL EDIT: the interest after Form 8990's limit, or its gap (federal/8990/receivers.ts).
      "0.line.16a": (_, info) => interest(info, "mortgageInterest"),
      "0.line.16b": (_, info) => interest(info, "otherInterest"),
      "0.line.17": (_, info) => expense(info, "legalAndProfessional"),
      "0.line.18": (_, info) => expense(info, "office"),
      "0.line.19": (_, info) => expense(info, "pensionAndProfitSharing"),
      "0.line.20a": (_, info) => expense(info, "rentVehiclesMachinery"),
      "0.line.20b": (_, info) => expense(info, "rentOtherProperty"),
      "0.line.21": (_, info) => expense(info, "repairs"),
      "0.line.22": (_, info) => expense(info, "supplies"),
      "0.line.23": (_, info) => expense(info, "taxesAndLicenses"),
      "0.line.24a": (_, info) => expense(info, "travel"),
      "0.line.24b": (_, info) => expense(info, "deductibleMeals"),
      "0.line.25": (_, info) => expense(info, "utilities"),
      "0.line.26": (_, info) => wagesUnsupported(info) ?? expense(info, "wages"),
      // MANUAL EDIT: Form 7205 line 3 (facts/kinds/activitiesOnReturn.ts), or the gap that stops it.
      "0.line.27a": (_, info) =>
        buildingDeductionGap(info) ?? expense(info, "energyEfficientBuildings"),
      "0.line.27b": (_, info) => partII(info, otherExpensesTotal),
      "0.line.28": (_, info) => heldByInterestLimit(info, () => afterExpenses(info, totalExpenses)),
      // MANUAL EDIT: under IRC 280E line 29 is line 7 (lines.ts tentativeProfit).
      "0.line.29": (_, info) =>
        copyDeniedBy280E(info)
          ? (incomeUnsupported(info) ?? partI(info, tentativeProfit))
          : heldByInterestLimit(
              info,
              () => incomeUnsupported(info) ?? afterExpenses(info, tentativeProfit),
            ),
      "0.line.30_home_sq_ft": (_, info) => squareFeet(info, "homeSquareFeet"),
      "0.line.30_business_sq_ft": (_, info) => squareFeet(info, "businessSquareFeet"),
      "0.line.30": (_, info) => line30(info),
      "0.line.31": (_, info) => line31(info),
      "0.line.32a": (_, info) => atRiskBox(info, "all"),
      "0.line.32b": (_, info) => atRiskBox(info, "some"),
      "1.line.33a_cost": (_, info) => inventoryMethod(info, "cost"),
      "1.line.33b_lower_of_cost_or_market": (_, info) =>
        inventoryMethod(info, "lower_of_cost_or_market"),
      "1.line.33c_other": (_, info) => inventoryMethod(info, "other"),
      "1.line.34_inventory_change_yes": (_, info) => inventoryChange(info, "yes"),
      "1.line.34_inventory_change_no": (_, info) => inventoryChange(info, "no"),
      "1.line.35": (_, info) => partIII(info, "line35"),
      "1.line.36": (_, info) => partIII(info, "line36"),
      "1.line.37": (_, info) => partIII(info, "line37"),
      "1.line.38": (_, info) => partIII(info, "line38"),
      "1.line.39": (_, info) => partIII(info, "line39"),
      "1.line.40": (_, info) => partIII(info, "line40"),
      "1.line.41": (_, info) => partIII(info, "line41"),
      "1.line.42": (_, info) => partIII(info, "line42"),
      "1.line.43_month": (_, info) => placedInService(info, "month"),
      "1.line.43_day": (_, info) => placedInService(info, "day"),
      "1.line.43_year": (_, info) => placedInService(info, "year"),
      "1.line.44a_business_miles": (_, info) => partIVVehicle(info)?.businessMiles,
      "1.line.44b_commuting_miles": (_, info) => partIVVehicle(info)?.commutingMiles,
      "1.line.44c_other_miles": (_, info) => partIVVehicle(info)?.otherMiles,
      "1.line.45_personal_use_off_duty_yes": (_, info) =>
        yes(partIVVehicle(info)?.availableForPersonalUse),
      "1.line.45_personal_use_off_duty_no": (_, info) =>
        no(partIVVehicle(info)?.availableForPersonalUse),
      "1.line.46_another_vehicle_available_yes": (_, info) =>
        yes(partIVVehicle(info)?.anotherVehicleAvailable),
      "1.line.46_another_vehicle_available_no": (_, info) =>
        no(partIVVehicle(info)?.anotherVehicleAvailable),
      "1.line.47a_evidence_supports_deduction_yes": (_, info) =>
        yes(partIVVehicle(info)?.hasEvidence),
      "1.line.47a_evidence_supports_deduction_no": (_, info) =>
        no(partIVVehicle(info)?.hasEvidence),
      "1.line.47b_evidence_written_yes": (_, info) => evidenceWritten(info, "yes"),
      "1.line.47b_evidence_written_no": (_, info) => evidenceWritten(info, "no"),
      ...partVRowBindings(),
      "1.line.48": (_, info) => partII(info, otherExpensesTotal),
    }),
    formatters: {
      // The SSN renders with dashes; this form has no comb widget.
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
