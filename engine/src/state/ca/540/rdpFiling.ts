/*
 * Form 540 on a registered domestic partner filing (schedule-rdp/rdpFiling.ts).
 * It fills the lines that the California filing status, the two partners'
 * identity facts and Schedule RDP settle: the header and signing, the
 * exemptions (lines 7 to 11), line 13 and line 32, the exemption credits
 * after the limit of line 13. Every other line is a named gap: it needs the
 * other partner's California amounts.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { ScheduleRdpFilingInfo } from "../schedule-rdp/filingInfo.js";
import { withRdpFilingGaps } from "../schedule-rdp/rdpFiling.js";

const PARTNER_CALIFORNIA_AMOUNTS =
  "An RDP filing: this Form 540 line needs the other partner's California amounts (state wages, Schedule CA adjustments, itemized deductions, withholding, payments and credits), which the engine does not hold; only the header, the exemptions, line 13 (Schedule RDP line 27) and line 32 are figured.";

const PARTNER_DEPENDENTS =
  "An RDP filing whose other partner claims dependents on their own federal return: those dependents are not in this filing's facts, so line 10 and the lines that count it are not figured.";

const KEPT_PREFIXES = ["header.", "page2.", "signing."];

const KEPT_LINES = new Set([
  "line.7_personal_exemption_count",
  "line.7_personal_exemption_amount",
  "line.8_blind_exemption_count",
  "line.8_blind_exemption_amount",
  "line.9_senior_exemption_count",
  "line.9_senior_exemption_amount",
  "line.13_federal_agi",
]);

/* The lines that count line 10's dependents. */
const DEPENDENT_LINES = new Set([
  "line.10_dependent_exemption_count",
  "line.10_dependent_exemption_amount",
  "line.11_total_exemption_amount",
  "line.32_exemption_credits",
]);

const partnerDependents = (info: BaseFilingInfo): number =>
  (info as ScheduleRdpFilingInfo).scheduleRdp?.partner?.dependentsClaimed ?? 0;

const countsDependents = (key: string) => key.startsWith("dependents.") || DEPENDENT_LINES.has(key);

function keeps(key: string, info: BaseFilingInfo): boolean {
  if (KEPT_PREFIXES.some((prefix) => key.startsWith(prefix)) || KEPT_LINES.has(key)) return true;
  return countsDependents(key) && partnerDependents(info) === 0;
}

const reasonFor = (key: string, info: BaseFilingInfo): string =>
  countsDependents(key) && partnerDependents(info) > 0
    ? PARTNER_DEPENDENTS
    : PARTNER_CALIFORNIA_AMOUNTS;

/* Form 540's bindings with the gaps of an RDP filing. */
export const withForm540RdpGaps = <TBindings extends object>(bindings: TBindings): TBindings =>
  withRdpFilingGaps(bindings, keeps, reasonFor);
