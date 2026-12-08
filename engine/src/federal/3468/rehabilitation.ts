/*
 * Part VII, the rehabilitation credit under section 47
 * (irs-3468-face-2025::sec::face-part-vii::b01, ::b02;
 * irs-3468-inst-2025::sec::part-vii-rehabilitation-credit-under::b01 to ::line-1m::b02).
 */

import type { InvestmentCreditFacility, RehabilitationInvestment } from "../../facts/index.js";
import type { Unsupported } from "../../types.js";
import { ISODate, isoDate } from "../../values.js";
import { yesNo } from "./cells.js";
import { times } from "./lines.js";
import type { PartResult } from "./parts.js";
import type { Lines } from "./sectionLines.js";

/* Line 1j: "multiply line 1g by 4% (0.04)", the yearly fifth of the 20% credit (line-1j::b01). */
export const REHABILITATION_YEARLY_RATE = 0.04;
/* "allowed ratably over a 5-year period beginning in the tax year that the ... building is placed in service" (line-1j::b01). */
export const RATABLE_YEARS = 5;
export const TAX_YEAR = 2025;
/* Substantially rehabilitated: the expenditures are "more than the greater of $5,000 or your adjusted basis" (part-vii-rehabilitation-credit-under::b02). */
export const SUBSTANTIAL_REHABILITATION_FLOOR = 5_000;

const PROGRESS_GAP =
  "The building is not placed in service by the end of 2025 and the section 47(d)(5) election is made: the instructions do not say how the 5-year ratable credit applies to progress expenditures (irs-3468-inst-2025::sec::line-1c-2::b01, ::line-1j::b01).";

const usDate = (date: string | undefined) =>
  date === undefined ? undefined : ISODate.usSlash(isoDate(date));

/* IRC § 47(c)(1)(B)(i)-(ii); 26 CFR § 1.48-12(b)(2)(i): 24-month (2-year) measuring period, or 60-month (5-year) for phased rehabilitation. */
const MEASURING_PERIOD_YEARS = 2;
const PHASED_MEASURING_PERIOD_YEARS = 5;

/* True when begin <= end, duration is at most 24 months (or 60 months if phased), and end falls in placedInService's tax year when given. */
export function validMeasuringPeriod(
  investment: RehabilitationInvestment,
  placedInService?: string,
): boolean {
  const { begin, end } = investment.measuringPeriod;
  if (begin > end) return false;
  const [year, month, day] = begin.split("-").map(Number);
  const maxYears =
    investment.phasedRehabilitation === true
      ? PHASED_MEASURING_PERIOD_YEARS
      : MEASURING_PERIOD_YEARS;
  const exclusiveLimit = new Date(Date.UTC(year! + maxYears, month! - 1, day!))
    .toISOString()
    .slice(0, 10);
  if (end >= exclusiveLimit) return false;
  if (placedInService !== undefined && end.slice(0, 4) !== placedInService.slice(0, 4)) {
    return false;
  }
  return true;
}

/* "more than the greater of $5,000 or your adjusted basis in the building" within a valid measuring period (part-vii-rehabilitation-credit-under::b02). */
export const substantiallyRehabilitated = (
  investment: RehabilitationInvestment,
  placedInService?: string,
): boolean =>
  validMeasuringPeriod(investment, placedInService) &&
  investment.expendituresInMeasuringPeriod >
    Math.max(SUBSTANTIAL_REHABILITATION_FLOOR, investment.adjustedBasis);

/* The tax years of the 5-year period: the year placed in service and the four after it. */
export function inRatablePeriod(placedInService: string): boolean {
  const year = Number(placedInService.slice(0, 4));
  return year <= TAX_YEAR && TAX_YEAR < year + RATABLE_YEARS;
}

/* Lines 1a to 1g, as stated. */
function statedLines(investment: RehabilitationInvestment): Lines {
  return {
    ...yesNo("1a_prior_170h_deduction", investment.priorConservationDeduction),
    "1b": investment.priorConservationDeduction ? investment.priorNpsNumber : undefined,
    "1c": investment.progressExpenditureElection === true ? true : undefined,
    "1d_measuring_period_beginning_date": usDate(investment.measuringPeriod.begin),
    "1d_measuring_period_end_date": usDate(investment.measuringPeriod.end),
    "1e": investment.adjustedBasis,
    "1f": investment.expendituresInMeasuringPeriod,
    "1g": investment.qualifiedExpenditures,
    "1m": usDate(investment.certificationDeadline),
  };
}

/*
 * Line 1j for a qualified rehabilitated building in its 5-year period; 0 for a
 * building that is not substantially rehabilitated or whose period ended
 * (QUESTIONS.md). Line 1k names the NPS project when line 1j has a credit.
 */
export function rehabilitationLines(
  investment: RehabilitationInvestment,
  facility: InvestmentCreditFacility,
  passThroughEin: string | undefined,
): PartResult {
  const lines = statedLines(investment);
  const placed = facility.placedInService < `${TAX_YEAR + 1}-01-01`;
  if (!placed && investment.progressExpenditureElection === true) {
    // unsupported(PROGRESS_GAP), written out: types.ts reads the facts, and Form 4562's activity scope reads this part (propertyResult.ts).
    const gap = { ok: false, reason: PROGRESS_GAP, unsupported: true } satisfies Unsupported;
    return { lines: { ...lines, "1j": gap, "3": gap }, total: 0, gap: PROGRESS_GAP };
  }
  const qualifies = placed && substantiallyRehabilitated(investment, facility.placedInService);
  const line1j =
    qualifies && inRatablePeriod(facility.placedInService)
      ? times(investment.qualifiedExpenditures, REHABILITATION_YEARLY_RATE)
      : 0;
  // 26 CFR § 1.48-12(d)(7)(iv)(A)-(B): report NPS project number and final certification date even if received after the 5-year ratable period ends.
  const reportsNps =
    placed &&
    (investment.npsProjectNumber !== undefined || investment.certificationDate !== undefined);
  if (placed) {
    Object.assign(lines, {
      "1k_i_nps_project_number": investment.npsProjectNumber,
      "1k_iii_nps_certification_date": usDate(investment.certificationDate),
    });
  }
  if (line1j > 0 || reportsNps) {
    lines["1k_ii_pass_through_entity_ein"] = passThroughEin;
  }
  return { lines: { ...lines, "1j": line1j, "3": line1j }, total: line1j };
}
