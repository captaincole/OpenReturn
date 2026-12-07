/*
 * Schedule O (Form 8865) pure rules: the gain recognized on each property
 * contributed, the rows of Part I by kind of property with their totals, and
 * Part III. Inputs are complete answers (answers.ts checks them); Part I
 * amounts are U.S. dollars.
 */

import type {
  ForeignIncomeCategory,
  PartnershipScheduleOTransfer,
  ScheduleOPropertyKind,
  Section704cMethod,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";

/* The Part I rows of each kind of property, with the catalog's row numbers (irs-8865-scho-face-2025::sec::face-part-i::b01). */
export const PART_I_ROWS: Record<ScheduleOPropertyKind, readonly number[]> = {
  cash: [1],
  stock_and_securities: [2, 3, 4, 5],
  inventory: [6, 7, 8, 9],
  tangible_business_property: [10, 11, 12, 13],
  intangible_197f9: [14, 15, 16, 17],
  intangible_other: [18, 19, 20, 21],
  other: [22, 23, 24, 25],
};

/* The kinds as the form prints them, for the supplemental lines. */
export const KIND_NAMES: Record<ScheduleOPropertyKind, string> = {
  cash: "Cash",
  stock_and_securities: "Stock, notes receivable and payable, and other securities",
  inventory: "Inventory",
  tangible_business_property: "Tangible property used in trade or business",
  intangible_197f9: "Intangible property described in section 197(f)(9)",
  intangible_other:
    "Intangible property, other than intangible property described in section 197(f)(9)",
  other: "Other property",
};

/* Part II has four rows (irs-8865-scho-face-2025::sec::face-part-ii::b01). */
export const PART_II_ROW_COUNT = 4;

/* Column (f) as printed: "traditional, traditional with curative allocations, or remedial" (irs-8865-inst-2025::sec::part-i-4::b02). */
export const METHOD_NAMES: Record<Section704cMethod, string> = {
  traditional: "Traditional",
  traditional_curative: "Traditional with curative allocations",
  remedial: "Remedial",
};

/* A property with every answer the form needs (answers.ts). */
export type Transfer = PartnershipScheduleOTransfer;

/* What decides whether section 721(a) nonrecognition applies to a property. */
export interface GainRules {
  /* Line 1a: a section 721(c) partnership (item H6 of Form 8865). */
  section721cPartnership: boolean;
  /* Line 1b: the gain deferral method was applied to the contribution. */
  gainDeferralApplied: boolean;
  /* Regulations section 1.721(c)-2(c). */
  deMinimisException: boolean;
  /* Section 721(b). */
  investmentCompanyPartnership: boolean;
  /* Section 904(f)(3) and (f)(5)(F): the losses not yet recaptured, in dollars. */
  foreignLossBalance: number;
  /* Section 904(f)(3) and (f)(5)(F) unrecaptured loss balances by section 904(d) FTC basket, in dollars. */
  foreignLossBalancesByCategory?: Partial<Record<ForeignIncomeCategory, number>>;
}

const isIntangible = (kind: ScheduleOPropertyKind): boolean =>
  kind === "intangible_197f9" || kind === "intangible_other";

/* "property with an FMV greater than its tax basis (appreciated property)" (part-i-4::b01), as printed in columns (c) and (d). */
export const isAppreciated = (transfer: Transfer): boolean =>
  transfer.kind !== "cash" &&
  roundDollars(transfer.fairMarketValue) > roundDollars(transfer.basis ?? 0);

/*
 * "If you contributed ... appreciated property, or intangible property,
 * provide the information required in columns (a) through (g) separately for
 * each item of property transferred ... For all other property contributed,
 * aggregate by the categories listed in Part I" (part-i-4::b01).
 */
export const isReportedSeparately = (transfer: Transfer): boolean =>
  isAppreciated(transfer) || isIntangible(transfer.kind);

/* The gain realized: the fair market value less the basis, each as printed; never below 0. */
export const realizedGain = (transfer: Transfer): number =>
  transfer.kind === "cash"
    ? 0
    : atLeast(0, roundDollars(transfer.fairMarketValue) - roundDollars(transfer.basis ?? 0));

/*
 * Gain deferral applies property-by-property (26 CFR 1.721(c)-3(b)) and
 * requires the remedial section 704(c) method or the ECI/treaty-waiver
 * alternative (26 CFR 1.721(c)-3(b)(1)(i)(A), (b)(1)(ii)).
 */
export function gainDeferralAppliesToTransfer(
  transfer: Transfer,
  partnershipApplied: boolean,
): boolean {
  const elected = transfer.gainDeferralApplied ?? partnershipApplied;
  return (
    elected &&
    (transfer.section704cMethod === "remedial" || transfer.effectivelyConnectedException === true)
  );
}

/*
 * Column (g): "See sections 721(b) and 904(f)(3), and Regulations section
 * 1.721(c)-2" (part-i-4::b02). Section 721(a) does not apply to gain realized
 * on a transfer to a partnership that "would be treated as an investment
 * company" if it were incorporated (section 721(b)). It does not apply to a
 * contribution of section 721(c) property to a section 721(c) partnership
 * (cfr-26-2025::sec::s1.721(c)-2::b) "unless the gain deferral method ... is
 * applied" (schedule-o-form-8865-transfer-of::b02) for that property under
 * section 1.721(c)-3(b), or the de minimis exception of $1 million holds.
 */
export function nonrecognitionOverridden(transfer: Transfer, rules: GainRules): boolean {
  if (rules.investmentCompanyPartnership) return true;
  return (
    transfer.section721cProperty === true &&
    rules.section721cPartnership &&
    !gainDeferralAppliesToTransfer(transfer, rules.gainDeferralApplied) &&
    !rules.deMinimisException
  );
}

/* Apply section 904(f)(3)/(f)(5)(F) recapture within one FTC basket (26 CFR 1.904(f)-2(d)(3), (d)(4)(iv)). */
function applyForeignLossBasket(
  abroad: Array<{ transfer: Transfer; index: number }>,
  rules: GainRules,
  balance: number,
  gains: number[],
): void {
  let remaining = atLeast(0, roundDollars(balance));
  if (remaining === 0 || abroad.length === 0) return;
  // (d)(3) & (d)(4)(i)(A): reduce balance first by already-recognized gains without recording (d)(4) gain.
  const nonrec: Array<{ transfer: Transfer; index: number }> = [];
  for (const entry of abroad) {
    if (nonrecognitionOverridden(entry.transfer, rules)) {
      remaining = atLeast(0, remaining - realizedGain(entry.transfer));
    } else {
      nonrec.push(entry);
    }
  }
  if (remaining === 0 || nonrec.length === 0) return;
  // (d)(4)(iv): earliest transferDate first; simultaneous same-date transfers pro rata by realizedGain.
  const dates = [...new Set(nonrec.map((entry) => entry.transfer.transferDate))].sort();
  for (const date of dates) {
    if (remaining <= 0) break;
    const group = nonrec.filter((entry) => entry.transfer.transferDate === date);
    const groupGain = sum(...group.map((entry) => realizedGain(entry.transfer)));
    if (groupGain <= 0) continue;
    if (remaining >= groupGain) {
      for (const entry of group) {
        gains[entry.index] = realizedGain(entry.transfer);
      }
      remaining -= groupGain;
    } else {
      let allocated = 0;
      const shares = group.map((entry) => {
        const exact = (remaining * realizedGain(entry.transfer)) / groupGain;
        const rounded = roundDollars(exact);
        allocated += rounded;
        return { entry, exact, rounded };
      });
      let diff = remaining - allocated;
      if (diff !== 0) {
        const ordered = [...shares].sort((first, second) =>
          diff > 0
            ? second.exact - second.rounded - (first.exact - first.rounded)
            : first.exact - first.rounded - (second.exact - second.rounded),
        );
        for (const item of ordered) {
          if (diff === 0) break;
          item.rounded += diff > 0 ? 1 : -1;
          diff += diff > 0 ? -1 : 1;
        }
      }
      for (const item of shares) {
        gains[item.entry.index] = item.rounded;
      }
      remaining = 0;
    }
  }
}

/*
 * Section 904(f)(3) and (f)(5)(F): deemed gain recognition on nonrecognition
 * transfers of appreciated property used predominantly abroad, computed
 * independently per section 904(d) FTC basket with (d)(3) priority, ascending
 * transferDate order, and simultaneous pro-rata allocation (26 CFR 1.904(f)-2(d)).
 */
export function foreignLossGains(
  transfers: Transfer[],
  rules: GainRules,
): { gains: number[]; gap?: string } {
  const gains = transfers.map(() => 0);
  const abroad = transfers
    .map((transfer, index) => ({ transfer, index }))
    .filter(({ transfer }) => transfer.usedPredominantlyAbroad === true && isAppreciated(transfer));
  if (abroad.length === 0) return { gains };
  const byCategory = rules.foreignLossBalancesByCategory;
  if (byCategory !== undefined) {
    const positiveCategories = (
      Object.entries(byCategory) as Array<[ForeignIncomeCategory, number | undefined]>
    ).filter(([, amount]) => (amount ?? 0) > 0);
    if (
      positiveCategories.length > 0 &&
      abroad.some(({ transfer }) => transfer.foreignTaxCreditCategory === undefined)
    ) {
      return {
        gains,
        gap:
          "Section 904(f)(3)/(f)(5)(F) recapture requires each predominantly-abroad transfer to " +
          "state its section 904(d) foreignTaxCreditCategory when foreignLossBalancesByCategory is positive.",
      };
    }
    for (const [category, balance] of positiveCategories) {
      const basket = abroad.filter(
        ({ transfer }) => transfer.foreignTaxCreditCategory === category,
      );
      applyForeignLossBasket(basket, rules, balance ?? 0, gains);
    }
    return { gains };
  }
  const unbucketed = atLeast(0, roundDollars(rules.foreignLossBalance));
  if (unbucketed > 0) {
    if (abroad.some(({ transfer }) => transfer.foreignTaxCreditCategory !== undefined)) {
      return {
        gains,
        gap:
          "Section 904(f)(3)/(f)(5)(F) recapture cannot apply an unbucketed foreignLossBalance " +
          "to transfers with a section 904(d) foreignTaxCreditCategory; state foreignLossBalancesByCategory.",
      };
    }
    applyForeignLossBasket(abroad, rules, unbucketed, gains);
  }
  return { gains };
}

/* Column (g) of one property: the whole realized gain when section 721(a) does not apply, else the section 904(f) gain. */
export function gainRecognized(
  transfer: Transfer,
  rules: GainRules,
  foreignLossGain: number,
): number {
  const overridden = nonrecognitionOverridden(transfer, rules) ? realizedGain(transfer) : 0;
  return Math.max(overridden, foreignLossGain);
}

/* A printed Part I row: one property, or the aggregate of a kind's other property. */
export interface PartIRow {
  transferDate: string;
  description?: string;
  fairMarketValue: number;
  basis?: number;
  recoveryPeriod?: string;
  section704cMethod?: Section704cMethod;
  gain?: number;
  /* The properties of the row, by their place in the fact (for the supplemental lines). */
  transferIndexes: number[];
}

/* Column (a): "If the transfer was composed of a series of transactions over multiple dates, enter the date the transfer was completed" (part-i-4::b01). */
function latestDate(dates: string[]): string {
  const inOrder = [...dates].sort();
  return inOrder[inOrder.length - 1];
}

const distinctText = (texts: Array<string | undefined>): string | undefined => {
  const distinct = [...new Set(texts.filter((text): text is string => text !== undefined))];
  return distinct.length === 0 ? undefined : distinct.join(", ");
};

/* The cash row: the amounts added with their cents, then rounded. */
function cashRow(transfers: Transfer[], indexes: number[]): PartIRow {
  return {
    transferDate: latestDate(indexes.map((index) => transfers[index].transferDate)),
    fairMarketValue: roundDollars(sum(...indexes.map((index) => transfers[index].fairMarketValue))),
    transferIndexes: indexes,
  };
}

/* One property's own row. */
function separateRow(transfer: Transfer, index: number, gain: number): PartIRow {
  return {
    transferDate: transfer.transferDate,
    description: transfer.description,
    fairMarketValue: roundDollars(transfer.fairMarketValue),
    basis: roundDollars(transfer.basis ?? 0),
    recoveryPeriod: transfer.recoveryPeriod,
    section704cMethod: isAppreciated(transfer) ? transfer.section704cMethod : undefined,
    gain,
    transferIndexes: [index],
  };
}

/* The aggregate of a kind's property that is neither appreciated nor intangible: no gain, no section 704(c) method. */
function aggregateRow(transfers: Transfer[], indexes: number[]): PartIRow {
  const items = indexes.map((index) => transfers[index]);
  return {
    transferDate: latestDate(items.map((item) => item.transferDate)),
    description: items.map((item) => item.description).join("; "),
    fairMarketValue: roundDollars(sum(...items.map((item) => item.fairMarketValue))),
    basis: roundDollars(sum(...items.map((item) => item.basis))),
    recoveryPeriod: distinctText(items.map((item) => item.recoveryPeriod)),
    gain: 0,
    transferIndexes: indexes,
  };
}

export type PartI = Record<ScheduleOPropertyKind, PartIRow[]>;

/* The rows of one kind: each separate property in the order recorded, then the aggregate. */
function rowsOfKind(
  kind: ScheduleOPropertyKind,
  transfers: Transfer[],
  gains: number[],
): PartIRow[] {
  const indexes = transfers.flatMap((transfer, index) => (transfer.kind === kind ? [index] : []));
  if (indexes.length === 0) return [];
  if (kind === "cash") return [cashRow(transfers, indexes)];
  const separate = indexes.filter((index) => isReportedSeparately(transfers[index]));
  const aggregated = indexes.filter((index) => !isReportedSeparately(transfers[index]));
  const rows = separate.map((index) => separateRow(transfers[index], index, gains[index]));
  return aggregated.length === 0 ? rows : [...rows, aggregateRow(transfers, aggregated)];
}

/* Part I: the rows of each kind, column (g) of each property, and the section 904(f) deemed gains. */
export function partIOf(
  transfers: Transfer[],
  rules: GainRules,
): { rows: PartI; gains: number[]; foreignLoss: number[]; foreignLossGap?: string } {
  const { gains: foreignLoss, gap: foreignLossGap } = foreignLossGains(transfers, rules);
  const gains = transfers.map((transfer, index) =>
    gainRecognized(transfer, rules, foreignLoss[index]),
  );
  const kinds = Object.keys(PART_I_ROWS) as ScheduleOPropertyKind[];
  const rows = Object.fromEntries(
    kinds.map((kind) => [kind, rowsOfKind(kind, transfers, gains)]),
  ) as PartI;
  return { rows, gains, foreignLoss, foreignLossGap };
}

/* Totals: the sum of each printed column; the cash row has no column (d) or (g), so cash alone leaves them blank. */
export function partITotals(rows: PartI) {
  const all = Object.values(rows).flat();
  return {
    fairMarketValue: sum(...all.map((row) => row.fairMarketValue)),
    basis: sumOrBlank(...all.map((row) => row.basis)),
    gain: sumOrBlank(...all.map((row) => row.gain)),
  };
}

/* Part III: "If gain recognition was required for any transfer reported in Part I under section 904(f)(3) or (f)(5)(F)" (part-iii-3::b01). */
export const partIIIYes = (transfers: Transfer[], rules: GainRules): boolean =>
  foreignLossGains(transfers, rules).gains.some((gain) => gain > 0);

/* Line 2: asked only about intangible property ("Was any intangible property transferred ..."). */
export const anyIntangible = (transfers: Transfer[]): boolean =>
  transfers.some((transfer) => isIntangible(transfer.kind));
