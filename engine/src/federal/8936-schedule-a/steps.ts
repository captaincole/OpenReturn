/*
 * Schedule A (Form 8936) for one vehicle, question by question in the order the
 * 2025 schedule asks them (irs-8936-scha-face-2025). The walk records each
 * yes/no answer it reached, so the schedule prints them, and the outcome that
 * Form 8936 totals (lines 6, 9, 14, 19; Schedule 2 lines 1b and 1c).
 */

import type { CleanVehicleFactValue } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import type { CleanVehicleSection179Result } from "../4562/cleanVehicleSection179.js";
import { overMagiLimit, type LimitChart } from "../8936/lines.js";
import {
  PREVIOUSLY_OWNED_PRICE_LIMIT,
  businessUsePercent,
  commercialLines,
  newVehicleLines,
  passesLines5To7,
  previouslyOwnedLines,
  transferred,
  type MagiAnswers,
  type PartIReach,
  type VehicleOutcome,
} from "./lines.js";

/* The yes/no lines of the schedule: true is "Yes", false is "No", absent is not reached. */
export type YesNoLine =
  | "5"
  | "6"
  | "7"
  | "8a"
  | "8b"
  | "8c"
  | "8d"
  | "8e"
  | "13a"
  | "13b"
  | "13c"
  | "13d"
  | "13e"
  | "13f"
  | "13g"
  | "18b"
  | "18c"
  | "18d";

export type ScheduleAAnswers = Partial<Record<YesNoLine, boolean>>;

export interface ScheduleAResult {
  reach: PartIReach;
  outcome: VehicleOutcome;
}

/* The walk: the outcome and every yes/no answer on the way to it. */
export interface ScheduleAWalk extends ScheduleAResult {
  answers: ScheduleAAnswers;
}

type Step = (outcome: VehicleOutcome, reach?: PartIReach) => ScheduleAWalk;

/* A walk that stops with the answers given so far. */
const stopper =
  (answers: ScheduleAAnswers): Step =>
  (outcome, reach = 0) => ({ reach, outcome, answers });

const missing = (lines: string) =>
  `The vehicle fact does not state Schedule A (Form 8936) ${lines}; Cade records it from the seller report or the taxpayer.`;

/* "Check the box on line 4b and report the amount from line 4a on Schedule 2" (lines 8a, 8d, 13a, 13c; irs-1040-inst-2025::sec::line-1b-2::b01). */
function repayOrNone(vehicle: CleanVehicleFactValue, why: string): VehicleOutcome {
  if (!transferred(vehicle)) return { kind: "none", why };
  const schedule2Line = vehicle.kind === "new" ? "1b" : "1c";
  return {
    kind: "repay",
    schedule2Line,
    amount: roundDollars(vehicle.creditTransferredToDealer ?? 0),
  };
}

const JOINT_GAP =
  "A 2025 joint return whose 2024 return was not joint: lines 8d and 13c say 'See instructions if your 2025 return is a joint return', and the instructions do not say how (irs-8936-inst-2025::sec::lines-8c-and-8d::b01).";

/*
 * Lines 8c–8d or 13b–13c. "No" at either step: eligible, but a credit already
 * transferred "stop[s] here" — the dealer paid it at the time of sale. "Yes" at
 * both: no credit, and a transferred credit is repaid.
 *
 * DECISION (2026-11-28, by the author): an eligible vehicle whose credit was
 * transferred leaves lines 9–12 (and 14–17) blank. The schedule: "No. If you
 * transferred the credit amount to the dealer at the time of sale, stop here
 * and see instructions" (irs-8936-scha-face-2025::sec::face-part-ii::b01). The
 * instructions: "You must reduce the basis of each vehicle by the amount
 * entered on line 9 of Schedule A (Form 8936) for that vehicle if: ... 2. You
 * transferred the credit to the dealer at the time of sale for that vehicle"
 * (irs-8936-inst-2025::sec::new-clean-vehicle-certification-and::b03, ::b04),
 * which reads as if line 9 held an amount. The engine follows the printed
 * stop, because an amount on line 9 would run on to line 12 and claim again a
 * credit the dealer already paid; line 4a holds the transferred amount.
 */
function magiTest(
  vehicle: CleanVehicleFactValue,
  chart: LimitChart,
  magi: MagiAnswers,
  lines: { year2025: YesNoLine; year2024: YesNoLine },
  answers: ScheduleAAnswers,
): ScheduleAWalk | { eligible: ScheduleAAnswers; reach: PartIReach } {
  if (magi.line2 === undefined || magi.status2025 === undefined) {
    return stopper(answers)({ kind: "waits", on: "line2" }, 1);
  }
  const over2025 = overMagiLimit(magi.line2, chart, magi.status2025);
  const after2025 = { ...answers, [lines.year2025]: over2025 };
  const stop2025 = stopper(after2025);
  if (!over2025) {
    if (transferred(vehicle))
      return stop2025({ kind: "none", why: "credit transferred; eligible" }, 1);
    return { eligible: after2025, reach: 1 };
  }
  if (magi.line4 === undefined || magi.status2024 === undefined) {
    return stop2025({ kind: "waits", on: "line4" }, 2);
  }
  const jointNow = magi.status2025 === "married_filing_jointly";
  if (jointNow && magi.status2024 !== "married_filing_jointly") {
    return stop2025({ kind: "gap", reason: JOINT_GAP }, 2);
  }
  const over2024 = overMagiLimit(magi.line4, chart, magi.status2024);
  const after2024 = { ...after2025, [lines.year2024]: over2024 };
  const stop2024 = stopper(after2024);
  if (over2024)
    return stop2024(repayOrNone(vehicle, "modified AGI over the limit for 2024 and 2025"), 2);
  if (transferred(vehicle))
    return stop2024({ kind: "none", why: "credit transferred; eligible" }, 2);
  return { eligible: after2024, reach: 2 };
}

const isWalk = (value: object): value is ScheduleAWalk => "outcome" in value;

const BUSINESS_USE_TRANSFER_LIMIT = 50;
const NEW_BUSINESS_TRANSFER_GAP =
  "A new clean vehicle with 50% or more business use is a section 38 general business credit and cannot be transferred to the dealer at the time of sale (26 CFR §§ 1.30D-1(b)(1), 1.30D-5(d)).";

/* Part II (lines 8a–11) and Part III (line 12): a new clean vehicle. */
function newVehicle(vehicle: CleanVehicleFactValue, magi: MagiAnswers, start: ScheduleAAnswers) {
  if (
    transferred(vehicle) &&
    vehicle.businessUsePercent !== undefined &&
    businessUsePercent(vehicle.businessUsePercent, vehicle.businessUseMonths) >=
      BUSINESS_USE_TRANSFER_LIMIT
  ) {
    return stopper(start)({ kind: "gap", reason: NEW_BUSINESS_TRANSFER_GAP });
  }
  if (vehicle.resoldWithin30Days === undefined) {
    return stopper(start)({ kind: "gap", reason: missing("line 8a") });
  }
  const after8a = { ...start, "8a": vehicle.resoldWithin30Days };
  if (vehicle.resoldWithin30Days)
    return stopper(after8a)(repayOrNone(vehicle, "resold within 30 days"));
  // Line 8b: the engine files individual income tax returns only, so "Yes. Go to line 8c."
  const after8b = { ...after8a, "8b": true };
  const test = magiTest(vehicle, "new", magi, { year2025: "8c", year2024: "8d" }, after8b);
  if (isWalk(test)) return test;
  const after8e = { ...test.eligible, "8e": vehicle.acquiredForUse };
  const stop = stopper(after8e);
  if (!vehicle.acquiredForUse)
    return stop({ kind: "none", why: "not acquired for use" }, test.reach);
  if (vehicle.tentativeCredit === undefined || vehicle.businessUsePercent === undefined) {
    return stop({ kind: "gap", reason: missing("lines 9 and 10") }, test.reach);
  }
  const percent = businessUsePercent(vehicle.businessUsePercent, vehicle.businessUseMonths);
  return stop(newVehicleLines(vehicle.tentativeCredit, percent), test.reach);
}

/* Lines 13d–13g after the modified AGI test; then lines 14–17. */
function previouslyOwnedQuestions(
  vehicle: CleanVehicleFactValue,
  claimableAsDependent: boolean | undefined,
  eligible: ScheduleAAnswers,
  reach: PartIReach,
): ScheduleAWalk {
  const { claimedUsedCreditInPrior3Years: claimedBefore, salesPrice } = vehicle;
  if (claimedBefore === undefined || salesPrice === undefined) {
    return stopper(eligible)({ kind: "gap", reason: missing("lines 13d and 14") }, reach);
  }
  const after13d = { ...eligible, "13d": claimedBefore };
  if (claimedBefore) {
    return stopper(after13d)(
      { kind: "none", why: "a previously owned credit in the 3 years before" },
      reach,
    );
  }
  const overPrice = salesPrice > PREVIOUSLY_OWNED_PRICE_LIMIT;
  const after13e = { ...after13d, "13e": overPrice };
  if (overPrice) return stopper(after13e)({ kind: "none", why: "sales price over $25,000" }, reach);
  const after13f = { ...after13e, "13f": vehicle.acquiredForUse };
  if (!vehicle.acquiredForUse)
    return stopper(after13f)({ kind: "none", why: "not acquired for use" }, reach);
  if (claimableAsDependent === undefined)
    return stopper(after13f)({ kind: "waits", on: "dependent" }, reach);
  const after13g = { ...after13f, "13g": claimableAsDependent };
  if (claimableAsDependent)
    return stopper(after13g)({ kind: "none", why: "can be claimed as a dependent" }, reach);
  return stopper(after13g)(previouslyOwnedLines(salesPrice), reach);
}

/* Part IV (lines 13a–17): a previously owned clean vehicle. */
function previouslyOwned(
  vehicle: CleanVehicleFactValue,
  magi: MagiAnswers,
  claimableAsDependent: boolean | undefined,
  start: ScheduleAAnswers,
): ScheduleAWalk {
  if (vehicle.resoldWithin30Days === undefined) {
    return stopper(start)({ kind: "gap", reason: missing("line 13a") });
  }
  const after13a = { ...start, "13a": vehicle.resoldWithin30Days };
  if (vehicle.resoldWithin30Days)
    return stopper(after13a)(repayOrNone(vehicle, "resold within 30 days"));
  const chart = "previously_owned";
  const test = magiTest(vehicle, chart, magi, { year2025: "13b", year2024: "13c" }, after13a);
  if (isWalk(test)) return test;
  return previouslyOwnedQuestions(vehicle, claimableAsDependent, test.eligible, test.reach);
}

const COMMERCIAL_TRANSFER_GAP =
  "A qualified commercial clean vehicle with a credit transferred to the dealer: Schedule A has no transfer step in Part V.";

/* Part V (lines 18b–26): a qualified commercial clean vehicle. Line 18a is blank (bindings.ts). */
function commercial(
  vehicle: CleanVehicleFactValue,
  start: ScheduleAAnswers,
  section179?: CleanVehicleSection179Result,
): ScheduleAWalk {
  if (transferred(vehicle)) return stopper(start)({ kind: "gap", reason: COMMERCIAL_TRANSFER_GAP });
  if (vehicle.depreciable === undefined) {
    return stopper(start)({ kind: "gap", reason: missing("line 18b") });
  }
  const after18b = { ...start, "18b": vehicle.depreciable };
  if (!vehicle.depreciable) {
    return stopper(after18b)({ kind: "none", why: "not of a character subject to depreciation" });
  }
  const after18c = { ...after18b, "18c": vehicle.acquiredForUse };
  if (!vehicle.acquiredForUse)
    return stopper(after18c)({ kind: "none", why: "not acquired for use" });
  if (section179?.kind === "gap") {
    return stopper(after18c)({ kind: "gap", reason: section179.reason });
  }
  if (section179?.kind === "waits") {
    return stopper(after18c)({ kind: "waits", on: "section179" });
  }
  const { basis, poweredByGasOrDiesel, incrementalCost, grossVehicleWeightRating } = vehicle;
  if (
    basis === undefined ||
    poweredByGasOrDiesel === undefined ||
    incrementalCost === undefined ||
    grossVehicleWeightRating === undefined
  ) {
    return stopper(after18c)({ kind: "gap", reason: missing("lines 18d, 18e, 19 and 23") });
  }
  const section179Deduction =
    section179?.kind === "amount" ? section179.amount : vehicle.section179Deduction;
  const outcome = commercialLines({
    basis,
    section179Deduction,
    poweredByGasOrDiesel,
    incrementalCost,
    grossVehicleWeightRating,
  });
  return stopper({ ...after18c, "18d": poweredByGasOrDiesel })(outcome);
}

const MISSING_VIN_TRANSFER_GAP =
  "A credit transferred to the dealer for a vehicle with no VIN on Schedule A (Form 8936) line 2: IRC §§ 30D(f)(9) and 25E(d) require the VIN on the return, and Schedule A has no repayment step for a missing VIN.";

const OUT_OF_RANGE_TRANSFER_GAP =
  "A credit transferred to the dealer for a vehicle that lines 5–7 rule out (acquired after September 30, 2025, not placed in service in 2025, or ineligible model year for line 6): Schedule A stops at line 7 and says nothing about repayment.";

/*
 * Lines 5–7: the first "Yes" sends the vehicle to its part; three "No"s stop
 * the schedule ("You can't use this schedule to figure a credit amount for a
 * vehicle not described on line 5, 6, or 7").
 */
function linesFiveToSeven(vehicle: CleanVehicleFactValue): ScheduleAAnswers {
  const passes = passesLines5To7(vehicle);
  if (passes && vehicle.kind === "new") return { "5": true };
  if (passes && vehicle.kind === "previously_owned") return { "5": false, "6": true };
  if (passes && vehicle.kind === "commercial") return { "5": false, "6": false, "7": true };
  return { "5": false, "6": false, "7": false };
}

/* One vehicle's Schedule A, with every yes/no answer it reached. */
export function walkScheduleA(
  vehicle: CleanVehicleFactValue,
  magi: MagiAnswers,
  claimableAsDependent?: boolean,
  section179?: CleanVehicleSection179Result,
): ScheduleAWalk {
  if (!vehicle.vin.trim()) {
    return transferred(vehicle)
      ? stopper({})({ kind: "gap", reason: MISSING_VIN_TRANSFER_GAP })
      : stopper({})({
          kind: "none",
          why: "no VIN included on the return (IRC §§ 30D(f)(9), 25E(d), 45W(e))",
        });
  }
  const start = linesFiveToSeven(vehicle);
  if (start["7"] === false) {
    return transferred(vehicle)
      ? stopper(start)({ kind: "gap", reason: OUT_OF_RANGE_TRANSFER_GAP })
      : stopper(start)({ kind: "none", why: "not described on line 5, 6 or 7" });
  }
  if (vehicle.kind === "new") return newVehicle(vehicle, magi, start);
  if (vehicle.kind === "previously_owned") {
    return previouslyOwned(vehicle, magi, claimableAsDependent, start);
  }
  return commercial(vehicle, start, section179);
}

/* One vehicle's Schedule A as Form 8936 reads it: how far Part I goes, and the outcome. */
export function scheduleA(
  vehicle: CleanVehicleFactValue,
  magi: MagiAnswers,
  claimableAsDependent?: boolean,
  section179?: CleanVehicleSection179Result,
): ScheduleAResult {
  const { reach, outcome } = walkScheduleA(vehicle, magi, claimableAsDependent, section179);
  return { reach, outcome };
}
