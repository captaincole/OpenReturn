/*
 * Part I lines 22–26 and the page 2 summary, line 43 (line 41 is in
 * partII.ts). Hand-written (MANUAL EDIT): the bindings spread totalBindings.
 *
 * When there are more than three properties, Schedule E prints additional
 * copies of page 1 (Part I): each copy fills lines 1a–22 for its own three
 * properties, while copy 0 alone fills lines 23a–26 with the combined totals
 * of every property across all copies
 * (irs-1040se-inst-2025::sec::income-or-loss-from-rental-real::b01).
 */

import type { FormAccessor } from "../../defineForm.js";
import type { RentalFactValue } from "../../facts/index.js";
import { numberOrBlank, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import {
  activityLoss,
  passiveActivities,
  rentalDispositionState,
  type ActivitiesInfo,
} from "../8582/activities.js";
import { allowedLossForProperty, type FieldReader } from "../8582/allocation.js";
import { magiWithK1Gap, type MagiGapInfo } from "../8582/magiGap.js";
import { dwellingUseOf } from "../rentals/dwellingUse.js";
import { isRentalActivity } from "../rentals/passive.js";
import { isPrimaryScheduleECopy, propertyInCopy } from "./columns.js";
import { farmRentalForLine43 } from "./farmRental.js";
import type { PropertyColumn, RentalProperty, ScheduleEFilingInfo } from "./filingInfo.js";
import {
  expense,
  line21Amount,
  line21OfProperty,
  rents,
  royalties,
  totalExpenses,
  type PartIBindings,
} from "./lines.js";
import type { ScheduleE } from "./types.js";

type Form = FormAccessor<ScheduleE>;
type Info = ScheduleEFilingInfo;
type Fn = (form: Form, info: Info) => unknown;

const COLUMNS: PropertyColumn[] = ["a", "b", "c"];

/* A number, null when the line is blank by rule, undefined while it waits. */
type Amount = number | null | undefined;

export type PropertyLossInfo = ActivitiesInfo & MagiGapInfo & Pick<ScheduleEFilingInfo, "mustFile">;

const isRoyalty = (property: RentalProperty) => property.value.propertyType === "royalties";

const LINE_21_PREFIX = "schedule-e.0.line.21_income_or_loss_";

/*
 * Reads a field from a Schedule E FormAccessor (supporting both local and
 * qualified keys). When rendering a continuation copy (copyIndex > 0), copy 0's
 * fields are not in the shared map (local 0.line.21_* holds the continuation
 * copy's own properties), so copy 0's line 21 amounts are computed from the facts.
 */
const readerOf =
  (form: Form, info: Info): FieldReader =>
  (fieldId) => {
    if (!isPrimaryScheduleECopy(info) && fieldId.startsWith(LINE_21_PREFIX)) {
      const col = fieldId.slice(LINE_21_PREFIX.length);
      const copy0Property = (info.rentalProperties ?? []).find(
        (entry) => (entry.copyIndex ?? 0) === 0 && entry.column === col,
      );
      return copy0Property ? line21Amount(copy0Property.value) : undefined;
    }
    const direct = form[fieldId];
    if (direct !== undefined) return direct;
    return fieldId.startsWith("schedule-e.")
      ? form[fieldId.slice("schedule-e.".length)]
      : undefined;
  };

/* Every property's line 21 is a number: every column across all copies is computed. */
function columnsReady(read: FieldReader, info: Info): RentalProperty[] | undefined {
  const properties = info.rentalProperties ?? [];
  if (properties.length === 0) return undefined;
  return properties.every((property) => line21OfProperty(read, property) !== undefined)
    ? properties
    : undefined;
}

/*
 * An explicit no on Form 8582, the exception for certain rental real estate
 * (irs-8582-inst-2025::sec::who-must-file::b03): line 21's loss is not limited.
 */
const without8582 = (info: Pick<ScheduleEFilingInfo, "mustFile">) =>
  info.mustFile?.["form-8582"]?.value === false;

/*
 * A passive activity's allowed loss, a positive amount: Form 8582's
 * (how-to-report-allowed-losses::b01–b03), 0 when 8582 allows none; without
 * Form 8582, the line 21 loss.
 */
function allowedPassiveLoss(
  read: FieldReader,
  info: PropertyLossInfo,
  property: RentalProperty,
): Amount {
  const net = line21OfProperty(read, property);
  if (net === undefined) return undefined;
  const disposition = rentalDispositionState(property, info, net);
  if (disposition === "waits") return undefined;
  if (disposition === "overall_loss") {
    /*
     * IRC § 469(g)(1) (irs-8582-inst-2025::sec::reporting-an-entire-disposition-on-form-4797-or::b01):
     * complete disposition with an overall loss stays off Form 8582 and allows
     * current-year and prior-year unallowed losses in full.
     */
    const totalLoss =
      (net < 0 ? -net : 0) + roundDollars(property.value.priorYearUnallowedLoss ?? 0);
    return totalLoss > 0 ? totalLoss : null;
  }
  if (without8582(info)) {
    /* The exception needs no prior-year loss and only actively managed rental real estate (who-must-file::b01). */
    if ((property.value.priorYearUnallowedLoss ?? 0) > 0) return undefined;
    if (isRoyalty(property) || property.value.activeParticipation !== true) {
      return net < 0 ? undefined : null;
    }
    return net < 0 ? -net : null;
  }
  const activities = passiveActivities(info, (_, entry) => line21OfProperty(read, entry));
  if (!activities) return undefined;
  if ((activityLoss(activities, property.factKey) ?? 0) === 0) return null;
  if (magiWithK1Gap(read, info)) return undefined;
  const allowed = allowedLossForProperty(read, info, property);
  return allowed ?? undefined;
}

/*
 * A property's loss as the return deducts it, a positive amount: a nonpassive
 * property's line 21 loss; a passive one's allowed loss, which can include a
 * prior-year loss even with income on line 21. A former passive activity's
 * prior-year loss is not modeled, so it waits.
 */
function propertyLoss(read: FieldReader, info: PropertyLossInfo, property: RentalProperty): Amount {
  const net = line21OfProperty(read, property);
  if (net === undefined || property.passive === undefined) return undefined;
  if (property.passive) return allowedPassiveLoss(read, info, property);
  const prior = roundDollars(property.value.priorYearUnallowedLoss ?? 0);
  if (prior > 0) {
    if (property.value.disposedOfEntirely !== true) return undefined;
    const totalLoss = (net < 0 ? -net : 0) + prior;
    return totalLoss > 0 ? totalLoss : null;
  }
  return net < 0 ? -net : null;
}

/* Line 22 for any property across copies: positive amount, null for a royalty or no loss, undefined while waiting. */
export function deductibleLossForProperty(
  read: FieldReader,
  info: PropertyLossInfo,
  property: RentalProperty,
): Amount {
  return isRoyalty(property) ? null : propertyLoss(read, info, property);
}

/*
 * Line 22 for any property as other forms read it: copy 0 reads the evaluated
 * Schedule E field (preserving any mock), and later copies figure it from Form
 * 8582 and the property fact.
 */
export function line22OfProperty(
  read: FieldReader,
  info: PropertyLossInfo,
  property: RentalProperty,
): number | undefined {
  if ((property.copyIndex ?? 0) === 0) {
    return numberOrBlank(read(`schedule-e.0.line.22_deductible_loss_${property.column}`));
  }
  const loss = deductibleLossForProperty(read, info, property);
  return loss === null ? undefined : loss;
}

/* Line 22 on the current copy, a positive amount (irs-1040se-inst-2025::sec::line-22::b01): blank for a royalty. */
export function deductibleLoss(form: Form, info: Info, column: PropertyColumn): Amount {
  const property = propertyInCopy(info, column);
  if (!property) return undefined;
  return deductibleLossForProperty(readerOf(form, info), info, property);
}

/* Line 25 (copy 0 only): royalty losses from line 21 and rental losses from line 22 across all copies (b03). */
function losses(form: Form, info: Info): Amount {
  if (!isPrimaryScheduleECopy(info)) return undefined;
  const read = readerOf(form, info);
  const properties = columnsReady(read, info);
  if (!properties) return undefined;
  const amounts: Amount[] = properties.map((property) => propertyLoss(read, info, property));
  if (amounts.includes(undefined)) return undefined;
  return sumOrBlank(...amounts) ?? null;
}

/* Line 24 (copy 0 only): the positive line 21 amounts across all copies. */
function income(form: Form, info: Info): Amount {
  if (!isPrimaryScheduleECopy(info)) return undefined;
  const read = readerOf(form, info);
  const properties = columnsReady(read, info);
  if (!properties) return undefined;
  return (
    sumOrBlank(
      ...properties
        .map((property) => line21OfProperty(read, property))
        .filter((net) => (net ?? 0) > 0),
    ) ?? null
  );
}

const TOTAL_LINE_AMOUNT = {
  "3_rents_received": rents,
  "4_royalties_received": royalties,
  "12_mortgage_interest": (property: RentalFactValue) => expense(property, "mortgageInterest"),
  "18_depreciation_or_depletion": (property: RentalFactValue) =>
    expense(property, "depreciationOrDepletion"),
  "20_total_expenses": totalExpenses,
} as const;

type TotalLineKey = keyof typeof TOTAL_LINE_AMOUNT;

/* Lines 23a–23e (copy 0 only): one line summed across every property on all copies, once every column is computed. */
function columnTotal(line: TotalLineKey): Fn {
  const fromFact = TOTAL_LINE_AMOUNT[line];
  return (form, info) => {
    if (!isPrimaryScheduleECopy(info)) return undefined;
    const properties = columnsReady(readerOf(form, info), info);
    if (!properties) return undefined;
    return sumOrBlank(
      ...properties.map((property) =>
        (property.copyIndex ?? 0) === 0
          ? form[`0.line.${line}_${property.column}`]
          : fromFact(property.value),
      ),
    );
  };
}

/* A rental's amount on Form 1040: line 21 income less line 22's loss; undefined while line 22 waits. */
function reportedAmount(form: Form, info: Info, property: RentalProperty): number | undefined {
  const read = readerOf(form, info);
  const net = line21OfProperty(read, property);
  const loss = deductibleLossForProperty(read, info, property);
  if (net === undefined || loss === undefined) return undefined;
  return (net > 0 ? net : 0) - sum(loss);
}

/*
 * A home rented 15 days or more is not passive whatever the owner's
 * participation (rentals/passive.ts); line 43 takes only the activities "in
 * which you materially participated", so a home needs that answer. Any other
 * rental: true, its passive answer decides.
 */
export function homeParticipation(value: RentalFactValue): boolean | undefined {
  return dwellingUseOf(value) === "home" ? value.materiallyParticipated : true;
}

/*
 * The Form 4797 gain or loss of the rentals keys names: the sale of a rental's
 * property (or a Form 8824 exchange of it) is reported on Form 1040 through Form
 * 4797, so line 43 takes it ("reported anywhere on Form 1040",
 * irs-1040se-face-2025::sec::face-part-v::b01). Each amount is the property's
 * whole gain or loss on lines 2, 10 and 24 (4797/activities.ts total).
 */
function form4797Part(info: Info, keys: string[]): number | "waits" | Unsupported | undefined {
  const activities = info.form4797Activities;
  if (activities === undefined) return undefined;
  const own = activities.amounts.filter((entry) => keys.includes(entry.key));
  if (activities.waiting) return "waits";
  // The gap reaches every activity with an entry, and every activity when no sale could be read.
  const reached = own.length > 0 || activities.amounts.length === 0;
  if (activities.totalGap && reached) return unsupported(activities.totalGap);
  return sumOrBlank(...own.map((entry) => entry.total));
}

/*
 * Line 43 (Pub. 925, real-estate-professional::b02): a real estate professional's
 * net income or loss reported on Form 1040 from the rental real estate activities
 * they materially participated in. A stay of 7 days or less is not a rental
 * activity (irs-8582-inst-2025::sec::rental-activities::b01).
 */
function partIReconciliation(form: Form, info: Info): number | "waits" | Unsupported | undefined {
  if ((info.rentalProperties ?? []).length === 0) return undefined;
  const properties = columnsReady(readerOf(form, info), info);
  const rentals = properties?.filter((property) => !isRoyalty(property));
  if (!rentals || rentals.some((property) => property.passive === undefined)) return "waits";
  if (rentals.some((property) => homeParticipation(property.value) === undefined)) return "waits";
  const materiallyParticipated = rentals.filter(
    (property) =>
      property.passive === false &&
      isRentalActivity(property.value) !== false &&
      homeParticipation(property.value) === true,
  );
  const amounts = materiallyParticipated.map((property) => reportedAmount(form, info, property));
  if (amounts.includes(undefined)) return "waits";
  const sales = form4797Part(
    info,
    materiallyParticipated.map((property) => property.factKey),
  );
  if (sales === "waits" || typeof sales === "object") return sales;
  return sumOrBlank(...amounts, sales);
}

/* MANUAL EDIT: line 43 also takes a farm rental the professional materially participated in (farmRental.ts). */
function professionalReconciliation(form: Form, info: Info): number | Unsupported | undefined {
  if (info.realEstateProfessional !== true) return undefined;
  const partI = partIReconciliation(form, info);
  const farm = farmRentalForLine43(info);
  if (typeof partI === "object") return partI;
  if (partI === "waits" || farm === "waits") return undefined;
  return sumOrBlank(partI, farm);
}

const orBlank = (amount: Amount) => (amount === null ? undefined : amount);

/* Form 8582 line 6's gap with a K-1 (8582/magiGap.ts), which its allowed losses read. */
function rentalMagiGap(form: Form, info: Info) {
  return magiWithK1Gap(readerOf(form, info), info);
}

/* The gap for a property whose loss Form 8582 allows: a passive activity with a loss on it. */
function propertyMagiGap(form: Form, info: Info, property: RentalProperty) {
  if (!property.passive || without8582(info)) return undefined;
  const read = readerOf(form, info);
  const activities = passiveActivities(info, (_, entry) => line21OfProperty(read, entry));
  if (!activities || (activityLoss(activities, property.factKey) ?? 0) === 0) return undefined;
  return rentalMagiGap(form, info);
}

const anyPropertyMagiGap = (form: Form, info: Info) =>
  (info.rentalProperties ?? [])
    .map((property) => propertyMagiGap(form, info, property))
    .find((gap) => gap !== undefined);

export function totalBindings(): PartIBindings {
  const out: Record<string, Fn> = {
    "0.line.23a_total_rents": columnTotal("3_rents_received"),
    "0.line.23b_total_royalties": columnTotal("4_royalties_received"),
    "0.line.23c_total_mortgage_interest": columnTotal("12_mortgage_interest"),
    "0.line.23d_total_depreciation": columnTotal("18_depreciation_or_depletion"),
    "0.line.23e_total_expenses": columnTotal("20_total_expenses"),
    "0.line.24_income": (form, info) => orBlank(income(form, info)),
    "0.line.25_losses": (form, info) =>
      isPrimaryScheduleECopy(info)
        ? (anyPropertyMagiGap(form, info) ?? orBlank(losses(form, info)))
        : undefined,
    // Line 24 less the parenthesized line 25; signed, 0 when both are blank (copy 0 only).
    "0.line.26_total_income_or_loss": (form, info) => {
      if (!isPrimaryScheduleECopy(info)) return undefined;
      const gap = anyPropertyMagiGap(form, info);
      if (gap) return gap;
      const [line24, line25] = [income(form, info), losses(form, info)];
      if (line24 === undefined || line25 === undefined) return undefined;
      return sum(line24) - sum(line25);
    },
    // Line 41 is in partII.ts: it adds Part II and reports every K-1 gap.
    "1.line.43_real_estate_professional_reconciliation": professionalReconciliation,
  };
  for (const column of COLUMNS) {
    // A royalty has no line 22 (deductibleLoss); its allowed loss reaches line 25 only.
    out[`0.line.22_deductible_loss_${column}`] = (form, info) => {
      const property = propertyInCopy(info, column);
      const gap =
        property && !isRoyalty(property) ? propertyMagiGap(form, info, property) : undefined;
      return gap ?? orBlank(deductibleLoss(form, info, column));
    };
  }
  return out as PartIBindings;
}
