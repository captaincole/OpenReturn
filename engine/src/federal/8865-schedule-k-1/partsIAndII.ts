/*
 * Schedule K-1 (Form 8865), the header and Parts I and II. "On each Schedule
 * K-1 (Form 8865), enter the information about the partnership and the
 * partner in Parts I and II (items A through F). For Schedule K-1 (Form
 * 8865), items E and F, see the instructions for the corresponding Schedule
 * K-1 (Form 1065), items J and L"
 * (irs-8865-inst-2025::sec::general-reporting-instructions-for-schedule-k-1::b01).
 */

import { roundDollars } from "../../money.js";
import { namesOnReturn } from "../returnNames.js";
import { checked, fromCopy, fromK1, type Binding, type Value } from "./access.js";
import type { Form8865ScheduleK1FilingInfo, ScheduleK1Copy } from "./filingInfo.js";

const FORM = "0";

/* "MM/DD/YYYY" to "MM/DD", and to the two digits after "20". */
const monthAndDay = (date: string): string => date.slice(0, 5);
const yearAfterTwenty = (date: string): string => date.slice(8, 10);

/* "For calendar year 2025, or tax year beginning": a calendar-year partnership leaves the dates blank. */
const fiscalYear = (pick: (year: { begins: string; ends: string }) => string): Binding =>
  fromCopy((copy) => (copy.partnership.taxYear ? pick(copy.partnership.taxYear) : undefined));

/* Item C: "For individuals, use a social security number" (irs-8865-inst-2025::sec::identifying-numbers-and-addresses::b01). */
function partnerId(copy: ScheduleK1Copy, info: Form8865ScheduleK1FilingInfo): Value {
  const partner = copy.partner;
  if (partner.kind === "other") return partner.identificationNumber;
  return partner.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
}

/* The filer's name: the owner on a joint return, else the names on the return. */
function filerName(copy: ScheduleK1Copy, info: Form8865ScheduleK1FilingInfo): string | undefined {
  const owner = copy.partner.kind === "filer" ? copy.partner.owner : undefined;
  const first = owner === "spouse" ? info.spouseFirstName : info.taxpayerFirstName;
  const last = owner === "spouse" ? info.spouseLastName : info.taxpayerLastName;
  if (owner === undefined) return namesOnReturn(info);
  return first && last ? `${first} ${last}` : undefined;
}

function filerAddress(info: Form8865ScheduleK1FilingInfo): string | undefined {
  const { homeAddressLine1, homeAddressApt, homeAddressCity, homeAddressState, homeAddressZip } =
    info;
  if (!homeAddressLine1 || !homeAddressCity) return undefined;
  const street = homeAddressApt ? `${homeAddressLine1} ${homeAddressApt}` : homeAddressLine1;
  return `${street}, ${homeAddressCity}, ${homeAddressState ?? ""} ${homeAddressZip ?? ""}`.trim();
}

/* Item D1: name, address, city, state and ZIP code of the partner in item C. */
function partnerNameAndAddress(copy: ScheduleK1Copy, info: Form8865ScheduleK1FilingInfo): Value {
  const partner = copy.partner;
  if (partner.kind === "other") return `${partner.name}, ${partner.address}`;
  const name = filerName(copy, info);
  const address = filerAddress(info);
  return name && address ? `${name}, ${address}` : name;
}

/* A percent as the face prints it, "%" printed beside the box. */
const percent = (value: number | undefined): string | undefined =>
  value === undefined ? undefined : String(value);

const dollars = (value: number | undefined): number | undefined =>
  value === undefined ? undefined : roundDollars(value);

const header: Record<string, Binding> = {
  [`${FORM}.header.final_k1`]: fromK1((k1) => checked(k1.finalK1)),
  [`${FORM}.header.amended_k1`]: fromK1((k1) => checked(k1.amendedK1)),
  [`${FORM}.header.tax_year_begin`]: fiscalYear((year) => monthAndDay(year.begins)),
  [`${FORM}.header.tax_year_end_month_day`]: fiscalYear((year) => monthAndDay(year.ends)),
  [`${FORM}.header.tax_year_end_year`]: fiscalYear((year) => yearAfterTwenty(year.ends)),
};

/* Part I: the partnership, from its Form 8865 fact (items G1, G2(a) and G2(b) of Form 8865). */
const partI: Record<string, Binding> = {
  [`${FORM}.part1.a1_ein`]: fromCopy((copy) => copy.partnership.ein),
  // "Enter the reference ID number used on Form 8865, item G2(b)" (irs-8865-inst-2025::sec::item-a2::b01).
  [`${FORM}.part1.a2_reference_id`]: fromCopy((copy) => copy.partnership.referenceId),
  [`${FORM}.part1.b_name_address`]: fromCopy(
    (copy) => `${copy.partnership.name}, ${copy.partnership.address}`,
  ),
};

/*
 * Part II. Item D2 is blank: the engine holds no partnership interest owned
 * through a disregarded entity (an individual's own interest).
 */
const partII: Record<string, Binding> = {
  [`${FORM}.part2.c_partner_tin`]: fromCopy(partnerId),
  [`${FORM}.part2.d1_name_address`]: fromCopy(partnerNameAndAddress),
  [`${FORM}.part2.d2_owned_through_de`]: fromCopy(() => undefined),
  [`${FORM}.part2.d2_de_tin`]: fromCopy(() => undefined),
  [`${FORM}.part2.d2_de_name`]: fromCopy(() => undefined),
  [`${FORM}.part2.e_profit_begin`]: fromK1((k1) => percent(k1.sharesAtStart?.profit)),
  [`${FORM}.part2.e_profit_end`]: fromK1((k1) => percent(k1.profitPercent)),
  [`${FORM}.part2.e_loss_begin`]: fromK1((k1) => percent(k1.sharesAtStart?.loss)),
  [`${FORM}.part2.e_loss_end`]: fromK1((k1) => percent(k1.lossPercent)),
  [`${FORM}.part2.e_capital_begin`]: fromK1((k1) => percent(k1.sharesAtStart?.capital)),
  [`${FORM}.part2.e_capital_end`]: fromK1((k1) => percent(k1.capitalPercent)),
  [`${FORM}.part2.e_deductions_begin`]: fromK1((k1) => percent(k1.sharesAtStart?.deductions)),
  [`${FORM}.part2.e_deductions_end`]: fromK1((k1) => percent(k1.deductionsPercent)),
  [`${FORM}.part2.e_decrease_sale`]: fromK1((k1) => checked(k1.decreasedBySale)),
  [`${FORM}.part2.e_decrease_exchange`]: fromK1((k1) => checked(k1.decreasedByExchange)),
  [`${FORM}.part2.f_beginning`]: fromK1((k1) => dollars(k1.capitalAccount?.beginning)),
  [`${FORM}.part2.f_contributed`]: fromK1((k1) => dollars(k1.capitalAccount?.contributed)),
  [`${FORM}.part2.f_current_year_income`]: fromK1((k1) =>
    dollars(k1.capitalAccount?.currentYearNetIncome),
  ),
  [`${FORM}.part2.f_other_change`]: fromK1((k1) =>
    dollars(k1.capitalAccount?.otherIncreaseOrDecrease),
  ),
  // Printed in the parentheses the face gives it: a positive amount.
  [`${FORM}.part2.f_withdrawals`]: fromK1((k1) =>
    dollars(k1.capitalAccount?.withdrawalsAndDistributions),
  ),
  [`${FORM}.part2.f_ending`]: fromK1((k1) => dollars(k1.capitalAccount?.ending)),
  // Item G is the Form 1065 K-1's item N.
  [`${FORM}.part2.g_704c_begin`]: fromK1((k1) => dollars(k1.section704cAtStart)),
  [`${FORM}.part2.g_704c_end`]: fromK1((k1) => dollars(k1.section704cAtEnd)),
};

export const partsIAndIIBindings: Record<string, Binding> = { ...header, ...partI, ...partII };
