/*
 * The module CA_RTC_18031_InstallmentLikeKind as the sweep uses it: the compiled module, its facts from an
 * installment sale fact or an exchange fact, and its snapshot from the engine's forms FTB 3805E and FTB 3840.
 * sweep18031.ts says where each field comes from.
 */

import type {
  CaLikeKindExchangeFactValue,
  InstallmentSaleFactValue,
  LikeKindExchangeFactValue,
} from "../../../../engine/src/facts/index.js";
import { num, optNum, str } from "../../scripts/sweepHelpers.js";
import {
  loadModules,
  toDafny,
  violationsOf,
  type Fields,
  type Violation,
} from "./californiaReturns.js";

const dafny = loadModules(["CA__RTC__18031__InstallmentLikeKind"]);
const module18031 = dafny.CA__RTC__18031__InstallmentLikeKind;
export const rules = module18031.__default;

const TAX_YEAR = 2025;
const PLACES = 4;
export const int = (value: number): any => toDafny(dafny, value);
const sequence = (items: unknown[]): unknown => dafny._dafny.Seq.of(...items);

/* === Dates and amounts === */

export const yearOf = (date: string): number => Number(date.slice(0, 4));

const toDate = (date: string): unknown =>
  module18031.Date.create_Date(...date.split("-").map((part) => int(Number(part))));

/* === An installment sale === */

export type PropertyUse = "CapitalAsset" | "Section1231Property" | "OrdinaryProperty";
export type ResaleException =
  "NoException" | "StockToTheIssuer" | "InvoluntaryConversion" | "AfterADeath" | "NoTaxAvoidance";

export interface Resale {
  date: string;
  amountRealized: number;
  exception: ResaleException;
}

export interface RelatedPerson {
  depreciableForBuyer: boolean;
  controlledEntity: boolean;
  saleNotToAvoidTax: boolean;
  marketableSecurities: boolean;
  resale?: Resale;
}

export interface Sale {
  dateSold: string;
  use: PropertyUse;
  sellingPrice: number;
  debtsBuyerAssumed: number;
  californiaBasis: number;
  californiaDepreciation: number;
  sellingExpenses: number;
  recaptureIncome: number;
  homeGainExcluded: number;
  paymentsThisYear: number;
  paymentsBeforeThisYear: number;
  treatedAsReceivedNotYetPaid: number;
  otherRecaptureLeft: number;
  buyer?: RelatedPerson;
}

function buyerToDafny(buyer: RelatedPerson | undefined): unknown {
  if (buyer === undefined) return module18031.Buyer.create_NotRelated();
  const { resale } = buyer;
  return module18031.Buyer.create_RelatedPerson(
    buyer.depreciableForBuyer,
    buyer.controlledEntity,
    buyer.saleNotToAvoidTax,
    buyer.marketableSecurities,
    resale === undefined
      ? module18031.Resale.create_NotResold()
      : module18031.Resale.create_ResoldThisYear(
          toDate(resale.date),
          int(resale.amountRealized),
          module18031.ResaleException[`create_${resale.exception}`](),
        ),
  );
}

export const saleToDafny = ({ dateSold, use, buyer, ...amounts }: Sale): unknown =>
  module18031.Sale.create_Sale(
    toDate(dateSold),
    module18031.PropertyUse[`create_${use}`](),
    ...[
      amounts.sellingPrice,
      amounts.debtsBuyerAssumed,
      amounts.californiaBasis,
      amounts.californiaDepreciation,
      amounts.sellingExpenses,
      amounts.recaptureIncome,
      amounts.homeGainExcluded,
      amounts.paymentsThisYear,
      amounts.paymentsBeforeThisYear,
      amounts.treatedAsReceivedNotYetPaid,
      amounts.otherRecaptureLeft,
    ].map(int),
    buyerToDafny(buyer),
  );

/*
 * IRC § 1231(b)(1) and (3): held more than 1 year; cattle and horses 24 months or more, other livestock 12
 * months or more, and never poultry.
 */
const LIVESTOCK_YEARS: Record<string, number | undefined> = {
  cattle_or_horse: 2,
  other_livestock: 1,
};

function isSection1231Property(sale: InstallmentSaleFactValue): boolean {
  if (sale.use !== "business" || sale.animal === "poultry") return false;
  if (sale.dateAcquired === "INHERITED") return true;
  const years = sale.animal === undefined ? 1 : (LIVESTOCK_YEARS[sale.animal] ?? 1);
  const anniversary = `${yearOf(sale.dateAcquired) + years}${sale.dateAcquired.slice(4)}`;
  return sale.animal === undefined ? sale.dateSold > anniversary : sale.dateSold >= anniversary;
}

const EXCEPTIONS: Record<string, ResaleException> = {
  stock_to_issuer: "StockToTheIssuer",
  involuntary_conversion: "InvoluntaryConversion",
  after_death: "AfterADeath",
};

/* Line 29e asks what the Franchise Tax Board accepts, so the federal answer does not count. */
function exceptionOf(sale: InstallmentSaleFactValue): ResaleException {
  const stated = sale.relatedParty?.secondDisposition?.exception;
  if (stated === undefined) return "NoException";
  if (stated !== "no_tax_avoidance") return EXCEPTIONS[stated] ?? "NoException";
  return sale.california?.noTaxAvoidanceEstablished === true ? "NoTaxAvoidance" : "NoException";
}

function buyerOf(sale: InstallmentSaleFactValue): RelatedPerson | undefined {
  const party = sale.relatedParty;
  if (party === undefined) return undefined;
  const second = party.resoldThisYear ? party.secondDisposition : undefined;
  return {
    depreciableForBuyer: party.depreciableInBuyersHands === true,
    controlledEntity: party.section1239RelatedPerson === true,
    saleNotToAvoidTax: party.depreciableSaleNoTaxAvoidance === true,
    marketableSecurities: party.marketableSecurities === true,
    resale: second && {
      date: second.date,
      amountRealized: second.amountRealized,
      exception: exceptionOf(sale),
    },
  };
}

const USES: Record<string, PropertyUse> = {
  capital_asset: "CapitalAsset",
  business: "OrdinaryProperty",
  ordinary: "OrdinaryProperty",
};

/* Each absent amount is 0, and each absent California amount is the federal one. */
export function saleOf(sale: InstallmentSaleFactValue): Sale {
  if (sale.sellingPrice === undefined) throw new Error("the sale states no price");
  const own = sale.california ?? {};
  const later = yearOf(sale.dateSold) < TAX_YEAR;
  return {
    dateSold: sale.dateSold,
    use: isSection1231Property(sale) ? "Section1231Property" : USES[sale.use],
    sellingPrice: sale.sellingPrice,
    debtsBuyerAssumed: sale.liabilitiesAssumed ?? 0,
    californiaBasis: own.costOrOtherBasis ?? sale.costOrOtherBasis,
    californiaDepreciation: own.depreciationAllowed ?? sale.depreciationAllowed ?? 0,
    sellingExpenses: sale.expensesOfSale ?? 0,
    recaptureIncome: own.recaptureIncome ?? sale.recaptureIncome ?? 0,
    homeGainExcluded: own.excludedGain ?? sale.excludedGain ?? 0,
    paymentsThisYear: sale.paymentsThisYear,
    paymentsBeforeThisYear: later ? (sale.paymentsPriorYears ?? 0) : 0,
    treatedAsReceivedNotYetPaid: sale.paymentsTreatedAsReceivedEarlier ?? 0,
    otherRecaptureLeft: sale.remainingRecapture ?? 0,
    buyer: buyerOf(sale),
  };
}

/* === A sale on the return === */

export type Lines = Record<string, number>;
export interface SaleOnReturn {
  lines: Lines;
  /* Line 19 as printed: 0.6800 is 6800 with 4 places. */
  line19: { digits: number; places: number };
  partIII?: Lines;
}

const PART_I_AND_II = [
  ...[
    "line5",
    "line6",
    "line7",
    "line8",
    "line9",
    "line10",
    "line11",
    "line12",
    "line13",
    "line14",
  ],
  ...["line15", "line16", "line17", "line18"],
];
const AFTER_LINE_19 = ["line20", "line21", "line22", "line23", "line24", "line25", "line26"];
const PART_III = ["line30", "line31", "line32", "line33", "line34", "line35", "line36", "line37"];
export const SALE_LINES = [...PART_I_AND_II, ...AFTER_LINE_19];

const amountsOf = (names: string[], lines: Lines): unknown[] =>
  names.map((name) => int(lines[name] ?? 0));

export function saleOnReturnToDafny(sale: SaleOnReturn | undefined): unknown {
  const { SaleOnReturn: Kind, PartIII, Percentage } = module18031;
  if (sale === undefined) return Kind.create_NothingThisYear();
  return Kind.create_OnForm3805E(
    ...amountsOf(PART_I_AND_II, sale.lines),
    Percentage.create_Percentage(int(sale.line19.digits), int(sale.line19.places)),
    ...amountsOf(AFTER_LINE_19, sale.lines),
    sale.partIII === undefined
      ? PartIII.create_NotCompleted()
      : PartIII.create_Completed(...amountsOf(PART_III, sale.partIII)),
  );
}

export const FORM_3805E: Record<string, string> = {
  line5: "0.line.5_selling_price",
  line6: "0.line.6_debts_buyer_assumed",
  line7: "0.line.7_selling_price_less_debts",
  line8: "0.line.8_cost_or_other_basis",
  line9: "0.line.9_depreciation_allowed",
  line10: "0.line.10_adjusted_basis",
  line11: "0.line.11_expenses_of_sale",
  line12: "0.line.12_income_recapture",
  line13: "0.line.13_basis_expenses_recapture_total",
  line14: "0.line.14_selling_price_less_total",
  line15: "0.line.15_main_home_excluded_gain",
  line16: "0.line.16_gross_profit",
  line17: "0.line.17_debts_over_basis",
  line18: "0.line.18_contract_price",
  line19: "0.line.19_gross_profit_percentage",
  line20: "0.line.20_year_of_sale_debts_over_basis",
  line21: "0.line.21_payments_received_during_year",
  line22: "0.line.22_payments_total",
  line23: "1.line.23_payments_received_prior_years",
  line24: "1.line.24_installment_sale_income",
  line25: "1.line.25_ordinary_income_recapture",
  line26: "1.line.26_installment_income_less_recapture",
  line30: "1.line.30_related_party_selling_price",
  line31: "1.line.31_contract_price_first_sale",
  line32: "1.line.32_smaller_of_line_30_or_31",
  line33: "1.line.33_total_payments_received",
  line34: "1.line.34_line_32_less_payments",
  line35: "1.line.35_related_party_installment_income",
  line36: "1.line.36_ordinary_income_recapture",
  line37: "1.line.37_related_party_income_less_recapture",
};

const on = (form: string, suffix: string): string => `${form}.${suffix}`;
const read = (form: string, ids: Record<string, string>, fields: Fields, names: string[]): Lines =>
  Object.fromEntries(names.map((name) => [name, num(fields, on(form, ids[name]))]));

/* "0.6800" → 6800 and 4 places. */
export function percentageOf(printed: string): { digits: number; places: number } {
  const [whole, decimals = ""] = printed.split(".");
  return { digits: Number(`${whole}${decimals}`), places: decimals.length };
}

export const present = (form: string, ids: Record<string, string>, fields: Fields, name: string) =>
  optNum(fields, on(form, ids[name])) !== undefined;

const F3805E = "form-3805e";
export function readForm3805E(fields: Fields): SaleOnReturn {
  const partIII = PART_III.some((name) => present(F3805E, FORM_3805E, fields, name));
  return {
    lines: read(F3805E, FORM_3805E, fields, SALE_LINES),
    line19: percentageOf(str(fields, on(F3805E, FORM_3805E.line19))),
    partIII: partIII ? read(F3805E, FORM_3805E, fields, PART_III) : undefined,
  };
}

/* The key lines of one form: a blank one is a failure. Line 23 is blank in the year of sale. */
export function blankLines3805E(fields: Fields, yearOfSale: boolean, resold: boolean): string[] {
  const names = [
    ...(yearOfSale ? PART_I_AND_II : ["line23"]),
    ...AFTER_LINE_19.filter((name) => name !== "line23"),
    ...(resold ? PART_III : []),
  ];
  const blank = names.filter((name) => !present(F3805E, FORM_3805E, fields, name));
  return str(fields, on(F3805E, FORM_3805E.line19)) === "" ? [...blank, "line19"] : blank;
}

/* === An exchange === */

export type StatusName = "Single" | "MFJ" | "MFS" | "HOH" | "QSS";
export interface PersonalProperty {
  dateReceived: string;
  filingStatus: StatusName;
  adjustedGrossIncome: number;
}

export interface Exchange {
  /* Absent: real property. */
  personalProperty?: PersonalProperty;
  dateGivenUp: string;
  givenUpInCalifornia: boolean;
  receivedInCalifornia: boolean;
  soldInATaxableTransaction: boolean;
  relatedPersonOrTaxpayerDisposed: boolean;
  dispositionDoesNotCount: boolean;
  valueReceived: number;
  cashReceived: number;
  otherPropertyReceived: number;
  debtsOtherPartyAssumed: number;
  debtsTaxpayerAssumed: number;
  cashPaid: number;
  otherPropertyGivenValue: number;
  otherPropertyGivenBasis: number;
  exchangeExpenses: number;
  federalBasis: number;
  californiaBasis: number;
  homeGainExcluded: number;
  form8824Line15: number;
  form8824Line21: number;
  californiaLine21: number;
  apportionmentPercentage: number;
}

function propertyToDafny(personal: PersonalProperty | undefined): unknown {
  if (personal === undefined) return module18031.ExchangedProperty.create_RealProperty();
  return module18031.ExchangedProperty.create_PersonalProperty(
    toDate(personal.dateReceived),
    dafny.TaxCore.FilingStatus[`create_${personal.filingStatus}`](),
    int(personal.adjustedGrossIncome),
  );
}

export const exchangeToDafny = (exchange: Exchange): unknown =>
  module18031.Exchange.create_Exchange(
    propertyToDafny(exchange.personalProperty),
    toDate(exchange.dateGivenUp),
    exchange.givenUpInCalifornia,
    exchange.receivedInCalifornia,
    exchange.soldInATaxableTransaction,
    exchange.relatedPersonOrTaxpayerDisposed,
    exchange.dispositionDoesNotCount,
    ...[
      exchange.valueReceived,
      exchange.cashReceived,
      exchange.otherPropertyReceived,
      exchange.debtsOtherPartyAssumed,
      exchange.debtsTaxpayerAssumed,
      exchange.cashPaid,
      exchange.otherPropertyGivenValue,
      exchange.otherPropertyGivenBasis,
      exchange.exchangeExpenses,
      exchange.federalBasis,
      exchange.californiaBasis,
      exchange.homeGainExcluded,
      exchange.form8824Line15,
      exchange.form8824Line21,
      exchange.californiaLine21,
      exchange.apportionmentPercentage,
    ].map(int),
  );

export interface FederalAmounts {
  line15: number;
  line21: number;
}

/* `california21` is Form 8824 line 21 with California amounts. */
export function exchangeOf(
  federal: LikeKindExchangeFactValue,
  california: CaLikeKindExchangeFactValue,
  form8824: FederalAmounts,
  california21: number,
): Exchange {
  const related = federal.relatedParty;
  const other = federal.otherPropertyGivenUp;
  const disposed = related?.relatedPartyDisposed === true || related?.taxpayerDisposed === true;
  return {
    dateGivenUp: federal.givenUp.dateTransferred,
    givenUpInCalifornia: california.givenUp.inCalifornia,
    receivedInCalifornia: california.received.inCalifornia,
    soldInATaxableTransaction: california.recognizedIn2025,
    relatedPersonOrTaxpayerDisposed: disposed,
    dispositionDoesNotCount: disposed && related?.exception !== undefined,
    valueReceived: federal.received.fairMarketValue,
    cashReceived: federal.cashReceived ?? 0,
    otherPropertyReceived: federal.otherPropertyReceived?.fairMarketValue ?? 0,
    debtsOtherPartyAssumed: federal.givenUp.liabilitiesAssumedByOtherParty ?? 0,
    debtsTaxpayerAssumed: federal.received.liabilitiesAssumed ?? 0,
    cashPaid: federal.cashPaid ?? 0,
    otherPropertyGivenValue: other?.fairMarketValue ?? 0,
    otherPropertyGivenBasis: other?.adjustedBasis ?? 0,
    exchangeExpenses: federal.exchangeExpenses ?? 0,
    federalBasis: federal.givenUp.adjustedBasis,
    californiaBasis: california.givenUp.californiaAdjustedBasis ?? federal.givenUp.adjustedBasis,
    homeGainExcluded: federal.section121Exclusion ?? 0,
    form8824Line15: form8824.line15,
    form8824Line21: form8824.line21,
    californiaLine21: california21,
    apportionmentPercentage: Math.round((california.apportionmentPercent ?? 0) * 10 ** PLACES),
  };
}

export type FilingType = "Initial" | "Annual" | "Final";
export interface ExchangeOnReturn {
  questionB: FilingType;
  lines: Lines;
}

/* The lines of the snapshot, in its order. */
export const FORM_3840: Record<string, string> = {
  line7: "0.line.7_fmv_other_property_given_up",
  line8: "0.line.8_adjusted_basis_other_property",
  line9: "0.line.9_gain_loss_other_property",
  line10: "0.line.10_cash_and_other_property_received",
  line11: "0.line.11_fmv_like_kind_property_received",
  line12: "0.line.12_total_amount_received",
  line13: "0.line.13_adjusted_basis_like_kind_given_up",
  line14: "0.line.14_realized_gain_loss",
  line15: "0.line.15_smaller_of_line_10_or_14",
  line16: "0.line.16_ordinary_income_recapture",
  line17: "0.line.17_line_15_minus_line_16",
  line18: "0.line.18_recognized_gain",
  line19: "0.line.19_deferred_gain_loss",
  line20: "0.line.20_basis_like_kind_property_received",
  scheduleALine3: "1.line.3_consideration_sales_price_col_a",
  scheduleALine4: "1.line.4_selling_expenses_col_a",
  scheduleALine5: "1.line.5_amount_realized_col_a",
  scheduleALine6: "1.line.6_california_adjusted_basis_col_a",
  scheduleALine7: "1.line.7_realized_gain_loss_col_a",
  scheduleALine8: "1.line.8_california_sourced_deferred_gain",
  scheduleALine10: "1.line.10_allocation_deferred_gain_col_d",
};
export const EXCHANGE_LINES = [...Object.keys(FORM_3840), "scheduleALine11"];
/* Lines 7 to 9 are blank with no other property given up, and line 16 with no recapture. */
export const MAY_BE_BLANK_3840 = ["line7", "line8", "line9", "line16"];

const FILING_TYPES: Record<string, FilingType> = {
  initial: "Initial",
  annual: "Annual",
  final: "Final",
};

const F3840 = "form-3840";
export function readForm3840(fields: Fields): ExchangeOnReturn {
  const questionB = FILING_TYPES[str(fields, `${F3840}.0.header.b_filing_type`)];
  if (questionB === undefined) throw new Error("Question B is blank");
  const percentage = str(fields, `${F3840}.1.line.11_apportionment_percentage`);
  return {
    questionB,
    lines: {
      ...read(F3840, FORM_3840, fields, Object.keys(FORM_3840)),
      scheduleALine11: percentage === "" ? 0 : percentageOf(percentage).digits,
    },
  };
}

export const blankLines3840 = (fields: Fields): string[] =>
  Object.keys(FORM_3840).filter(
    (name) => !MAY_BE_BLANK_3840.includes(name) && !present(F3840, FORM_3840, fields, name),
  );

export function exchangeOnReturnToDafny(exchange: ExchangeOnReturn | undefined): unknown {
  const { ExchangeOnReturn: Kind, FilingType } = module18031;
  if (exchange === undefined) return Kind.create_NoForm3840();
  return Kind.create_OnForm3840(
    FilingType[`create_${exchange.questionB}`](),
    ...amountsOf(EXCHANGE_LINES, exchange.lines),
  );
}

/* === The check === */

export interface Totals {
  scheduleDLine1: number;
  scheduleD1Line4: number;
  scheduleD1Line10: number;
  scheduleD1Line15: number;
}
export const NO_TOTALS: Totals = {
  scheduleDLine1: 0,
  scheduleD1Line4: 0,
  scheduleD1Line10: 0,
  scheduleD1Line15: 0,
};

const totalsToDafny = (totals: Totals): unknown =>
  module18031.InstallmentTotals.create_InstallmentTotals(...Object.values(totals).map(int));

export interface Checked {
  sales: Array<{ facts: Sale; onReturn?: SaleOnReturn }>;
  totals: Totals;
  exchanges: Array<{ facts: Exchange; onReturn?: ExchangeOnReturn }>;
}

export const check = ({ sales, totals, exchanges }: Checked): Violation[] =>
  violationsOf(
    rules.Check__CA__RTC__18031(
      module18031.Facts.create_Facts(
        sequence(sales.map(({ facts }) => saleToDafny(facts))),
        sequence(exchanges.map(({ facts }) => exchangeToDafny(facts))),
      ),
      module18031.ReturnSnapshot.create_ReturnSnapshot(
        sequence(sales.map(({ onReturn }) => saleOnReturnToDafny(onReturn))),
        totalsToDafny(totals),
        sequence(exchanges.map(({ onReturn }) => exchangeOnReturnToDafny(onReturn))),
      ),
    ),
  );

/* === What the law gives, as a return === */

const numbersOf = (value: Record<string, any>, names: string[]): Lines =>
  Object.fromEntries(names.map((name) => [name, value[`dtor_${name}`].toNumber()]));

export type LawfulSale =
  { kind: "nothing" } | { kind: "whole"; gain: number } | { kind: "form"; form: SaleOnReturn };

export function lawfulSale(facts: Sale, places = PLACES): LawfulSale {
  const law = rules.LawfulSale(saleToDafny(facts), int(places));
  if (law.is_NothingThisYear) return { kind: "nothing" };
  if (law.is_ReportedInFull) return { kind: "whole", gain: law.dtor_gain.toNumber() };
  const partIII = law.dtor_partIII;
  return {
    kind: "form",
    form: {
      lines: numbersOf(law, SALE_LINES),
      line19: { digits: law.dtor_line19.dtor_digits.toNumber(), places },
      partIII: partIII.is_Completed ? numbersOf(partIII, PART_III) : undefined,
    },
  };
}

/* California property for property outside the state, and § 1031 puts the gain off in California. */
export const isPutOff = (facts: Exchange): boolean =>
  rules.Clause__18032__a__OutOfCalifornia(exchangeToDafny(facts));

function toForm3840(form: Record<string, any>): ExchangeOnReturn {
  const type = form.dtor_questionB;
  return {
    questionB: type.is_Initial ? "Initial" : type.is_Annual ? "Annual" : "Final",
    lines: numbersOf(form, EXCHANGE_LINES),
  };
}

export const lawfulExchange = (facts: Exchange): ExchangeOnReturn =>
  toForm3840(rules.LawfulForm3840(exchangeToDafny(facts)));

/* The form under the two readings for a former home that the module does not choose: the instructions'. */
export const exchangeAsInstructed = (facts: Exchange): ExchangeOnReturn =>
  toForm3840(
    rules.Form3840Read(
      exchangeToDafny(facts),
      module18031.HomeLimitReading.create_ExclusionComesOffTheMoneyOnly(),
      module18031.ExcludedGainReading.create_AllOfSide1Line19(),
    ),
  );

/* What one sale sends on, with the module's own routing. */
export function lawfulTotals(sales: Array<{ facts: Sale; onReturn?: SaleOnReturn }>): Totals {
  const totals = rules.LawfulTotals(
    sequence(sales.map(({ facts }) => saleToDafny(facts))),
    sequence(sales.map(({ onReturn }) => saleOnReturnToDafny(onReturn))),
  );
  return {
    scheduleDLine1: totals.dtor_scheduleDLine1.toNumber(),
    scheduleD1Line4: totals.dtor_scheduleD1Line4.toNumber(),
    scheduleD1Line10: totals.dtor_scheduleD1Line10.toNumber(),
    scheduleD1Line15: totals.dtor_scheduleD1Line15.toNumber(),
  };
}

export const wholeGainToDafny = (gain: number): unknown =>
  module18031.SaleOnReturn.create_ReportedInFull(int(gain));
