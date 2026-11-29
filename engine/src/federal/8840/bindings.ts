/*
 * Form 8840 rules: every field prints a stated answer of this copy's closer
 * connection claim (facts/kinds/closerConnection.ts). The form computes no tax.
 * It prints only when it is sent by itself; next to a Form 1040 every field is
 * a gap (resolveInfo.ts, DECISIONS.md 8840-1). Part IV is in partIV.ts.
 */

import { defineForm, type FormSpec } from "../../defineForm.js";
import { unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { answer, claimOf, when, yesNo, type Answer, type Claim } from "./answers.js";
import type { Form8840FilingInfo } from "./filingInfo.js";
import { firstNameAndInitial, line1Text } from "./lines.js";
import { partIVBindings } from "./partIV.js";
import type { Form8840 } from "./types.js";

type Bindings = FormSpec<Form8840, Form8840FilingInfo>["bindings"];

const LINE_11_EXPLANATION =
  'Line 11 "No" asks the person to attach an explanation (irs-8840-form-2025::sec::face-part-iii::b01); the engine writes no attached statement.';

const spouseCopy = (info: Form8840FilingInfo): boolean => claimOf(info)?.owner === "spouse";

/*
 * "Fill in your addresses only if you are filing this form by itself and not
 * with your U.S. tax return" (face-header::b01). Blank while Cade has not
 * decided whether a federal return is filed (the resolver asks).
 */
const address = (read: (value: Claim) => string | undefined): Answer<string> =>
  answer((value, info) => (info.form8840Sending === "by_itself" ? read(value) : undefined));

function headerBindings(): Record<string, Answer<unknown>> {
  return {
    // A calendar-year individual: "For calendar year 2025" leaves the other-tax-year spaces blank.
    "0.header.tax_year_beginning": answer(() => undefined),
    "0.header.tax_year_ending": answer(() => undefined),
    "0.header.tax_year_ending_year": answer(() => undefined),
    "0.header.first_name": answer((_, info) =>
      spouseCopy(info)
        ? firstNameAndInitial(info.spouseFirstName, info.spouseMiddleInitial)
        : firstNameAndInitial(info.taxpayerFirstName, info.taxpayerMiddleInitial),
    ),
    "0.header.last_name": answer((_, info) =>
      spouseCopy(info) ? info.spouseLastName : info.taxpayerLastName,
    ),
    // "Your U.S. taxpayer identification number, if any": blank when none is recorded.
    "0.header.taxpayer_id_number": answer((_, info) =>
      spouseCopy(info) ? info.spouseSSN : info.taxpayerSSN,
    ),
    "0.header.address_country_of_residence": address((value) => value.addressInCountryOfResidence),
    "0.header.address_united_states": address((value) => value.addressInUnitedStates),
  };
}

const line6 = yesNo((value) => value.appliedForGreenCard);

/* Part I, General Information (face-part-i::b01). */
function partIBindings(): Record<string, Answer<unknown>> {
  return {
    // "enter your visa type and the date you entered the United States" (specific-instructions::b01).
    "0.line.1_visa_type_and_entry_date": answer((value) => line1Text(value)),
    "0.line.2_citizenship_countries": answer((value) => value.citizenshipCountries),
    "0.line.3_passport_countries": answer((value) => value.passportCountries),
    "0.line.4_passport_numbers": answer((value) => value.passportNumbers),
    "0.line.5_days_present_2025": answer((value) => value.daysPresent2025),
    "0.line.5_days_present_2024": answer((value) => value.daysPresent2024),
    "0.line.5_days_present_2023": answer((value) => value.daysPresent2023),
    "0.line.6_applied_for_green_card_yes": line6.yes,
    "0.line.6_applied_for_green_card_no": line6.no,
  };
}

/*
 * "complete Part II or Part III (but not both) depending on the number of
 * countries to which you are claiming a closer connection"
 * (parts-ii-and-iii::b01): Part II when the tax home did not change.
 */
const oneCountry = (value: Claim): boolean => value.taxHomeChanged === false;
const twoCountries = (value: Claim): boolean => value.taxHomeChanged === true;

function partIIBindings(): Record<string, Answer<unknown>> {
  return {
    "0.line.7_tax_home_2025": when(oneCountry, (value) => value.taxHome),
    "0.line.8_closer_connection_country": when(
      oneCountry,
      (value) => value.closerConnectionCountry,
    ),
  };
}

const inPartIII = (read: (value: Claim) => boolean | undefined) =>
  yesNo((value) => (twoCountries(value) ? read(value) : undefined));
const line12 = inPartIII((value) => value.subjectToResidentTax);
const line13 = inPartIII((value) => value.filedForeignReturns);

/* 'If "No" to either line 12 or line 13, please explain' (face-part-iii::b01). */
const twelveOrThirteenNo = (value: Claim): boolean =>
  twoCountries(value) &&
  (value.subjectToResidentTax === false || value.filedForeignReturns === false);

function partIIIBindings(): Record<string, Answer<unknown>> {
  return {
    "0.line.9_tax_home_jan_1": when(twoCountries, (value) => value.taxHomeJanuary1),
    "0.line.10_tax_home_remainder_of_year": when(twoCountries, (value) => value.taxHomeAfterChange),
    "0.line.11_closer_connection_each_country_yes": answer((value) =>
      twoCountries(value) && value.closerConnectionToEach === true ? true : undefined,
    ),
    "0.line.11_closer_connection_each_country_no": answer((value) =>
      twoCountries(value) && value.closerConnectionToEach === false
        ? unsupported(LINE_11_EXPLANATION)
        : undefined,
    ),
    "0.line.12_subject_to_resident_tax_yes": line12.yes,
    "0.line.12_subject_to_resident_tax_no": line12.no,
    "0.line.13_filed_tax_returns_yes": line13.yes,
    "0.line.13_filed_tax_returns_no": line13.no,
    "0.line.13_explanation": when(twelveOrThirteenNo, (value) => value.foreignTaxExplanation),
  };
}

export function register(): void {
  defineForm<Form8840, Form8840FilingInfo>("form-8840", {
    bindings: {
      // The parts are built as records, so their keys are strings.
      ...(headerBindings() as Bindings),
      ...(partIBindings() as Bindings),
      ...(partIIBindings() as Bindings),
      ...(partIIIBindings() as Bindings),
      ...(partIVBindings() as Bindings),
    },

    // The number box (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.taxpayer_id_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
