/* Form 4684 pages 3 and 4: Section C of this copy's Ponzi-type scheme, and Section D (copy 0 only). */

import type { BindingFn } from "../../defineForm.js";
import type { PonziTheftFactValue } from "../../facts/index.js";
import { unsupported } from "../../types.js";
import type { Form4684FilingInfo } from "./filingInfo.js";
import { recoveryFactorBoxes, sectionCLines, type SectionCLines } from "./sectionC.js";
import type { SectionDLines } from "./sectionD.js";
import type { Form4684 } from "./types.js";

type Fn = BindingFn<Form4684, Form4684FilingInfo, keyof Form4684>;
type Value = number | string | undefined;

const copyOf = (info: Form4684FilingInfo): number => info.form4684CopyIndex ?? 0;

/* Scheme n prints on copy n, next to its Part I (resolveInfo.ts puts the Section C losses first). */
const schemeOf = (info: Form4684FilingInfo): PonziTheftFactValue | undefined =>
  info.ponziThefts?.[copyOf(info)]?.value;

const fullName = (info: Form4684FilingInfo): string | undefined =>
  info.taxpayerFirstName && info.taxpayerLastName
    ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
    : undefined;

function schemeLine(pick: (scheme: PonziTheftFactValue, lines: SectionCLines) => Value): Fn {
  return ((_: unknown, info: Form4684FilingInfo) => {
    const scheme = schemeOf(info);
    return scheme && pick(scheme, sectionCLines(scheme));
  }) as Fn;
}

function sectionCBindings(): Record<string, Fn> {
  return {
    "2.line.40_initial_investment": schemeLine((_, lines) => lines.line40),
    "2.line.41_subsequent_investments": schemeLine((_, lines) => lines.line41),
    "2.line.42_income_reported_prior_years": schemeLine((_, lines) => lines.line42),
    "2.line.43_total_invested_and_reported": schemeLine((_, lines) => lines.line43),
    "2.line.44_withdrawals_all_years": schemeLine((_, lines) => lines.line44),
    "2.line.45_total_qualified_investment": schemeLine((_, lines) => lines.line45),
    "2.line.46_recovery_factor_whole": schemeLine(
      (_, lines) => recoveryFactorBoxes(lines.line46).whole,
    ),
    "2.line.46_recovery_factor_decimal": schemeLine(
      (_, lines) => recoveryFactorBoxes(lines.line46).decimal,
    ),
    "2.line.47_line46_times_line45": schemeLine((_, lines) => lines.line47),
    "2.line.48_actual_recovery": schemeLine((_, lines) => lines.line48),
    "2.line.49_potential_insurance_sipc_recovery": schemeLine((_, lines) => lines.line49),
    "2.line.50_total_recovery": schemeLine((_, lines) => lines.line50),
    "2.line.51_deductible_theft_loss": schemeLine((_, lines) => lines.line51),
    "2.part2.fraud_individual_or_entity_name": schemeLine((scheme) => scheme.arrangement.name),
    "2.part2.fraud_individual_or_entity_tin": schemeLine((scheme) => scheme.arrangement.tin),
    "2.part2.fraud_individual_or_entity_address": schemeLine(
      (scheme) => scheme.arrangement.address,
    ),
    "2.part2.prior_returns_years_and_dates_filed": schemeLine(
      (scheme) => scheme.priorReturnsNotMeetingConditions,
    ),
  };
}

/* A Section D line: copy 0 only; an election on an event that is not a declared disaster is the gap. */
function electionLine(pick: (lines: SectionDLines) => Value): Fn {
  return ((_: unknown, info: Form4684FilingInfo) => {
    if (copyOf(info) !== 0) return undefined;
    if (info.form4684SectionDGap) return unsupported(info.form4684SectionDGap);
    return info.form4684SectionD && pick(info.form4684SectionD);
  }) as Fn;
}

/*
 * Part II (lines 55–57), the revocation of a prior election, is attached "to
 * your amended return for the tax year immediately preceding the tax year the
 * loss was sustained" (irs-4684-inst-2025::sec::part-ii-revocation-of-prior-election::b01).
 * The engine prepares the original 2025 return, so Part II is blank by rule.
 */
const amendedReturnOnly: Fn = (() => undefined) as Fn;

/* Page 4's header prints with Part I. */
function headerOfSectionD(pick: (info: Form4684FilingInfo) => string | undefined): Fn {
  return ((_: unknown, info: Form4684FilingInfo) =>
    copyOf(info) === 0 && (info.form4684SectionD || info.form4684SectionDGap)
      ? pick(info)
      : undefined) as Fn;
}

/* Page 3's header prints with this copy's Section C. */
function headerOfSectionC(pick: (info: Form4684FilingInfo) => string | undefined): Fn {
  return ((_: unknown, info: Form4684FilingInfo) =>
    schemeOf(info) ? pick(info) : undefined) as Fn;
}

function sectionDBindings(): Record<string, Fn> {
  return {
    "3.header.taxpayer_name": headerOfSectionD((info) => fullName(info)),
    "3.header.identifying_number": headerOfSectionD((info) => info.taxpayerSSN),
    "3.line.52_disaster_name_description": electionLine((lines) => lines.line52[0]),
    "3.line.52_disaster_name_description_cont": electionLine((lines) => lines.line52[1]),
    "3.line.53_disaster_loss_dates": electionLine((lines) => lines.line53[0]),
    "3.line.53_disaster_loss_dates_cont": electionLine((lines) => lines.line53[1]),
    "3.line.54_damaged_property_address": electionLine((lines) => lines.line54[0]),
    "3.line.54_damaged_property_address_cont": electionLine((lines) => lines.line54[1]),
    "3.line.55_revoked_disaster_and_address": amendedReturnOnly,
    "3.line.55_revoked_disaster_and_address_cont": amendedReturnOnly,
    "3.line.56_prior_election_filed_date": amendedReturnOnly,
    "3.line.57_repayment_arrangements": amendedReturnOnly,
    "3.line.57_repayment_arrangements_cont": amendedReturnOnly,
  };
}

export function sectionCDBindings(): Record<string, Fn> {
  return {
    ...sectionCBindings(),
    "2.header.taxpayer_name": headerOfSectionC((info) => fullName(info)),
    "2.header.identifying_number": headerOfSectionC((info) => info.taxpayerSSN),
    ...sectionDBindings(),
  };
}
