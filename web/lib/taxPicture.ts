/*
 * Pure derivation of the homescreen "Your tax picture" dashboard from an
 * ingested prior-year return (tax_facts under prior_year_return.*).
 * Zero DB imports so unit tests run standalone under Vitest.
 */

import { formatWholeDollars } from "./format";

export interface StoredForm1040 {
  returnYear?: number;
  filingStatus?: string;
  itemized?: boolean;
  digitalAssets?: boolean;
  lines?: Record<string, number | undefined>;
}

export interface StoredForm540 {
  returnYear?: number;
  returnForm?: string;
  lines?: Record<string, number | undefined>;
}

export interface StoredSchedule1 {
  line1?: number;
  line2a?: number;
  line3?: number;
  line4?: number;
  line5?: number;
  line6?: number;
  line7?: number;
  line8z?: number;
  line10?: number;
}

export interface StoredScheduleA {
  line14?: number;
  line17?: number;
}

export interface StoredRecurringSources {
  formsPresent?: string[];
  hasForeignAccounts?: boolean;
  hasHouseholdEmployee?: boolean;
}

export interface PriorYearFactsInput {
  form1040?: StoredForm1040 | null;
  schedule1?: StoredSchedule1 | null;
  form540?: StoredForm540 | null;
  scheduleA?: StoredScheduleA | null;
  recurringSources?: StoredRecurringSources | null;
}

export type ChartTone = "accent" | "ok" | "warn" | "muted";

export interface IncomeSegment {
  label: string;
  amount: number;
  sharePct: number;
  tone: ChartTone;
}

export interface TaxRateBar {
  label: string;
  ratePct: number;
  taxAmount: number;
  tone: ChartTone;
}

export interface JurisdictionPayment {
  label: string;
  tax: number;
  paid: number;
  refund: number | null;
  owed: number | null;
  appliedNextYear: number | null;
}

export interface TaxPictureData {
  year: number;
  filingStatusLabel: string | null;
  financialSummary: string;
  taxSummary: string;
  agi: number;
  totalIncome: number | null;
  taxableIncome: number | null;
  deductionAmount: number | null;
  itemized: boolean | null;
  incomeSegments: IncomeSegment[];
  capitalLossNote: number | null;
  rates: TaxRateBar[];
  combinedEffectiveRate: number | null;
  combinedTax: number | null;
  afterTaxIncome: number | null;
  payments: JurisdictionPayment[];
  charitableTotal: number | null;
  signals: string[];
}

/** Whose return the two paragraphs talk about: the reader's own, or another person's. */
export type PictureOwner = "you" | "other";

const WORDS_FOR: Record<PictureOwner, { they: string; They: string; Their: string }> = {
  you: { they: "you", They: "You", Their: "Your" },
  other: { they: "they", They: "They", Their: "Their" },
};

const FILING_STATUS_LABELS: Record<string, string> = {
  single: "Single",
  married_filing_jointly: "Married Filing Jointly",
  married_filing_separately: "Married Filing Separately",
  head_of_household: "Head of Household",
  qualifying_surviving_spouse: "Qualifying Surviving Spouse",
};

function num(lines: Record<string, number | undefined> | undefined, key: string): number | null {
  const val = lines?.[key];
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

function appendSchedule1Income(
  positive: Array<{ label: string; amount: number; tone: ChartTone }>,
  otherFallback: number,
  schedule1: StoredSchedule1 | null | undefined,
): void {
  if (!schedule1) {
    if (otherFallback > 0) {
      positive.push({ label: "Other income", amount: otherFallback, tone: "muted" });
    }
    return;
  }
  const biz = schedule1.line3 ?? 0;
  const rentalsK1 = schedule1.line5 ?? 0;
  const misc =
    (schedule1.line1 ?? 0) +
    (schedule1.line2a ?? 0) +
    (schedule1.line4 ?? 0) +
    (schedule1.line6 ?? 0) +
    (schedule1.line7 ?? 0) +
    (schedule1.line8z ?? 0);
  if (biz > 0) positive.push({ label: "Business (Sched C)", amount: biz, tone: "ok" });
  if (rentalsK1 > 0) {
    positive.push({ label: "Rentals & K-1s (Sched E)", amount: rentalsK1, tone: "warn" });
  }
  if (misc > 0) positive.push({ label: "Other Schedule 1", amount: misc, tone: "muted" });
  if (biz === 0 && rentalsK1 === 0 && misc === 0 && otherFallback > 0) {
    positive.push({ label: "Other income", amount: otherFallback, tone: "muted" });
  }
}

function buildIncomeSegments(
  lines: Record<string, number | undefined>,
  schedule1?: StoredSchedule1 | null,
): {
  segments: IncomeSegment[];
  capitalLossNote: number | null;
} {
  const wages = num(lines, "line1z") ?? 0;
  const invest = (num(lines, "line2b") ?? 0) + (num(lines, "line3b") ?? 0);
  const capGainRaw = num(lines, "line7") ?? 0;
  const retirement =
    (num(lines, "line4b") ?? 0) + (num(lines, "line5b") ?? 0) + (num(lines, "line6b") ?? 0);
  const other = num(lines, "line8") ?? 0;

  const positive: Array<{ label: string; amount: number; tone: ChartTone }> = [];
  if (wages > 0) positive.push({ label: "Wages", amount: wages, tone: "accent" });
  if (capGainRaw > 0) positive.push({ label: "Capital gains", amount: capGainRaw, tone: "ok" });
  if (invest > 0) positive.push({ label: "Interest & dividends", amount: invest, tone: "warn" });
  if (retirement > 0) {
    positive.push({ label: "Retirement & SS", amount: retirement, tone: "muted" });
  }
  appendSchedule1Income(positive, other, schedule1);

  const total = positive.reduce((sum, seg) => sum + seg.amount, 0);
  const segments: IncomeSegment[] = positive.map((seg) => ({
    ...seg,
    sharePct: total > 0 ? Math.round((seg.amount / total) * 1000) / 10 : 0,
  }));
  return { segments, capitalLossNote: capGainRaw < 0 ? capGainRaw : null };
}

function addJurisdiction(
  rates: TaxRateBar[],
  payments: JurisdictionPayment[],
  entry: {
    label: string;
    tax: number | null;
    rateBase: number;
    paid: number;
    refund: number | null;
    owed: number | null;
    appliedNextYear: number | null;
    tone: ChartTone;
  },
): void {
  if (entry.tax === null) return;
  if (entry.rateBase > 0) {
    rates.push({
      label: entry.label,
      ratePct: Math.round((entry.tax / entry.rateBase) * 1000) / 10,
      taxAmount: entry.tax,
      tone: entry.tone,
    });
  }
  payments.push({
    label: entry.label,
    tax: entry.tax,
    paid: entry.paid,
    refund: entry.refund,
    owed: entry.owed,
    appliedNextYear: entry.appliedNextYear,
  });
}

/* Line 33 is the total payments. A reading without it has the two largest parts. */
function federalPaid(lines: Record<string, number | undefined> | undefined): number {
  const total = num(lines, "line33");
  if (total !== null) return total;
  return (num(lines, "line25d") ?? 0) + (num(lines, "line26") ?? 0);
}

/*
 * Line 34 is the overpayment, not the refund: the part on line 36 goes to next year's
 * estimated tax, and only the rest (line 35a) comes back.
 */
function federalRefund(lines: Record<string, number | undefined> | undefined): number | null {
  const refunded = num(lines, "line35a");
  if (refunded !== null) return refunded;
  const overpaid = num(lines, "line34");
  if (overpaid === null) return null;
  return overpaid - (num(lines, "line36") ?? 0);
}

function buildRatesAndPayments(
  f1040: StoredForm1040,
  f540: StoredForm540 | null | undefined,
  agi: number,
): {
  rates: TaxRateBar[];
  payments: JurisdictionPayment[];
  combinedTax: number | null;
  combinedEffectiveRate: number | null;
  afterTaxIncome: number | null;
} {
  const fedTax = num(f1040.lines, "line24");
  const caAgi = num(f540?.lines, "line17");
  const caTax = num(f540?.lines, "line64");
  const rates: TaxRateBar[] = [];
  const payments: JurisdictionPayment[] = [];

  addJurisdiction(rates, payments, {
    label: "Federal",
    tax: fedTax,
    rateBase: agi,
    paid: federalPaid(f1040.lines),
    refund: federalRefund(f1040.lines),
    owed: num(f1040.lines, "line37"),
    appliedNextYear: num(f1040.lines, "line36"),
    tone: "accent",
  });
  addJurisdiction(rates, payments, {
    label: "California",
    tax: caTax,
    rateBase: caAgi && caAgi > 0 ? caAgi : agi,
    paid: (num(f540?.lines, "line71") ?? 0) + (num(f540?.lines, "line73") ?? 0),
    refund: num(f540?.lines, "line97"),
    owed: num(f540?.lines, "line100"),
    appliedNextYear: num(f540?.lines, "line98"),
    tone: "warn",
  });

  const combinedTax = fedTax !== null ? fedTax + (caTax ?? 0) : caTax;
  const combinedEffectiveRate =
    combinedTax !== null && agi > 0 ? Math.round((combinedTax / agi) * 1000) / 10 : null;
  if (fedTax !== null && caTax !== null && combinedEffectiveRate !== null && combinedTax !== null) {
    rates.push({
      label: "Combined",
      ratePct: combinedEffectiveRate,
      taxAmount: combinedTax,
      tone: "ok",
    });
  }
  const afterTaxIncome = combinedTax !== null ? agi - combinedTax : null;
  return { rates, payments, combinedTax, combinedEffectiveRate, afterTaxIncome };
}

function buildSignals(
  f1040: StoredForm1040,
  f540: StoredForm540 | null | undefined,
  recurring: StoredRecurringSources | null | undefined,
): string[] {
  const forms = new Set(recurring?.formsPresent ?? []);
  const signals: string[] = [];
  if (f540) signals.push("CA Form 540");
  if (forms.has("schedule_d") || forms.has("form_8949") || num(f1040.lines, "line7")) {
    signals.push("Investment sales");
  }
  if (f1040.digitalAssets === true) signals.push("Digital assets / crypto");
  if (forms.has("schedule_c")) signals.push("Schedule C");
  if (forms.has("schedule_e")) signals.push("Schedule E");
  if (recurring?.hasForeignAccounts) signals.push("Foreign accounts");
  if (recurring?.hasHouseholdEmployee) signals.push("Household employee");
  return signals;
}

/* How the federal return ended: applied to next year, refunded, or a balance due. */
function settlementSentence(
  payment: JurisdictionPayment | undefined,
  year: number,
  Their: string,
): string {
  if (payment?.appliedNextYear) {
    return ` ${formatWholeDollars(payment.appliedNextYear)} of federal overpayment was applied toward ${year + 1}.`;
  }
  if (payment?.refund) {
    return ` ${Their} federal return ended with a ${formatWholeDollars(payment.refund)} refund.`;
  }
  if (payment?.owed) {
    return ` ${Their} federal balance due was ${formatWholeDollars(payment.owed)}.`;
  }
  return "";
}

function buildSummaries(params: {
  year: number;
  agi: number;
  deductionAmount: number | null;
  itemized: boolean | null;
  segments: IncomeSegment[];
  rates: TaxRateBar[];
  combinedEffectiveRate: number | null;
  afterTaxIncome: number | null;
  payments: JurisdictionPayment[];
  owner: PictureOwner;
}): { financialSummary: string; taxSummary: string } {
  const { year, agi, deductionAmount, itemized, segments, rates, combinedEffectiveRate } = params;
  const words = WORDS_FOR[params.owner];
  const top = [...segments].sort((left, right) => right.amount - left.amount);
  const driverText =
    top.length >= 2
      ? `led by ${top[0].label.toLowerCase()} (${top[0].sharePct.toFixed(0)}%) and ${top[1].label.toLowerCase()} (${top[1].sharePct.toFixed(0)}%)`
      : top.length === 1
        ? `primarily from ${top[0].label.toLowerCase()}`
        : "";
  const dedLabel = itemized === true ? "itemized" : itemized === false ? "standard" : "";
  const dedClause =
    deductionAmount !== null
      ? ` ${words.They} took the ${dedLabel ? `${dedLabel} ` : ""}deduction of ${formatWholeDollars(deductionAmount)}.`
      : "";
  const financialSummary = `In ${year} ${words.they} reported ${formatWholeDollars(agi)} in adjusted gross income${driverText ? `, ${driverText}` : ""}.${dedClause}`;

  const fedRate = rates.find((item) => item.label === "Federal");
  const caRate = rates.find((item) => item.label === "California");
  const rateDetail =
    fedRate && caRate
      ? `${combinedEffectiveRate?.toFixed(1)}% combined (${fedRate.ratePct.toFixed(1)}% federal · ${caRate.ratePct.toFixed(1)}% CA)`
      : fedRate
        ? `${fedRate.ratePct.toFixed(1)}% (federal)`
        : null;
  const fedPay = params.payments.find((item) => item.label === "Federal");
  const settlement = settlementSentence(fedPay, year, words.Their);
  const afterTaxClause =
    params.afterTaxIncome !== null
      ? `, leaving roughly ${formatWholeDollars(params.afterTaxIncome)} after income tax`
      : "";
  const taxSummary = rateDetail
    ? `${words.Their} ${year} effective income tax rate was ${rateDetail}${afterTaxClause}.${settlement}`
    : `The ${year} return is read.${settlement}`;
  return { financialSummary, taxSummary };
}

export function buildTaxPicture(
  input: PriorYearFactsInput,
  owner: PictureOwner = "you",
): TaxPictureData | null {
  const f1040 = input.form1040;
  if (!f1040?.lines) return null;
  const agi = num(f1040.lines, "line11");
  if (agi === null) return null;

  const year = f1040.returnYear ?? 2024;
  const { segments, capitalLossNote } = buildIncomeSegments(f1040.lines, input.schedule1);
  const { rates, payments, combinedTax, combinedEffectiveRate, afterTaxIncome } =
    buildRatesAndPayments(f1040, input.form540, agi);
  const deductionAmount = num(f1040.lines, "line12");
  const itemized = typeof f1040.itemized === "boolean" ? f1040.itemized : null;
  const { financialSummary, taxSummary } = buildSummaries({
    year,
    agi,
    deductionAmount,
    itemized,
    segments,
    rates,
    combinedEffectiveRate,
    afterTaxIncome,
    payments,
    owner,
  });

  return {
    year,
    filingStatusLabel: f1040.filingStatus
      ? (FILING_STATUS_LABELS[f1040.filingStatus] ?? f1040.filingStatus)
      : null,
    financialSummary,
    taxSummary,
    agi,
    totalIncome: num(f1040.lines, "line9"),
    taxableIncome: num(f1040.lines, "line15"),
    deductionAmount,
    itemized,
    incomeSegments: segments,
    capitalLossNote,
    rates,
    combinedEffectiveRate,
    combinedTax,
    afterTaxIncome,
    payments,
    charitableTotal: typeof input.scheduleA?.line14 === "number" ? input.scheduleA.line14 : null,
    signals: buildSignals(f1040, input.form540, input.recurringSources),
  };
}
