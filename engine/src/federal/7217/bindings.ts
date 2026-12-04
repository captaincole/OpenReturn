/*
 * Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:.
 *
 * MANUAL EDIT: one copy for each date of each partnership's distribution of
 * property (resolveInfo.ts). Lines 3, 5a to 5c and Part II columns (a) to (d)
 * are the partnership's statement; line 4 and every line after it come from
 * the Partner's Basis Worksheet of the K-1 (passThrough/partnerBasis.ts), which
 * takes column (e) back as its line 8c. QUESTIONS.md lists the doubts.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import type { DistributedProperty } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { printedDate } from "../4797/dates.js";
import type { Form7217Copy, Form7217FilingInfo } from "./filingInfo.js";
import { form7217Figures, type Form7217Figures, type Form7217PartI } from "./lines.js";
import type { Form7217 } from "./types.js";

type Info = Form7217FilingInfo;
type Fn = (form: unknown, info: Info) => unknown;
type Spec = FormSpec<Form7217, Info>;

/* Part II prints 30 rows (the form's page 2). */
const PART_II_ROWS = 30;

const ATTACHED_PARTS =
  'more than 30 properties: line A takes the totals of attached copies of Part II (irs-7217-inst-2025::sec::part-ii-allocation-of-basis-of::b01, "Complete as many copies of Part II as necessary"), which the engine does not print.';

const copyOf = (info: Info): Form7217Copy | undefined =>
  info.form7217Copies?.[info.form7217CopyIndex ?? 0];

/* The partner: the K-1's owner on a joint return, else the taxpayer. */
function partner(info: Info): { name?: string; id?: string } {
  const spouse = copyOf(info)?.entity?.holding?.owner === "spouse";
  const first = spouse ? info.spouseFirstName : info.taxpayerFirstName;
  const last = spouse ? info.spouseLastName : info.taxpayerLastName;
  return {
    name: first && last ? `${first} ${last}` : undefined,
    id: spouse ? info.spouseSSN : info.taxpayerSSN,
  };
}

const aboveZero = (amount: number) => (amount > 0 ? amount : undefined);

/* A line of the partnership's statement alone (lines 3, 5a to 5c): no basis needed. */
function stated(read: (lines: Form7217PartI) => number | undefined): Fn {
  return (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : read(form7217Figures(copy.distribution, 0).partI);
  };
}

/* A computed line: blank while it waits, the reason when it is a gap. */
function computed(read: (figures: Form7217Figures) => unknown, after751b = true): Fn {
  return (_, info) => {
    const outcome = copyOf(info)?.outcome;
    if (!outcome || outcome.kind === "waiting") return undefined;
    if (outcome.kind === "unsupported") return unsupported(outcome.reason);
    if (outcome.figures.basisGap) return unsupported(outcome.figures.basisGap);
    const gap = outcome.figures.section751bGap;
    if (after751b && gap) return unsupported(gap);
    return read(outcome.figures);
  };
}

/* Column (e) amounts: the allocation, or its reason. */
function columnE(read: (bases: number[]) => number | undefined): Fn {
  return computed((figures) =>
    figures.allocation.kind === "allocated"
      ? read(figures.allocation.bases)
      : unsupported(figures.allocation.reason),
  );
}

/* A yes-or-no answer as its two boxes: the box for the answer is checked. */
function yesNo(read: (copy: Form7217Copy) => boolean | undefined, answer: boolean): Fn {
  return (_, info) => {
    const copy = copyOf(info);
    if (!copy) return undefined;
    return read(copy) === answer ? true : undefined;
  };
}

function partIBindings(): Record<string, Fn> {
  return {
    "0.header.partner_name": (_, info) => partner(info).name,
    "0.header.partner_tin": (_, info) => partner(info).id,
    "0.header.partnership_name": (_, info) => copyOf(info)?.entity?.name,
    "0.header.partnership_ein": (_, info) => copyOf(info)?.entity?.ein,
    "0.header.distribution_date": (_, info) => {
      const date = copyOf(info)?.distribution.date;
      return date === undefined ? undefined : printedDate(date);
    },
    // Lines 1 and 2: the partnership's statement (part-i-aggregate-basis-of::b01, line-2::b01).
    "0.line.1_complete_liquidation_yes": yesNo(
      (copy) => copy.distribution.completeLiquidation,
      true,
    ),
    "0.line.1_complete_liquidation_no": yesNo(
      (copy) => copy.distribution.completeLiquidation,
      false,
    ),
    "0.line.2_section_751b_sale_yes": yesNo((copy) => copy.distribution.section751bSale, true),
    "0.line.2_section_751b_sale_no": yesNo((copy) => copy.distribution.section751bSale, false),
    // Line 3: the total of column (b) (line-3::b01, "should equal the total amount of Part II, line B, column (b)").
    "0.line.3_partnership_aggregate_basis": stated((lines) => lines.line3),
    // Line 4: the outside basis immediately before the distribution (line-4::b01), from the worksheet.
    "0.line.4_partner_interest_adjusted_basis": computed((figures) => figures.partI.line4, false),
    // Lines 5a and 5b: blank when the distribution has no money or no marketable securities treated as money.
    "0.line.5a_cash_received": stated((lines) => aboveZero(lines.line5a)),
    "0.line.5b_marketable_securities_fmv": stated((lines) => aboveZero(lines.line5b)),
    "0.line.5c_total_cash_and_securities": stated((lines) => lines.line5c),
    "0.line.6_smaller_line4_or_5c": computed((figures) => figures.partI.line6),
    "0.line.7_gain_recognized": computed((figures) => figures.partI.line7),
    /*
     * Line 8 (line-8::b01): a gain on line 7 is a capital gain on this U.S.
     * return (irs-1065k1-inst-2025::sec::box-19-distributions::b02), so Yes; with
     * no gain the form says "go to line 9" and both boxes stay blank.
     */
    "0.line.8_us_tax_required_yes": computed((figures) =>
      figures.partI.line7 > 0 ? true : undefined,
    ),
    "0.line.8_us_tax_required_no": computed(() => undefined),
    "0.line.9_basis_reduced_by_cash": computed((figures) => figures.partI.line9),
    "0.line.10_basis_allocated_to_property": computed((figures) => figures.partI.line10),
  };
}

/* A Part II cell of the row's property; blank past the last property. */
function cell(row: number, read: (property: DistributedProperty) => unknown): Fn {
  return (_, info) => {
    const property = copyOf(info)?.distribution.properties[row - 1];
    return property === undefined ? undefined : read(property);
  };
}

const checked = (flag: boolean | undefined) => (flag === true ? true : undefined);

function rowBindings(row: number): Record<string, Fn> {
  const stem = `1.part2.row${row}`;
  return {
    [`${stem}_description`]: cell(row, (property) => property.description),
    [`${stem}_partnership_basis`]: cell(row, (property) => roundDollars(property.partnershipBasis)),
    [`${stem}_col_c_732d`]: cell(row, (property) => checked(property.section732dAdjustment)),
    /*
     * Column (c)(ii) (part-ii-allocation-of-basis-of::b02): section 732(f) stock
     * needs "You are a corporation"; the partner on Form 1040 is an individual.
     */
    [`${stem}_col_c_732f`]: cell(row, () => undefined),
    [`${stem}_col_c_734b`]: cell(row, (property) => checked(property.section734bAdjustment)),
    [`${stem}_col_c_743b`]: cell(row, (property) => checked(property.section743bAdjustment)),
    [`${stem}_fmv`]: cell(row, (property) => roundDollars(property.fairMarketValue)),
    [`${stem}_partner_basis_after_732`]: (form, info) =>
      copyOf(info)?.distribution.properties[row - 1] === undefined
        ? undefined
        : columnE((bases) => bases[row - 1])(form, info),
  };
}

const propertiesOf = (info: Info) => copyOf(info)?.distribution.properties ?? [];

function totalBindings(): Record<string, Fn> {
  const moreRows: Fn = (_, info) =>
    propertiesOf(info).length > PART_II_ROWS ? unsupported(ATTACHED_PARTS) : undefined;
  const total =
    (read: (property: DistributedProperty) => number): Fn =>
    (_, info) => {
      const properties = propertiesOf(info);
      return properties.length === 0 ? undefined : sum(...properties.map(read));
    };
  return {
    "1.part2.a_attached_totals_col_b": moreRows,
    "1.part2.a_attached_totals_col_d": moreRows,
    "1.part2.a_attached_totals_col_e": moreRows,
    // Line B: the totals of every property; column (b) equals line 3 and column (e) line 10.
    "1.part2.b_total_col_b": total((property) => roundDollars(property.partnershipBasis)),
    "1.part2.b_total_col_d": total((property) => roundDollars(property.fairMarketValue)),
    "1.part2.b_total_col_e": columnE((bases) => sum(...bases)),
  };
}

export function register(): void {
  const rows = Array.from({ length: PART_II_ROWS }, (_, index) => rowBindings(index + 1));
  defineForm<Form7217, Form7217FilingInfo>("form-7217", {
    bindings: {
      ...partIBindings(),
      ...Object.assign({}, ...rows),
      ...totalBindings(),
    } as Spec["bindings"],
    // The TIN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.partner_tin": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
