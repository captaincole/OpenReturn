/*
 * MANUAL EDIT: the Section B fields of Form 8283 (sectionB.ts has the rules).
 * A form with no Section B page leaves every one blank.
 */

import type { BindingFn } from "../../defineForm.js";
import type { NoncashGiftAppraiser } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import type { SectionBBox, SectionBPage } from "./copies.js";
import { copyOf } from "./copy.js";
import type { Form8283FilingInfo } from "./filingInfo.js";
import type { Form8283Row } from "./rows.js";
import {
  appraisedValueColumn,
  bargainSaleColumn,
  cityStateZip,
  completesPartFive,
  deductionClaimedColumn,
  historicStructureNumber,
  pageAcknowledgment,
  pageAppraiser,
  partialInterestRow,
  partThreeItems,
  physicalConditionColumn,
  POSSESSION_FIRST_LINE,
  relevantBasisColumn,
  restrictionsRow,
  sectionBDateAcquired,
  splitAtWord,
  unrelatedUseAnswer,
  type PartTwoRow,
} from "./sectionB.js";
import type { Form8283 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form8283]: BindingFn<Form8283, Form8283FilingInfo, K> }>;
type Read = (page: SectionBPage) => unknown;

const onPage =
  (read: Read) =>
  (_: unknown, info: Form8283FilingInfo): unknown => {
    const page = copyOf(info)?.sectionB;
    return page === undefined ? undefined : read(page);
  };

/* Line 2: one box for each form (line-2::b01), b and b(1) together for a certified historic structure. */
const BOX_FIELDS: Record<SectionBBox, keyof Form8283> = {
  "2a": "0.line.2a_art_20000_or_more",
  "2b": "0.line.2b_qualified_conservation_contribution",
  "2c": "0.line.2c_art_less_than_20000",
  "2d": "0.line.2d_other_real_estate",
  "2e": "0.line.2e_equipment",
  "2f": "0.line.2f_securities",
  "2g": "0.line.2g_collectibles",
  "2h": "0.line.2h_intellectual_property",
  "2i": "0.line.2i_vehicles",
  "2j": "0.line.2j_clothing_household_items",
  "2k": "0.line.2k_digital_assets",
  "2l": "0.line.2l_other",
};

function lineTwo(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [box, field] of Object.entries(BOX_FIELDS)) {
    out[field] = onPage((page) => page.box === box);
  }
  out["0.line.2b1_certified_historic_structure"] = onPage(
    (page) => historicStructureNumber(page) !== undefined,
  );
  out["0.line.2b1_nps_number"] = onPage(historicStructureNumber);
  return out;
}

/* Line 3 columns (line-3::b01–b04). */
const LINE_3_CELLS: Record<string, (row: Form8283Row) => unknown> = {
  col_a_property_description: (row) => row.gift.description,
  col_b_physical_condition: physicalConditionColumn,
  col_c_appraised_value: appraisedValueColumn,
  col_d_date_acquired: sectionBDateAcquired,
  // Column (e): "purchase, exchange, gift, inheritance, or capital contribution" (::b03).
  col_e_how_acquired: (row) => row.gift.howAcquired?.trim() || undefined,
  // Column (f): for a partial interest, the entire property (::b02).
  col_f_cost_basis: (row) => roundDollars(row.gift.costBasis),
  col_g_bargain_sale_amount: bargainSaleColumn,
  col_h_conservation_relevant_basis: relevantBasisColumn,
  col_i_deduction_claimed: deductionClaimedColumn,
};

function lineThree(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  ["a", "b", "c"].forEach((letter, index) => {
    for (const [cell, read] of Object.entries(LINE_3_CELLS)) {
      out[`0.line.3_row_${letter}_${cell}`] = onPage((page) => {
        const row = page.rows[index];
        return row === undefined ? undefined : read(row);
      });
    }
  });
  return out;
}

const MANY_PARTIAL =
  "Part II applies to more than one property on this form; the instructions ask for a separate statement (part-ii-partial-interests-and-restricted-use::b01), which the engine does not write.";

/* One answer of Part II from the row it describes; blank when no row needs it. */
const partTwo = (
  find: (page: SectionBPage) => PartTwoRow,
  read: (row: Form8283Row, letter: string) => unknown,
) =>
  onPage((page) => {
    const found = find(page);
    if (found === "many") return unsupported(MANY_PARTIAL);
    return found === undefined ? undefined : read(found.row, found.letter);
  });

const interest = (row: Form8283Row) => row.gift.partialInterest;
const possession = (row: Form8283Row) =>
  splitAtWord(interest(row)?.personInPossession ?? "", POSSESSION_FIRST_LINE);
const priorDonee = (row: Form8283Row) => interest(row)?.priorYearDonee;

/* Lines 4a–4e and 5a–5c (part-ii-partial-interests-and-restricted-use::b01). */
const partTwoBindings: Record<string, unknown> = {
  "1.line.4a_partial_interest_property_letter": partTwo(partialInterestRow, (_, letter) => letter),
  // Line 4b(1): "the amount claimed as a deduction for this tax year".
  "1.line.4b_1_deduction_this_tax_year": partTwo(partialInterestRow, (row) =>
    roundDollars(row.deduction),
  ),
  "1.line.4b_2_deduction_prior_tax_years": partTwo(partialInterestRow, (row) =>
    roundDollars(interest(row)?.priorYearsDeduction),
  ),
  // Line 4c: "complete only if different from the donee organization in Section B, Part V".
  "1.line.4c_prior_year_donee_name": partTwo(partialInterestRow, (row) => priorDonee(row)?.name),
  "1.line.4c_prior_year_donee_address": partTwo(
    partialInterestRow,
    (row) => priorDonee(row)?.street,
  ),
  "1.line.4c_prior_year_donee_city_state_zip": partTwo(partialInterestRow, (row) => {
    const donee = priorDonee(row);
    return donee && cityStateZip(donee);
  }),
  "1.line.4d_tangible_property_location": partTwo(partialInterestRow, (row) =>
    interest(row)?.propertyLocation?.trim(),
  ),
  "1.line.4e_person_with_possession": partTwo(
    partialInterestRow,
    (row) => possession(row)[0] || undefined,
  ),
  "1.line.4e_person_with_possession_continued": partTwo(
    partialInterestRow,
    (row) => possession(row)[1],
  ),
  "1.line.5a_restriction_on_donee_use_yes": partTwo(
    restrictionsRow,
    (row) => row.gift.restrictions?.restrictsUseOrDisposal,
  ),
  "1.line.5a_restriction_on_donee_use_no": partTwo(
    restrictionsRow,
    (row) => !row.gift.restrictions?.restrictsUseOrDisposal,
  ),
  "1.line.5b_rights_given_to_others_yes": partTwo(
    restrictionsRow,
    (row) => row.gift.restrictions?.rightsGivenToOthers,
  ),
  "1.line.5b_rights_given_to_others_no": partTwo(
    restrictionsRow,
    (row) => !row.gift.restrictions?.rightsGivenToOthers,
  ),
  "1.line.5c_restriction_particular_use_yes": partTwo(
    restrictionsRow,
    (row) => row.gift.restrictions?.restrictedToParticularUse,
  ),
  "1.line.5c_restriction_particular_use_no": partTwo(
    restrictionsRow,
    (row) => !row.gift.restrictions?.restrictedToParticularUse,
  ),
};

const MANY_APPRAISERS =
  "The items on this form name more than one appraiser; Part IV has room for one, and every appraiser must sign it (part-iv-declaration-of-appraiser::b02).";

/*
 * Part IV is the appraiser's: the donor knows the appraiser's name, title,
 * address and identifying number from the appraisal. The signature and its
 * date are the appraiser's own ("Appraiser signature", part-iv-declaration-of-appraiser::b02),
 * and the catalog has no field for them.
 */
const appraiser = (read: (found: NoncashGiftAppraiser) => unknown) =>
  onPage((page) => {
    const found = pageAppraiser(page);
    if (found === "many") return unsupported(MANY_APPRAISERS);
    return found === undefined ? undefined : read(found);
  });

/*
 * Part III's statement is the donor's, signed by the donor (part-iii-taxpayer-donor-statement::b01);
 * the engine prints the items and leaves the signature to the donor.
 */
const partThreeAndFour: Record<string, unknown> = {
  "1.part3.items_appraised_500_or_less": onPage(partThreeItems),
  "1.part4.appraiser_name": appraiser((found) => found.name),
  "1.part4.appraiser_title": appraiser((found) => found.title),
  "1.part4.appraiser_business_address": appraiser((found) => found.street),
  "1.part4.appraiser_identifying_number": appraiser((found) => found.identifyingNumber.trim()),
  "1.part4.appraiser_city_state_zip": appraiser(cityStateZip),
};

/*
 * Part V is the donee's: "The donee organization that received the property
 * described in Part I of Section B must complete and sign the Donee
 * Acknowledgment in Part V" (part-v-donee-acknowledgment::b01). The donor knows
 * what the signed acknowledgment says; the "Authorized signature" and its date
 * stay the donee's, and the catalog has no field for them.
 */
const partFive = (read: Read) =>
  onPage((page) => (completesPartFive(page) ? read(page) : undefined));
const donee = (page: SectionBPage) => page.rows[0].gift.donee;

const partFiveBindings: Record<string, unknown> = {
  "1.part5.date_property_received": partFive((page) =>
    pageAcknowledgment(page)?.dateReceived.trim(),
  ),
  "1.part5.unrelated_use_yes": partFive(unrelatedUseAnswer),
  "1.part5.unrelated_use_no": partFive((page) => {
    const answer = unrelatedUseAnswer(page);
    return answer === undefined ? undefined : !answer;
  }),
  "1.part5.donee_name": partFive((page) => donee(page).name),
  "1.part5.donee_ein": partFive((page) => pageAcknowledgment(page)?.ein.trim()),
  "1.part5.donee_address": partFive((page) => donee(page).street),
  "1.part5.donee_city_state_zip": partFive((page) => cityStateZip(donee(page))),
  "1.part5.donee_authorized_signer_title": partFive((page) =>
    pageAcknowledgment(page)?.signerTitle.trim(),
  ),
};

export const sectionBBindings = (): Bindings =>
  ({
    ...lineTwo(),
    ...lineThree(),
    ...partTwoBindings,
    ...partThreeAndFour,
    ...partFiveBindings,
  }) as Bindings;
