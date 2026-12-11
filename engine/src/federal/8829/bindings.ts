/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn } from "../../defineForm.js";
import type { BusinessFactValue, HomeDaycare, HomeExpenses } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { grossIncomeLimit, partOfHomeAnswersOpen } from "../schedule-c/homeOfficeSales.js";
import { HOME_OFFICE_GAP, homeOfficeGap, tentativeProfit } from "../schedule-c/lines.js";
import { FIRST_USE_2025_GAP, line41Text } from "./depreciation.js";
import type { Form8829FilingInfo } from "./filingInfo.js";
import {
  form8829Figures,
  homeOfficeActualGap,
  homeOfficeActualWaits,
  sharedHomeGap,
  type Form8829Figures,
  type HomeExpenseLine,
} from "./lines.js";
import {
  businessPercentage,
  businessUsePercentage,
  daycareDecimal,
  daycareHoursAvailable,
  decimalDigits,
  percentText,
  SPECIAL_DAYCARE_GAP,
} from "./partI.js";
import type { Form8829 } from "./types.js";

const TAX_YEAR = 2025;

type Bindings = Partial<{ [K in keyof Form8829]: BindingFn<Form8829, Form8829FilingInfo, K> }>;

/*
 * Line 35 "Carry amount to Form 4684" line 27 (irs-8829-inst-2025::sec::line-35::b01),
 * in Section B, which the engine's Form 4684 does not fill.
 */
const CASUALTY_TO_4684_GAP =
  "Line 35 goes to Form 4684 line 27, Section B (irs-8829-inst-2025::sec::line-35::b01), which the engine's Form 4684 does not fill, so the home's casualty loss is not deducted.";

/* The business this copy is for. */
function businessOf(info: Form8829FilingInfo): BusinessFactValue | undefined {
  return info.form8829Businesses?.[info.form8829CopyIndex ?? 0];
}

/* Part II for this copy, or the reason it is not figured, or undefined while an answer waits. */
function figuresOf(info: Form8829FilingInfo) {
  const business = businessOf(info);
  const office = business?.homeOfficeActual;
  if (!business || !office) return undefined;
  const onReturn = info.form8829Businesses ?? [];
  // Schedule C's line 30 gap of a Form 4797 sale that Form 4797 cannot figure (schedule-c/homeOfficeSales.ts).
  const officeGap = homeOfficeGap(business, onReturn);
  const gap =
    homeOfficeActualGap(office) ??
    sharedHomeGap(business, onReturn) ??
    (officeGap ? HOME_OFFICE_GAP[officeGap] : undefined);
  if (gap) return unsupported(gap);
  const line29 = tentativeProfit(business);
  if (line29 === undefined || homeOfficeActualWaits(office)) return undefined;
  if (partOfHomeAnswersOpen(business).length > 0) return undefined;
  // Line 8: line 29 plus the home's Form 4797 gain less the business's other Form 4797 losses.
  return form8829Figures(office, grossIncomeLimit(business, line29));
}

/* A Part II, III or IV line from the figures. */
const fromFigures =
  (read: (figures: Form8829Figures) => number | string | undefined) =>
  (_: unknown, info: Form8829FilingInfo) => {
    const figures = figuresOf(info);
    return (figures === undefined || "unsupported" in figures ? figures : read(figures)) as never;
  };

/* Lines 18–22, one column: the stated amount, rounded. */
const column =
  (side: "direct" | "indirect", line: HomeExpenseLine) =>
  (_: unknown, info: Form8829FilingInfo) => {
    const office = businessOf(info)?.homeOfficeActual;
    const gap = office ? homeOfficeActualGap(office) : undefined;
    if (gap) return unsupported(gap);
    return roundDollars((office?.[side] as HomeExpenses | undefined)?.[line]);
  };

/* Lines 4–7 of a daycare facility: the special computation replaces them. */
function daycareOf(info: Form8829FilingInfo) {
  const daycare = businessOf(info)?.homeOfficeActual?.daycare;
  return daycare?.someAreaUsedExclusively ? unsupported(SPECIAL_DAYCARE_GAP) : daycare;
}

const daycareLine =
  (read: (daycare: HomeDaycare) => unknown) => (_: unknown, info: Form8829FilingInfo) => {
    const daycare = daycareOf(info);
    return (daycare === undefined || "unsupported" in daycare ? daycare : read(daycare)) as never;
  };

/* Line 7: line 3, or for daycare line 3 by the hours ratio. */
function line7(info: Form8829FilingInfo) {
  const office = businessOf(info)?.homeOfficeActual;
  if (office?.daycare?.someAreaUsedExclusively) return unsupported(SPECIAL_DAYCARE_GAP);
  const ratio = office ? businessUsePercentage(office) : undefined;
  return ratio === undefined ? undefined : percentText(ratio);
}

/* Line 42: the depreciation, which a home first used in 2025 also reports on Form 4562. */
function line42(_: unknown, info: Form8829FilingInfo) {
  const figures = figuresOf(info);
  if (figures === undefined || "unsupported" in figures) return figures;
  const home = businessOf(info)?.homeOfficeActual?.homeDepreciation;
  if (figures.partIII && home?.firstUsedYear === TAX_YEAR) return unsupported(FIRST_USE_2025_GAP);
  return figures.partIII?.line42;
}

/* Line 35: the casualty part, which Form 4684 takes. */
function line35(_: unknown, info: Form8829FilingInfo) {
  const figures = figuresOf(info);
  if (figures === undefined || "unsupported" in figures) return figures;
  return figures.line35 === undefined ? undefined : unsupported(CASUALTY_TO_4684_GAP);
}

/*
 * A line the standard deduction leaves blank: "If you claim the standard
 * deduction, you will not include any mortgage interest or real estate taxes on
 * lines 10 and 11 ... you will not include any casualty losses on line 9"
 * (irs-8829-inst-2025::sec::lines-9-10-and-11::b01), and mortgage interest is
 * never a direct expense: "do not claim mortgage interest in column (a)"
 * (lines-9-10-and-11::b04). The itemizer's case is a gap (deductionChoice.ts).
 */
const blankByRule = fromFigures(() => undefined);

const OPERATING: Array<[string, HomeExpenseLine]> = [
  ["18_insurance", "insurance"],
  ["19_rent", "rent"],
  ["20_repairs_maintenance", "repairsAndMaintenance"],
  ["21_utilities", "utilities"],
  ["22_other_expenses", "other"],
];

function operatingBindings(): Bindings {
  const out: Record<string, unknown> = {};
  for (const [line, key] of OPERATING) {
    out[`0.line.${line}_col_a`] = column("direct", key);
    out[`0.line.${line}_col_b`] = column("indirect", key);
  }
  return out as Bindings;
}

const partI: Bindings = {
  // The proprietor of this copy's business: the spouse's name and number for a spouse's business, as on its Schedule C.
  "0.header.name": (_, info) => {
    const spouse = businessOf(info)?.owner === "spouse";
    const first = spouse ? info.spouseFirstName : info.taxpayerFirstName;
    const last = spouse ? info.spouseLastName : info.taxpayerLastName;
    return first && last ? `${first} ${last}` : undefined;
  },
  "0.header.ssn": (_, info) => {
    const ssn = businessOf(info)?.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
    return ssn ? SSN.format(ssn) : undefined;
  },
  "0.line.1_business_area": (_, info) => businessOf(info)?.homeOfficeActual?.businessSquareFeet,
  "0.line.2_total_home_area": (_, info) => businessOf(info)?.homeOfficeActual?.homeSquareFeet,
  "0.line.3_business_percentage": (_, info) => {
    const office = businessOf(info)?.homeOfficeActual;
    const ratio = office ? businessPercentage(office) : undefined;
    return ratio === undefined ? undefined : percentText(ratio);
  },
  // Form face: "For daycare facilities not used exclusively for business, go to line 4. All others, go to line 7."
  "0.line.4_daycare_hours_used": daycareLine((daycare) => daycare.hoursUsed),
  "0.line.5_daycare_hours_available": daycareLine(daycareHoursAvailable),
  "0.line.6_daycare_decimal": daycareLine((daycare) => decimalDigits(daycareDecimal(daycare))),
  "0.line.7_business_percentage": (_, info) => line7(info),
};

const partII: Bindings = {
  "0.line.8_tentative_profit": fromFigures((figures) => figures.line8),
  "0.line.9_casualty_losses_col_a": fromFigures((figures) => figures.line9a),
  "0.line.9_casualty_losses_col_b": fromFigures((figures) => figures.line9b),
  "0.line.10_mortgage_interest_col_a": blankByRule,
  "0.line.10_mortgage_interest_col_b": fromFigures((figures) => figures.line10b),
  "0.line.11_real_estate_taxes_col_a": fromFigures((figures) => figures.line11a),
  "0.line.11_real_estate_taxes_col_b": fromFigures((figures) => figures.line11b),
  "0.line.12_total_lines_9_11_col_a": fromFigures((figures) => figures.line12a),
  "0.line.12_total_lines_9_11_col_b": fromFigures((figures) => figures.line12b),
  "0.line.13_indirect_business_share": fromFigures((figures) => figures.line13),
  "0.line.14_direct_plus_line_13": fromFigures((figures) => figures.line14),
  "0.line.15_limit_after_line_14": fromFigures((figures) => figures.line15),
  "0.line.16_excess_mortgage_interest_col_a": blankByRule,
  "0.line.16_excess_mortgage_interest_col_b": fromFigures((figures) => figures.line16b),
  "0.line.17_excess_real_estate_taxes_col_a": fromFigures((figures) => figures.line17a),
  "0.line.17_excess_real_estate_taxes_col_b": fromFigures((figures) => figures.line17b),
  ...operatingBindings(),
  "0.line.23_total_lines_16_22_col_a": fromFigures((figures) => figures.line23a),
  "0.line.23_total_lines_16_22_col_b": fromFigures((figures) => figures.line23b),
  "0.line.24_indirect_operating_share": fromFigures((figures) => figures.line24),
  "0.line.25_operating_expense_carryover": fromFigures((figures) => figures.line25),
  "0.line.26_total_operating_expenses": fromFigures((figures) => figures.line26),
  "0.line.27_allowable_operating_expenses": fromFigures((figures) => figures.line27),
  "0.line.28_casualty_depreciation_limit": fromFigures((figures) => figures.line28),
  "0.line.29_excess_casualty_losses": fromFigures((figures) => figures.line29),
  "0.line.30_home_depreciation": fromFigures((figures) => figures.line30),
  "0.line.31_casualty_depreciation_carryover": fromFigures((figures) => figures.line31),
  "0.line.32_total_lines_29_31": fromFigures((figures) => figures.line32),
  "0.line.33_allowable_casualty_depreciation": fromFigures((figures) => figures.line33),
  "0.line.34_total_lines_14_27_33": fromFigures((figures) => figures.line34),
  "0.line.35_casualty_loss_portion": line35,
  "0.line.36_allowable_expenses": fromFigures((figures) => figures.line36),
};

const partsIIIAndIV: Bindings = {
  "0.line.37_home_basis_or_fmv": fromFigures((figures) => figures.partIII?.line37),
  "0.line.38_land_value": fromFigures((figures) => figures.partIII?.line38),
  "0.line.39_building_basis": fromFigures((figures) => figures.partIII?.line39),
  "0.line.40_business_basis_building": fromFigures((figures) => figures.partIII?.line40),
  "0.line.41_depreciation_percentage": fromFigures((figures) =>
    figures.partIII ? line41Text(figures.partIII.line41) : undefined,
  ),
  "0.line.42_depreciation_allowable": line42,
  "0.line.43_operating_expense_carryover_2026": fromFigures((figures) => figures.line43),
  "0.line.44_casualty_depreciation_carryover_2026": fromFigures((figures) => figures.line44),
};

export function register(): void {
  defineForm<Form8829, Form8829FilingInfo>("form-8829", {
    bindings: { ...partI, ...partII, ...partsIIIAndIV } as Bindings,
    unsupported: {},
  });
}
