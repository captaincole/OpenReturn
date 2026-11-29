/*
 * Form 4547 rules: each copy names one elector in Part I and up to two
 * children in Part II (resolveInfo.ts builds the copies, lines.ts holds the
 * rules). The form has no amounts: every field is a name, an SSN, a date, an
 * address or a box.
 */

import { defineForm } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import { Phone, SSN } from "../../values.js";
import type { Form4547FilingInfo } from "./filingInfo.js";
import {
  childAddressLines,
  line6,
  line7,
  type ChildAddressLines,
  type Form4547Child,
  type Form4547Copy,
} from "./lines.js";
import type { Form4547 } from "./types.js";

type Value = string | boolean | Unsupported | undefined;
type Binding = (form: unknown, info: Form4547FilingInfo) => Value;

/* This copy: the first copy is the first elector's first two children. */
const copyOf = (info: Form4547FilingInfo): Form4547Copy | undefined =>
  info.form4547Copies?.[info.form4547CopyIndex ?? 0];

/* A field of this copy; a copy the engine cannot print is a gap on every field. */
function fromCopy(pick: (copy: Form4547Copy, info: Form4547FilingInfo) => Value): Binding {
  return (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined) return undefined;
    return copy.gap === undefined ? pick(copy, info) : unsupported(copy.gap);
  };
}

/*
 * Part I: the elector. "The parent/guardian or other authorized individual
 * listed in Part I will be the responsible party for the Trump account"
 * (irs-4547-face-2025::sec::face-part-i::b01). The taxpayer, or the spouse on a
 * joint return.
 */
const elector = (taxpayer: (info: Form4547FilingInfo) => Value, spouse: typeof taxpayer) =>
  fromCopy((copy, info) => (copy.elector === "spouse" ? spouse(info) : taxpayer(info)));

/* The home address, phone and email of the return: a joint return has one of each. */
const household = (pick: (info: Form4547FilingInfo) => Value) => fromCopy((_, info) => pick(info));

const NO_FOREIGN_ADDRESS =
  "The engine models only a U.S. home address for the filer; no fact holds a foreign country, province or postal code.";

/*
 * "If you have a foreign address, enter the city name on the appropriate line
 * ... but complete the spaces below that line" (irs-4547-inst-2025::sec::specific-instructions::b01).
 * A U.S. address (it has a state) leaves them blank.
 */
const foreignPartI = household((info) =>
  info.homeAddressState === undefined ? unsupported(NO_FOREIGN_ADDRESS) : undefined,
);

const partIBindings: Record<string, Binding> = {
  "0.header.parent_first_name": elector(
    (info) => info.taxpayerFirstName,
    (info) => info.spouseFirstName,
  ),
  // The engine holds a middle initial, which the 1040 prints; the box asks for the middle name.
  "0.header.parent_middle_name": elector(
    (info) => info.taxpayerMiddleInitial,
    (info) => info.spouseMiddleInitial,
  ),
  "0.header.parent_last_name": elector(
    (info) => info.taxpayerLastName,
    (info) => info.spouseLastName,
  ),
  // "Check that both the name and SSN on your Form 4547 match your social security card" (specific-instructions::b01).
  "0.header.parent_ssn": elector(
    (info) => info.taxpayerSSN,
    (info) => info.spouseSSN,
  ),
  "0.header.parent_home_address": household((info) => info.homeAddressLine1),
  "0.header.parent_apartment_number": household((info) => info.homeAddressApt),
  "0.header.parent_date_of_birth": elector(
    (info) => info.taxpayerDateOfBirth,
    (info) => info.spouseDateOfBirth,
  ),
  "0.header.parent_city": household((info) => info.homeAddressCity),
  "0.header.parent_county": household((info) => info.homeAddressCounty),
  "0.header.parent_state": household((info) => info.homeAddressState),
  "0.header.parent_zip": household((info) => info.homeAddressZip),
  "0.header.parent_phone": household((info) => info.taxpayerPhone),
  "0.header.parent_foreign_country": foreignPartI,
  "0.header.parent_foreign_province": foreignPartI,
  "0.header.parent_foreign_postal_code": foreignPartI,
  "0.header.parent_email": household((info) => info.taxpayerEmail),
};

/* A field of one child's column; blank when the copy has no child in that column. */
const childLine = (index: number, pick: (child: Form4547Child) => Value): Binding =>
  fromCopy((copy) => {
    const child = copy.children[index];
    return child === undefined ? undefined : pick(child);
  });

const addressLine = (index: number, pick: (lines: ChildAddressLines) => Value): Binding =>
  childLine(index, (child) => pick(childAddressLines(child.election)));

/*
 * Part II (irs-4547-inst-2025::sec::part-ii-child-s-information::b01): the
 * child's name and SSN "match the child's social security card"; line 4 is
 * "the child's relationship to you (for example, your ward, son, daughter,
 * brother, sister, grandchild)"; line 5 is the address (lines.ts). Lines 6 and
 * 7 are the two elections (lines.ts).
 */
function childColumn(index: number, column: "a" | "b"): Record<string, Binding> {
  const at = (pick: (child: Form4547Child) => Value) => childLine(index, pick);
  const address = (pick: (lines: ChildAddressLines) => Value) => addressLine(index, pick);
  return {
    [`0.line.1a_child_first_name_col_${column}`]: at((child) => child.firstName),
    [`0.line.1b_child_middle_name_col_${column}`]: at((child) => child.middleName),
    [`0.line.1c_child_last_name_col_${column}`]: at((child) => child.lastName),
    [`0.line.2_child_ssn_col_${column}`]: at((child) => child.ssn),
    [`0.line.3_child_date_of_birth_col_${column}`]: at((child) => child.dob),
    [`0.line.4_child_relationship_col_${column}`]: at((child) => child.relationship),
    [`0.line.5_child_address_same_col_${column}`]: address((lines) => lines.sameAsPartI),
    [`0.line.5a_child_street_col_${column}`]: address((lines) => lines.street),
    [`0.line.5b_child_apartment_col_${column}`]: address((lines) => lines.apartment),
    [`0.line.5c_child_city_col_${column}`]: address((lines) => lines.city),
    [`0.line.5d_child_county_col_${column}`]: address((lines) => lines.county),
    [`0.line.5e_child_state_col_${column}`]: address((lines) => lines.state),
    [`0.line.5f_child_zip_col_${column}`]: address((lines) => lines.zip),
    [`0.line.5g_child_foreign_country_col_${column}`]: address((lines) => lines.foreignCountry),
    [`0.line.5h_child_foreign_province_col_${column}`]: address((lines) => lines.foreignProvince),
    [`0.line.5i_child_foreign_postal_code_col_${column}`]: address(
      (lines) => lines.foreignPostalCode,
    ),
    [`0.line.6_authorized_to_open_account_col_${column}`]: at(line6),
    [`0.line.7_pilot_program_contribution_col_${column}`]: at(line7),
  };
}

/*
 * "If Form 4547 is filed by a paid preparer, the paid preparer may complete
 * this section" (irs-4547-inst-2025::sec::paid-preparer-section::b01).
 */
const NO_PREPARER =
  "No paid-preparer facts exist; the preparer's name, PTIN and firm are not taxpayer facts (as on Form 1040).";

const formatSsn = (value: unknown) => SSN.format(value as Parameters<typeof SSN.format>[0]);

export function register(): void {
  defineForm<Form4547, Form4547FilingInfo>("form-4547", {
    bindings: {
      ...partIBindings,
      ...childColumn(0, "a"),
      ...childColumn(1, "b"),
    },

    unsupported: {
      "0.signing.preparer_self_employed": NO_PREPARER,
      "0.signing.preparer_name": NO_PREPARER,
      "0.signing.preparer_ptin": NO_PREPARER,
      "0.signing.firm_name": NO_PREPARER,
      "0.signing.firm_ein": NO_PREPARER,
      "0.signing.firm_address": NO_PREPARER,
      "0.signing.firm_phone": NO_PREPARER,
    },

    // The SSN widgets (text, maxLength 11) keep the dashes; the phone prints as 555-123-4567.
    formatters: {
      "0.header.parent_ssn": formatSsn,
      "0.line.2_child_ssn_col_a": formatSsn,
      "0.line.2_child_ssn_col_b": formatSsn,
      "0.header.parent_phone": (value) => Phone.format(value as Parameters<typeof Phone.format>[0]),
    },
  });
}
