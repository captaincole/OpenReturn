/*
 * What one Schedule O prints below its header, from complete answers: a value
 * for each field id that holds one. A field the map leaves out is blank.
 */

import type {
  ForeignPartnershipFactValue,
  ForeignPartnershipTransferAnswers,
  ScheduleODisposition,
  ScheduleOPropertyKind,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { inDollars, translationFor } from "../8865/translate.js";
import { partnershipAnswersOf, type PartnershipAnswers } from "./answers.js";
import {
  METHOD_NAMES,
  PART_II_ROW_COUNT,
  PART_I_ROWS,
  anyIntangible,
  isAppreciated,
  partIOf,
  partITotals,
  type GainRules,
  type PartI,
  type PartIRow,
  type Transfer,
} from "./lines.js";
import {
  SUPPLEMENTAL_LINE_COUNT,
  foreignLossRows,
  percentText,
  supplementalEntries,
  supplementalLines,
} from "./supplemental.js";

export type Printed = string | number | boolean | Unsupported | undefined;
export type Values = Record<string, Printed>;

const TAX_YEAR = 2025;

/* A date as the form's date columns print it: MM/DD/YYYY. */
export function dateText(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${month}/${day}/${year}`;
}

/* A Yes/No pair: the box of the answer checked, the other one not. */
const yesNo = (prefix: string, answer: boolean | undefined): Values =>
  answer === undefined ? {} : { [`${prefix}_yes`]: answer, [`${prefix}_no`]: !answer };

/* Lines 1a, 1b and 2 (irs-8865-scho-face-2025::sec::face-header::b01). */
function headerLines(
  owner: PartnershipAnswers,
  transfers: Transfer[],
  platformContribution: boolean | undefined,
): Values {
  const contributed = transfers.length > 0;
  return {
    ...yesNo("0.header.1a_section_721c_partnership", owner.section721cPartnership),
    // 1b: 'If "Yes," ...', about "the contribution of property".
    ...yesNo(
      "0.header.1b_gain_deferral_method",
      owner.section721cPartnership && contributed ? owner.gainDeferralApplied : undefined,
    ),
    // 2: "Was any intangible property transferred ...": "No" when none was, or nothing was.
    ...yesNo(
      "0.header.2_platform_contribution",
      anyIntangible(transfers) && platformContribution === true,
    ),
  };
}

function rowValues(
  prefix: string,
  row: PartIRow,
  cash: boolean,
  transfers: Transfer[],
  foreignLossGap: string | undefined,
): Values {
  const date = { [`${prefix}a`]: dateText(row.transferDate) };
  if (cash) return { ...date, [`${prefix}c`]: row.fairMarketValue };
  const method = row.section704cMethod;
  const abroadAffected =
    foreignLossGap !== undefined &&
    row.transferIndexes.some(
      (index) =>
        transfers[index].usedPredominantlyAbroad === true && isAppreciated(transfers[index]),
    );
  return {
    ...date,
    [`${prefix}b`]: row.description,
    [`${prefix}c`]: row.fairMarketValue,
    [`${prefix}d`]: row.basis,
    [`${prefix}e`]: row.recoveryPeriod,
    [`${prefix}f`]: method === undefined ? undefined : METHOD_NAMES[method],
    [`${prefix}g`]: abroadAffected ? unsupported(foreignLossGap) : row.gain,
  };
}

const PART_I_COLUMNS = ["a", "b", "c", "d", "e", "f", "g"];

/* "If the information required in a given section exceeds the space provided ... attach a separate statement(s)" (irs-8865-inst-2025::sec::specific-instructions::b01). */
function overflow(kind: ScheduleOPropertyKind, count: number): Values {
  const gap = unsupported(
    `Part I lists ${count} rows of ${kind.split("_").join(" ")}; the form has room for ` +
      `${PART_I_ROWS[kind].length}, and the rest go on an attached statement, which the engine does not write.`,
  );
  const columns = kind === "cash" ? ["a", "c"] : PART_I_COLUMNS;
  return Object.fromEntries(
    PART_I_ROWS[kind].flatMap((row) =>
      columns.map((column) => [`0.part1.row_${row}_col_${column}`, gap]),
    ),
  );
}

function partIRows(rows: PartI, transfers: Transfer[], foreignLossGap: string | undefined): Values {
  const kinds = Object.keys(PART_I_ROWS) as ScheduleOPropertyKind[];
  return Object.assign(
    {},
    ...kinds.map((kind) =>
      rows[kind].length > PART_I_ROWS[kind].length
        ? overflow(kind, rows[kind].length)
        : Object.assign(
            {},
            ...rows[kind].map((row, index) =>
              rowValues(
                `0.part1.row_${PART_I_ROWS[kind][index]}_col_`,
                row,
                kind === "cash",
                transfers,
                foreignLossGap,
              ),
            ),
          ),
    ),
  );
}

/*
 * Part III: "Is any transfer reported on this schedule subject to gain
 * recognition under section 904(f)(3) or section 904(f)(5)(F)?"
 * (irs-8865-scho-face-2025::sec::face-part-ii::b01): "No" with no transfer.
 * "Yes" needs a statement: "attach a statement identifying the transfer and
 * the amount of gain recognized" (irs-8865-inst-2025::sec::part-iii-3::b01).
 * The engine does not write it, so the "Yes" box is a gap that names the rows.
 */
const PART_III_NO: Values = yesNo("0.part3.904f3_gain_recognition", false);

function partIII(rows: PartI, foreignLoss: number[], foreignLossGap: string | undefined): Values {
  if (foreignLossGap !== undefined) {
    return {
      "0.part3.904f3_gain_recognition_yes": unsupported(foreignLossGap),
      "0.part3.904f3_gain_recognition_no": unsupported(foreignLossGap),
    };
  }
  const recognized = foreignLossRows(rows, foreignLoss);
  if (recognized.length === 0) return PART_III_NO;
  return {
    "0.part3.904f3_gain_recognition_yes": unsupported(
      `Part III is "Yes" (section 904(f) gain on ${recognized.join("; ")}); its attached ` +
        "statement identifying the transfer and the gain is not written by the engine.",
    ),
    "0.part3.904f3_gain_recognition_no": false,
  };
}

export function gainRulesOf(
  answers: ForeignPartnershipTransferAnswers,
  owner: PartnershipAnswers,
): GainRules {
  return {
    ...owner,
    deMinimisException: answers.deMinimisException === true,
    investmentCompanyPartnership: answers.investmentCompanyPartnership === true,
    foreignLossBalance: answers.foreignLossBalance ?? 0,
    foreignLossBalancesByCategory: answers.foreignLossBalancesByCategory,
  };
}

function partI(answers: ForeignPartnershipTransferAnswers, owner: PartnershipAnswers): Values {
  const transfers = answers.transfers as Transfer[];
  if (transfers.length === 0) return PART_III_NO;
  const rules = gainRulesOf(answers, owner);
  const { rows, foreignLoss, foreignLossGap } = partIOf(transfers, rules);
  const totals = partITotals(rows);
  const lines = supplementalLines(supplementalEntries(answers, rows, owner));
  const supplemental = Array.from({ length: SUPPLEMENTAL_LINE_COUNT }, (_, index) => [
    `0.part1.supplemental_info_line_${index + 1}`,
    lines === undefined
      ? unsupported(
          "The supplemental information needs more than its four lines: the rest goes on an attached statement, which the engine does not write.",
        )
      : lines[index],
  ]);
  return {
    ...partIRows(rows, transfers, foreignLossGap),
    "0.part1.total_col_c": totals.fairMarketValue,
    "0.part1.total_col_d": totals.basis,
    "0.part1.total_col_g": foreignLossGap !== undefined ? unsupported(foreignLossGap) : totals.gain,
    "0.part1.3a_percent_before_transfer": percentText(answers.interestsBefore?.capital ?? 0),
    "0.part1.3b_percent_after_transfer": percentText(answers.interestsAfter?.capital ?? 0),
    ...Object.fromEntries(supplemental),
    ...partIII(rows, foreignLoss, foreignLossGap),
  };
}

const PART_II_AMOUNTS = [
  ["e", "partnershipGain"],
  ["f", "partnershipRecapture"],
  ["g", "gainAllocated"],
  ["h", "recaptureAllocated"],
] as const;

const SUBSTITUTED_BASIS_GAP =
  'Part II columns (a) and (b) for substituted basis property require entering "See Attached" ' +
  "and attaching statements describing both the contributed property and substituted basis " +
  "property with original transfer and nonrecognition exchange dates " +
  "(irs-8865-inst-2025::sec::part-ii-4::b01; 26 CFR 1.6038B-2(a)(4)(ii)), which the engine does not write.";

const SECTION_1254_RECAPTURE_GAP =
  'Part II column (h) for section 1254 natural resource recapture requires entering "See Attached" ' +
  "and attaching a partner-level recapture statement (irs-8865-inst-2025::sec::part-ii-4::b02; " +
  "26 CFR 1.1254-5(b)(1)), which the engine does not write.";

/* Part II: the partnership's amounts, translated as Form 8865 translates them (federal/8865/translate.ts, decision 8865-1). */
function partII(dispositions: ScheduleODisposition[], partnership: ForeignPartnershipFactValue) {
  if (dispositions.length > PART_II_ROW_COUNT) {
    const gap = unsupported(
      `Part II lists ${dispositions.length} dispositions; the form has room for ${PART_II_ROW_COUNT}, ` +
        "and the rest go on an attached statement, which the engine does not write.",
    );
    const columns = ["a", "b", "c", "d", "e", "f", "g", "h"];
    return Object.fromEntries(
      [1, 2, 3, 4].flatMap((row) =>
        columns.map((column) => [`0.part2.row_${row}_col_${column}`, gap]),
      ),
    );
  }
  const translation = translationFor(partnership.functionalCurrency, partnership.taxYear, TAX_YEAR);
  const amount = (value: number): Printed =>
    translation.ok
      ? roundDollars(inDollars(value, translation.rate) ?? 0)
      : unsupported(translation.gap);
  return Object.assign(
    {},
    ...dispositions.map((row, index) => {
      const prefix = `0.part2.row_${index + 1}_col_`;
      return {
        [`${prefix}a`]:
          row.substitutedBasisProperty === true
            ? unsupported(SUBSTITUTED_BASIS_GAP)
            : row.propertyDescription,
        [`${prefix}b`]:
          row.substitutedBasisProperty === true
            ? unsupported(SUBSTITUTED_BASIS_GAP)
            : dateText(row.originalTransferDate!),
        [`${prefix}c`]: dateText(row.dispositionDate),
        [`${prefix}d`]: row.manner,
        ...Object.fromEntries(
          PART_II_AMOUNTS.map(([column, answer]) => [
            `${prefix}${column}`,
            column === "h" && row.section1254Recapture === true
              ? unsupported(SECTION_1254_RECAPTURE_GAP)
              : amount(row[answer]!),
          ]),
        ),
      };
    }),
  );
}

/* Every content field of one complete Schedule O. */
export function contentValues(
  answers: ForeignPartnershipTransferAnswers,
  partnership: ForeignPartnershipFactValue,
): Values {
  const owner = partnershipAnswersOf(partnership);
  const transfers = answers.transfers as Transfer[];
  return {
    ...headerLines(owner, transfers, answers.platformContribution),
    ...partI(answers, owner),
    ...partII(answers.dispositions as ScheduleODisposition[], partnership),
  };
}
