/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm } from "../../defineForm.js";
import { isUnsupported } from "../../lineAmount.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import type { ExcessPartLines } from "./excessParts.js";
import type {
  Form5329Accounts,
  Form5329Filer,
  Form5329FilingInfo,
  PartRead,
} from "./filingInfo.js";
import {
  line1,
  line2,
  line2ExceptionNumber,
  line3,
  line4,
  type EarlyDistributionRow,
} from "./lines.js";
import type { PartIXLines } from "./partIX.js";
import { rothLinesOf, type ReturnFields } from "./taxTotals.js";
import type { Form5329 } from "./types.js";

type Binding = (form: ReturnFields, info: Form5329FilingInfo) => number | Unsupported | undefined;

/* The person this copy is for. */
function filerOf(info: Form5329FilingInfo): Form5329Filer | undefined {
  return info.form5329Filers?.[info.form5329CopyIndex ?? 0];
}

/* A Part I line from the person's rows: unsupported for a case the engine does not figure, blank while an answer waits. */
function partILine<T>(line: (rows: readonly EarlyDistributionRow[]) => T) {
  return (_: unknown, info: Form5329FilingInfo): T | Unsupported | undefined => {
    const person = filerOf(info)?.partI;
    if (!person) return undefined;
    if (person.gap !== undefined) return unsupported(person.gap);
    return person.pending ? undefined : line(person.rows);
  };
}

/* A line of Parts II–IX: blank when the part is blank or waits, its gap, or the line's value. */
function partLine<T>(
  part: (accounts: Form5329Accounts) => PartRead<T>,
  value: (
    lines: T,
    form: ReturnFields,
    info: Form5329FilingInfo,
  ) => number | Unsupported | undefined,
): Binding {
  return (form, info) => {
    const filer = filerOf(info);
    if (!filer) return undefined;
    const read = part(filer.accounts);
    if (read.kind === "gap") return unsupported(read.reason);
    return read.kind === "lines" ? value(read.lines, form, info) : undefined;
  };
}

/* The nine lines of an excess-contribution part, in form order (Part IV has no line 12). */
type ExcessKey = keyof ExcessPartLines;
function excessLines<K extends keyof Form5329>(
  part: (accounts: Form5329Accounts) => PartRead<ExcessPartLines>,
  fieldIds: Array<[K, ExcessKey]>,
): Partial<Record<K, Binding>> {
  return Object.fromEntries(
    fieldIds.map(([fieldId, key]) => [fieldId, partLine(part, (lines) => lines[key])]),
  ) as Partial<Record<K, Binding>>;
}

/* Part IV's lines: the bindings finish the part with the modified AGI (taxTotals.ts). */
const rothLine = (key: ExcessKey): Binding =>
  partLine(
    (accounts) => accounts.partIV,
    (inputs, form, info) => {
      const lines = rothLinesOf(inputs, form, info);
      return lines === undefined || isUnsupported(lines) ? lines : lines[key];
    },
  );

const partIXLine = (key: keyof PartIXLines): Binding =>
  partLine(
    (accounts) => accounts.partIX,
    (lines) => lines[key],
  );

/*
 * Part II: "Complete this part if you included an amount in income, on
 * Schedule 1 (Form 1040), line 8z, from a Coverdell education savings account
 * (ESA) or a qualified tuition program (QTP), or on Schedule 1 (Form 1040),
 * line 8q, from an ABLE account" (irs-5329-face-2025::sec::face-part-ii::b01).
 * Blank with no such amount; a stated taxable distribution is a gap
 * (accounts.ts): the engine reads no Form 1099-Q or 1099-QA.
 */
const partIILine: Binding = partLine(
  (accounts) => accounts.partII,
  () => undefined,
);

/*
 * The address block: "Fill in Your Address Only if You Are Filing This Form by
 * Itself and Not With Your Tax Return" (irs-5329-face-2025::sec::face-header::b01,
 * irs-5329-inst-2025::sec::when-and-where-to-file::b01). The paid preparer
 * block sits under "Sign Here Only if You Are Filing This Form by Itself"
 * (irs-5329-face-2025::sec::face-part-ix::b01). The engine files Form 5329
 * with Form 1040, so both stay blank by the form's own rule.
 */
const filedAloneOnly = (): undefined => undefined;

const traditional = (accounts: Form5329Accounts) => accounts.partIII;
const coverdell = (accounts: Form5329Accounts) => accounts.partV;
const archer = (accounts: Form5329Accounts) => accounts.partVI;
const hsa = (accounts: Form5329Accounts) => accounts.partVII;

export function register(): void {
  defineForm<Form5329, Form5329FilingInfo>("form-5329", {
    bindings: {
      // A joint return names only the spouse this copy reports (::specific-instructions::b01).
      "0.header.taxpayer_name": (_, info) => {
        const owner = filerOf(info)?.owner;
        const first = owner === "spouse" ? info.spouseFirstName : info.taxpayerFirstName;
        const last = owner === "spouse" ? info.spouseLastName : info.taxpayerLastName;
        return owner && first && last ? `${first} ${last}` : undefined;
      },
      "0.header.ssn": (_, info) => {
        const owner = filerOf(info)?.owner;
        if (!owner) return undefined;
        return owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
      },
      // The engine prepares an original return, never an amended one.
      "0.header.amended_return": () => false,
      "0.header.home_address": filedAloneOnly,
      "0.header.apt_no": filedAloneOnly,
      "0.header.city_state_zip": filedAloneOnly,
      "0.header.foreign_country_name": filedAloneOnly,
      "0.header.foreign_province_state_county": filedAloneOnly,
      "0.header.foreign_postal_code": filedAloneOnly,

      /*
       * MANUAL EDIT: irs-5329-inst-2025::sec::line-1::b01: "the amount of early
       * distributions includible in income"; partI.ts says which 1099-Rs count.
       */
      "0.line.1_early_distributions_in_income": partILine(line1),
      // irs-5329-inst-2025::sec::line-2::b01: the amount excluded and its number (01–23, or 99).
      "0.line.2_exception_number": partILine(line2ExceptionNumber),
      "0.line.2_early_distributions_not_subject": partILine(line2),
      "0.line.3_amount_subject_to_tax": partILine(line3),
      // irs-5329-inst-2025::sec::line-4::b01: 10%, and 25% for a code S row.
      "0.line.4_additional_tax_early_distributions": partILine(line4),

      "0.line.5_education_able_distributions": partIILine,
      "0.line.6_education_able_not_subject": partIILine,
      "0.line.7_education_able_amount_subject": partIILine,
      "0.line.8_additional_tax_education_able": partIILine,

      // MANUAL EDIT: Part III, lines 9–17 (iraParts.ts, excessParts.ts).
      ...excessLines(traditional, [
        ["0.line.9_traditional_ira_prior_excess", "prior"],
        ["0.line.10_traditional_ira_contribution_shortfall", "shortfall"],
        ["0.line.11_traditional_ira_distributions_in_income", "distributions"],
        ["0.line.12_traditional_ira_prior_excess_distributions", "priorReturned"],
        ["0.line.13_traditional_ira_add_lines_10_12", "absorbed"],
        ["0.line.14_traditional_ira_prior_year_excess", "priorRemaining"],
        ["0.line.15_traditional_ira_excess_2025", "excess2025"],
        ["0.line.16_traditional_ira_total_excess", "total"],
        ["0.line.17_additional_tax_traditional_ira", "tax"],
      ]),

      // MANUAL EDIT: Part IV, lines 18–25, with the Roth IRA limit of Pub. 590-A (iraLimits.ts).
      "0.line.18_roth_ira_prior_excess": rothLine("prior"),
      "0.line.19_roth_ira_contribution_shortfall": rothLine("shortfall"),
      "0.line.20_roth_ira_distributions": rothLine("distributions"),
      "0.line.21_roth_ira_add_lines_19_20": rothLine("absorbed"),
      "0.line.22_roth_ira_prior_year_excess": rothLine("priorRemaining"),
      "0.line.23_roth_ira_excess_2025": rothLine("excess2025"),
      "0.line.24_roth_ira_total_excess": rothLine("total"),
      "0.line.25_additional_tax_roth_ira": rothLine("tax"),

      // MANUAL EDIT: Part V, lines 26–33 (accounts.ts).
      ...excessLines(coverdell, [
        ["1.line.26_coverdell_prior_excess_contributions", "prior"],
        ["1.line.27_coverdell_contributions_under_maximum", "shortfall"],
        ["1.line.28_coverdell_distributions", "distributions"],
        ["1.line.29_coverdell_add_lines_27_28", "absorbed"],
        ["1.line.30_coverdell_prior_year_excess", "priorRemaining"],
        ["1.line.31_coverdell_excess_contributions_2025", "excess2025"],
        ["1.line.32_coverdell_total_excess_contributions", "total"],
        ["1.line.33_coverdell_additional_tax", "tax"],
      ]),

      // MANUAL EDIT: Part VI, lines 34–41, from Form 8853 (healthAccounts.ts).
      ...excessLines(archer, [
        ["1.line.34_archer_msa_prior_excess_contributions", "prior"],
        ["1.line.35_archer_msa_contributions_under_maximum", "shortfall"],
        ["1.line.36_archer_msa_distributions", "distributions"],
        ["1.line.37_archer_msa_add_lines_35_36", "absorbed"],
        ["1.line.38_archer_msa_prior_year_excess", "priorRemaining"],
        ["1.line.39_archer_msa_excess_contributions_2025", "excess2025"],
        ["1.line.40_archer_msa_total_excess_contributions", "total"],
        ["1.line.41_archer_msa_additional_tax", "tax"],
      ]),

      // MANUAL EDIT: Part VII, lines 42–49, from Form 8889 (healthAccounts.ts).
      ...excessLines(hsa, [
        ["1.line.42_hsa_prior_excess_contributions", "prior"],
        ["1.line.43_hsa_contributions_under_maximum", "shortfall"],
        ["1.line.44_hsa_distributions", "distributions"],
        ["1.line.45_hsa_add_lines_43_44", "absorbed"],
        ["1.line.46_hsa_prior_year_excess", "priorRemaining"],
        ["1.line.47_hsa_excess_contributions_2025", "excess2025"],
        ["1.line.48_hsa_total_excess_contributions", "total"],
        ["1.line.49_hsa_additional_tax", "tax"],
      ]),

      // MANUAL EDIT: Part VIII, lines 50 and 51 (irs-5329-inst-2025::sec::line-50::b01).
      "1.line.50_able_excess_contributions_2025": partLine(
        (accounts) => accounts.partVIII,
        (lines) => lines.excess2025,
      ),
      "1.line.51_able_additional_tax": partLine(
        (accounts) => accounts.partVIII,
        (lines) => lines.tax,
      ),

      // MANUAL EDIT: Part IX, lines 52a–55 (partIX.ts).
      "2.line.52a_minimum_required_distribution_corrected": partIXLine("line52a"),
      "2.line.52b_minimum_required_distribution_other": partIXLine("line52b"),
      "2.line.53a_amount_distributed_corrected": partIXLine("line53a"),
      "2.line.53b_amount_distributed_other": partIXLine("line53b"),
      "2.line.54a_tax_10_percent_corrected": partIXLine("line54a"),
      "2.line.54b_tax_25_percent_other": partIXLine("line54b"),
      "2.line.55_excess_accumulation_additional_tax": partIXLine("line55"),

      "2.signing.preparer_self_employed": filedAloneOnly,
      "2.signing.preparer_name": filedAloneOnly,
      "2.signing.preparer_ptin": filedAloneOnly,
      "2.signing.firm_name": filedAloneOnly,
      "2.signing.firm_ein": filedAloneOnly,
      "2.signing.firm_address": filedAloneOnly,
      "2.signing.firm_phone": filedAloneOnly,
    },

    formatters: {
      // The SSN renders with dashes; this form has no comb widget.
      "0.header.ssn": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
  });
}
