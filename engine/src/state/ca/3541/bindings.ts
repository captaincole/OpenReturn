/*
 * FTB 3541, California Motion Picture and Television Production Credit, for
 * an individual on Form 540: one form per certificate. Part I and Part II
 * come from the certificate's facts and the credit taken (creditUsed.ts);
 * Part III is for corporations ("If you are not a corporation, skip Part
 * III", ca-3541-inst-2025::sec::part-iii-credit-assigned-to-affiliated-corporations-pursuant-to-the-film-credit-assignment-provisions::b01)
 * and stays blank; Part IV is the program 4.0 election (partIV.ts).
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form3870FilingInfo } from "../3870/filingInfo.js";
import {
  gapsOnRdpFiling,
  RDP_PARTNER_CALIFORNIA_AMOUNTS,
  withRdpPartnerGaps,
} from "../schedule-rdp/rdpFiling.js";
import {
  carryoverPastPeriod,
  certificateFigures,
  certificateProgram,
  CREDIT_SOLD,
  statedPartI,
  type CertificateFigures,
} from "./certificate.js";
import {
  allCertificateFigures,
  certificateCreditClaimed,
  filmCreditsUsed,
  scheduleColumn,
} from "./creditUsed.js";
import type { FilmCertificate, Form3541FilingInfo } from "./filingInfo.js";
import {
  BUSINESS_CREDIT_LIMIT,
  FILM_PROGRAMS,
  line13,
  LINE_12B_INDIVIDUAL,
  type PartILines,
} from "./lines.js";
import { partIVOf, type PartIVResult } from "./partIV.js";
import type { Form3541 } from "./types.js";

type Info = Form3541FilingInfo;
type Form = FormAccessor<Form3541>;
type Bindings = Partial<{ [K in keyof Form3541]: BindingFn<Form3541, Info, K> }>;

const copyIndex = (info: Info) => info.form3541CopyIndex ?? 0;
const rowOf = (info: Info): FilmCertificate | undefined =>
  (info.filmCertificates ?? [])[copyIndex(info)];
const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * "Owner of credit. Complete the owner of credit section with the information
 * provided on the credit certificate issued by the CFC. If the name shown on
 * the California return is the same as the owner of the credit, enter 'Same.'"
 * (ca-3541-inst-2025::sec::specific-line-instructions::b01).
 */
const SAME_OWNER = "Same";

const header: Bindings = {
  // An individual files with an SSN or ITIN (the header's first box).
  "0.header.taxpayer_id_type": (_, info) => (rowOf(info) ? "ssn_or_itin" : undefined),
  "0.header.taxpayer_id_number": (_, info) => (rowOf(info) ? info.taxpayerSSN : undefined),
  "0.header.name_on_return": (_, info) => (rowOf(info) ? namesOnCaliforniaReturn(info) : undefined),
  // An individual has no Secretary of State file number: blank.
  "0.header.sos_file_number": () => undefined,
  "0.header.credit_owner_name": (_, info) => {
    const row = rowOf(info);
    return row === undefined ? undefined : (row.owner?.name ?? SAME_OWNER);
  },
  "0.header.credit_owner_id_type": (_, info) => rowOf(info)?.owner?.idType,
  "0.header.credit_owner_id_number": (_, info) => rowOf(info)?.owner?.idNumber,
  "0.header.credit_owner_sos_file_number": (_, info) => rowOf(info)?.owner?.sosFileNumber,
};

/* "Check only one box": the box of the certificate's program (the form). */
const programBoxes: Bindings = Object.fromEntries(
  FILM_PROGRAMS.map((program) => [
    program.box,
    (_: Form, info: Info) => {
      const row = rowOf(info);
      const found = row === undefined ? undefined : certificateProgram(row);
      if (found === undefined || isGap(found)) return found;
      return found.box === program.box;
    },
  ]),
);

const partIV = (form: Form, info: Info): PartIVResult | Unsupported | null | undefined =>
  rowOf(info) === undefined ? null : partIVOf((id) => form[id], info, copyIndex(info));

/*
 * "Check the last two boxes" when the program 4.0 credit is claimed and the
 * election is made (the form): checked when Part IV line 22 is above 0, the
 * credit that qualifies.
 */
const electionBox: Bindings = {
  "0.header.refundable_program_4_0_election": (form, info) => {
    if (rowOf(info) === undefined) return undefined;
    const lines = partIV(form, info);
    if (lines === undefined || isGap(lines)) return lines;
    return lines !== null && lines.line22 > 0;
  },
};

const stated = (pick: (lines: PartILines) => number | undefined) => (_: Form, info: Info) => {
  const row = rowOf(info);
  const lines = row === undefined ? undefined : statedPartI(row);
  return lines === undefined ? undefined : pick(lines);
};

const figured =
  (pick: (figures: CertificateFigures) => number | undefined) => (_: Form, info: Info) => {
    const row = rowOf(info);
    const figures = row === undefined ? undefined : certificateFigures(row);
    return figures === undefined || isGap(figures) ? figures : pick(figures);
  };

const partI: Bindings = {
  "0.line.a_year_certificate_issued": (_, info) => {
    const year = rowOf(info)?.yearIssued;
    return year === undefined ? undefined : String(year);
  },
  "0.line.b_credit_certificate_number": (_, info) => {
    const number = rowOf(info)?.certificateNumber;
    return number === undefined ? undefined : String(number);
  },
  "0.line.c_copyright_registration_number": (_, info) => rowOf(info)?.copyrightRegistrationNumber,
  "0.line.1_current_year_generated_credit": stated((lines) => lines.line1),
  "0.line.2_credit_from_passthrough_entities": stated((lines) => lines.line2),
  "0.line.3_credit_purchased_from_entities": stated((lines) => lines.line3),
  // Lines 4a to 4c: an eligible assignee "must be an affiliated corporation" (ca-3541-inst-2025::sec::b-assignment-of-credits::b03).
  "0.line.4a_credit_from_affiliated_corporations": () => undefined,
  "0.line.4b_assignor_name": () => undefined,
  "0.line.4c_assignor_id_number": () => undefined,
  "0.line.5a_credit_carryover_prior_year": (form, info) => {
    const row = rowOf(info);
    const program = row === undefined ? undefined : certificateProgram(row);
    const expired =
      row === undefined || program === undefined || isGap(program)
        ? undefined
        : carryoverPastPeriod(row, program);
    return expired ?? stated((lines) => lines.line5a)(form, info);
  },
  // Line 5b: "only if you are an entity with affiliates" (ca-3541-inst-2025::sec::part-i-available-credit::b03).
  "0.line.5b_assignable_credit_carryover": () => undefined,
  "0.line.6_credit_sold_to_entities": (_, info) =>
    (rowOf(info)?.soldToOthers ?? 0) > 0 ? CREDIT_SOLD : undefined,
  // Line 7 takes Part III line 19, which an individual skips.
  "0.line.7_credit_assigned_to_affiliates": () => undefined,
  // Line 8: the credit an entity passes "to shareholders, partners, or members" (::b04).
  "0.line.8_credit_passed_through_k1": () => undefined,
  "0.line.9_credit_applied_sales_use_tax": stated((lines) => lines.line9),
  "0.line.10_total_credit_sold_assigned_applied": figured((figures) => figures.partI.line10),
  "0.line.11_total_available_credit": figured((figures) => figures.partI.line11),
};

const line12a = (form: Form, info: Info) =>
  rowOf(info) === undefined
    ? undefined
    : certificateCreditClaimed((id) => form[id], info, copyIndex(info));

/* Part II line 12d: Part IV line 22 when the credit qualifies; blank with no election. */
function line12d(form: Form, info: Info): number | Unsupported | undefined {
  const lines = partIV(form, info);
  if (lines === undefined || isGap(lines)) return lines;
  return lines !== null && lines.line22 > 0 ? lines.line22 : undefined;
}

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";
const files = (info: Info, formId: string) => info.mustFile?.[formId]?.value === true;

const ELECTED_UNDER_LIMIT = unsupported(
  "A film credit is stated as elected refundable on FTB 3870, but Form 540 line 35 is $5,000,000 or less, so the business credit limitation disallows nothing.",
);
const ELECTED_NEEDS_STATED = unsupported(
  "FTB 3870 files on the return and the $5,000,000 business credit limitation disallows part of this film credit, so line 12c needs a stated ca_refundable_credit_election fact for this credit code.",
);
const ELECTED_MULTIPLE_CERTIFICATES = unsupported(
  "More than one FTB 3541 certificate shares this credit code with an FTB 3870 election; ca_refundable_credit_election names only the credit code, so the engine cannot split line 12c between certificates.",
);
const ELECTED_BOTH_PART_IV_AND_3870 = unsupported(
  "A Program 4.0 credit cannot elect both Part IV refundability and FTB 3870 refundability on the same certificate.",
);
const ELECTED_EXCEEDS_DISALLOWED = unsupported(
  "The FTB 3870 elected amount for this film credit exceeds the credit disallowed by the $5,000,000 limitation (ca-3541-inst-2025::sec::part-ii-carryover-computation::b02).",
);

/*
 * Part II line 12c: credit disallowed by the $5,000,000 business credit
 * limitation and elected refundable on FTB 3870
 * (ca-3541-inst-2025::sec::part-ii-carryover-computation::b02). Returns null
 * when blank, undefined while waiting, a gap on an invalid/ambiguous election
 * or a line 12a gap, or the elected amount.
 */
function electedRefundable3870(form: Form, info: Info): number | null | Unsupported | undefined {
  const row = rowOf(info);
  if (row === undefined) return null;
  const claimed = line12a(form, info);
  if (isGap(claimed)) return claimed;
  if (!files(info, "form-3870")) return null;
  const figures = certificateFigures(row);
  if (figures === undefined || isGap(figures)) return figures;
  if (claimed === undefined) return undefined;
  const stated = (info as Partial<Form3870FilingInfo>).statedElectedCredits ?? [];
  if (stated.some((credit) => credit.creditCode === undefined || credit.amount === undefined)) {
    return undefined;
  }
  const matching = stated.filter(
    (credit) => !credit.assigned && credit.creditCode === figures.program.code,
  );
  const electedAmount = roundDollars(sum(...matching.map((credit) => credit.amount as number)));
  const tax = numberOrBlank(form[FORM_540_LINE_35]);
  if (tax === undefined) return undefined;
  if (tax <= BUSINESS_CREDIT_LIMIT) return electedAmount > 0 ? ELECTED_UNDER_LIMIT : null;

  let disallowedByLimit = 0;
  if (files(info, "schedule-p")) {
    const used = filmCreditsUsed((id) => form[id], info);
    if (used === undefined || !Array.isArray(used)) return used;
    const codeRow = used.find((credit) => credit.program.code === figures.program.code);
    if (codeRow !== undefined) {
      const colC = numberOrBlank(form[scheduleColumn(codeRow, "tax_balance_col_c")]);
      if (colC === undefined) return undefined;
      const balanceBefore = codeRow.used + colC;
      disallowedByLimit = atLeast(0, Math.min(codeRow.available, balanceBefore) - codeRow.used);
    }
  }

  if (matching.length === 0) return disallowedByLimit > 0 ? ELECTED_NEEDS_STATED : null;
  if (electedAmount === 0) return null;
  const allFigures = allCertificateFigures(info);
  if (allFigures === undefined || !Array.isArray(allFigures)) return allFigures;
  const sameCodeCount = allFigures.filter(
    (each) => each.program.code === figures.program.code,
  ).length;
  if (sameCodeCount > 1) return ELECTED_MULTIPLE_CERTIFICATES;
  const iv = partIV(form, info);
  if (iv === undefined || isGap(iv)) return iv;
  if (iv !== null && iv.line22 > 0) return ELECTED_BOTH_PART_IV_AND_3870;
  if (electedAmount > disallowedByLimit || electedAmount > figures.partI.line11 - claimed) {
    return ELECTED_EXCEEDS_DISALLOWED;
  }
  return electedAmount;
}

const partII: Bindings = {
  "1.line.12a_credit_claimed": line12a,
  "1.line.12b_total_credit_assigned": figured(() => LINE_12B_INDIVIDUAL),
  "1.line.12c_credit_elected_refundable_future": (form, info) => {
    const elected = electedRefundable3870(form, info);
    return elected === null ? undefined : elected;
  },
  "1.line.12d_program_4_credit_elected_refundable": line12d,
  "1.line.13_credit_carryover_future_years": (form, info) => {
    const figures = figured((each) => each.partI.line11)(form, info);
    const claimed = line12a(form, info);
    const elected = electedRefundable3870(form, info);
    const refundable = line12d(form, info);
    for (const value of [figures, claimed, elected, refundable]) if (isGap(value)) return value;
    if (typeof figures !== "number" || typeof claimed !== "number") return undefined;
    if (elected === undefined || partIV(form, info) === undefined) return undefined;
    return line13(
      figures,
      claimed,
      (elected ?? undefined) as number | undefined,
      refundable as number | undefined,
    );
  },
};

const PART_III_FIELDS = [
  "1.line.14_total_credit_available_assignment",
  "1.line.15_tax",
  "1.line.16_credit_available_affiliated_corporations",
  "1.line.17_credit_available_col_d",
  ...[1, 2, 3, 4, 5].flatMap((row) =>
    ["a", "b", "c", "d"].map((column) => `1.line.18_row${row}_col_${column}`),
  ),
  "1.line.19_total_credit_assigned_col_c",
];
const partIII: Bindings = Object.fromEntries(PART_III_FIELDS.map((id) => [id, () => undefined]));

const fromPartIV =
  (pick: (lines: PartIVResult) => number | undefined) => (form: Form, info: Info) => {
    const lines = partIV(form, info);
    if (lines === undefined || isGap(lines)) return lines;
    return lines === null ? undefined : pick(lines);
  };

const partIVBindings: Bindings = {
  "1.line.20_program_4_credit_amount": fromPartIV((lines) => lines.line20),
  "1.line.21_ca_income_tax_liability": fromPartIV((lines) => lines.line21),
  "1.line.22_available_credit_elected_refundable": fromPartIV((lines) => lines.line22),
  "1.line.23_total_refundable_amount": fromPartIV((lines) => lines.line23),
  "1.line.24_annual_refundable_amount": fromPartIV((lines) => lines.line24),
  "1.line.25_refundable_credits_claimed": fromPartIV((lines) => lines.line25),
  "1.line.26_refundable_credit_carryover": fromPartIV((lines) => lines.line26),
};

export function register(): void {
  defineForm<Form3541, Form3541FilingInfo>("form-3541", {
    bindings: withRdpPartnerGaps("form-3541", {
      ...header,
      ...gapsOnRdpFiling(programBoxes, RDP_PARTNER_CALIFORNIA_AMOUNTS),
      ...gapsOnRdpFiling(electionBox, RDP_PARTNER_CALIFORNIA_AMOUNTS),
      ...partI,
      ...partII,
      ...partIII,
      ...partIVBindings,
    }),
  });
}
