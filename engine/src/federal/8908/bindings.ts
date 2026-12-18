/*
 * Form 8908, Energy Efficient Home Credit (Rev. December 2025), for an
 * individual: items A to E, Part I lines 1a to 6b from the home facts of the
 * taxpayer's own homes (resolveInfo.ts, lines.ts), line 7 from the K-1s, line
 * 8 to Form 3800 Part III line 1p (form3800.ts). Part II lists the
 * certifiers and Part III the first 20 homes. Each home's credit also lowers
 * its cost (figures.ts, facts/kinds/activitiesOnReturn.ts).
 */

import { defineForm, type BindingFn } from "../../defineForm.js";
import { sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8908Figures, Form8908FilingInfo } from "./filingInfo.js";
import {
  certificationsOnPartII,
  differentCertifiers,
  line8Of,
  PART_II_ROWS,
  PART_III_ROWS,
  type CreditLine,
  type CreditRowResult,
  type Item,
} from "./lines.js";
import type { Form8908 } from "./types.js";

type Value = number | Unsupported | undefined;
type Bindings = Partial<{ [K in keyof Form8908]: BindingFn<Form8908, Form8908FilingInfo, K> }>;
type RowBinding = BindingFn<Form8908, Form8908FilingInfo, keyof Form8908>;

/* The figures of a form that claims homes; undefined with none ("STOP" at item C, or only line 7). */
function claiming(info: Form8908FilingInfo): Form8908Figures | undefined {
  const figures = info.form8908;
  return figures !== undefined && figures.claimed.length > 0 ? figures : undefined;
}

/* An item's two boxes: blank with no home of the taxpayer's own. */
const itemBox = (item: Item, box: "yes" | "no") => (_: unknown, info: Form8908FilingInfo) => {
  const answer = info.form8908?.items?.[item];
  if (answer === undefined) return undefined;
  return box === "yes" ? answer : !answer;
};

/* The form stops after a No: "If you answered 'No' to question A, B, or C, STOP, you cannot claim the credit" (irs-8908-face-2025::sec::face-page-1::b02). */
const stopped = (info: Form8908FilingInfo) =>
  info.form8908?.items !== undefined && info.form8908.claimed.length === 0;

const rowOf = (info: Form8908FilingInfo, line: CreditLine): CreditRowResult | undefined =>
  claiming(info)?.rows?.find((row) => row.line === line);

/* Line 7: the K-1 credits, or the gap of a K-1 with no amount; blank with none, and after a STOP. */
function line7(info: Form8908FilingInfo): Value {
  const k1 = info.form8908?.k1Credits;
  if (k1 === undefined || stopped(info)) return undefined;
  return "gap" in k1 ? unsupported(k1.gap) : k1.amount;
}

/* Line 8: lines 1b to 6b and 7; blank while a home waits, after a STOP, or with nothing to add. */
function line8(info: Form8908FilingInfo): Value {
  const seven = line7(info);
  if (typeof seven === "object") return seven;
  const figures = info.form8908;
  if (figures === undefined || stopped(info)) return undefined;
  if (figures.gap !== undefined) return unsupported(figures.gap);
  if (figures.claimed.length > 0) return figures.rows ? line8Of(figures.rows, seven) : undefined;
  return sumOrBlank(seven);
}

/* Item D and item E (specific-instructions::b01); blank with no claimed home. */
function itemD(info: Form8908FilingInfo) {
  const figures = claiming(info);
  return figures && differentCertifiers(figures.certifiers);
}
function itemE(info: Form8908FilingInfo) {
  const figures = claiming(info);
  return figures && certificationsOnPartII(figures.certifiers);
}

/* Part I: lines "a" (homes) and "b" (credit) of each row (lines.ts CREDIT_ROWS). */
const PART_I_FIELDS: ReadonlyArray<{
  line: CreditLine;
  homes: keyof Form8908;
  credit: keyof Form8908;
}> = [
  {
    line: "1",
    homes: "0.line.1a_single_family_homes_not_zero_energy",
    credit: "0.line.1b_single_family_credit",
  },
  {
    line: "2",
    homes: "0.line.2a_zero_energy_ready_homes",
    credit: "0.line.2b_zero_energy_ready_credit",
  },
  {
    line: "3",
    homes: "0.line.3a_multifamily_wage_not_zero_energy",
    credit: "0.line.3b_multifamily_wage_credit",
  },
  {
    line: "4",
    homes: "0.line.4a_multifamily_wage_zero_energy",
    credit: "0.line.4b_multifamily_wage_zero_energy_credit",
  },
  {
    line: "5",
    homes: "0.line.5a_multifamily_no_wage_not_zero_energy",
    credit: "0.line.5b_multifamily_no_wage_credit",
  },
  {
    line: "6",
    homes: "1.line.6a_multifamily_zero_energy_homes",
    credit: "1.line.6b_multiply_line_6a_by_1000",
  },
];

function partIBindings(): Bindings {
  const bindings: Record<string, RowBinding> = {};
  for (const { line, homes, credit } of PART_I_FIELDS) {
    bindings[homes] = (_, info) => rowOf(info, line)?.homes;
    bindings[credit] = (_, info) => {
      const gap = claiming(info)?.rowGaps?.[line];
      return gap === undefined ? rowOf(info, line)?.credit : unsupported(gap);
    };
  }
  return bindings as Bindings;
}

const PART_II_GAP = `More than ${PART_II_ROWS} certifiers: Part II has ${PART_II_ROWS} rows, the instructions give no continuation, and the engine writes no attached statement.`;

/* Part II row n (1-based): the certifier, or the gap when the table cannot hold them all. */
function certifierRow(info: Form8908FilingInfo, row: number) {
  const certifiers = claiming(info)?.certifiers ?? [];
  if (certifiers.length > PART_II_ROWS) return unsupported(PART_II_GAP);
  return certifiers[row - 1];
}

function partIIBindings(): Bindings {
  const bindings: Record<string, RowBinding> = {};
  for (let row = 1; row <= PART_II_ROWS; row++) {
    const cell =
      <K extends "name" | "state" | "homes" | "modified">(column: K) =>
      (_: unknown, info: Form8908FilingInfo) => {
        const found = certifierRow(info, row);
        return found === undefined || "unsupported" in found ? found : found[column];
      };
    bindings[`1.part2.row${row}_certifier_name`] = cell("name");
    bindings[`1.part2.row${row}_certifier_state`] = cell("state");
    bindings[`1.part2.row${row}_homes_certified`] = cell("homes");
    bindings[`1.part2.row${row}_modified_certifications`] = cell("modified");
  }
  return bindings as Bindings;
}

/* Part III: "Fill out Part III for the first 20 qualified new energy efficient homes for which you are claiming the credit" (part-iii-qualified-homes-addresses::b01). */
function partIIIBindings(): Bindings {
  const bindings: Record<string, RowBinding> = {};
  for (let row = 1; row <= PART_III_ROWS; row++) {
    const address = (info: Form8908FilingInfo) => claiming(info)?.claimed[row - 1]?.value.address;
    bindings[`2.part3.${row}_qualified_home_street_address_col_a`] = (_, info) =>
      address(info)?.street;
    bindings[`2.part3.${row}_qualified_home_city_col_b`] = (_, info) => address(info)?.city;
    bindings[`2.part3.${row}_qualified_home_state_col_c`] = (_, info) => address(info)?.state;
    bindings[`2.part3.${row}_qualified_home_zip_col_d`] = (_, info) => address(info)?.zip;
  }
  return bindings as Bindings;
}

export function register(): void {
  defineForm<Form8908, Form8908FilingInfo>("form-8908", {
    bindings: {
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      // A joint return shows the SSN listed first on Form 1040, the taxpayer's.
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      "0.header.a_eligible_contractor_yes": itemBox("A", "yes"),
      "0.header.a_eligible_contractor_no": itemBox("A", "no"),
      "0.header.b_basis_during_construction_yes": itemBox("B", "yes"),
      "0.header.b_basis_during_construction_no": itemBox("B", "no"),
      "0.header.c_certification_before_acquisition_yes": itemBox("C", "yes"),
      "0.header.c_certification_before_acquisition_no": itemBox("C", "no"),
      "0.header.d_number_of_certifiers": (_, info) => itemD(info),
      "0.header.e_total_home_certifications": (_, info) => itemE(info),
      ...partIBindings(),
      "1.line.7_credit_from_partnerships_s_corps": (_, info) => line7(info),
      "1.line.8_total_energy_efficient_home_credit": (_, info) => line8(info),
      ...partIIBindings(),
      ...partIIIBindings(),
    },

    // The SSN widget keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
