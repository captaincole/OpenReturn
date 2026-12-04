/*
 * Form 970 rules: each line prints a stated answer of this copy's LIFO
 * election (facts/kinds/lifoElection.ts). The pure rules (the line 1 date,
 * the text boxes, which box a choice checks) are in lines.ts.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import type {
  LifoBlsTable,
  LifoElectionFact,
  LifoIncrementCost,
  LifoIpicMethod,
  ParsedLifoElection,
} from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { Form970FilingInfo } from "./filingInfo.js";
import {
  BOX_CHARACTERS,
  LINE_1_DATE,
  boxTextOf,
  choiceBox,
  line6Answers,
  partVOf,
  poolValueMethodText,
  yesNoOf,
} from "./lines.js";
import type { Form970 } from "./types.js";

type Bindings = FormSpec<Form970, Form970FilingInfo>["bindings"];
type Answer<T> = (form: unknown, info: Form970FilingInfo) => T | Unsupported | undefined;

/* The election this copy prints; undefined on a copy with none. */
const electionOf = (info: Form970FilingInfo): LifoElectionFact | undefined =>
  info.form970Elections?.[info.form970CopyIndex ?? 0];

const files = (info: Form970FilingInfo): boolean =>
  electionOf(info) !== undefined || info.form970Gap !== undefined;

/* A line of this copy's election: a gap when the decision files the form with no election. */
function answer<T>(pick: (value: ParsedLifoElection) => T | Unsupported | undefined): Answer<T> {
  return (_, info) => {
    if (info.form970Gap) return unsupported(info.form970Gap);
    const election = electionOf(info);
    return election === undefined ? undefined : pick(election.value);
  };
}

/* "Name of filer": the person whose business makes the election; the taxpayer on a copy with none. */
function filerName(info: Form970FilingInfo): string | undefined {
  if (!files(info)) return undefined;
  const spouse = electionOf(info)?.owner === "spouse";
  const [first, last] = spouse
    ? [info.spouseFirstName, info.spouseLastName]
    : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

/* Box `box` (0-based) of a text laid over `widths`, blank when empty; every box a gap when the text needs a statement. */
function textBox(
  line: string,
  text: string | undefined,
  widths: readonly number[],
  box: number,
): string | Unsupported | undefined {
  if (text === undefined) return undefined;
  const fitted = boxTextOf(text, widths);
  if (fitted.kind === "statement") {
    return unsupported(
      `The text of line ${line} does not fit its box and belongs in an attached statement; the engine writes no statement.`,
    );
  }
  const boxText = fitted.boxes[box];
  return boxText === "" ? undefined : boxText;
}

/* The Yes and No boxes of one question. */
function yesNoBindings(
  prefix: string,
  pick: (value: ParsedLifoElection) => boolean | undefined,
): Record<string, Answer<true>> {
  return {
    [`${prefix}_yes`]: answer((value) => yesNoOf(pick(value)).yes),
    [`${prefix}_no`]: answer((value) => yesNoOf(pick(value)).no),
  };
}

const INCREMENT_COST_BOXES: Array<[string, LifoIncrementCost]> = [
  ["most_recent", "most_recent"],
  ["average", "average"],
  ["order_acquired", "order_of_acquisition"],
  ["other", "other"],
];

/* Lines 12 and 17: the four boxes of one cost method. */
function incrementCostBindings(
  prefix: string,
  pick: (value: ParsedLifoElection) => LifoIncrementCost | undefined,
): Record<string, Answer<true>> {
  return Object.fromEntries(
    INCREMENT_COST_BOXES.map(([suffix, choice]) => [
      `${prefix}_${suffix}`,
      answer((value) => choiceBox(pick(value), choice)),
    ]),
  );
}

function headerBindings(): Record<string, Answer<unknown>> {
  return {
    "0.header.filer_name": (_, info) => filerName(info),
    // "An individual's identifying number is his or her social security number" (specific-instructions::b01).
    "0.header.filer_identification_number": (_, info) => {
      if (!files(info)) return undefined;
      return electionOf(info)?.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
    },
    /*
     * "In general, the filer of the Form 970 is the applicant" (specific-instructions::b01).
     * The second line is for a Form 970 filed on behalf of another applicant; a
     * taxpayer's own election on the return has none, so it stays blank.
     */
    "0.header.applicant_name_and_id": () => undefined,
  };
}

/* Part I (face-part-i::b01). Lines 2, 3b and 4b are attached statements, not boxes. */
function partIBindings(): Record<string, Answer<unknown>> {
  const goods = BOX_CHARACTERS.line1Goods;
  const excluded = BOX_CHARACTERS.line5ExcludedGoods;
  return {
    "0.part1.1_tax_year_ending_1": answer(() => LINE_1_DATE.month),
    "0.part1.1_tax_year_ending_2": answer(() => LINE_1_DATE.dayAndYear),
    // "list the inventory items for which you will use this method" (line-1::b01).
    "0.part1.1_lifo_goods": answer((value) => textBox("1", value.goods, goods, 0)),
    ...yesNoBindings("0.part1.3a_already_using_lifo", (value) => value.alreadyUsingLifo),
    ...yesNoBindings("0.part1.4a_ever_used_lifo", (value) => value.everUsedLifo),
    "0.part1.5_excluded_goods_1": answer((value) => textBox("5", value.excludedGoods, excluded, 0)),
    "0.part1.5_excluded_goods_2": answer((value) => textBox("5", value.excludedGoods, excluded, 1)),
  };
}

/* Part II (face-part-ii::b01, b02). Lines 6b and 6c only on the answer above them. */
function partIIBindings(): Record<string, Answer<unknown>> {
  return {
    ...yesNoBindings("0.part2.6a_closing_inventories_at_cost", (value) => value.priorClosingAtCost),
    ...yesNoBindings(
      "0.part2.6b_beginning_inventories_at_cost",
      (value) => line6Answers(value).line6b,
    ),
    ...yesNoBindings("0.part2.6c_adjustment_over_3_years", (value) => line6Answers(value).line6c),
    ...yesNoBindings("0.part2.7a_goods_unit_cost_average", (value) => value.averageUnitCost),
    ...yesNoBindings(
      "0.part2.8a_credit_statements_issued",
      (value) => value.creditStatementsIssued,
    ),
    ...yesNoBindings("0.part2.9a_inventories_at_cost", (value) => value.inventoriesAtCost),
    ...yesNoBindings("0.part2.10a_agree_to_adjustments", (value) => value.agreesToAdjustments),
  };
}

/* Parts III and IV, "as applicable" (how-to-use-form-970::b01): each prints only for its method. */
function partsIIIAndIVBindings(): Record<string, Answer<unknown>> {
  const widths = BOX_CHARACTERS.line16PoolValueMethod;
  const line16 = (value: ParsedLifoElection) =>
    poolValueMethodText(
      value.dollarValue?.poolValueMethod,
      value.dollarValue?.poolValueMethodDescription,
    );
  return {
    // Line 12 (face-part-iii-2::b01); Regulations section 1.472-2 (line-12::b01).
    ...incrementCostBindings(
      "1.line.12_closing_cost",
      (value) => value.specificGoods?.incrementCost,
    ),
    ...yesNoBindings("1.line.14a_below_market", (value) => value.dollarValue?.belowMarketGoods),
    // Line 16 (face-part-iv::b02, line-16::b01): the method's name over the line's two boxes.
    "1.line.16_lifo_value_method_1": answer((value) => textBox("16", line16(value), widths, 0)),
    "1.line.16_lifo_value_method_2": answer((value) => textBox("16", line16(value), widths, 1)),
    // Line 17 (face-part-iv::b02); Regulations section 1.472-8(e)(2) (line-17::b01).
    ...incrementCostBindings(
      "1.line.17_current_year_cost",
      (value) => value.dollarValue?.currentYearCost,
    ),
  };
}

const IPIC_METHOD_BOXES: Array<[string, LifoIpicMethod]> = [
  ["1.line.18_ipic_double_extension", "double_extension"],
  ["1.line.18_ipic_link_chain", "link_chain"],
];

/* The answers of Part V, as recorded. */
type PartV = NonNullable<ParsedLifoElection["ipic"]>;

const BLS_TABLE_BOXES: Array<[string, LifoBlsTable]> = [
  ["1.line.19_bls_table_cpi_3", "cpi_table_3"],
  ["1.line.19_bls_table_ppi_6", "ppi_table_6"],
  ["1.line.19_bls_table_ppi_other", "ppi_other"],
];

/* Part V (face-part-v::b01): only for a pool whose line 16 is the IPIC method. */
function partVBindings(): Record<string, Answer<unknown>> {
  const month = BOX_CHARACTERS.line21RepresentativeMonth;
  const boxes = <T extends string>(
    rows: Array<[string, T]>,
    pick: (ipic: PartV) => T | undefined,
  ) =>
    Object.fromEntries(
      rows.map(([fieldId, choice]) => [
        fieldId,
        answer((value) => choiceBox(pick(partVOf(value) ?? {}), choice)),
      ]),
    );
  return {
    // Line 18; Regulations section 1.472-8(e)(3)(iii)(E) (line-18::b01).
    ...boxes(IPIC_METHOD_BOXES, (ipic) => ipic.method),
    // Line 19 (line-19::b01): the table the taxpayer states; CPI Table 3 only for a retailer.
    ...boxes(BLS_TABLE_BOXES, (ipic) =>
      ipic.blsTable === "cpi_table_3" && ipic.retailer !== true ? undefined : ipic.blsTable,
    ),
    // Line 20; Regulations section 1.472-8(e)(3)(iii)(C)(2) (line-20::b01).
    ...yesNoBindings("1.line.20_ten_percent_method", (value) => partVOf(value)?.tenPercentMethod),
    /*
     * Line 21, "If the applicant elects to use a representative month" (face-part-v::b01): blank when not
     * stated, and blank until the applicant says it does not use the retail method (1.472-8(e)(3)(iii)(B)(3)).
     */
    "1.line.21_representative_month": answer((value) => {
      const ipic = partVOf(value);
      const allowed = ipic?.retailMethod === false ? ipic.representativeMonth : undefined;
      return textBox("21", allowed, month, 0);
    }),
  };
}

/* Part VI (face-part-vi::b01). Line 22 is an attached statement, not a box. */
function partVIBindings(): Record<string, Answer<unknown>> {
  return yesNoBindings("1.line.23_irs_consent", (value) => value.irsConsent);
}

export function register(): void {
  defineForm<Form970, Form970FilingInfo>("form-970", {
    bindings: {
      // The Yes/No pairs and the boxes of a list are built from tables, so the records' keys are strings.
      ...(headerBindings() as Bindings),
      ...(partIBindings() as Bindings),
      ...(partIIBindings() as Bindings),
      ...(partsIIIAndIVBindings() as Bindings),
      ...(partVBindings() as Bindings),
      ...(partVIBindings() as Bindings),
    },

    // The number widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.filer_identification_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
