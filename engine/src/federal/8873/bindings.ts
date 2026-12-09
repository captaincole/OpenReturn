/*
 * Form 8873, Extraterritorial Income Exclusion (Rev. December 2010), one copy
 * per fact (spec.ts). Part I from the fact; Parts II–IV from lines.ts and
 * exclusion.ts; line 52 reaches the schedule of the fact's activity
 * (placement.ts). Each amount has a dollars box and a cents box.
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { AMOUNT_LINES, type Stage } from "./amountLines.js";
import type { Form8873Copy } from "./figures.js";
import type { Form8873FilingInfo } from "./filingInfo.js";
import { ratioText } from "./lines.js";
import type { Form8873 } from "./types.js";

type Info = Form8873FilingInfo;
type Rule = BindingFn<Form8873, Info, keyof Form8873>;

/* The copy this printed form shows. */
function copyOf(info: Info): Form8873Copy | undefined {
  return info.form8873Copies?.[info.form8873CopyIndex ?? 0];
}

/*
 * The gap a line of this stage carries, if any: the whole form's, then line
 * 45's chosen line (lines 45–52), then line 52's placement.
 */
function gapOf(copy: Form8873Copy, stage: Stage): string | undefined {
  if (copy.gap) return copy.gap;
  if ((stage === "part4" || stage === "line52") && copy.part4Gap) return copy.part4Gap;
  return stage === "line52" ? copy.placementGap : undefined;
}

function amountRule(
  pick: (copy: Form8873Copy) => number | undefined,
  stage: Stage,
): (info: Info) => number | Unsupported | undefined {
  return (info) => {
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    const gap = gapOf(copy, stage);
    return gap ? unsupported(gap) : pick(copy);
  };
}

/* Every line is whole dollars (AGENTS.md, rounding), so a line with an amount prints 00 in its cents box. */
const WHOLE_DOLLAR_CENTS = "00";

type Bindings = Partial<{ [K in keyof Form8873]: BindingFn<Form8873, Info, K> }>;

function amountBindings(): Bindings {
  const bindings: Record<string, Rule> = {};
  for (const [field, stage, pick] of AMOUNT_LINES) {
    const rule = amountRule(pick, stage);
    bindings[`${field}_dollars`] = (_, info) => rule(info);
    bindings[`${field}_cents`] = (_, info) => {
      const value = rule(info);
      return typeof value === "number" ? WHOLE_DOLLAR_CENTS : value;
    };
  }
  return bindings as Bindings;
}

/* A Part I box from the fact: checked, or blank. */
function box(
  test: (copy: Form8873Copy) => boolean,
): (form: unknown, info: Info) => true | undefined {
  return (_, info) => {
    const copy = copyOf(info);
    return copy !== undefined && test(copy) ? true : undefined;
  };
}

/* Lines 28 and 46, decimals to 3 places (DECISIONS.md 8873-1). */
function ratioRule(
  pick: (copy: Form8873Copy) => number | undefined,
  stage: Stage,
): (form: unknown, info: Info) => string | Unsupported | undefined {
  const rule = amountRule(pick, stage);
  return (_, info) => {
    const value = rule(info);
    return typeof value === "number" ? ratioText(value) : value;
  };
}

/* A Part I box that carries copy.gap as unsupported when the copy cannot be figured. */
function boxWithGap(
  test: (copy: Form8873Copy) => boolean,
): (form: unknown, info: Info) => true | Unsupported | undefined {
  return (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    if (copy.gap) return unsupported(copy.gap);
    return test(copy) ? true : undefined;
  };
}

/* Line 4b applies "If 'No'": receipts over $5 million (foreign-economic::b03). */
const costTest = (test: "fifty_percent" | "eighty_five_percent") =>
  boxWithGap((copy) => !copy.excepted && copy.fact.foreignDirectCostTest === test);

/* The leasing method (line 44 equals line 45): "complete only lines 5a and 5c(1)" (irs-8873-face-2025::sec::face-part-i::b02). */
const leasingMethod = (copy: Form8873Copy) => copy.part4?.leasingMethod === true;

export function register(): void {
  defineForm<Form8873, Info>("form-8873", {
    bindings: {
      "0.header.name": (_, info) => namesOnReturn(info),
      // A joint return shows the SSN listed first on Form 1040, the taxpayer's.
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      // Lines 1 and 2: the elections the taxpayer states (irs-8873-inst-2025::sec::line-1::b01, line-2::b01).
      "0.line.1_elect_942a3_exclude_receipts": box((copy) => copy.fact.elects942a3 === true),
      "0.line.2_elect_fsc_transactions": box((copy) => copy.fact.electsFscTransactions === true),
      // Line 3 is for "an 'applicable foreign corporation'" (line-3::b01): never an individual on Form 1040.
      "0.line.3_foreign_corp_treated_domestic": () => undefined,
      // Line 4a Yes: the return's and related persons' receipts are $5 million or less (foreign-economic::b03). The field cannot check No.
      "0.line.4a_foreign_economic_process_excepted": boxWithGap((copy) => copy.excepted),
      "0.line.4b_1_50_percent_direct_cost_test": costTest("fifty_percent"),
      "0.line.4b_2_85_percent_direct_cost_test": costTest("eighty_five_percent"),
      // Line 5a: the six-digit code (line-5a::b01).
      "0.line.5a_business_activity_code": (_, info) => copyOf(info)?.fact.businessActivityCode,
      // Line 5b: the product line (line-5b::b01), blank under the leasing method.
      "0.line.5b_product_or_product_line": (_, info) => {
        const copy = copyOf(info);
        return copy === undefined || leasingMethod(copy) ? undefined : copy.fact.productLine;
      },
      // Line 5c (line-5c::b01, b03): the engine reports each fact on its own full form.
      "0.line.5c_1_a_aggregate_on_form": box(
        (copy) => copy.fact.reportingBasis === "aggregate_on_form",
      ),
      "0.line.5c_1_b_aggregate_tabular": () => undefined,
      "0.line.5c_1_c_tabular_schedule": () => undefined,
      "0.line.5c_2_group_of_transactions": box(
        (copy) => copy.fact.reportingBasis === "group_of_transactions" && !leasingMethod(copy),
      ),
      ...amountBindings(),
      "1.line.28_overall_profit_percentage": ratioRule((copy) => copy.part3?.line28, "part3"),
      "1.line.46_ratio_line_45_to_43_or_37": ratioRule((copy) => copy.part4?.line46, "part4"),
    },

    // The SSN widget keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
