/*
 * What the List of Automatic Changes prints about a DCN that the form's
 * other answers must agree with (irs-3115-inst-2025::sec::list-of-dcns). A
 * table holds a DCN only when its note covers the whole change; a note that
 * covers "certain changes" or one part of a DCN (18, 20, 25, 78, 114, 128,
 * 153, 200's cut-off, 204, 222, 226, 231, 236's cut-off, 250, 256, 264, 265)
 * is left to the taxpayer's answers. Each conflict is a missing answer of
 * the change (answers.ts), so its adjustment waits and Cade asks again.
 */

import type { AccountingMethodChangeFactValue } from "../../facts/kinds/accountingMethodChange.js";

/* "In the event the underlying authority for any of the DCNs becomes obsolete or is superseded, then a change can no longer be made under such DCN" (list-of-dcns::b02); each of these is printed "Obsolete." */
const OBSOLETE: ReadonlyArray<string> = [
  "11",
  "12",
  "13",
  "14",
  "15",
  "24",
  "27",
  "32",
  "33",
  "41",
  "50",
  "51",
  "82",
  "94",
  "116",
  "117",
  "119",
  "146",
  "147",
  "175",
  "176",
  "177",
  "178",
  "179",
  "196",
  "197",
  "216",
  "221",
  "239",
];

/* A DCN whose note ends it before a 2025 year of change, with the note's words. */
const ENDED: Readonly<Record<string, string>> = {
  "34": "does not apply for any tax year beginning on or after January 5, 2021",
  "83": "may not be made for a year of change beginning on or after January 1, 2021",
  "84": "may not be made for a year of change beginning on or after January 1, 2021",
  "123": "does not apply to tax years beginning on or after January 5, 2021",
  "231": "applies to a tax year beginning on or before May 10, 2022",
  "235": "does not apply to tax years beginning on or after January 5, 2021",
  "242": "does not apply to tax years beginning after December 31, 2020",
  "243":
    "must be made for the first, second, or third tax year beginning after the first tax year beginning in 2018",
  "248": "is for a tax year of a CFC ending before January 1, 2024",
};

/* "Note. This change is implemented on a cut-off basis" (or "on a modified cut-off basis": DCNs 8 and 87), for the whole change. */
const CUT_OFF: ReadonlyArray<string> = [
  "1",
  "6",
  "8",
  "10",
  "16",
  "17",
  "47",
  "57",
  "58",
  "59",
  "60",
  "61",
  "62",
  "63",
  "65",
  "72",
  "73",
  "87",
  "96",
  "112",
  "125",
  "131",
  "132",
  "140",
  "141",
  "183",
  "217",
  "218",
  "227",
  "247",
];

/* "Note. This change does not receive audit protection." */
const NO_AUDIT_PROTECTION: ReadonlyArray<string> = ["17", "72", "152", "153", "219", "262"];

/* "Complete Schedule E of Form 3115", for the whole change. */
export const SCHEDULE_E_DCNS: ReadonlyArray<string> = [
  "7",
  "8",
  "47",
  "87",
  "88",
  "89",
  "107",
  "109",
  "121",
  "198",
  "199",
  "200",
  "205",
  "206",
  "207",
];

/* "Complete Schedule A, Part I" (122), or "certain lines" of it (233, 259). */
const SCHEDULE_A_DCNS: ReadonlyArray<string> = ["122", "233", "259"];

/* "Complete Schedule D, Part I, of Form 3115." */
const SCHEDULE_D_PART_I_DCNS: ReadonlyArray<string> = ["236"];

/* The DCNs of an automatic change; none for a non-automatic one. */
export const dcnsOf = (change: AccountingMethodChangeFactValue): string[] =>
  change.automatic ? (change.dcns ?? []) : [];

const listedIn = (change: AccountingMethodChangeFactValue, table: ReadonlyArray<string>) =>
  dcnsOf(change).filter((dcn) => table.includes(dcn));

/* Line 1a: a DCN that cannot be used for 2025. */
function endedGaps(change: AccountingMethodChangeFactValue): string[] {
  return dcnsOf(change).flatMap((dcn) => {
    if (OBSOLETE.includes(dcn)) return [`line 1a: DCN ${dcn} is obsolete`];
    const ended = ENDED[dcn];
    return ended ? [`line 1a: DCN ${dcn} ${ended}`] : [];
  });
}

/*
 * Line 25: a cut-off DCN has no section 481(a) adjustment. A form whose
 * DCNs are all cut-off is on a cut-off basis; a form with others too
 * checks both boxes (line-25::b03, someItemsCutOff).
 */
function cutOffGaps(change: AccountingMethodChangeFactValue): string[] {
  const cut = listedIn(change, CUT_OFF);
  if (change.cutOffBasis || cut.length === 0) return [];
  const all = cut.length === dcnsOf(change).length;
  if (!all && change.someItemsCutOff === true) return [];
  return [
    all
      ? `line 25: DCN ${cut.join(", ")} is implemented on a cut-off basis, with no section 481(a) adjustment`
      : `line 25: DCN ${cut.join(", ")} is implemented on a cut-off basis, so line 25 checks both Yes and No`,
  ];
}

/* Line 7a: a DCN that "does not receive audit protection" cannot answer Yes alone. */
function auditProtectionGaps(change: AccountingMethodChangeFactValue): string[] {
  const none = listedIn(change, NO_AUDIT_PROTECTION);
  if (none.length === 0 || change.auditProtection === "no") return [];
  const all = none.length === dcnsOf(change).length;
  if (!all && change.auditProtection === "both") return [];
  return [
    all
      ? `line 7a: DCN ${none.join(", ")} does not receive audit protection`
      : `line 7a: DCN ${none.join(", ")} does not receive audit protection, so line 7a checks both Yes and No`,
  ];
}

/* The schedules the DCNs name (Table B, line-1a::b02). */
function scheduleGaps(change: AccountingMethodChangeFactValue): string[] {
  return [
    ...(listedIn(change, SCHEDULE_E_DCNS).length > 0 && !change.depreciation ? ["Schedule E"] : []),
    ...(listedIn(change, SCHEDULE_A_DCNS).length > 0 && !change.overallMethod
      ? ["Schedule A, Part I"]
      : []),
    ...(listedIn(change, SCHEDULE_D_PART_I_DCNS).length > 0 && !change.longTermContracts
      ? ["Schedule D, Part I"]
      : []),
  ];
}

/* Every answer that conflicts with what the change's DCNs print. */
export function dcnGaps(change: AccountingMethodChangeFactValue): string[] {
  return [
    ...endedGaps(change),
    ...cutOffGaps(change),
    ...auditProtectionGaps(change),
    ...scheduleGaps(change),
  ];
}
