/*
 * The copies of Form 8933 a return files:
 *
 * - one for each facility fact: "If you own multiple facilities ... complete
 *   a separate Form 8933 for each facility" (irs-8933-inst-2025::sec::line-3::b01);
 * - one for the credits other taxpayers elected to allow the taxpayer (line
 *   7) and the recapture of those credits (line 10), and for a taxpayer who
 *   only disposes of, injects or utilizes carbon oxide, who "must also file
 *   Form 8933" (reporting-based-on-csa-ansi-iso-27916-19::b02): the claimant
 *   copy, with no Part I ("If you're claiming the credit for a facility or
 *   equipment in Part III, you must complete Part I", part-i::b01);
 * - one for the K-1 credits: "On a separate Form 8933 enter your distributive
 *   share" (line-8-2::b01), only next to another copy ("If your only carbon
 *   oxide sequestration credit is a credit which was allocated to you, do not
 *   report the credit on Form 8933").
 */

import {
  getCarbonOxideElectionFacts,
  getCarbonOxideFacilityFacts,
  getCarbonOxideStorageOwnerFacts,
  type CarbonOxideFacilityFact,
} from "../../facts/index.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { k1EntitiesWithRoute, type ReceivedItem } from "../passThrough/receipts.js";
import {
  gapCells,
  rateText,
  tonsText,
  withPrefix,
  type Cells,
  type CellValue,
  type FormCopy,
} from "./cells.js";
import {
  facilityLcaApproved,
  filedOperatorFacts,
  filedUtilizationFacts,
  hasCompleteApprovedScheduleF,
  hasUnreportedNegativeStorage,
} from "./certifications.js";
import { electionFigures, receivedElections } from "./election.js";
import { electedCreditLines, type ElectionRow } from "./lines.js";
import { facilityPartsIAndII, waitsForPwa } from "./partI.js";
import { facilityPartIII, PAGE_4 } from "./partIII.js";
import { waitsForCaptureDesign } from "./qualification.js";
import { AFTER_2022_FROM } from "./rates.js";
import { activeRecaptureEvents, recaptureGapOf, recaptureOnLine10 } from "./recapture.js";

export const CLAIMANT_COPY = "claimant";
export const PASS_THROUGH_COPY = "pass_through";
/* The K-1 detail of box 15 (box 13) code AW (passThrough box tables). */
export const CARBON_OXIDE_DETAIL = "carbon_oxide_sequestration";

export const LINE_7_ROWS = ["7a", "7b", "7c"];
export const LINE_8 = "8_credit_from_partnerships_s_corporations";
export const LINE_9 = "9_add_lines_6_7f_8";
export const LINE_10 = "10_credit_recaptured";

const ELECTIVE_GAP =
  "An elective payment election is for a facility or equipment placed in service after 2022 (irs-8933-inst-2025::sec::how-to-figure-the-credit::b06, b07), and this facility's date is earlier.";
const STATEMENT_GAP =
  "The K-1 prints STMT for the carbon oxide sequestration credit, and the K-1 fact does not hold the amount.";

/* Line 10 of a facility: what site owners reported to the taxpayer as supplier, and the taxpayer's own Schedules D for it. */
function facilityRecapture(inputs: ResolverInputs, fact: CarbonOxideFacilityFact): CellValue {
  const reported = (fact.value.recapturesReported ?? []).map((each) => each.amount);
  const ownEvents = activeRecaptureEvents(inputs).filter(
    ({ value }) => value.facilityKey === fact.key,
  );
  for (const { value } of ownEvents) {
    const gap = recaptureGapOf(value);
    if (gap !== undefined) return unsupported(gap);
  }
  // Line 10 waits for the Schedule D answer of a negative certified volume (certifications.ts).
  if (!claimantCopyFiles(inputs) && hasUnreportedNegativeStorage(inputs)) return undefined;
  const own = ownEvents.map(({ value }) => recaptureOnLine10(value));
  return roundDollars(sumOrBlank(...reported, ...own));
}

/* One facility's Form 8933. */
export function facilityCopy(inputs: ResolverInputs, fact: CarbonOxideFacilityFact): FormCopy {
  const { key, value } = fact;
  const electsForOthers = electsForOthersAt(inputs, key, value.ownsEquipment);
  const partIII = facilityPartIII(inputs, key, value);
  const electiveTooEarly =
    value.electivePayment !== undefined && value.placedInService < AFTER_2022_FROM;
  const lines: Cells = {
    [LINE_9]: electiveTooEarly ? unsupported(ELECTIVE_GAP) : partIII.line6,
    [LINE_10]: facilityRecapture(inputs, fact),
  };
  return {
    key,
    cells: {
      ...facilityPartsIAndII(value, electsForOthers, facilityLcaApproved(inputs, value)),
      ...partIII.cells,
      ...withPrefix(PAGE_4, lines),
    },
    waiting: waitsForPwa(value) || waitsForCaptureDesign(value),
    form7220Wait: partIII.form7220Wait,
  };
}

/* The taxpayer made a valid Schedule E for the facility (line 27). */
const electsForOthersAt = (
  inputs: ResolverInputs,
  facilityKey: string,
  ownsEquipment: boolean,
): boolean =>
  ownsEquipment &&
  getCarbonOxideElectionFacts(inputs.facts).some(
    ({ value }) =>
      value.role === "made" &&
      value.facilityKey === facilityKey &&
      value.claimantNotSubcontractor &&
      value.tonsAllowed > 0,
  );

/* The rows of line 7 from the received copies; a gap for a copy with no rate. */
export function electedRows(inputs: ResolverInputs): { rows: ElectionRow[]; gap?: Unsupported } {
  const rows: ElectionRow[] = [];
  for (const fact of receivedElections(inputs)) {
    const figures = electionFigures(inputs, fact);
    if (!("rate" in figures) || figures.rate === undefined || figures.credit === undefined) {
      return { rows, gap: unsupported(figures.gap ?? "A received Schedule E has no rate.") };
    }
    rows.push({
      ein: fact.value.electingTaxpayer.tin,
      tons: fact.value.tonsAllowed,
      rate: figures.rate,
      credit: figures.credit,
    });
  }
  return { rows };
}

const LINE_7_KEYS = [
  "7d_add_lines_7a_7b_7c",
  "7e_other_credit_elected_by_another",
  "7f_add_lines_7d_7e",
];

/* Lines 7a to 7f. */
function line7Cells(inputs: ResolverInputs): { cells: Cells; line7f: CellValue } {
  const { rows, gap } = electedRows(inputs);
  if (gap) return { cells: gapCells(LINE_7_KEYS, gap), line7f: gap };
  if (rows.length === 0) return { cells: {}, line7f: undefined };
  const lines = electedCreditLines(rows);
  const cells: Cells = {};
  lines.rows.forEach((row, index) => {
    const prefix = `${LINE_7_ROWS[index]}_credit_elected_by_another_col_`;
    cells[`${prefix}i`] = row.ein;
    cells[`${prefix}ii`] = tonsText(row.tons);
    cells[`${prefix}iii`] = rateText(row.rate);
    cells[`${prefix}iv`] = row.credit;
  });
  // Line 7e: "Report all other ... credit": blank when every election fits on lines 7a to 7c.
  const others = rows.length > LINE_7_ROWS.length ? lines.line7e : undefined;
  return {
    cells: {
      ...cells,
      [LINE_7_KEYS[0]!]: lines.line7d,
      [LINE_7_KEYS[1]!]: others,
      [LINE_7_KEYS[2]!]: lines.line7f,
    },
    line7f: lines.line7f,
  };
}

/* The claimant copy files for received elections, for the recapture of credits that came by election, or for a schedule with no facility copy. */
function claimantCopyFiles(inputs: ResolverInputs): boolean {
  if (receivedElections(inputs).length > 0) return true;
  if (activeRecaptureEvents(inputs).some(({ value }) => value.facilityKey === undefined)) {
    return true;
  }
  if (getCarbonOxideFacilityFacts(inputs.facts).length > 0) return false;
  return (
    getCarbonOxideStorageOwnerFacts(inputs.facts).length > 0 ||
    filedOperatorFacts(inputs).length > 0 ||
    filedUtilizationFacts(inputs).length > 0
  );
}

/* Line 10 of the claimant copy: Schedules D without a facilityKey, a gap on an invalid recapture, blank while a negative certified volume waits for its Schedule D. */
function claimantRecapture(inputs: ResolverInputs): CellValue {
  const events = activeRecaptureEvents(inputs).filter(
    ({ value }) => value.facilityKey === undefined,
  );
  for (const { value } of events) {
    const gap = recaptureGapOf(value);
    if (gap !== undefined) return unsupported(gap);
  }
  if (hasUnreportedNegativeStorage(inputs)) return undefined;
  const amounts = events.map(({ value }) => recaptureOnLine10(value));
  return roundDollars(sumOrBlank(...amounts));
}

/* The claimant copy: Part II, lines 7 to 10. */
export function claimantCopy(inputs: ResolverInputs): FormCopy | undefined {
  if (!claimantCopyFiles(inputs)) return undefined;
  const line7 = line7Cells(inputs);
  const partII: Cells = {
    // Line 1: a utilization facility files Schedule F only with its IRS LCA approval letter and complete certifications.
    "1_lca_approved_by_irs": hasCompleteApprovedScheduleF(inputs),
    "3_ensured_disposal_or_use": true,
    "5_another_taxpayer_elected_allow_you": receivedElections(inputs).length > 0,
  };
  const lines: Cells = {
    ...line7.cells,
    [LINE_9]: typeof line7.line7f === "object" ? line7.line7f : sumOrBlank(line7.line7f),
    [LINE_10]: claimantRecapture(inputs),
  };
  return {
    key: CLAIMANT_COPY,
    cells: { ...withPrefix("2.part2.", partII), ...withPrefix(PAGE_4, lines) },
    waiting: false,
  };
}

/* The K-1 items of code AW on the return. */
export const k1CarbonOxideItems = (inputs: ResolverInputs): ReceivedItem[] =>
  k1EntitiesWithRoute(inputs, "form_3800").filter(
    (received) => received.item.detail === CARBON_OXIDE_DETAIL,
  );

/* The pass-through copy, or undefined with no K-1 credit. */
export function passThroughCopy(inputs: ResolverInputs): FormCopy | undefined {
  const items = k1CarbonOxideItems(inputs);
  if (items.length === 0) return undefined;
  const missing = items.some((received) => received.item.amount === undefined);
  const total: CellValue = missing
    ? unsupported(STATEMENT_GAP)
    : sum(...items.map((received) => roundDollars(received.item.amount ?? 0)));
  return {
    key: PASS_THROUGH_COPY,
    cells: withPrefix(PAGE_4, { [LINE_8]: total, [LINE_9]: total }),
    waiting: false,
  };
}

/* Every copy: the facilities in the order recorded, the claimant copy, and the pass-through copy last, next to another. */
export function form8933Copies(inputs: ResolverInputs): FormCopy[] {
  const facilities = getCarbonOxideFacilityFacts(inputs.facts).map((fact) =>
    facilityCopy(inputs, fact),
  );
  const claimant = claimantCopy(inputs);
  const own = claimant === undefined ? facilities : [...facilities, claimant];
  const passThrough = passThroughCopy(inputs);
  return own.length > 0 && passThrough !== undefined ? [...own, passThrough] : own;
}
