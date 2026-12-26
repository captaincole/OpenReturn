/*
 * Form 1040 on a separate return with Form 8958 (law audit 1040-F20). Married
 * people domiciled in a community property state who file separately "generally
 * must report half of the total community income earned by the spouses"
 * (cfr-26-2025::sec::s1.66-1::a), and "A registered domestic partner in Nevada,
 * Washington, or California must generally report half the combined community
 * income" (irs-1040-inst-2025::sec::nevada-washington-and-california::b01):
 * "On the appropriate lines of your separate return, list only your share of
 * the income and deductions" (irs-pub-555-2025::sec::separate-return-preparation::b01).
 *
 * The lines read the filer's own documents, which hold the filer's own items in
 * full. Form 8958 gives each group of items its column B total and the column A
 * of the filer's own items (8958/shares.ts).
 *
 * - Lines 1a and 25a come straight from the Forms W-2, with no schedule
 *   between: each takes the documents, less the filer's own items, plus column
 *   B. $100,000 of the filer's community wages and $40,000 of the spouse's make
 *   line 1a $70,000.
 * - Every other line that takes Form 8958 items comes through a schedule
 *   (Schedule B, C, D, E, SE, Schedule 1 or 2) that lists the filer's documents.
 *   Where column B differs from the filer's own items, the line is a named gap:
 *   the schedules do not take column B yet (8958/QUESTIONS.md, "The return
 *   should take column B"). Where they agree (the couple's items balance), the
 *   line is the documents' amount, which is column B.
 * - When the filer says that the return divides income, a line whose amount no
 *   item states is a named gap too: half of it may be the spouse's.
 *
 * On a return without Form 8958 every line is unchanged.
 */

import type { FormAccessor } from "../../defineForm.js";
import { formatDollars, numberOrBlank, roundDollars, roundToPlaces, sum } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8958FilingInfo } from "../8958/filingInfo.js";
import { businessCents, rentalCents } from "../8958/scheduleOne.js";
import {
  matchesOwnItems,
  type Form8958Shares,
  type GroupShare,
  type ShareGroup,
} from "../8958/shares.js";
import type { Schedule1FilingInfo } from "../schedule-1/filingInfo.js";
import type { ScheduleBFilingInfo } from "../schedule-b/filingInfo.js";
import type { ScheduleCFilingInfo } from "../schedule-c/filingInfo.js";
import type { ScheduleDFilingInfo } from "../schedule-d/filingInfo.js";
import type { ScheduleEFilingInfo } from "../schedule-e/filingInfo.js";
import type { Form1040FilingInfo } from "./filingInfo.js";

type Info = Form1040FilingInfo &
  Pick<
    Schedule1FilingInfo,
    "stateRefundTaxable" | "stateRefundWaits" | "stateRefundGap" | "hasBusiness"
  > &
  Pick<ScheduleCFilingInfo, "businesses"> &
  Pick<ScheduleEFilingInfo, "partIInUse" | "passThroughEntities" | "farmRentalInUse"> &
  Pick<ScheduleBFilingInfo, "dividendPayers"> &
  Pick<ScheduleDFilingInfo, "capitalGainDistributions" | "form8949BoxTotals" | "qofColumnG"> &
  Pick<Form8958FilingInfo, "form8958Shares" | "splitsCommunityIncome">;
type Lines = Readonly<Record<string, unknown>>;
type AnyBinding = (form: FormAccessor<never>, info: never) => unknown;

/* The lines that take column B from the documents' amount. */
const ADJUSTED: Readonly<Record<string, ShareGroup>> = {
  "line.1a": "wages",
  "line.25a": "wageWithholding",
};

/* The lines that are a gap when column B differs from the filer's own items, with Form 8958's lines. */
const CHECKED: ReadonlyArray<[ShareGroup, string, readonly string[]]> = [
  ["interest", "line 2 (interest)", ["line.2b"]],
  ["dividends", "line 3 (dividends)", ["line.3a", "line.3b"]],
  ["stateRefund", "line 4 (state income tax refunds)", ["line.8"]],
  ["business", "line 5 (self-employment income)", ["line.8"]],
  ["rents", "line 8 (rents, royalties, partnerships, estates and trusts)", ["line.8"]],
  ["capitalGain", "line 6 (capital gains)", ["line.7a"]],
  ["ira", "an IRA item", ["line.4b"]],
  ["pension", "line 7 (pensions)", ["line.5b"]],
  ["socialSecurity", "a social security item", ["line.6a", "line.6b"]],
  ["selfEmploymentTax", "lines 9 and 10 (self-employment tax)", ["line.10", "line.23"]],
  ["otherWithholding", "line 11 (withholding on items other than wages)", ["line.25b"]],
  ["estimatedPayments", "line 12 (joint estimated tax)", ["line.26"]],
  ["otherItems", "line 12 (other items)", ["line.9"]],
];

/*
 * The lines that need an item when the filer divides income. An IRA (line 4b)
 * needs none: it is "wholly taxable to the spouse (or RDP) whose name is on the
 * account" (irs-pub-555-2025::sec::in-idaho-louisiana-texas-and-wisconsin-in::b11).
 * Itemized deductions do: "If these expenses are paid from community funds,
 * divide the deduction equally" (irs-8958-form-2025::sec::identifying-income-and-deductions::b03).
 */
const NEEDS_ITEM: Readonly<Record<string, ShareGroup | "scheduleOneIncome">> = {
  "line.2b": "interest",
  "line.3b": "dividends",
  "line.5b": "pension",
  "line.6a": "socialSecurity",
  "line.7a": "capitalGain",
  "line.8": "scheduleOneIncome",
  "line.12e": "otherItems",
  "line.25b": "otherWithholding",
};

const NO_OWNER = (formLines: string) =>
  `Form 8958 ${formLines} has an item that does not say whose it is, so the filer's own documents cannot be matched with column B.`;

const notCarried = (formLines: string, share: number, own: number) =>
  roundDollars(share) === roundDollars(own)
    ? `Form 8958 ${formLines} gives the filer a different share before rounding. A CPA has to carry that share to the schedules.`
    : `Form 8958 ${formLines} gives this return $${formatDollars(share)} (column B) and the filer's own items are $${formatDollars(own)}; the engine does not carry column B to the schedules and this line yet, so a CPA has to finish this return.`;

const notStated = (formLines: string, amount: number) =>
  `This return divides community income with a spouse or partner, and no item of Form 8958 ${formLines} says whose the $${formatDollars(amount)} on this line is (community_property.item.*).`;

type SharesInfo = Pick<Info, "mustFile" | "form8958Shares">;

const sharesOf = (info: SharesInfo) =>
  info.mustFile?.["form-8958"]?.value === true ? info.form8958Shares : undefined;

/*
 * What line 1a holds beyond the filer's own wages: Form 8958 column B less the
 * filer's own wage items (0 without a wage split). Earned income leaves it out.
 * The EIC: "Your earned income for the EIC doesn't include any amount earned by
 * your partner. Your earned income includes the entire amount you earned"
 * (irs-pub-596-2025::sec::income-that-is-not-earned-income::b02; the same for a
 * spouse who qualifies to file apart), while AGI keeps it
 * (irs-pub-555-2025::sec::credits-taxes-and-payments::b05). Schedule 8812:
 * "Disregard community property laws" (irs-1040s8-inst-2025::sec::earned-income-worksheet::b01).
 * Form 2441: "Disregard community property laws when you figure earned income"
 * (irs-pub-503-2025::sec::earned-income-limit::b02). Line 1z less this amount is
 * the filer's own pay in full.
 */
export function communityWagesInLine1a(info: SharesInfo): number {
  const share = sharesOf(info)?.wages;
  if (share?.kind !== "amounts" || share.ownItems === undefined) return 0;
  return share.taxpayerShare - share.ownItems;
}

/* Undefined: the line is as before. Otherwise what the line holds instead. */
type Override = { value: unknown } | undefined;

function waitOrGap(share: GroupShare): Override {
  if (share.kind === "waits") return { value: undefined };
  if (share.kind === "gap") return { value: unsupported(share.reason) };
  return undefined;
}

function checked(fieldId: string, info: Info): Override {
  const shares = sharesOf(info);
  for (const [group, formLines, fields] of CHECKED) {
    const share = shares?.[group];
    if (share === undefined || !fields.includes(fieldId)) continue;
    const held = waitOrGap(share);
    if (held !== undefined) return held;
    if (share.kind !== "amounts") continue;
    if (share.ownItems === undefined) return { value: unsupported(NO_OWNER(formLines)) };
    if (share.ownItems !== share.taxpayerShare) {
      return { value: unsupported(notCarried(formLines, share.taxpayerShare, share.ownItems)) };
    }
  }
  return undefined;
}

/*
 * A zero or blank taxable line alone cannot tell us whether the underlying
 * records are missing. A nontaxable refund and a suspended rental loss have
 * records. A carryover alone is no record of a current sale.
 */
function hasSource(group: ShareGroup, info: Info): boolean {
  switch (group) {
    case "interest":
      return info.taxableInterestTotal !== undefined || !!info.interestPayers?.length;
    case "dividends":
      return !!info.dividendPayers?.length;
    case "pension":
      return info.pensionDistributions !== undefined;
    case "socialSecurity":
      return info.socialSecurityBenefits !== undefined;
    case "capitalGain":
      return (
        !!info.capitalGainDistributions || Object.keys(info.form8949BoxTotals ?? {}).length > 0
      );
    case "stateRefund":
      return (
        info.stateRefundTaxable !== undefined || !!info.stateRefundWaits || !!info.stateRefundGap
      );
    case "business":
      return info.hasBusiness === true;
    case "rents":
      return !!(
        info.partIInUse ||
        info.passThroughEntities?.length ||
        info.farmRentalInUse ||
        info.remicResidualInterests?.length
      );
    case "otherWithholding":
      return info.form1099FederalWithholding !== undefined;
    default:
      return true;
  }
}

/* checked() has already handled an unknown owner, a split, a gap or a wait. */
function unmatched(
  group: ShareGroup,
  amount: number | undefined,
  shares: Form8958Shares,
  info: Info,
): Override {
  const share = shares[group];
  const label = CHECKED.find(([each]) => each === group)![1];
  if (amount === undefined || roundToPlaces(amount, 2) === 0) {
    if (share?.kind !== "amounts" || !share.ownAmounts?.some((value) => value !== 0))
      return undefined;
    // A suspended loss can explain a negative item on an empty Schedule E line, not positive income.
    const unexplainedIncome =
      group === "rents" && amount !== undefined && (share.ownItems ?? 0) > 0;
    if (hasSource(group, info) && !unexplainedIncome) return undefined;
    return {
      value: unsupported(
        `Form 8958 ${label} lists an amount for the filer, but the matching source record is missing. Add it to the return.`,
      ),
    };
  }
  const payers =
    group === "interest"
      ? info.interestPayers
      : group === "dividends"
        ? info.dividendPayers
        : undefined;
  if (matchesOwnItems(share, amount, payers)) return undefined;
  return {
    value: unsupported(
      share === undefined
        ? notStated(label, amount)
        : `Form 8958 ${label} does not match the filer's own documents. Check the amounts and owners with a CPA.`,
    ),
  };
}

/*
 * Form 8958 lines 4, 5 and 8 identify different sources (irs-8958-form-2025,
 * Specific Instructions). Schedule 1 adds them on line 10. A line 12 "other"
 * item has no field saying whether it is income, a credit or a deduction.
 */
function scheduleOneGap(form: Lines, info: Info, amount: number, shares: Form8958Shares): Override {
  if (amount !== 0 && !shares.stateRefund && !shares.business && !shares.rents) {
    return { value: unsupported(notStated("lines 4, 5 and 8 (Schedule 1 income)", amount)) };
  }
  const refund = info.stateRefundTaxable ?? sum(form["schedule-1.0.line.1"]);
  const business = sum(form["schedule-1.0.line.3"]);
  const rents = sum(form["schedule-1.0.line.5"]);
  const gap =
    unmatched("stateRefund", refund, shares, info) ??
    unmatched("business", business + businessCents(info.businesses), shares, info) ??
    unmatched("rents", rents + rentalCents(info.rentalProperties), shares, info);
  if (gap) return gap;
  const others = [
    form["schedule-1.0.line.2a"],
    form["schedule-1.0.line.4"],
    form["schedule-1.0.line.6"],
    form["schedule-1.0.line.7"],
    form["schedule-1.0.line.9"],
  ];
  if (others.some((part) => typeof part === "number" && part !== 0)) {
    return {
      value: unsupported(
        "Form 8958 does not identify the filer's share of the remaining Schedule 1 income. A CPA has to check that share.",
      ),
    };
  }
  return undefined;
}

/*
 * Check the gain before Schedule D line 21 limits a loss. In line 16 replace
 * only the rounded document amounts with their originals. Columns (d), (e)
 * and (g) round independently. The opportunity fund adjustments in (g) come
 * from Form 8997, not the Form 8949 sales (schedule-d/columnG.ts).
 */
function capitalGainTotal(form: Lines, info: Info, amount: number): number {
  const net = numberOrBlank(form["schedule-d.1.line.16_combined_gain_loss"]);
  const distributions = info.capitalGainDistributions ?? 0;
  // Schedule D lines 6 and 14 reduce line 16 but are prior-year losses, not current sales.
  const carryovers = sum(
    form["schedule-d.0.line.6_short_term_loss_carryover"],
    form["schedule-d.0.line.14_long_term_loss_carryover"],
  );
  const total = (net ?? amount) + carryovers - roundDollars(distributions) + distributions;
  const boxes = Object.values(info.form8949BoxTotals ?? {});
  if (net === undefined || boxes.length === 0) return total;
  const sales = sum(...boxes.map((box) => box.proceeds - box.cost + box.adjustment));
  const columns = ["1b", "2", "3", "8b", "9", "10"].map((line) => {
    const id = `schedule-d.0.line.${line}`;
    return sum(form[`${id}_proceeds`], form[`${id}_adjustments`]) - sum(form[`${id}_cost`]);
  });
  const printedSales = sum(...columns) - sum(info.qofColumnG?.shortTerm, info.qofColumnG?.longTerm);
  return total - printedSales + sales;
}

/* Use the payer totals with cents, leaving the printed return unchanged. */
function documentTotal(group: ShareGroup, form: Lines, info: Info, amount: number): number {
  switch (group) {
    case "interest":
      return info.interestPayers?.length
        ? sum(...info.interestPayers.map((payer) => payer.amount)) -
            sum(form["schedule-b.0.line.3_excludable_savings_bond_interest"])
        : amount;
    case "dividends":
      return info.dividendPayers?.length
        ? sum(...info.dividendPayers.map((payer) => payer.amount))
        : amount;
    case "pension": {
      const taxable = info.pensionDistributions?.taxable;
      return taxable !== undefined && roundDollars(taxable) === amount ? taxable : amount;
    }
    case "socialSecurity":
      return info.socialSecurityBenefits ?? amount;
    case "otherWithholding":
      return info.form1099FederalWithholding ?? amount;
    case "capitalGain":
      return capitalGainTotal(form, info, amount);
    default:
      return amount;
  }
}

function unstated(fieldId: string, form: Lines, info: Info, documents: () => unknown): Override {
  const shares = info.splitsCommunityIncome ? sharesOf(info) : undefined;
  if (shares === undefined) return undefined;
  // The line 6b worksheet reads the raw benefits. Carry a gap on 6a through to tax, too.
  if (
    fieldId === "line.6b" &&
    (info.socialSecurityBenefits !== undefined || shares.socialSecurity !== undefined) &&
    form["line.6a"] === undefined
  ) {
    return { value: undefined };
  }
  const group = NEEDS_ITEM[fieldId];
  if (group === undefined) return undefined;
  if (fieldId === "line.12e" && info.useItemizedDeductions !== true) return undefined;
  const amount = documents();
  if (amount !== undefined && typeof amount !== "number") return { value: amount };
  if (group === "scheduleOneIncome") {
    if (amount === undefined) {
      // A schedule that waits can still be missing a different source entirely.
      return (
        unmatched("stateRefund", undefined, shares, info) ??
        unmatched("business", undefined, shares, info) ??
        unmatched("rents", undefined, shares, info) ?? { value: undefined }
      );
    }
    return scheduleOneGap(form, info, amount, shares) ?? { value: amount };
  }
  if (group === "otherItems" && amount && shares.otherItems) {
    return {
      value: unsupported(
        "Form 8958 line 12 does not identify which items are Schedule A deductions. A CPA has to check the filer's share.",
      ),
    };
  }
  const total = amount === undefined ? undefined : documentTotal(group, form, info, amount);
  return unmatched(group, total, shares, info) ?? { value: amount };
}

/* The documents' amount, less the filer's own items, plus column B. */
function adjusted(
  fieldId: string,
  info: Info,
  documents: () => unknown,
): Override | { value: number | Unsupported | undefined } {
  const group = ADJUSTED[fieldId];
  const share = group === undefined ? undefined : sharesOf(info)?.[group];
  if (share === undefined) return undefined;
  const held = waitOrGap(share);
  if (held !== undefined || share.kind !== "amounts") return held;
  if (share.ownItems === undefined) {
    return { value: unsupported(NO_OWNER(group === "wages" ? "line 1" : "line 11")) };
  }
  const amount = documents();
  if (typeof amount === "number") return { value: amount - share.ownItems + share.taxpayerShare };
  // No document of the filer's own: column B alone.
  return { value: share.ownItems === 0 && amount === undefined ? share.taxpayerShare : amount };
}

export function withCommunityProperty<TBindings extends object>(bindings: TBindings): TBindings {
  return Object.fromEntries(
    Object.entries(bindings).map(([fieldId, bind]) => [
      fieldId,
      (form: FormAccessor<never>, info: Info) => {
        const documents = () => (bind as AnyBinding)(form, info as never);
        const override =
          adjusted(fieldId, info, documents) ??
          checked(fieldId, info) ??
          unstated(fieldId, form, info, documents);
        return override === undefined ? documents() : override.value;
      },
    ]),
  ) as TBindings;
}
