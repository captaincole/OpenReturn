/*
 * Form 8854 (2025), Initial and Annual Expatriation Statement. Part I for every
 * filer (here); Part II for a person who expatriated in 2025 (partII.ts:
 * Sections A and B; sectionsCD.ts: Sections C and D); Part III for an earlier
 * expatriate (partIII.ts). The facts are stated answers
 * (facts/kinds/expatriation.ts); the arithmetic is in lines.ts.
 */

import { defineForm } from "../../defineForm.js";
import type { ExpatriationGeneralValue, ReturnPreparerFactValue } from "../../facts/index.js";
import { SSN } from "../../values.js";
import { printedDate } from "../4797/dates.js";
import type { Form8854FilingInfo } from "./filingInfo.js";
import { partIIBindings } from "./partII.js";
import { partIIIBindings } from "./partIII.js";
import { figuresLine, type Bindings, type Value } from "./printed.js";
import { sectionsCDBindings } from "./sectionsCD.js";
import type { Form8854 } from "./types.js";

const isSpouse = (general: ExpatriationGeneralValue) => general.person === "spouse";

/* The expatriate's name: the person the general fact names, not the names of a joint return. */
function nameOf(general: ExpatriationGeneralValue, info: Form8854FilingInfo) {
  const [first, last] = isSpouse(general)
    ? [info.spouseFirstName, info.spouseLastName]
    : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

/* Two printed lines: the first, then the rest joined. */
const lineOfAddress = (lines: readonly string[] | undefined, index: 0 | 1) => {
  if (lines === undefined || lines.length <= index) return undefined;
  return index === 0 ? lines[0] : lines.slice(1).join(", ");
};

const statusBox = (status: ExpatriationGeneralValue["status"]) =>
  figuresLine(({ general }) => (general.status === status ? true : undefined));
const statusDate = (status: ExpatriationGeneralValue["status"]) =>
  figuresLine(({ general }) =>
    general.status === status ? printedDate(general.expatriationDate) : undefined,
  );

/* Line 7: "If you are a former U.S. citizen, check the appropriate box" (irs-8854-inst-2025::sec::line-7::b01). */
const citizenBy = (how: "birth" | "naturalization") =>
  figuresLine(({ general }) =>
    general.status === "citizen" && general.becameCitizenBy === how ? true : undefined,
  );

const optionalDate = (date: string | undefined) =>
  date === undefined ? undefined : printedDate(date);

/* A calendar year return: the fiscal-year boxes stay blank. */
const CALENDAR_YEAR = (): undefined => undefined;

const isDigit = (character: string) => character >= "0" && character <= "9";
const digits = (value: string | undefined) => value?.split("").filter(isDigit).join("");
const EIN_PREFIX_DIGITS = 2;
const formatFirmEin = (raw: string | undefined): string | undefined => {
  const ein = digits(raw);
  return ein ? `${ein.slice(0, EIN_PREFIX_DIGITS)}-${ein.slice(EIN_PREFIX_DIGITS)}` : undefined;
};

/*
 * Paid preparers (irs-8854-inst-2025::sec::line-3-4::b01, b02): populated from
 * return_preparer.paid_preparer; stays blank on a self-prepared return.
 */
const preparerLine = <T extends Value>(pick: (preparer: ReturnPreparerFactValue) => T) =>
  figuresLine((_, info) =>
    info.form8854PaidPreparer ? pick(info.form8854PaidPreparer) : undefined,
  );

const partIBindings: Bindings = {
  "0.header.tax_year_beginning": CALENDAR_YEAR,
  "0.header.tax_year_ending": CALENDAR_YEAR,
  "0.header.tax_year_ending_year": CALENDAR_YEAR,
  "0.header.name": figuresLine(({ general }, info) => nameOf(general, info)),
  // "Generally, this number is your U.S. social security number (SSN)" (specific-instructions::b01).
  "0.header.identifying_number": figuresLine(({ general }, info) =>
    isSpouse(general) ? info.spouseSSN : info.taxpayerSSN,
  ),
  // Lines 1–3 (line-1::b01, line-2::b01, line-3::b01): as stated; lines 2 and 3 only when they differ.
  "0.part1.1_mailing_address_line_1": figuresLine(({ general }) =>
    lineOfAddress(general.mailingAddress, 0),
  ),
  "0.part1.1_mailing_address_line_2": figuresLine(({ general }) =>
    lineOfAddress(general.mailingAddress, 1),
  ),
  "0.part1.2_foreign_residence_address_line_1": figuresLine(({ general }) =>
    lineOfAddress(general.foreignResidenceAddress, 0),
  ),
  "0.part1.2_foreign_residence_address_line_2": figuresLine(({ general }) =>
    lineOfAddress(general.foreignResidenceAddress, 1),
  ),
  "0.part1.3_country_tax_residence": figuresLine(({ general }) => general.taxResidenceCountry),
  // Line 4 (line-4::b01): expatriated in 2025, or before 2025.
  "0.part1.4_initial_statement": figuresLine((figures) =>
    figures.statement === "initial" ? true : undefined,
  ),
  "0.part1.4_annual_statement": figuresLine((figures) =>
    figures.statement === "annual" ? true : undefined,
  ),
  // Line 5 (line-5::b01): the box of the status, with the expatriation date beside it.
  "0.part1.5_citizen": statusBox("citizen"),
  "0.part1.5_citizen_expatriation_date": statusDate("citizen"),
  "0.part1.5_long_term_resident": statusBox("long_term_resident"),
  "0.part1.5_long_term_resident_expatriation_date": statusDate("long_term_resident"),
  "0.part1.5_long_term_resident_dual": statusBox("long_term_resident_treaty"),
  "0.part1.5_treaty_resident_start_date": statusDate("long_term_resident_treaty"),
  // Line 6 (line-6::b01): every country, the United States included, and the date of each.
  "0.part1.6a_citizenship_countries": figuresLine(({ general }) =>
    general.citizenships.map((citizenship) => citizenship.country).join(", "),
  ),
  "0.part1.6b_citizenship_dates": figuresLine(({ general }) =>
    general.citizenships.map((citizenship) => printedDate(citizenship.date)).join(", "),
  ),
  "0.part1.7_citizen_by_birth": citizenBy("birth"),
  "0.part1.7_citizen_by_naturalization": citizenBy("naturalization"),
  // Lines 8a–8c (line-8a::b01, line-8b::b01, line-8c::b01): each date that applies.
  "0.part1.8a_lpr_date": figuresLine(({ general }) =>
    optionalDate(general.lawfulPermanentResidentDate),
  ),
  "0.part1.8b_lpr_revoked_date": figuresLine(({ general }) =>
    optionalDate(general.permanentResidenceEndedByOrderDate),
  ),
  "0.part1.8c_green_card_relinquished_date": figuresLine(({ general }) =>
    optionalDate(general.greenCardRelinquishedDate),
  ),
};

const signingBindings: Bindings = {
  "4.signing.preparer_self_employed": preparerLine((preparer) =>
    preparer.selfEmployed === true ? true : undefined,
  ),
  "4.signing.preparer_name": preparerLine((preparer) => preparer.name),
  "4.signing.preparer_ptin": preparerLine((preparer) => preparer.ptin),
  "4.signing.firm_name": preparerLine((preparer) => preparer.firmName ?? preparer.name),
  "4.signing.firm_ein": preparerLine((preparer) => formatFirmEin(preparer.firmEin)),
  "4.signing.firm_address": preparerLine((preparer) => preparer.firmAddress),
  "4.signing.firm_phone": preparerLine((preparer) => digits(preparer.phone)),
};

export function register(): void {
  defineForm<Form8854, Form8854FilingInfo>("form-8854", {
    bindings: {
      ...partIBindings,
      ...partIIBindings,
      ...sectionsCDBindings,
      ...partIIIBindings,
      ...signingBindings,
    },
    // The identifying number widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
