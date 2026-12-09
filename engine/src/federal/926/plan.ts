/*
 * What one Form 926 prints on its content lines, from a complete transfer:
 * a value for each field id that holds one (fields.ts lists them). A field
 * the map leaves out is blank.
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { CompleteTransfer } from "./answers.js";
import { SUPPLEMENTAL_FIELDS } from "./fields.js";
import {
  SECTION_B_ROWS,
  anyIndefinite,
  anyOverTwentyYears,
  eligibleForTwentyYearInclusion,
  isSpecifiedNotControlled,
  sectionBOf,
  sectionBTotals,
  sectionCOf,
  sectionCTotals,
  type CategoryLayout,
  type SectionB,
  type SectionBCategory,
  type SectionCRow,
} from "./lines.js";
import { dateText, supplementalEntries, supplementalRowsOf } from "./supplemental.js";

export type Printed = string | number | boolean | Unsupported | undefined;
export type Values = Record<string, Printed>;

/* A Yes/No pair: the box of the answer checked, the other one not. */
const yesNo = (prefix: string, answer: boolean | undefined): Values =>
  answer === undefined ? {} : { [`${prefix}_yes`]: answer, [`${prefix}_no`]: !answer };

const dateOrBlank = (date: string | undefined) => (date === undefined ? undefined : dateText(date));

/* Part I, lines 1 and 3 (line-1::b01, line-3::b01). */
function partOne(transfer: CompleteTransfer): Values {
  const { transferee, partnership } = transfer;
  return {
    ...yesNo(
      "0.part1.1_specified_10pct_not_cfc",
      isSpecifiedNotControlled(
        transferee.domesticCorporationIsUsShareholder,
        transferee.controlledForeignCorporation,
      ),
    ),
    "0.part1.3a_partnership_name": partnership?.name,
    "0.part1.3a_partnership_ein": partnership?.ein,
    ...yesNo("0.part1.3b_partner_pro_rata_gain", partnership?.partnerPickedUpProRataGain),
    ...yesNo("0.part1.3c_disposing_entire_interest", partnership?.disposingEntireInterest),
    ...yesNo(
      "0.part1.3d_disposing_traded_lp_interest",
      partnership?.disposingTradedLimitedPartnershipInterest,
    ),
  };
}

/* Part II, lines 4 to 9. */
function partTwo(transfer: CompleteTransfer): Values {
  const { transferee } = transfer;
  return {
    "0.part2.4_transferee_name": transferee.name,
    "0.part2.5a_identifying_number": transferee.identifyingNumber,
    "0.part2.5b_reference_id_number": transferee.referenceIdNumber,
    "0.part2.6_transferee_address": transferee.address,
    "0.part2.7_country_code": transferee.countryCode,
    "0.part2.8_foreign_law_characterization": transferee.foreignLawCharacterization,
    ...yesNo("0.part1.9_transferee_is_cfc", transferee.controlledForeignCorporation),
  };
}

/* Section A and line 10: "Was cash the only property transferred?" */
function sectionA(transfer: CompleteTransfer, cashOnly: boolean): Values {
  return {
    "1.part3_section_a.cash_col_a": dateOrBlank(transfer.cash?.transferDate),
    "1.part3_section_a.cash_col_c": transfer.cash?.amount,
    ...yesNo("1.part3_section_a.10_cash_only_property", cashOnly),
  };
}

function sectionBRows(section: SectionB): Values {
  const categories = Object.keys(section) as SectionBCategory[];
  const entries = categories.flatMap((category) =>
    section[category].rows.flatMap((row, index) => {
      const prefix = `1.part3_section_b.row_${SECTION_B_ROWS[category][index]}_col_`;
      return [
        [`${prefix}a`, dateOrBlank(row.transferDate)],
        [`${prefix}b`, row.description],
        [`${prefix}c`, row.fairMarketValue],
        [`${prefix}d`, row.basis],
        ...(category === "built_in_loss" ? [] : [[`${prefix}e`, row.gain]]),
      ];
    }),
  );
  return Object.fromEntries(entries);
}

/* Section B, its totals, and lines 11 to 13. Line 12b asks whether a domestic corporation transferred, so an individual answers "No" (line-12b::b01). */
function sectionB(transfer: CompleteTransfer, section: SectionB, lineElevenYes: boolean): Values {
  const totals = sectionBTotals(section);
  const hasRows = transfer.property.length > 0;
  const branch = transfer.foreignBranchAssetsTransferred;
  return {
    ...sectionBRows(section),
    "1.part3_section_b.total_col_c": hasRows ? totals.fairMarketValue : undefined,
    "1.part3_section_b.total_col_d": hasRows ? totals.basis : undefined,
    "1.part3_section_b.total_col_e": hasRows ? totals.gain : undefined,
    ...yesNo("1.part3_section_b.11_gain_recognition_agreement", lineElevenYes),
    ...yesNo("1.part3_section_b.12a_foreign_branch_assets", branch),
    ...yesNo("1.part3_section_b.12b_domestic_corp_branch_transfer", branch ? false : undefined),
    ...yesNo("1.part3_section_b.13_property_367d4", transfer.intangibles.length > 0),
  };
}

function sectionCRows(section: CategoryLayout<SectionCRow>): Values {
  const entries = section.rows.flatMap((row, index) => {
    const prefix = `1.part3_section_c.row_${index + 1}_col_`;
    return [
      [`${prefix}a`, dateOrBlank(row.transferDate)],
      [`${prefix}b`, row.description],
      [`${prefix}c`, row.usefulLife],
      [`${prefix}d`, row.armsLengthPrice],
      [`${prefix}e`, row.basis],
      [`${prefix}f`, row.incomeInclusion],
    ];
  });
  return Object.fromEntries(entries);
}

/*
 * Line 14c "Yes" requires a separate attached statement whose omission is
 * non-remediable (irs-926-inst-2025::sec::line-14c::b01;
 * 26 CFR 1.367(d)-1(c)(3)(ii)). The engine does not write attached statements,
 * so the "Yes" box is a gap (with "No" false).
 */
const TWENTY_YEAR_STATEMENT_GAP =
  'Line 14c is "Yes" (20-year inclusion period under 26 CFR 1.367(d)-1(c)(3)(ii)), ' +
  'which requires attaching a separate statement titled "Application of the 20-year ' +
  'Inclusion Period to Section 367(d) Transfer(s)" to a timely filed original return ' +
  "(failure to timely attach may not be remedied), which the engine does not write.";

/* Section C and lines 14a to 15, after a "Yes" on line 13: "If 'No,' skip Section C and questions 14a through 15". */
function sectionC(transfer: CompleteTransfer, section: CategoryLayout<SectionCRow>): Values {
  if (transfer.intangibles.length === 0) return {};
  const totals = sectionCTotals(section);
  const eligible = eligibleForTwentyYearInclusion(transfer.intangibles);
  const chosen = eligible && transfer.twentyYearInclusion?.chosen === true;
  return {
    ...sectionCRows(section),
    "1.part3_section_c.total_col_d": totals.armsLengthPrice,
    "1.part3_section_c.total_col_e": totals.basis,
    "1.part3_section_c.total_col_f": totals.incomeInclusion,
    ...yesNo("2.part3.14a_intangible_over_20_years", anyOverTwentyYears(transfer.intangibles)),
    ...yesNo("2.part3.14b_indefinite_useful_life", anyIndefinite(transfer.intangibles)),
    ...(chosen
      ? {
          "2.part3.14c_chose_20_year_period_yes": unsupported(TWENTY_YEAR_STATEMENT_GAP),
          "2.part3.14c_chose_20_year_period_no": false,
        }
      : yesNo("2.part3.14c_chose_20_year_period", false)),
    "2.part3.14d_income_beyond_20_years": chosen
      ? transfer.twentyYearInclusion?.incomeBeyondTwentyYears
      : undefined,
    ...yesNo("2.part3.15_platform_contribution", transfer.platformContribution),
  };
}

/*
 * The Supplemental rows. "Complete all entry spaces in the section and attach
 * the remaining information on additional sheets" (specific-instructions::b01):
 * text that needs more rows than the form has fills the rows before the last,
 * and the last row is a gap that names the sheet the engine does not write.
 */
function supplemental(entries: string[]): Values {
  const rows = supplementalRowsOf(entries);
  const lastIndex = SUPPLEMENTAL_FIELDS.length - 1;
  const fits = rows.length <= SUPPLEMENTAL_FIELDS.length;
  const valueOf = (index: number): Printed =>
    fits || index < lastIndex
      ? rows[index]
      : unsupported(
          `The Supplemental Part III information needs ${rows.length} rows and the form has ${SUPPLEMENTAL_FIELDS.length}; rows ${SUPPLEMENTAL_FIELDS.length} to ${rows.length} go on an additional sheet, which the engine does not write.`,
        );
  return Object.fromEntries(SUPPLEMENTAL_FIELDS.map((id, index) => [id, valueOf(index)]));
}

/*
 * Part IV. Line 18c, a dual consolidated loss, and lines 20a and 21, a
 * distribution by a domestic corporation, are "No" for an individual
 * (line-18c::b01, line-20a::b01, line-21::b01).
 */
function partFour(transfer: CompleteTransfer): Values {
  return {
    "2.part4.16a_interest_before": String(transfer.interestBeforePercent),
    "2.part4.16b_interest_after": String(transfer.interestAfterPercent),
    "2.part4.17_nonrecognition_type": transfer.nonrecognitionTransaction,
    ...yesNo("2.part4.18a_gain_904f3", transfer.gainUnderSection904f3),
    ...yesNo("2.part4.18b_gain_904f5f", transfer.gainUnderSection904f5F),
    ...yesNo("2.part4.18c_recapture_1503d", false),
    ...yesNo("2.part4.18d_exchange_gain_987", transfer.exchangeGainUnderSection987),
    ...yesNo("2.part4.19_entity_classification_change", transfer.entityClassificationChange),
    ...yesNo("2.part4.20a_367e2_distribution", false),
    ...yesNo("2.part4.21_355_distribution_cfc", false),
  };
}

/* Part III after line 10: Sections B and C, lines 11 to 15, and the Supplemental rows. */
function restOfPartThree(transfer: CompleteTransfer, lineElevenYes: boolean): Values {
  const sectionBLayout = sectionBOf(transfer.property);
  const sectionCLayout = sectionCOf(transfer.intangibles);
  const entries = supplementalEntries(transfer, lineElevenYes, sectionBLayout, sectionCLayout);
  return {
    ...sectionB(transfer, sectionBLayout, lineElevenYes),
    ...sectionC(transfer, sectionCLayout),
    ...supplemental(entries),
  };
}

/* Every content line of the form. Line 10 "Yes" skips the rest of Part III (line-10::b01). */
export function contentValues(transfer: CompleteTransfer, lineElevenYes: boolean): Values {
  const cashOnly =
    transfer.cash !== undefined && transfer.property.length + transfer.intangibles.length === 0;
  return {
    ...partOne(transfer),
    ...partTwo(transfer),
    ...sectionA(transfer, cashOnly),
    ...(cashOnly ? {} : restOfPartThree(transfer, lineElevenYes)),
    ...partFour(transfer),
  };
}
