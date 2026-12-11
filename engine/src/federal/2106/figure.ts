/*
 * One Form 2106 fact's figures: Part I, Part II, who files and where line 10
 * goes (irs-2106-inst-2025::sec::line-10::b01–b04).
 */

import {
  isW2FactKey,
  SPOUSE_KEYS,
  type EmployeeBusinessExpensesFactValue,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  w2Owner,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { booleanFact } from "../rentals/passive.js";
import type { Convention } from "./depreciation.js";
import type { Form2106Copy, Form2106Totals } from "./filingInfo.js";
import { impairmentShare, mealsRate, partILines, reservistLimit } from "./lines.js";
import { performingArtistTests, type Marriage } from "./performingArtist.js";
import { line22, vehicleLines, VEHICLES_PER_PAGE, type VehicleLines } from "./vehicle.js";

/* W-2 box 12 code L: substantiated employee business expense reimbursements (irs-2106-inst-2025::sec::line-7::b01). */
const REIMBURSEMENT_CODE = "L";

const MORE_VEHICLES =
  "More than two vehicles need a second Form 2106, page 2 (irs-2106-inst-2025::sec::section-a-general-information::b01), which the engine does not print.";
const CODE_L_UNSPLIT =
  "A W-2 box 12 code L reimbursement belongs on line 7 (irs-2106-inst-2025::sec::line-7::b01), but the expenses do not say how it splits between meals and other expenses.";
const PER_DIEM =
  "A reservist's lodging or meals need the regular federal per diem for the reserve travel days: Schedule 1 line 12 is limited to it (irs-2106-inst-2025::sec::line-10::b01).";
const LODGING =
  "A reservist's line 3 does not say how much is lodging: the per diem limit covers lodging, not fares (irs-2106-inst-2025::sec::line-10::b01).";

/* The owner's W-2 box 12 code L total, cents kept. */
function ownerCodeL(inputs: ResolverInputs, owner: "taxpayer" | "spouse"): number {
  const codeL = factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue)
    .filter((w2) => w2Owner(inputs, w2) === owner)
    .flatMap((w2) => w2.box12 ?? [])
    .filter((entry) => entry.code.toUpperCase() === REIMBURSEMENT_CODE);
  return sum(...codeL.map((each) => each.amount));
}

/* One form's figures: the printed copy and its share of each total. */
export interface Figured {
  copy: Form2106Copy;
  files: boolean;
  parts: Form2106Totals;
}

/* A fact whose lines wait for answers: the keys to ask. */
export interface Waiting {
  waits: string[];
}

export const isWaiting = (outcome: Figured | Waiting | string): outcome is Waiting =>
  typeof outcome === "object" && "waits" in outcome;

/*
 * The performing artist's marital status (performingArtist.ts): married on a
 * joint or separate return; a head of household is married when the return
 * says the spouses lived apart for the last 6 months (Form 1040 page 1's box
 * for MFS or HOH), unmarried when it says not.
 */
function marriageOf(fact: EmployeeBusinessExpensesFactValue, inputs: ResolverInputs): Marriage {
  const filingStatus = filingStatusOf(inputs);
  const headOfHousehold = booleanFact(inputs.factByKey.get(SPOUSE_KEYS.livedApartLastSixMonths));
  const married =
    filingStatus === "head_of_household"
      ? headOfHousehold
      : filingStatus === "married_filing_jointly" || filingStatus === "married_filing_separately";
  const livedApartAllYear =
    fact.livedApartFromSpouseAllYear ??
    booleanFact(inputs.factByKey.get(SPOUSE_KEYS.livedApartAllYear));
  return { filingStatus, married, livedApartAllYear };
}

/* What the return decides for the fact's vehicles: each allowed section 179 by index, and the 2025 convention. */
export interface VehiclesScope {
  section179: ReadonlyMap<number, number>;
  convention?: Convention;
  classElectedOut?: boolean;
  /* The vehicles (by index) that a Form 4797 Part IV recapture fact names (recapture.ts). */
  recaptureStated?: ReadonlySet<number>;
}

/* Part II's columns, or why they cannot be figured. */
function vehicleColumns(fact: EmployeeBusinessExpensesFactValue, scope: VehiclesScope) {
  const vehicles = fact.vehicles ?? [];
  if (vehicles.length > VEHICLES_PER_PAGE) return MORE_VEHICLES;
  const { recaptureStated, ...shared } = scope;
  const columns = vehicles.map((vehicle, index) =>
    vehicleLines(vehicle, {
      ...shared,
      section179: scope.section179.get(index),
      recaptureStated: recaptureStated?.has(index),
    }),
  );
  return (
    columns.find((column): column is string => typeof column === "string") ??
    (columns as VehicleLines[])
  );
}

/*
 * Who files (irs-2106-inst-2025::sec::general-instructions::b01 and the
 * flowchart, ::figure-who-must-file::b01): a person in one of the four groups whose expenses are more than
 * the reimbursements not in box 1. "If line 4 is your only entry, don't complete
 * Form 2106 unless you are claiming" performing-arts, fee-basis or
 * impairment-related expenses (::line-4::b01): a reservist with only line 4
 * does not file.
 *
 * DECISION (2026-12-02, by the author, 2106-1): the flowchart compares all
 * expenses with all reimbursements; line 8 figures each column on its own and
 * says "if line 7 is greater than line 6 in Column A, report the excess as
 * income on Form 1040 ... line 1a" and, when both columns are zero, "attach
 * Form 2106" (irs-2106-face-2025::sec::face-part-i::b02). The engine follows
 * line 8: the form files when line 10 has an amount or column A has an excess
 * (cfr-26-2025::sec::s1.274-5::g-1: the excess "must be reported as income").
 */
function filesForm(fact: EmployeeBusinessExpensesFactValue, copy: Form2106Copy): boolean {
  const { partI } = copy;
  const onlyLine4 = !partI.line1 && !partI.line2 && !partI.line3 && !partI.line5;
  if (fact.qualification === "armed_forces_reservist" && onlyLine4) return false;
  return (partI.line10 ?? 0) > 0 || (partI.excessReimbursement ?? 0) > 0;
}

/* Schedule 1 line 12's part for a reservist: line 10 less the impairment share, up to the limit. */
function reservistPart(fact: EmployeeBusinessExpensesFactValue, copy: Form2106Copy, rest: number) {
  const lodging = fact.lodging;
  const meals = fact.meals ?? 0;
  if ((copy.partI.line3 ?? 0) > 0 && lodging === undefined) return LODGING;
  const needsPerDiem = (lodging ?? 0) > 0 || meals > 0;
  if (
    needsPerDiem &&
    (fact.federalPerDiemLodging === undefined || fact.federalPerDiemMeals === undefined)
  ) {
    return PER_DIEM;
  }
  const deductible = vehicleExpensesDeductible(fact);
  const limit = reservistLimit({
    lines: copy.partI,
    vehicles: deductible ? copy.vehicles : [],
    line22: deductible ? copy.line22 : undefined,
    lodging: lodging ?? 0,
    meals,
    perDiemLodging: fact.federalPerDiemLodging ?? 0,
    perDiemMeals: fact.federalPerDiemMeals ?? 0,
    mealsRate: mealsRate(fact),
  });
  return Math.min(rest, limit);
}

/* Line 10's parts by where each goes (irs-2106-inst-2025::sec::line-10::b01–b04), or a gap. */
function partsOf(
  fact: EmployeeBusinessExpensesFactValue,
  copy: Form2106Copy,
  inputs: ResolverInputs,
) {
  const impairment = impairmentShare(fact, copy.partI);
  const rest = (copy.partI.line10 ?? 0) - impairment;
  const parts = {
    scheduleOne: 0,
    performingArts: 0,
    impairment,
    excessReimbursement: copy.partI.excessReimbursement ?? 0,
    depreciation:
      vehicleExpensesDeductible(fact) &&
      copy.vehicles.some((vehicle) => (vehicle.sectionC?.line28 ?? 0) > 0),
    qualifies: true,
  };
  if (fact.qualification === "fee_basis_official") return { ...parts, scheduleOne: rest };
  if (fact.qualification === "armed_forces_reservist") {
    const part = reservistPart(fact, copy, rest);
    return typeof part === "string" ? part : { ...parts, scheduleOne: part };
  }
  if (fact.qualification === "qualified_performing_artist") {
    const passes = performingArtistTests(fact, rest, marriageOf(fact, inputs));
    if (typeof passes === "string" || typeof passes === "object") return passes;
    // A performing artist who fails tests 1–3 is not one of the four groups: no form (line-10::b02).
    return { ...parts, performingArts: passes ? rest : 0, qualifies: passes };
  }
  return parts;
}

/*
 * "You can't deduct expenses for ... use of a car or other listed property
 * unless you keep records to prove" them (irs-2106-inst-2025::sec::general-instructions::b02;
 * usc-26-2025::sec::s274::d). Line 20 No: Part II prints, and line 1 is blank.
 */
export const vehicleExpensesDeductible = (fact: EmployeeBusinessExpensesFactValue) =>
  fact.hasEvidence !== false;

/* One fact's form, the answers it waits for, or why it cannot be figured. */
export function figure(
  fact: EmployeeBusinessExpensesFactValue,
  inputs: ResolverInputs,
  scope: VehiclesScope = { section179: new Map() },
): Figured | Waiting | string {
  if (ownerCodeL(inputs, fact.owner) > 0 && fact.reimbursements === undefined) {
    return CODE_L_UNSPLIT;
  }
  const columns = vehicleColumns(fact, scope);
  if (typeof columns === "string") return columns;
  const standard = line22(columns);
  const vehicleExpense =
    columns.length === 0 || !vehicleExpensesDeductible(fact)
      ? undefined
      : sum(standard, ...columns.map((each) => each.sectionC?.line29));
  const copy: Form2106Copy = {
    owner: fact.owner,
    occupation: fact.occupation,
    partI: partILines({ ...fact, vehicleExpense, mealsRate: mealsRate(fact) }),
    vehicles: columns,
    line22: standard,
    vehicleAvailableOffDuty: fact.vehicleAvailableOffDuty,
    anotherVehicleAvailable: fact.anotherVehicleAvailable,
    hasEvidence: fact.hasEvidence,
    evidenceIsWritten: fact.evidenceIsWritten,
  };
  const parts = partsOf(fact, copy, inputs);
  if (typeof parts === "string") return parts;
  if ("waits" in parts) return { waits: [parts.waits] };
  const { qualifies, ...totals } = parts;
  return { copy, files: qualifies && filesForm(fact, copy), parts: totals };
}
