/*
 * Schedule R (California) arithmetic for an individual: Schedule R-1 (Part A,
 * the single-sales factor; Part B, the three-factor formula) and Side 1 lines
 * 17, 18a and 18b. "Individuals complete only Schedules R-1, R-2, and lines
 * 17, 18a, and 18b on Schedule R" (ca-100-sched-r-inst-2025::sec::b-individuals::b01).
 * Pure functions of one apportioning business's stated amounts.
 */

import type {
  CaApportioningBusinessFactValue,
  CaApportionmentProperty,
  CaApportionmentSales,
  CaOwnedPropertyRow,
} from "../../../facts/index.js";
import { roundDollars, roundToPlaces, sum, wholePart } from "../../../money.js";

/* Column (c): "Percent within California [(b) ÷ (a)] x 100"; the boxes hold four places after the point (the form). */
export const PERCENT_SCALE = 100;
export const PERCENT_PLACES = 4;
/* "Rented property is valued at eight times the net annual rental rate" (::e-property-factor::b02). */
export const RENTED_PROPERTY_MULTIPLIER = 8;
/* "the average value ... computed by averaging the values at the beginning and ending of the taxable year" (::e-property-factor::b02). */
const YEAR_ENDS = 2;

/* A factor's column (c): a percentage, no amount at all (left out of Part B line 5), or a gap. */
export type FactorPercent =
  { kind: "percent"; percent: number } | { kind: "none" } | { kind: "gap"; reason: string };

/* Column (a) and column (b) of a total row, and its column (c). */
export interface FactorRow {
  everywhere: number;
  california: number;
  share: FactorPercent;
}

/*
 * Column (c) of a factor: (b) ÷ (a) × 100, to four places, half up (the form;
 * QUESTIONS.md). A factor with nothing in either column has no percentage
 * ("Those factors with zero balances in the totals of both column (a) and
 * column (b) will not be included in the fraction",
 * ::h-computation-of-apportionment-percentage::b01).
 */
export function percentWithinCalifornia(california: number, everywhere: number): FactorPercent {
  if (everywhere === 0 && california === 0) return { kind: "none" };
  if (everywhere <= 0) {
    return {
      kind: "gap",
      reason: "California has an amount but column (a), everywhere, has none.",
    };
  }
  if (california < 0 || california > everywhere) {
    return {
      kind: "gap",
      reason: `The California amount (${california}) is not between 0 and the amount everywhere (${everywhere}).`,
    };
  }
  return {
    kind: "percent",
    percent: roundToPlaces((california / everywhere) * PERCENT_SCALE, PERCENT_PLACES),
  };
}

const factorRow = (everywhere: number, california: number): FactorRow => ({
  everywhere,
  california,
  share: percentWithinCalifornia(california, everywhere),
});

/* Part A line 1 and Part B line 3, each amount in whole dollars. */
export interface SalesLines {
  tangibleEverywhere: number;
  shippedFromOutsideToCalifornia: number;
  shippedFromWithinToCalifornia: number;
  shippedFromCaliforniaToUsGovernment: number;
  shippedFromCaliforniaToUntaxedState: number;
  otherReceiptsEverywhere: number;
  servicesCalifornia: number;
  intangiblesCalifornia: number;
  rentalLeasingCalifornia: number;
  otherReceiptsCalifornia: number;
  partnershipEverywhere: number;
  partnershipCalifornia: number;
  /* Part B line 3c column (b): the four kinds of other receipts in California. */
  otherReceiptsCaliforniaTotal: number;
}

export function salesLines(sales: CaApportionmentSales): SalesLines {
  const dollars = (amount: number | undefined) => roundDollars(amount ?? 0);
  const services = dollars(sales.servicesCalifornia);
  const intangibles = dollars(sales.intangiblesCalifornia);
  const rental = dollars(sales.rentalLeasingCalifornia);
  const other = dollars(sales.otherReceiptsCalifornia);
  return {
    tangibleEverywhere: dollars(sales.tangibleEverywhere),
    shippedFromOutsideToCalifornia: dollars(sales.shippedFromOutsideToCalifornia),
    shippedFromWithinToCalifornia: dollars(sales.shippedFromWithinToCalifornia),
    shippedFromCaliforniaToUsGovernment: dollars(sales.shippedFromCaliforniaToUsGovernment),
    shippedFromCaliforniaToUntaxedState: dollars(sales.shippedFromCaliforniaToUntaxedState),
    otherReceiptsEverywhere: dollars(sales.otherReceiptsEverywhere),
    servicesCalifornia: services,
    intangiblesCalifornia: intangibles,
    rentalLeasingCalifornia: rental,
    otherReceiptsCalifornia: other,
    partnershipEverywhere: dollars(sales.partnershipEverywhere),
    partnershipCalifornia: dollars(sales.partnershipCalifornia),
    otherReceiptsCaliforniaTotal: sum(services, intangibles, rental, other),
  };
}

/* The tangible sales assigned to California: lines 1a(i), 1a(ii), 1b(i) and 1b(ii) (::line-1a::b01, ::line-1b::b01). */
const tangibleCalifornia = (lines: SalesLines) =>
  sum(
    lines.shippedFromOutsideToCalifornia,
    lines.shippedFromWithinToCalifornia,
    lines.shippedFromCaliforniaToUsGovernment,
    lines.shippedFromCaliforniaToUntaxedState,
  );

/*
 * Part A "Total sales": column (a) adds line 1, line 1c and line 1d; column
 * (b) adds lines 1a(i) to 1d. Line 2: "Divide total sales column (b) by total
 * sales column (a) and multiply the result by 100" (the form;
 * ::h-computation-of-apportionment-percentage::b01). A business with no sales
 * at all has no sales factor, and the instructions give no rule for it.
 */
export function partATotal(lines: SalesLines): FactorRow {
  const everywhere = sum(
    lines.tangibleEverywhere,
    lines.otherReceiptsEverywhere,
    lines.partnershipEverywhere,
  );
  const california = sum(
    tangibleCalifornia(lines),
    lines.otherReceiptsCaliforniaTotal,
    lines.partnershipCalifornia,
  );
  const row = factorRow(everywhere, california);
  if (row.share.kind !== "none") return row;
  return {
    ...row,
    share: {
      kind: "gap",
      reason:
        "The business has no sales everywhere, so there is no sales factor; the instructions give no apportionment rule for it.",
    },
  };
}

/*
 * Part B "Total sales": column (a) adds lines 3 and 3c; column (b) adds lines
 * 3a(i) to 3c. Part B has no line for a partnership's sales, so a stated
 * partnership share there is a gap: the partner adds it to its own sales by
 * kind (::c-partnerships-and-limited-liability-companies::b02).
 */
export function partBSalesTotal(lines: SalesLines): FactorRow {
  const row = factorRow(
    sum(lines.tangibleEverywhere, lines.otherReceiptsEverywhere),
    sum(tangibleCalifornia(lines), lines.otherReceiptsCaliforniaTotal),
  );
  if (lines.partnershipEverywhere === 0 && lines.partnershipCalifornia === 0) return row;
  return {
    ...row,
    share: {
      kind: "gap",
      reason:
        "Part B has no line for a partnership's sales: state the partnership share inside the kinds of sales (lines 3 to 3c).",
    },
  };
}

/* One owned row: the average of its beginning and end original cost, in whole dollars. */
export function averageValue(row: CaOwnedPropertyRow | undefined): {
  everywhere: number;
  california: number;
} {
  if (row === undefined) return { everywhere: 0, california: 0 };
  const average = (values: { beginning: number; end: number }) =>
    roundDollars((values.beginning + values.end) / YEAR_ENDS);
  return { everywhere: average(row.everywhere), california: average(row.california) };
}

/* The rented property row: eight times the net annual rent. */
export function rentedValue(property: CaApportionmentProperty | undefined): {
  everywhere: number;
  california: number;
} {
  const rent = property?.rentedNetAnnualRent;
  if (rent === undefined) return { everywhere: 0, california: 0 };
  return {
    everywhere: roundDollars(rent.everywhere * RENTED_PROPERTY_MULTIPLIER),
    california: roundDollars(rent.california * RENTED_PROPERTY_MULTIPLIER),
  };
}

export const OWNED_PROPERTY_ROWS = [
  "inventory",
  "buildings",
  "machineryAndEquipment",
  "furnitureAndFixtures",
  "land",
  "otherTangible",
] as const;
export type OwnedPropertyRowName = (typeof OWNED_PROPERTY_ROWS)[number];

/* Part B line 1 "Total property": the six owned rows and the rented row. */
export function propertyTotal(property: CaApportionmentProperty | undefined): FactorRow {
  const rows = [
    ...OWNED_PROPERTY_ROWS.map((name) => averageValue(property?.[name])),
    rentedValue(property),
  ];
  return factorRow(
    sum(...rows.map((row) => row.everywhere)),
    sum(...rows.map((row) => row.california)),
  );
}

/* Part B line 2 "Total payroll". */
export function payrollTotal(payroll: { everywhere: number; california: number } | undefined) {
  return factorRow(roundDollars(payroll?.everywhere ?? 0), roundDollars(payroll?.california ?? 0));
}

/* Part B lines 4 and 5, or the gap of a factor. */
export type PartBResult =
  { kind: "percent"; totalPercent: number; percent: number } | { kind: "gap"; reason: string };

/*
 * Part B's denominator. For 2025 an individual reaches Part B only for an
 * agricultural or extractive business (R&TC 25128(c)(2),
 * ca-rtc-2025::sec::s25128::c), and "For agricultural and extractive business
 * activities, the denominator is three (property, payroll, and sales)"
 * (ca-100-sched-r-inst-2025::sec::h-computation-of-apportionment-percentage::b01),
 * as the form says ("Divide line 4 by 3") and R&TC 25128(b) ("the denominator
 * of which is three"). The instructions' "zero balances ... will not be
 * included" rule is for the other three-factor businesses.
 */
export const PART_B_FACTORS = 3;

/*
 * Line 4: "Add the percentages in column (c)." Line 5: "Divide line 4 by 3"
 * (the form). A factor with nothing in either column has no column (c) and
 * adds nothing to line 4, but it still counts in the denominator.
 */
export function partBPercent(rows: readonly FactorRow[]): PartBResult {
  const gap = rows.find((row) => row.share.kind === "gap")?.share;
  if (gap?.kind === "gap") return gap;
  const percents = rows.flatMap((row) => (row.share.kind === "percent" ? [row.share.percent] : []));
  if (percents.length === 0) {
    return {
      kind: "gap",
      reason: "Property, payroll and sales are all zero: no factor to average.",
    };
  }
  const totalPercent = roundToPlaces(sum(...percents), PERCENT_PLACES);
  return {
    kind: "percent",
    totalPercent,
    percent: roundToPlaces(totalPercent / PART_B_FACTORS, PERCENT_PLACES),
  };
}

/* Every figure of one Schedule R. */
export interface ScheduleRFigures {
  formula: "single_sales" | "three_factor";
  sales: SalesLines;
  partATotal: FactorRow;
  property: FactorRow;
  payroll: FactorRow;
  partBSales: FactorRow;
  partB: PartBResult;
  /* Line 17, whole dollars. */
  businessIncome: number;
  /* Line 18a, or the gap of the factor. */
  apportionment: { kind: "percent"; percent: number } | { kind: "gap"; reason: string };
  /* Line 18b, or undefined with the gap of line 18a. */
  apportioned?: number;
}

/* Line 18b: "Multiply line 17 by line 18a" (the form), line 18a as printed. */
export function apportionedIncome(businessIncome: number, percent: number): number {
  return roundDollars((businessIncome * percent) / PERCENT_SCALE);
}

/* The figures of one business. */
export function scheduleRFigures(value: CaApportioningBusinessFactValue): ScheduleRFigures {
  const sales = salesLines(value.sales);
  /*
   * DECISION (2026-11-29, by the author, schedule-r-ca-1): a business with more
   * than half of its gross business receipts from qualified business activities
   * uses Part B, for every individual. Text A: "If an apportioning trade or
   * business is (1) operating as a sole proprietorship owned by a nonresident
   * individual ... the single-sales factor formula must be used"
   * (ca-100-sched-r-inst-2025::sec::b-individuals::b02). Text B: "Any
   * apportioning trade or business, under R&TC Section 25128(b), that derives
   * more than 50 percent of its 'gross business receipts' from conducting one
   * or more qualified business activities, shall apportion its business income
   * to California by using the three-factor formula" (::g-sales-factor::b02).
   * The engine follows Text B: it is the specific rule for those activities,
   * and R&TC 25128.7 (ca-rtc-2025::sec::s25128.7::text) leaves them out of the
   * single-sales factor.
   */
  const formula = value.qualifiedBusinessActivity ? "three_factor" : "single_sales";
  const partA = partATotal(sales);
  const property = propertyTotal(value.property);
  const payroll = payrollTotal(value.payroll);
  const partBSales = partBSalesTotal(sales);
  const partB = partBPercent([property, payroll, partBSales]);
  const chosen = formula === "single_sales" ? partA.share : partB;
  const apportionment =
    chosen.kind === "percent"
      ? { kind: "percent" as const, percent: chosen.percent }
      : { kind: "gap" as const, reason: chosen.kind === "gap" ? chosen.reason : "" };
  const businessIncome = roundDollars(value.businessIncome);
  return {
    formula,
    sales,
    partATotal: partA,
    property,
    payroll,
    partBSales,
    partB,
    businessIncome,
    apportionment,
    apportioned:
      apportionment.kind === "percent"
        ? apportionedIncome(businessIncome, apportionment.percent)
        : undefined,
  };
}

/*
 * A percentage in the form's two boxes: three digits before the point, four
 * after. The whole part fills all three boxes ("035"), because a comb field
 * prints from the left and "35" would read as 35_ (QUESTIONS.md).
 */
const WHOLE_DIGITS = 3;
export function percentBoxes(percent: number): { whole: string; decimals: string } {
  const whole = wholePart(percent);
  const decimals = roundToPlaces((percent - whole) * 10 ** PERCENT_PLACES, 0);
  return {
    whole: String(whole).padStart(WHOLE_DIGITS, "0"),
    decimals: String(decimals).padStart(PERCENT_PLACES, "0"),
  };
}
