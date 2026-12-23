/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type FormAccessor } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { nondeductibleLeftover, worksheetLine10 } from "../schedule-1/iraDeduction.js";
import { jointIraOnReturn, leftoverOf } from "../schedule-1/iraLine.js";
import { withLaterCopies } from "../schedule-se/copies.js";
import type { Form8606FilingInfo, IraHolder } from "./filingInfo.js";
import {
  RATIO_PLACES,
  RATIO_SCALE,
  partIFigures,
  partIIFigures,
  type PartIFigures,
  type PartIIFigures,
} from "./lines.js";
import { line16Of, partIIIFigures, type PartIIIFigures } from "./partIII.js";
import type { Form8606 } from "./types.js";

type Form = FormAccessor<Form8606>;

/* The IRA holder this copy is for. */
export function holderOf(info: Form8606FilingInfo): IraHolder | undefined {
  return info.form8606Filers?.[info.form8606CopyIndex ?? 0];
}

/* Line 1 on a joint return: what the worksheet leaves of this person's own column (schedule-1/iraLine.ts). */
function jointLine1(form: Form, info: Form8606FilingInfo, owner: IraHolder["owner"]) {
  const columns = jointIraOnReturn(form, info);
  if (columns === undefined || isUnsupported(columns)) return columns;
  return roundDollars(leftoverOf(columns[owner]));
}

/*
 * MANUAL EDIT: line 1 (irs-8606-inst-2025::sec::line-1::b01). With only
 * `contributions` stated, the IRA Deduction Worksheet's lines 10 and 11 less
 * line 12 (Schedule 1 line 20); it waits while line 20 waits. Otherwise the
 * stated nondeductible contributions.
 */
function line1(form: Form, info: Form8606FilingInfo) {
  const holder = holderOf(info);
  if (!holder?.partI) return undefined;
  if (holder.line1Gap) return unsupported(holder.line1Gap);
  if (!holder.line1FromWorksheet) return roundDollars(holder.ira?.nondeductibleContributions ?? 0);
  const line12 = form["schedule-1.1.line.20"];
  if (typeof line12 !== "number") return undefined;
  if (info.jointIra) return jointLine1(form, info, holder.owner);
  const earnings =
    sum(withLaterCopies(form["schedule-se.0.line.6"], info, "0.line.6")) -
    sum(
      form["schedule-1.1.line.15"] as number | undefined,
      form["schedule-1.1.line.16"] as number | undefined,
    );
  const line10 = worksheetLine10(
    sum(holder.worksheetWages, form["schedule-1.0.line.2a"] as number | undefined),
    earnings,
  );
  return roundDollars(nondeductibleLeftover(line10, holder.ira?.contributions ?? 0, line12));
}

/* MANUAL EDIT: lines 2–15c from lines.ts, after line 1 settles. */
const partI =
  <T extends number | string>(read: (figures: PartIFigures) => T | undefined) =>
  (form: Form, info: Form8606FilingInfo): T | undefined => {
    const holder = holderOf(info);
    const figures =
      holder && partIFigures(holder, form["0.line.1_nondeductible_traditional_contributions"]);
    return figures === undefined ? undefined : read(figures);
  };

/* MANUAL EDIT: lines 16–18 from lines.ts. */
const partII =
  (read: (figures: PartIIFigures) => number | undefined) =>
  (form: Form, info: Form8606FilingInfo) => {
    const holder = holderOf(info);
    if (!holder) return undefined;
    const one = partIFigures(holder, form["0.line.1_nondeductible_traditional_contributions"]);
    const figures = partIIFigures(holder, one);
    return figures === undefined ? undefined : read(figures);
  };

/* Line 10 prints as a whole-number box and a decimal box. */
const ratioWhole = (scaled: number | undefined) =>
  scaled === undefined ? undefined : scaled === RATIO_SCALE ? 1 : 0;
const ratioDecimal = (scaled: number | undefined) =>
  scaled === undefined ? undefined : String(scaled % RATIO_SCALE).padStart(RATIO_PLACES, "0");

/* MANUAL EDIT: Part III (irs-8606-inst-2025::sec::part-iii-distributions-from-roth-iras::b01), from partIII.ts. */
function partIIIBindings() {
  const line =
    (read: (figures: PartIIIFigures) => number | undefined, isLine19 = false) =>
    (_: unknown, info: Form8606FilingInfo) => {
      const holder = holderOf(info);
      if (!holder?.rothDistribution || !holder.roth) return undefined;
      const figures = partIIIFigures(
        holder.rothRows,
        holder.roth,
        holder.qualifiedDisasterRoth,
        line16Of(holder.ira),
      );
      // A line 19 of 0: "don't complete Part III" (irs-8606-inst-2025::sec::line-19::b02).
      if (figures.line19 === 0) return undefined;
      // Lines 20 through 25c wait for the line 20 answer (partIII.ts line20With).
      return figures.line20Waits && !isLine19 ? undefined : read(figures);
    };
  return {
    "1.line.19_nonqualified_roth_distributions": line((figures) => figures.line19, true),
    "1.line.20_first_time_homebuyer_expenses": line((figures) =>
      figures.line20 > 0 ? figures.line20 : undefined,
    ),
    "1.line.21_line_19_minus_line_20": line((figures) => figures.line21),
    "1.line.22_basis_roth_contributions": line((figures) => figures.line22),
    "1.line.23_line_21_minus_line_22": line((figures) => figures.line23),
    "1.line.24_basis_roth_conversions_rollovers": line((figures) => figures.line24),
    "1.line.25a_line_23_minus_line_24": line((figures) => figures.line25a),
    // Without a Form 8915-F Roth IRA distribution line 25b stays blank (QUESTIONS.md 1).
    "1.line.25b_roth_qualified_disaster_distributions": (_: unknown, info: Form8606FilingInfo) => {
      const holder = holderOf(info);
      if (!holder?.rothDistribution || !holder.roth) return undefined;
      const figures = partIIIFigures(
        holder.rothRows,
        holder.roth,
        holder.qualifiedDisasterRoth,
        line16Of(holder.ira),
      );
      if (figures.line19 === 0 || figures.line20Waits || figures.line23 === 0) return undefined;
      if (figures.line25a !== undefined && figures.line25a > 0 && holder.qualifiedDisasterGap)
        return unsupported(holder.qualifiedDisasterGap);
      return figures.line25b;
    },
    // Line 23 of zero skips lines 24 and 25; line 25a of zero skips 25b and 25c (the form's text).
    "1.line.25c_taxable_roth_distributions": (_: unknown, info: Form8606FilingInfo) => {
      const holder = holderOf(info);
      if (!holder?.rothDistribution || !holder.roth) return undefined;
      const figures = partIIIFigures(
        holder.rothRows,
        holder.roth,
        holder.qualifiedDisasterRoth,
        line16Of(holder.ira),
      );
      if (
        figures.line19 === 0 ||
        figures.line20Waits ||
        figures.line23 === 0 ||
        figures.line25a === 0
      )
        return undefined;
      if (figures.line25a !== undefined && holder.qualifiedDisasterGap)
        return unsupported(holder.qualifiedDisasterGap);
      return figures.line25c;
    },
  };
}

/*
 * MANUAL EDIT: blank by rule. The address block reads "Fill in Your Address
 * Only if You Are Filing This Form by Itself and Not With Your Tax Return"
 * (irs-8606-face-2025::sec::face-header::b01), and the signature and paid
 * preparer block reads "Sign Here Only if You Are Filing This Form by Itself
 * and Not With Your Tax Return" (irs-8606-face-2025::sec::face-part-iii::b02–b03;
 * irs-8606-inst-2025::sec::when-and-where-to-file::b01: "Be sure to include
 * your address on page 1 of the form and your signature and the date on page 2"
 * only when no income tax return is filed). The engine always files Form 8606
 * with Form 1040, whose own paid preparer block covers it.
 */
const FILED_WITH_RETURN = (): undefined => undefined;

const FILED_ALONE_FIELDS = [
  "0.header.home_address",
  "0.header.apt_no",
  "0.header.city_state_zip",
  "0.header.foreign_country_name",
  "0.header.foreign_province_state_county",
  "0.header.foreign_postal_code",
  "1.signing.preparer_self_employed",
  "1.signing.preparer_name",
  "1.signing.preparer_ptin",
  "1.signing.firm_name",
  "1.signing.firm_ein",
  "1.signing.firm_address",
  "1.signing.firm_phone",
] as const;

const filedAloneBindings = () =>
  Object.fromEntries(FILED_ALONE_FIELDS.map((fieldId) => [fieldId, FILED_WITH_RETURN]));

export function register(): void {
  defineForm<Form8606, Form8606FilingInfo>("form-8606", {
    bindings: {
      // A joint return names only the spouse this copy reports.
      "0.header.taxpayer_name": (_, info) => {
        const owner = holderOf(info)?.owner;
        const first = owner === "spouse" ? info.spouseFirstName : info.taxpayerFirstName;
        const last = owner === "spouse" ? info.spouseLastName : info.taxpayerLastName;
        return owner && first && last ? `${first} ${last}` : undefined;
      },
      "0.header.ssn": (_, info) => {
        const owner = holderOf(info)?.owner;
        if (!owner) return undefined;
        return owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
      },
      ...filedAloneBindings(),
      "0.line.1_nondeductible_traditional_contributions": line1,
      // Line 2 does not wait for line 1.
      "0.line.2_total_traditional_basis": (_, info) => {
        const holder = holderOf(info);
        return holder?.partI ? partIFigures(holder, 0)?.line2 : undefined;
      },
      "0.line.3_total_contributions_and_basis": partI((lines) => lines.line3),
      "0.line.4_contributions_made_in_2026": partI((lines) => lines.line4),
      "0.line.5_basis_less_2026_contributions": partI((lines) => lines.line5),
      // MANUAL EDIT: yearEndValue includes outstanding rollovers; absent, the line stays blank.
      "0.line.6_traditional_ira_year_end_value": partI((lines) => lines.line6),
      "0.line.7_traditional_ira_distributions": partI((lines) => lines.line7),
      "0.line.8_net_roth_conversion_amount": partI((lines) => lines.line8),
      "0.line.9_total_value_distributions_conversions": partI((lines) => lines.line9),
      "0.line.10_nontaxable_ratio_whole": partI((lines) => ratioWhole(lines.scaledRatio)),
      "0.line.10_nontaxable_ratio_decimal": partI((lines) => ratioDecimal(lines.scaledRatio)),
      "0.line.11_nontaxable_conversion_portion": partI((lines) => lines.line11),
      "0.line.12_nontaxable_distribution_portion": partI((lines) => lines.line12),
      "0.line.13_total_nontaxable_distributions": partI((lines) => lines.line13),
      "0.line.14_total_traditional_basis_end": partI((lines) => lines.line14),
      "1.line.15a_line_7_minus_line_12": partI((lines) => lines.line15a),
      "1.line.15b_qualified_disaster_distributions": (form, info) => {
        const holder = holderOf(info);
        if (holder?.partI && holder.line7 > 0 && holder.qualifiedDisasterGap)
          return unsupported(holder.qualifiedDisasterGap);
        return partI((lines) => lines.line15b)(form, info);
      },
      "1.line.15c_taxable_traditional_distributions": (form, info) => {
        const holder = holderOf(info);
        if (holder?.partI && holder.line7 > 0 && holder.qualifiedDisasterGap)
          return unsupported(holder.qualifiedDisasterGap);
        return partI((lines) => lines.line15c)(form, info);
      },
      "1.line.16_net_amount_converted": partII((lines) => lines.line16),
      "1.line.17_basis_in_conversion": partII((lines) => lines.line17),
      "1.line.18_taxable_conversion_amount": partII((lines) => lines.line18),
      ...partIIIBindings(),
    },

    formatters: {
      // The SSN renders with dashes; this form has no comb widget.
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
