/*
 * Form 8865 page 2: Schedule A (constructive ownership), Schedule A-1 (certain
 * partners), Schedule A-2 (foreign partners of a section 721(c) partnership)
 * and Schedule A-3 (affiliation schedule). Each has two rows on the face.
 */

import type {
  AffiliatedPartnership,
  ForeignPartnerOf721cPartnership,
  ForeignPartnershipPerson,
} from "../../facts/index.js";
import { unsupported } from "../../types.js";
import { checked, fromCopy, rowOf, yesNoBoxes, type Binding, type Value } from "./access.js";
import type { Form8865Copy } from "./copy.js";

const ROWS = 2;

/* The same person: the same name and identification number. */
const samePerson = (one: ForeignPartnershipPerson, other: ForeignPartnershipPerson): boolean =>
  one.name === other.name && one.identificationNumber === other.identificationNumber;

/* Schedule A rows, when the filer's category lists them (schedule-a-constructive-ownership::b01). */
const constructiveRows = (copy: Form8865Copy): ForeignPartnershipPerson[] =>
  copy.completes.constructiveOwnershipList ? (copy.partnership.constructiveOwnership ?? []) : [];

/* Schedule A-1 rows: "Any person already listed on Schedule A isn't required to be listed again" (schedule-a-1-certain-partners-of::b01). */
function tenPercentRows(copy: Form8865Copy): ForeignPartnershipPerson[] {
  if (!copy.completes.scheduleA1) return [];
  const listedOnA = constructiveRows(copy);
  return (copy.partnership.tenPercentPartners ?? []).filter(
    (person) => !listedOnA.some((listed) => samePerson(listed, person)),
  );
}

const foreignPartnerRows = (copy: Form8865Copy): ForeignPartnerOf721cPartnership[] =>
  copy.completes.scheduleA2 ? (copy.partnership.foreignPartnersOf721c ?? []) : [];

/* "All filers must complete Schedule A-3" (schedule-a-3-affiliation-schedule::b01). */
const affiliatedRows = (copy: Form8865Copy): AffiliatedPartnership[] =>
  copy.partnership.affiliatedPartnerships ?? [];

function personRow(
  schedule: string,
  rows: (copy: Form8865Copy) => ForeignPartnershipPerson[],
  index: number,
  withDirectPartner: boolean,
): Record<string, Binding> {
  const prefix = `1.${schedule === "Schedule A" ? "sched_a" : "sched_a1"}.row_${index + 1}_col`;
  const field = (pick: (person: ForeignPartnershipPerson) => Value) =>
    rowOf(rows, index, ROWS, schedule, pick);
  const fields: Record<string, Binding> = {
    [`${prefix}_name`]: field((person) => person.name),
    [`${prefix}_address`]: field((person) => person.address),
    [`${prefix}_identification_number`]: field((person) => person.identificationNumber),
    [`${prefix}_foreign_person`]: field((person) => checked(person.foreignPerson)),
  };
  if (withDirectPartner) {
    fields[`${prefix}_direct_partner`] = field((person) => checked(person.directPartner));
  }
  return fields;
}

/* A percentage as the box prints it next to its "%" sign. */
const percentText = (percent: number): string => String(percent);

function foreignPartnerRow(index: number): Record<string, Binding> {
  const prefix = `1.sched_a2.row_${index + 1}_col`;
  const field = (pick: (partner: ForeignPartnerOf721cPartnership) => Value) =>
    rowOf(foreignPartnerRows, index, ROWS, "Schedule A-2", pick);
  return {
    [`${prefix}_foreign_partner_name`]: field((partner) => partner.name),
    [`${prefix}_address`]: field((partner) => partner.address),
    // "Enter the 2-letter country code ... for any foreign partner, other than an individual" (schedule-a-2-foreign-partners-of::b01).
    [`${prefix}_country`]: field((partner) => partner.countryCode),
    [`${prefix}_us_taxpayer_id`]: field((partner) => partner.usTaxpayerId),
    [`${prefix}_related_transferor`]: field((partner) => checked(partner.relatedToTransferor)),
    [`${prefix}_capital_percent`]: field((partner) => percentText(partner.capitalPercent)),
    [`${prefix}_profits_percent`]: field((partner) => percentText(partner.profitsPercent)),
  };
}

function affiliatedRow(index: number): Record<string, Binding> {
  const prefix = `1.sched_a3.row_${index + 1}_col`;
  const field = (pick: (row: AffiliatedPartnership, copy: Form8865Copy) => Value) =>
    rowOf(affiliatedRows, index, ROWS, "Schedule A-3", pick);
  return {
    [`${prefix}_name`]: field((row) => row.name),
    [`${prefix}_address`]: field((row) => row.address),
    [`${prefix}_ein`]: field((row) => row.ein),
    // "Only Category 1 filers must complete the 'Total ordinary income or loss' column" (schedule-a-3-affiliation-schedule::b01).
    [`${prefix}_total_ordinary_income`]: field((_, copy) => {
      if (!copy.completes.affiliatedIncomeColumn) return undefined;
      return copy.amountGap ? unsupported(copy.amountGap) : copy.affiliatedIncome[index];
    }),
    [`${prefix}_foreign_partnership`]: field((row) => checked(row.foreignPartnership)),
  };
}

export const schedulesABindings: Record<string, Binding> = {
  // Schedule A: "Check box a if the person filing the return owns a direct interest ... box b if ... constructively owns" (schedule-a-constructive-ownership::b01).
  "1.sched_a.a_owns_direct_interest": fromCopy((copy) =>
    checked(copy.partnership.interest.ownsDirectInterest),
  ),
  "1.sched_a.b_owns_constructive_interest": fromCopy((copy) =>
    checked((copy.partnership.constructiveOwnership ?? []).length > 0),
  ),
  ...personRow("Schedule A", constructiveRows, 0, true),
  ...personRow("Schedule A", constructiveRows, 1, true),
  ...personRow("Schedule A-1", tenPercentRows, 0, false),
  ...personRow("Schedule A-1", tenPercentRows, 1, false),
  ...foreignPartnerRow(0),
  ...foreignPartnerRow(1),
  ...yesNoBoxes("1.sched_a2.other_foreign_direct_partner", (copy) =>
    copy.completes.scheduleA2 ? copy.partnership.otherForeignDirectPartner : undefined,
  ),
  ...affiliatedRow(0),
  ...affiliatedRow(1),
};
