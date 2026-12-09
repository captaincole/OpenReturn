/*
 * Form 8582 line 6: modified adjusted gross income, built from AGI's parts
 * (irs-8582-inst-2025::sec::line-6::b01). It leaves out passive activity income
 * and loss (irs-pub-925-2025::sec::rental-activities::b10), so it reads no line
 * that Form 8582's allowed losses feed: not Form 1040 lines 8–11, not Schedule 1
 * line 5. It adds recharacterized nonpassive income (line-6::b02). Also left
 * out: taxable social security (1040 line 6b), the IRA
 * deduction (Schedule 1 line 20), section 501(c)(18) contributions (line 24f),
 * half of self-employment tax (line 15) and student loan interest (line 21).
 * With Form 8815, interest is Schedule B line 2, before the EE/I bond
 * exclusion (Pub. 925 MAGI is figured without it), so the two forms do not
 * read each other. The FDII/GILTI deduction is not modeled, so nothing is
 * added back for it. A Form 4835 farm rental counts only when a real estate
 * professional materially participated in it (nonpassiveFarmRentals).
 */

import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import type { Form4835FilingInfo } from "../4835/filingInfo.js";
import { isGap } from "../4835/lines.js";
import { limitContextFrom } from "../passThrough/limits.js";
import { isPassiveItem, releasedOnDisposition } from "../passThrough/passiveActivity.js";
import { allowedWithRoute, routeEntities } from "../passThrough/routing.js";
import { isRentalActivity, selfRentalState } from "../rentals/passive.js";
import { educatorExpensesBeforeExclusion } from "../schedule-1/adjustments.js";
import type { RentalProperty } from "../schedule-e/filingInfo.js";
import { line21OfProperty } from "../schedule-e/lines.js";
import { rentalDispositionState } from "./activities.js";
import type { Form8582FilingInfo } from "./filingInfo.js";

/*
 * What line 6 reads: other forms' fields by full id (form-1040.line.1z), so
 * FTB 3801 line 6, which takes this amount, reads it with its own accessor.
 */
export type MagiFields = { readonly [fullFieldId: string]: unknown };

/* The filing info line 6 reads. */
export type MagiInfo = Pick<
  Form8582FilingInfo,
  | "adoptionBenefits"
  | "educatorExpenses"
  | "hasBusiness"
  | "rentalProperties"
  | "form4797Activities"
  | "passThroughEntities"
  | "passThroughLimitContext"
  | "filingStatus"
  | "mustFile"
> &
  Pick<Form4835FilingInfo, "farmRentals">;

/* Form 1040 income lines with no passive activity amount; line 2b is interestBeforeExclusion. */
const FORM_1040_INCOME = ["line.3b", "line.4b", "line.5b", "line.7a"];

/* Line 1z's parts but line 1f, the taxable employer adoption benefits (Form 8839 line 31). */
const WAGES_WITHOUT_LINE_1F = [
  "line.1a",
  "line.1b",
  "line.1c",
  "line.1d",
  "line.1e",
  "line.1g",
  "line.1h_amount",
];

/*
 * Wages without "the exclusion of amounts received under an employer's
 * adoption assistance program" (irs-8582-inst-2025::sec::line-6::b01;
 * usc-26-2025::sec::s469::i-3-E): line 1z with every W-2 box 12 code T benefit
 * in it, taxable or excluded, as Form 8839's own MAGI worksheet adds line 23
 * to line 1z without line 1f (federal/8839/partIII.ts). Line 1f is not read:
 * Form 8839 line 31 reads Form 1040 line 11b, which this line feeds, and a
 * negative line 1f (benefits of an earlier year excluded now) is an exclusion too.
 * Nor is Form 8839 line 30, the excluded part: its line 25 adds Schedule 1 line
 * 10, which takes the passive losses that line 6 limits, so the two forms would
 * read each other. Adding every benefit to the wages leaves the same amount
 * out of the exclusion with no such loop.
 */
function wagesWithoutAdoptionExclusion(form: MagiFields, info: MagiInfo): number {
  const benefits = info.adoptionBenefits ?? 0;
  const adoption = benefits > 0 || info.mustFile?.["form-8839"]?.value === true;
  if (!adoption) return sum(form["form-1040.line.1z"]);
  return sum(...WAGES_WITHOUT_LINE_1F.map((line) => form[`form-1040.${line}`])) + benefits;
}

const interestBeforeExclusion = (form: MagiFields, info: MagiInfo) =>
  info.mustFile?.["form-8815"]?.value === true
    ? form["schedule-b.0.line.2_total_interest"]
    : form["form-1040.line.2b"];

/* Schedule 1 Part I, less line 5 (Schedule E) and the totals. */
const SCHEDULE_1_INCOME = [
  "0.line.1",
  "0.line.2a",
  "0.line.3",
  "0.line.4",
  "0.line.6",
  "0.line.7",
  "0.line.9",
];

/*
 * Schedule 1 Part II, less lines 15, 20 and 21; line 24f comes out of line 25
 * below. Line 11 is taken before Form 8815's exclusion (adjustmentsOf).
 */
const SCHEDULE_1_ADJUSTMENTS = [
  "1.line.12",
  "1.line.13",
  "1.line.14",
  "1.line.16",
  "1.line.17",
  "1.line.18",
  "1.line.19a",
  "1.line.23",
  "1.line.25",
];

/* Line 6 reads line 21 of a nonpassive property, a passive self-rental, or a completely disposed rental. */
function readsLine21(property: RentalProperty): boolean {
  if (property.passive === false) return true;
  if (property.passive === true && property.value.disposedOfEntirely === true) return true;
  return property.passive === true && property.value.propertyType === "self_rental";
}

/*
 * The part of a property's line 21 that line 6 counts. A nonpassive rental
 * activity is a real estate professional's (rental-activities::b01), whose loss
 * is left out, so it counts only as income. A royalty or a materially
 * participated short stay (not a rental activity) counts either way. A passive
 * self-rental counts only its net income, recharacterized as nonpassive
 * (line-6::b02); with a prior-year loss the property waits (placementOf).
 * A passive rental completely disposed of with an overall loss counts its
 * Schedule E net less released prior-year unallowed loss
 * (irs-8582-inst-2025::sec::reporting-an-entire-disposition-on-form-4797-or::b02).
 */
function line6Amount(property: RentalProperty, info: MagiInfo, net: number): number | undefined {
  const { value } = property;
  if (property.passive) {
    const disposition = rentalDispositionState(property, info, net);
    if (disposition === "waits") return undefined;
    if (disposition === "overall_loss") {
      return net - roundDollars(value.priorYearUnallowedLoss ?? 0);
    }
    return selfRentalState(value, net) === "recharacterized" ? net : 0;
  }
  const professionalRental = value.propertyType !== "royalties" && isRentalActivity(value) === true;
  return professionalRental ? atLeast(0, net) : net;
}

/* Schedule E line 21 as line 6 counts it; undefined while a column it reads is blank. */
function nonpassiveScheduleE(form: MagiFields, info: MagiInfo) {
  let total = 0;
  for (const property of info.rentalProperties ?? []) {
    if (!readsLine21(property)) continue;
    const net = line21OfProperty((fieldId) => form[fieldId], property);
    if (net === undefined) return undefined;
    const amount = line6Amount(property, info, net);
    if (amount === undefined) return undefined;
    total += amount;
  }
  return total;
}

/*
 * Form 4835 farm rentals a real estate professional materially participated
 * in: not passive (irs-4835-inst-2025::sec::line-34::b01), so line 6 counts
 * their income and, as for a rental, leaves out "any rental real estate loss
 * allowed to real estate professionals" (line-6::b01). A passive farm rental
 * stays out. Schedule E line 40 holds them, and is read so a gap there passes
 * on to line 6 (gapsOnRead.ts). Undefined while a farm's net or answer waits.
 */
function nonpassiveFarmRentals(form: MagiFields, info: MagiInfo): number | undefined {
  const farms = info.farmRentals ?? [];
  if (farms.length === 0) return 0;
  if (farms.some((farm) => farm.nonpassive === undefined)) return undefined;
  const nonpassive = farms.filter((farm) => farm.nonpassive === true);
  if (nonpassive.length === 0) return 0;
  if (form["schedule-e.1.line.40_net_farm_rental_income"] === undefined) return undefined;
  const nets = nonpassive.map((farm) =>
    farm.net === undefined || isGap(farm.net) ? undefined : atLeast(0, farm.net),
  );
  return nets.includes(undefined) ? undefined : sum(...nets);
}

/*
 * The losses an entire disposition releases (Schedule E column (g), its own row
 * and its PYA row): line 6 takes "into account the overall loss from the
 * disposition" (irs-8582-inst-2025::sec::reporting-an-entire-disposition-on-form-4797-or::b02);
 * the gain is already in Form 1040 line 7a. Only the activity's passive items
 * and its carried passive loss: the K-1's nonpassive amounts (guaranteed
 * payments, a materially participated box 1) are already in columns (k) and (i)
 * (line-6::b01). Undefined while such a K-1 is not routed.
 */
function releasedLosses(info: MagiInfo): number | undefined {
  const entities = info.passThroughEntities ?? [];
  const released = entities.filter((entity) => releasedOnDisposition(entity));
  if (released.length === 0) return 0;
  const routed = routeEntities(entities, limitContextFrom(info));
  const amounts = released.map((entity) => {
    const entry = routed.find((candidate) => candidate.entity.key === entity.key);
    if (entry?.kind !== "routed") return undefined;
    return sum(
      ...allowedWithRoute(entry, "schedule_e_part_ii")
        .filter((item) => isPassiveItem(entity, item))
        .map((item) => item.amount),
    );
  });
  return amounts.includes(undefined) ? undefined : roundDollars(sum(...amounts));
}

/*
 * Schedule E Part II's nonpassive columns: column (k) less column (i). Line 6
 * leaves out passive income and loss only; a nonpassive K-1 amount, and the
 * overall loss of an entire disposition (releasedLosses), count. Undefined
 * while Part II has a row and its total is not a number.
 */
function nonpassivePartII(form: MagiFields, info: MagiInfo) {
  if (!(info.passThroughEntities ?? []).some((entity) => entity.form !== "1041")) return 0;
  const line32 = numberOrBlank(form["schedule-e.1.line.32_total_partnership_s_corp_income"]);
  const released = releasedLosses(info);
  if (line32 === undefined || released === undefined) return undefined;
  return (
    sum(form["schedule-e.1.line.29a_totals_col_k"]) -
    sum(form["schedule-e.1.line.29b_totals_col_i"]) +
    released
  );
}

/* Line 6, not less than zero; undefined while a part of it is unknown. */
export function modifiedAgi(form: MagiFields, info: MagiInfo): number | undefined {
  const combined = modifiedAgiBeforeFloor(form, info);
  return combined === undefined ? undefined : atLeast(0, combined);
}

/*
 * Line 6 before its floor at zero: below zero when the nonpassive amounts are a
 * loss. Form 8582-CR lines 10 and 22 add net passive income to it before the
 * floor (federal/8582-cr/returnInputs.ts). Undefined while a part is unknown.
 */
export function modifiedAgiBeforeFloor(form: MagiFields, info: MagiInfo): number | undefined {
  // As on Schedule 1 line 10: a business whose line 3 waits.
  if (info.hasBusiness === true && form["schedule-1.0.line.3"] === undefined) return undefined;
  const scheduleE = nonpassiveScheduleE(form, info);
  const partII = nonpassivePartII(form, info);
  const farms = nonpassiveFarmRentals(form, info);
  if (scheduleE === undefined || partII === undefined || farms === undefined) return undefined;
  /*
   * MANUAL EDIT: Form 2555 lines 45 and 50 stay subtracted (Schedule 1 lines 8d and 24j):
   * neither line-6::b01 nor Pub. 925 (rental-activities::b09, ::b10) lists the
   * foreign exclusions among the items left out.
   */
  const income = sum(
    wagesWithoutAdoptionExclusion(form, info),
    ...FORM_1040_INCOME.map((line) => form[`form-1040.${line}`]),
    interestBeforeExclusion(form, info),
    ...SCHEDULE_1_INCOME.map((line) => form[`schedule-1.${line}`]),
    scheduleE,
    partII,
    farms,
  );
  // Line 11 before Form 8815's exclusion: AGI "determined without regard to" section 135 (usc-26-2025::sec::s469::i-3-E).
  const adjustments =
    sum(
      educatorExpensesBeforeExclusion(info),
      ...SCHEDULE_1_ADJUSTMENTS.map((line) => form[`schedule-1.${line}`]),
    ) - sum(form["schedule-1.1.line.24f"]);
  return income - adjustments;
}
