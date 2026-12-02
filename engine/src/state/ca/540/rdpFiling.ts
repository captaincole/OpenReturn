/*
 * Form 540 on a registered domestic partner filing (schedule-rdp/rdpFiling.ts).
 * The header and signing, the exemptions (lines 7 to 11), line 13 and line 32
 * come from the California filing status, the two partners' identity facts
 * and Schedule RDP, as before. On a joint return every other line computes
 * from this filing's amounts and the other partner's stated California
 * amounts (schedule-rdp/partnerCalifornia.ts): lines 12, 71, 72 and 73 add
 * the partner's part (taxableIncome.ts, payments.ts), Schedule CA (540)
 * gives lines 14, 16 and 18 for the couple, and the rest is the form's own
 * arithmetic with the California status. Each line waits while the partner's
 * amounts are not stated, and is a named gap on a separate return, without
 * the worksheet, or with another California form that the engine figures
 * from one person's facts.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { unsupported } from "../../../types.js";
import type { ScheduleRdpFilingInfo } from "../schedule-rdp/filingInfo.js";
import { rdpJointReturn, SCHEDULE_P } from "../schedule-rdp/partnerCalifornia.js";

const PARTNER_DEPENDENTS =
  "An RDP filing whose other partner claims dependents on their own federal return: those dependents are not in this filing's facts, so line 10 and the lines after it are not figured.";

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

const keptAlways = (key: string) =>
  KEPT_PREFIXES.some((prefix) => key.startsWith(prefix)) || KEPT_LINES.has(key);

type AnyBinding = (form: FormAccessor<never>, info: BaseFilingInfo) => unknown;

const LINE_PREFIX = "line.";
const FIRST_CREDIT_LINE = 40;

/* The line number of a key: "line.31_tax_amount" is 31; a contribution code or a non-line field has none. */
function lineNumber(key: string): number | undefined {
  if (!key.startsWith(LINE_PREFIX)) return undefined;
  const number = Number.parseInt(key.slice(LINE_PREFIX.length), 10);
  return Number.isNaN(number) ? undefined : number;
}

/* The lines before line 40 do not read Schedule P (540) (schedule-rdp/partnerCalifornia.ts). */
const notReadBy = (key: string): string[] => {
  const line = lineNumber(key);
  return line !== undefined && line < FIRST_CREDIT_LINE ? [SCHEDULE_P] : [];
};

/* One Form 540 binding on an RDP filing; unchanged on every other return. */
function onRdpFiling(key: string, bind: AnyBinding): AnyBinding {
  return (form, info) => {
    const joint = rdpJointReturn(info, notReadBy(key));
    if (joint.kind === "not_rdp" || keptAlways(key)) return bind(form, info);
    if (partnerDependents(info) > 0) return unsupported(PARTNER_DEPENDENTS);
    if (countsDependents(key)) return bind(form, info);
    if (joint.kind === "gap") return unsupported(joint.reason);
    return joint.kind === "waits" ? undefined : bind(form, info);
  };
}

/* Form 540's bindings with the rules of an RDP filing. */
export const withForm540RdpGaps = <TBindings extends object>(bindings: TBindings): TBindings =>
  Object.fromEntries(
    Object.entries(bindings).map(([key, bind]) => [
      key,
      bind ? onRdpFiling(key, bind as AnyBinding) : bind,
    ]),
  ) as TBindings;
