/*
 * FTB 3504 rules, written by hand from ca-3504-inst-2025 and the form face
 * (no answer key: QUESTIONS.md). Each copy is one member's certification
 * (filingInfo.ts); the form computes no amount. Schedule CA (540) takes the
 * exempt amounts (schedule-ca/tribalExemption.ts).
 */

import { defineForm, type BindingFn } from "../../../defineForm.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { Form3504Copy, Form3504FilingInfo } from "./filingInfo.js";
import { columnD, dateRange, LINE_2_ROWS, LINE_4_ROWS, LINE_5_PROPERTIES } from "./lines.js";
import type { Form3504 } from "./types.js";

type Info = Form3504FilingInfo;
type Bindings = Partial<{ [K in keyof Form3504]: BindingFn<Form3504, Info, K> }>;
type Value = string | number | undefined | Unsupported;
/* A text field of a copy: the name parts and the address. */
type CopyField = (copy: Form3504Copy, info: Info) => string | undefined;

/*
 * The signature dates are written by hand when each person signs: the designee
 * "must print their name and title, sign, and date form FTB 3504"
 * (ca-3504-inst-2025::sec::part-ii-residency-verification::b01), and the member
 * signs the declaration at the bottom (::b-who-can-file::b02).
 */
const DESIGNEE_DATES_BY_HAND =
  "The tribal designee dates Part II by hand when signing it (ca-3504-inst-2025::sec::part-ii-residency-verification::b01); no fact holds that date.";
const MEMBER_DATES_BY_HAND =
  "The member dates the declaration by hand when signing FTB 3504 (ca-3504-inst-2025::sec::b-who-can-file::b02); no fact holds that date.";
/* More rows than the form prints: the instructions name no statement for the rest. */
const tooMany = (line: string, rows: number) =>
  `More entries than the ${rows} rows of line ${line}: the FTB 3504 instructions name no attached statement for the rest.`;

const copyOf = (info: Info) => info.form3504Copies?.[info.form3504CopyIndex ?? 0];

/* A field of this copy; blank when the form has no copy. */
const ofCopy =
  <V extends Value>(pick: (copy: Form3504Copy, info: Info) => V) =>
  (_: unknown, info: Info): V | undefined => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : pick(copy, info);
  };

const isTaxpayer = (copy: Form3504Copy) => copy.person === "taxpayer";

/* The member's name parts and SSN: the taxpayer's or the spouse's identity facts. */
const firstName: CopyField = (copy, info) =>
  isTaxpayer(copy) ? info.taxpayerFirstName : info.spouseFirstName;
const lastName: CopyField = (copy, info) =>
  isTaxpayer(copy) ? info.taxpayerLastName : info.spouseLastName;
const fullName: CopyField = (copy, info) => {
  const first = firstName(copy, info);
  const last = lastName(copy, info);
  return first && last ? `${first} ${last}` : undefined;
};

/*
 * Mailing and physical addresses. "Enter the complete physical address where
 * you resided during the tax year in the spaces provided. A post office box is
 * not acceptable" (ca-3504-inst-2025::sec::specific-line-instructions::b01).
 * Mailing uses identity.address.*; physical uses identity.principal_residence
 * when mailing_same_as_principal_residence is false, and rejects a PO box.
 */
const NO_PO_BOX =
  "FTB 3504 requires a physical street address, not a post office box (ca-3504-inst-2025::sec::specific-line-instructions::b01).";
const PO_BOX_PATTERN =
  /(?:^|\W)(?:p\.?\s*o\.?\s*box|post\s+office\s+box|p\.?\s*o\.?\s*b)(?=\W|\d|$)/i;

const joinStreet = (line1?: string, apt?: string): string | undefined =>
  line1 && apt ? `${line1} ${apt}` : line1;

function physicalAddress(info: Info) {
  if (info.form3504MailingSameAsResidence === false) {
    const residence = info.form3504PrincipalResidence;
    return {
      street: joinStreet(residence?.street, residence?.apt),
      city: residence?.city,
      state: residence?.state,
      zip: residence?.zip,
    };
  }
  return {
    street: joinStreet(info.homeAddressLine1, info.homeAddressApt),
    city: info.homeAddressCity,
    state: info.homeAddressState,
    zip: info.homeAddressZip,
  };
}

const MAILING_ADDRESS_BINDINGS: Bindings = {
  "0.header.mailing_address": ofCopy((_, info) =>
    joinStreet(info.homeAddressLine1, info.homeAddressApt),
  ),
  "0.header.mailing_city": ofCopy((_, info) => info.homeAddressCity),
  "0.header.mailing_state": ofCopy((_, info) => info.homeAddressState),
  "0.header.mailing_zip": ofCopy((_, info) => info.homeAddressZip),
};

const PHYSICAL_ADDRESS_BINDINGS: Bindings = {
  "0.header.physical_address": ofCopy((_, info) => {
    const street = physicalAddress(info).street;
    if (street === undefined) return undefined;
    return PO_BOX_PATTERN.test(street) ? unsupported(NO_PO_BOX) : street;
  }),
  "0.header.physical_city": ofCopy((_, info) => physicalAddress(info).city),
  "0.header.physical_state": ofCopy((_, info) => physicalAddress(info).state),
  "0.header.physical_zip": ofCopy((_, info) => physicalAddress(info).zip),
};

/* A row of a line: the row's entry, blank past the stated rows, a gap when they do not fit. */
function rowOf<T>(
  list: (copy: Form3504Copy) => readonly T[],
  index: number,
  rows: number,
  line: string,
  pick: (entry: T) => Value,
): (form: unknown, info: Info) => Value {
  return ofCopy((copy) => {
    const entries = list(copy);
    if (entries.length > rows) return unsupported(tooMany(line, rows));
    const entry = entries[index];
    return entry === undefined ? undefined : pick(entry);
  });
}

/* Line 2: "the name(s) of the reservation(s) ... and dates of residency" (::part-i-tribal-information::b01). */
const line2Row = (row: 1 | 2): Bindings => ({
  [`0.line.2_row${row}_reservation_resided`]: rowOf(
    (copy) => copy.residences,
    row - 1,
    LINE_2_ROWS,
    "2",
    (entry) => entry.reservation,
  ),
  [`0.line.2_row${row}_residency_dates`]: rowOf(
    (copy) => copy.residences,
    row - 1,
    LINE_2_ROWS,
    "2",
    (entry) => dateRange(entry.from, entry.to),
  ),
});

/* Line 4, columns (a) to (d) (::part-iii-income-exemption-information::b01). */
const line4Row = (row: 1 | 2 | 3): Bindings => {
  const cell = (pick: (entry: Form3504Copy["rows"][number]) => Value) =>
    rowOf((copy) => copy.rows, row - 1, LINE_4_ROWS, "4", pick);
  return {
    [`0.line.4_row${row}_exempt_income_source_col_a`]: cell((entry) => entry.source),
    [`0.line.4_row${row}_work_address_col_b`]: cell((entry) => entry.workAddress),
    [`0.line.4_row${row}_income_type_col_c`]: cell((entry) => entry.incomeType),
    [`0.line.4_row${row}_exempt_amount_col_d`]: cell((entry) => columnD(entry.amount)),
  };
};

/* Line 5: each residential property owned outside California Indian country (::part-iv-residential-property-information::b01). */
const line5Property = (property: 1 | 2): Bindings => {
  const cell = (pick: (entry: Form3504Copy["properties"][number]) => Value) =>
    rowOf((copy) => copy.properties, property - 1, LINE_5_PROPERTIES, "5", pick);
  return {
    [`0.line.5_property${property}_physical_address`]: cell((entry) => entry.address),
    [`0.line.5_property${property}_property_usage`]: cell((entry) => entry.usage),
    [`0.line.5_property${property}_who_resided`]: cell((entry) => entry.whoResided),
    [`0.line.5_property${property}_dates_resided`]: cell((entry) =>
      entry.from && entry.to ? dateRange(entry.from, entry.to) : undefined,
    ),
  };
};

const FORM_3504_BINDINGS: Bindings = {
  // Header (ca-3504-inst-2025::sec::specific-line-instructions::b01): the member's name, SSN and address.
  "0.header.first_name": ofCopy(firstName),
  "0.header.middle_initial": ofCopy((copy, info) =>
    isTaxpayer(copy) ? info.taxpayerMiddleInitial : info.spouseMiddleInitial,
  ),
  "0.header.last_name": ofCopy(lastName),
  "0.header.ssn": ofCopy((copy, info) => (isTaxpayer(copy) ? info.taxpayerSSN : info.spouseSSN)),
  ...MAILING_ADDRESS_BINDINGS,
  ...PHYSICAL_ADDRESS_BINDINGS,
  // Line 1: the tribe and the enrollment number "provided by your tribal government".
  "0.line.1_enrolled_tribe_name": ofCopy((copy) => copy.tribeName),
  "0.line.1_tribal_enrollment_number": ofCopy((copy) => copy.enrollmentNumber),
  ...line2Row(1),
  ...line2Row(2),
  // Line 3, Part II: the designee's name and title as the member states them; the date by hand.
  "0.line.3_verifier_print_name": ofCopy((copy) => copy.designee?.name),
  "0.line.3_verifier_title": ofCopy((copy) => copy.designee?.title),
  "0.line.3_verifier_signature_date": ofCopy(() => unsupported(DESIGNEE_DATES_BY_HAND)),
  ...line4Row(1),
  ...line4Row(2),
  ...line4Row(3),
  ...line5Property(1),
  ...line5Property(2),
  // The declaration: the member's printed name; the date by hand.
  "0.signing.print_name": ofCopy(fullName),
  "0.signing.signature_date": ofCopy(() => unsupported(MEMBER_DATES_BY_HAND)),
};

export function register(): void {
  defineForm<Form3504, Form3504FilingInfo>("form-3504", {
    bindings: withRdpPartnerGaps("form-3504", FORM_3504_BINDINGS),
  });
}
