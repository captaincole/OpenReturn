/*
 * Form 8886 page 2: line 7, the facts of the transaction, and line 8, the
 * tax-exempt, foreign or related individuals and entities involved. Every
 * line is a stated answer; the descriptions are laid over the paper's rows
 * (lines.ts).
 */

import {
  TAX_BENEFIT_KINDS,
  type ParsedReportableTransaction,
  type TransactionParty,
} from "../../facts/index.js";
import type { Unsupported } from "../../types.js";
import { answer, checked, descriptionRow, tooManyEntries, type Answer } from "./copy.js";
import {
  LINE_7E_ROWS,
  LINE_7E_ROW_CHARACTERS,
  LINE_8A_DESCRIPTION_ROWS,
  LINE_8B_DESCRIPTION_ROWS,
  PARTY_ROWS,
  PARTY_ROW_CHARACTERS,
  wholeDollars,
} from "./lines.js";

const rowNumbers = (count: number): number[] =>
  Array.from({ length: count }, (_, index) => index + 1);

/*
 * Line 7a: "Please check the box representing the type of tax benefit the
 * transaction will reflect on your tax return. There may be more than one"
 * (irs-8886-inst-2025::sec::line-7a::b01). Each kind's field ends in its name.
 */
function benefitBoxes(): Record<string, Answer<unknown>> {
  return Object.fromEntries(
    TAX_BENEFIT_KINDS.map((kind) => [
      `1.line.7a_${kind}`,
      answer((value) => checked(value.taxBenefits?.includes(kind))),
    ]),
  );
}

/* Line 7e: the description over seven rows. */
const LINE_7E_LAYOUT = { width: LINE_7E_ROW_CHARACTERS, rowCount: LINE_7E_ROWS, line: "7e" };

function line7Bindings(): Record<string, Answer<unknown>> {
  const rows = rowNumbers(LINE_7E_ROWS).map((row) => [
    `1.line.7e_description_line_${row}`,
    answer((value) => descriptionRow(value.description, row, LINE_7E_LAYOUT)),
  ]);
  return {
    ...benefitBoxes(),
    // "Check the 'Other' box for tax benefits not specifically identified by a box and identify the tax benefits in the space provided" (line-7a::b01).
    "1.line.7a_other_description": answer((value) =>
      value.taxBenefits?.includes("other") === true ? value.otherTaxBenefit : undefined,
    ),
    /*
     * Line 7b: "the total anticipated dollar amount of all items checked in
     * line 7a, over the entire anticipated life of the transaction"
     * (line-7b::b01). Stated: no line of this year's return holds it.
     */
    "1.line.7b_total_tax_benefits": answer((value) => wholeDollars(value.totalTaxBenefits)),
    // Line 7c: "the number of tax years you anticipate it will take" (line-7c::b01).
    "1.line.7c_years_of_tax_benefits": answer((value) => value.benefitYears),
    // Line 7d: "the total of the amounts you paid related to this transaction" (line-7d::b01).
    "1.line.7d_total_investment_or_basis": answer((value) => wholeDollars(value.totalInvestment)),
    ...Object.fromEntries(rows),
  };
}

/* A field of party `index` (0 or 1); the whole line is a gap with more than two parties. */
function partyLine<T>(
  index: number,
  pick: (party: Partial<TransactionParty>) => T | Unsupported | undefined,
): Answer<T> {
  return answer((value: ParsedReportableTransaction) => {
    if (value.parties.length > PARTY_ROWS) {
      return tooManyEntries("8", value.parties.length, PARTY_ROWS, "parties");
    }
    const party = value.parties[index];
    return party === undefined ? undefined : pick(party);
  });
}

/*
 * DECISION (2026-11-28, by the author): who line 8 lists. The form face:
 * "Identify all individuals and entities involved in the transaction that are
 * tax-exempt, foreign, or related" (irs-8886-face-2025::sec::face-page-2::b02).
 * The instructions: "List all individuals involved in the transaction. List
 * all tax-exempt, foreign, or related entities involved in the transaction"
 * (irs-8886-inst-2025::sec::line-8::b01). The engine follows the instructions:
 * a party the taxpayer names prints with no box checked when none applies,
 * because a form's own instructions decide and they are the more specific text
 * (Regulations section 1.6011-4(d) asks for "the identity of all parties").
 *
 * Line 8 a or b: "Check the applicable box(es) for the type of entity ...
 * Provide all information, including the name, EIN or SSN (include hyphens),
 * and address, if known. Include a brief description of each listed
 * individual's and each entity's involvement" (line-8::b01).
 */
function partyRow(index: number, letter: "a" | "b", rowCount: number) {
  const layout = { width: PARTY_ROW_CHARACTERS, rowCount, line: `8${letter}` };
  const rows = rowNumbers(rowCount).map((row) => [
    `1.line.8${letter}_description_line_${row}`,
    partyLine(index, (party) => descriptionRow(party.description, row, layout)),
  ]);
  return {
    [`1.line.8${letter}_tax_exempt`]: partyLine(index, (party) => checked(party.taxExempt)),
    [`1.line.8${letter}_foreign`]: partyLine(index, (party) => checked(party.foreign)),
    [`1.line.8${letter}_related`]: partyLine(index, (party) => checked(party.related)),
    [`1.line.8${letter}_party_name`]: partyLine(index, (party) => party.name),
    [`1.line.8${letter}_party_identifying_number`]: partyLine(
      index,
      (party) => party.identifyingNumber,
    ),
    [`1.line.8${letter}_party_address`]: partyLine(index, (party) => party.address),
    ...Object.fromEntries(rows),
  };
}

export function factsAndPartiesBindings(): Record<string, Answer<unknown>> {
  return {
    ...line7Bindings(),
    ...partyRow(0, "a", LINE_8A_DESCRIPTION_ROWS),
    ...partyRow(1, "b", LINE_8B_DESCRIPTION_ROWS),
  };
}
