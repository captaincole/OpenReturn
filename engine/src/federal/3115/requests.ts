/*
 * Parts I, II and III: the automatic change, the information for all
 * requests and the non-automatic change. Each answer is the taxpayer's; a
 * question the form asks only after another answer stays blank otherwise.
 */

import type {
  AccountingMethodChangeFactValue,
  AuditProtectionCategory,
} from "../../facts/kinds/accountingMethodChange.js";
import { roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import { changeOf, fromChange, onlyWhen, yesNo, type Bindings } from "./cells.js";
import type { Form3115FilingInfo } from "./filingInfo.js";
import { YEAR_OF_CHANGE } from "./lines.js";
import type { Form3115 } from "./types.js";

/* Line 1a has twelve DCN boxes. */
const DCN_BOXES = 12;
/* Line 19: the year of an individual's tax year ends in December. */
const DECEMBER = 12;

const TOO_MANY_DCNS =
  "Line 1a holds 12 DCNs, and the change names more; a separate Form 3115 or a statement is needed.";

const automatic = (change: AccountingMethodChangeFactValue) => change.automatic;
const nonAutomatic = (change: AccountingMethodChangeFactValue) => !change.automatic;
const underExam = (change: AccountingMethodChangeFactValue) => change.underExamination;
const beforeAppeals = (change: AccountingMethodChangeFactValue) => change.beforeAppealsOrCourt;
const protects = (change: AccountingMethodChangeFactValue) => change.auditProtection !== "no";

/* Line 1a box n (1 to 12): an automatic change's DCNs in the order stated. */
function dcnBox(box: number) {
  return (_: unknown, info: Form3115FilingInfo) => {
    const change = changeOf(info);
    if (!change?.automatic) return undefined;
    const dcns = change.dcns ?? [];
    return dcns.length > DCN_BOXES ? unsupported(TOO_MANY_DCNS) : dcns[box - 1];
  };
}

function lineOneBindings(): Bindings {
  const out: Record<string, unknown> = {};
  for (let box = 1; box <= DCN_BOXES; box++) out[`0.line.1a_dcn_${box}`] = dcnBox(box);
  return out as Bindings;
}

/*
 * Line 7b boxes. "Except for 'Not under exam' and 'Other,' the following
 * only apply to applicants under examination" (line-7b::b01). "Not under
 * exam": the applicant is not under exam and audit protection applies.
 * "Audit protection at end of exam": "If the applicant does not fall into one
 * of the categories listed above for line 7b, this box should generally be
 * checked" (line-7b::b04), for an applicant under exam. "Other" is one of
 * the categories listed above it, so it rules the box out too.
 */
const LISTED_CATEGORIES: ReadonlyArray<AuditProtectionCategory> = [
  "three_month_window",
  "120_day_window",
  "method_not_before_director",
  "negative_adjustment",
  "other",
];

const statesCategory = (
  change: AccountingMethodChangeFactValue,
  category: AuditProtectionCategory,
) => (change.auditProtectionCategories ?? []).includes(category);

const examBox = (category: AuditProtectionCategory) =>
  fromChange((change) => protects(change) && underExam(change) && statesCategory(change, category));

function endOfExamBox(change: AccountingMethodChangeFactValue): boolean {
  if (!protects(change) || !underExam(change)) return false;
  return !LISTED_CATEGORIES.some((category) => statesCategory(change, category));
}

/* "MM/DD/YYYY" from a stated YYYY-MM-DD date. */
function usDate(date: string | undefined): string | undefined {
  if (date === undefined) return undefined;
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}

/* Line 19 column n (1st to 4th preceding year): its month, year and gross receipts. */
function receiptsYear(index: number): Partial<Record<"month" | "year" | "amount", unknown>> {
  const stated = (change: AccountingMethodChangeFactValue) => change.grossReceipts?.[index];
  return {
    month: fromChange((change) => (stated(change) === undefined ? undefined : DECEMBER)),
    year: fromChange((change) =>
      stated(change) === undefined ? undefined : YEAR_OF_CHANGE - 1 - index,
    ),
    amount: fromChange((change) => roundDollars(stated(change))),
  };
}

const ORDINALS = ["1st", "2nd", "3rd", "4th"];

function lineNineteenBindings(): Bindings {
  const out: Record<string, unknown> = {};
  ORDINALS.forEach((ordinal, index) => {
    const line = index < 3 ? "19a" : "19b";
    const cells = receiptsYear(index);
    out[`2.line.${line}_${ordinal}_preceding_year_month`] = cells.month;
    out[`2.line.${line}_${ordinal}_preceding_year_year`] = cells.year;
    out[`2.line.${line}_${ordinal}_preceding_gross_receipts`] = cells.amount;
  });
  return out as Bindings;
}

function partIBindings(): Bindings {
  return {
    ...lineOneBindings(),
    // line-1b::b01: a change with no DCN checks "Other" and identifies the guidance.
    "0.line.1b_other_checkbox": fromChange(
      (change) => change.automatic && change.otherAutomaticChange !== undefined,
    ),
    "0.line.1b_other_description": fromChange((change) =>
      change.automatic ? change.otherAutomaticChange : undefined,
    ),
    ...yesNo(
      "0.line.2_eligibility_rules_restrict_yes",
      "0.line.2_eligibility_rules_restrict_no",
      onlyWhen(automatic, (change) => change.eligibilityRulesRestrict),
    ),
    ...yesNo(
      "0.line.3_information_provided_yes",
      "0.line.3_information_provided_no",
      onlyWhen(automatic, (change) => change.allInformationProvided),
    ),
  };
}

function examinationBindings(): Bindings {
  return {
    ...yesNo("1.line.6a_under_examination_yes", "1.line.6a_under_examination_no", underExam),
    ...yesNo(
      "1.line.6b_issue_under_consideration_yes",
      "1.line.6b_issue_under_consideration_no",
      onlyWhen(underExam, (change) => change.issueUnderConsideration),
    ),
    "1.line.6c_examining_agent_name": fromChange((change) =>
      underExam(change) ? change.examiningAgent?.name : undefined,
    ),
    "1.line.6c_examining_agent_phone": fromChange((change) =>
      underExam(change) ? change.examiningAgent?.phone : undefined,
    ),
    "1.line.6c_tax_years_under_exam": fromChange((change) =>
      underExam(change) ? change.examiningAgent?.taxYears : undefined,
    ),
    ...yesNo(
      "1.line.6d_copy_to_agent_yes",
      "1.line.6d_copy_to_agent_no",
      onlyWhen(underExam, (change) => change.copyToExaminingAgent),
    ),
    // line-7a::b02: "check both 'Yes' and 'No'" when one item has audit protection and another does not.
    "1.line.7a_audit_protection_yes": fromChange((change) => change.auditProtection !== "no"),
    "1.line.7a_audit_protection_no": fromChange((change) => change.auditProtection !== "yes"),
    "1.line.7b_not_under_exam": fromChange((change) => protects(change) && !underExam(change)),
    "1.line.7b_3_month_window": examBox("three_month_window"),
    "1.line.7b_120_day": examBox("120_day_window"),
    "1.line.7b_120_day_exam_ended_date": fromChange((change) =>
      protects(change) && underExam(change) && statesCategory(change, "120_day_window")
        ? usDate(change.examinationEndedOn)
        : undefined,
    ),
    "1.line.7b_method_not_before_director": examBox("method_not_before_director"),
    "1.line.7b_negative_adjustment": examBox("negative_adjustment"),
    // line-7b::b04: CAP applies only to consolidated group members.
    "1.line.7b_cap": fromChange(() => false),
    "1.line.7b_cap_member_joined_date": fromChange<string>(() => undefined),
    "1.line.7b_audit_protection_end_of_exam": fromChange(endOfExamBox),
    "1.line.7b_other": fromChange((change) => protects(change) && statesCategory(change, "other")),
  };
}

function appealsBindings(): Bindings {
  const contact = (change: AccountingMethodChangeFactValue) =>
    beforeAppeals(change) ? change.appealsContact : undefined;
  return {
    ...yesNo("1.line.8a_before_appeals_yes", "1.line.8a_before_appeals_no", beforeAppeals),
    ...yesNo(
      "1.line.8b_issue_before_appeals_yes",
      "1.line.8b_issue_before_appeals_no",
      onlyWhen(beforeAppeals, (change) => change.issueBeforeAppeals),
    ),
    "1.line.8c_appeals_officer": fromChange((change) => contact(change)?.appealsOfficer),
    "1.line.8c_counsel_for_government": fromChange(
      (change) => contact(change)?.counselForGovernment,
    ),
    "1.line.8c_contact_name": fromChange((change) => contact(change)?.name),
    "1.line.8c_contact_phone": fromChange((change) => contact(change)?.phone),
    "1.line.8c_tax_years_before_appeals": fromChange((change) => contact(change)?.taxYears),
    ...yesNo(
      "1.line.8d_copy_to_appeals_yes",
      "1.line.8d_copy_to_appeals_no",
      onlyWhen(beforeAppeals, (change) => change.copyToAppeals),
    ),
  };
}

function partIIBindings(): Bindings {
  return {
    ...yesNo(
      "0.line.4_cease_trade_or_terminate_yes",
      "0.line.4_cease_trade_or_terminate_no",
      (change) => change.ceasesTradeOrBusiness,
    ),
    // line-5::b01: the principal method is for an acquiring corporation (Regulations section 1.381(c)(4)-1); an individual answers No.
    ...yesNo(
      "0.line.5_principal_method_change_yes",
      "0.line.5_principal_method_change_no",
      () => false,
    ),
    ...examinationBindings(),
    ...appealsBindings(),
    // Line 10 asks an entity treated as a partnership or an S corporation (face-part-ii-2::b03): an individual leaves it blank.
    ...yesNo(
      "1.line.10_pass_through_issue_yes",
      "1.line.10_pass_through_issue_no",
      () => undefined,
    ),
    ...yesNo(
      "1.line.11a_prior_change_requested_yes",
      "1.line.11a_prior_change_requested_no",
      (change) => change.priorChangeWithinFiveYears,
    ),
    ...yesNo(
      "1.line.12_pending_request_yes",
      "1.line.12_pending_request_no",
      (change) => change.pendingRequest,
    ),
    // line-13::b01: an overall method change completes Schedule A.
    ...yesNo(
      "1.line.13_overall_method_change_yes",
      "1.line.13_overall_method_change_no",
      (change) => change.overallMethod !== undefined,
    ),
    ...yesNo(
      "2.line.17_books_records_yes",
      "2.line.17_books_records_no",
      (change) => change.proposedMethodInBooks,
    ),
    ...yesNo(
      "2.line.18_national_office_conference_yes",
      "2.line.18_national_office_conference_no",
      (change) => change.requestsConference,
    ),
    ...lineNineteenBindings(),
  };
}

/* Part III, for a non-automatic change (Table A, line-1a::b01). */
function partIIIBindings(): Bindings {
  return {
    ...yesNo(
      "2.line.20_automatic_change_yes",
      "2.line.20_automatic_change_no",
      onlyWhen(nonAutomatic, (change) => change.describedAsAutomatic),
    ),
    // Line 23 asks a member of a consolidated group (line-23::b01): an individual leaves it blank.
    ...yesNo(
      "2.line.23_consolidated_group_same_method_yes",
      "2.line.23_consolidated_group_same_method_no",
      () => undefined,
    ),
    // lines-24a-and-24b::b01: a user fee for each applicant of a non-automatic change; "Filers filing under the automatic change procedures do not pay a user fee."
    "2.line.24a_user_fee": fromChange((change) =>
      change.automatic ? undefined : roundDollars(change.userFee),
    ),
  };
}

export const requestBindings: Bindings = {
  ...partIBindings(),
  ...partIIBindings(),
  ...partIIIBindings(),
};

/* Line 19's month and year boxes print plain numbers, not dollars. */
export const requestFormatters: Partial<Record<keyof Form3115, (value: unknown) => string>> =
  Object.fromEntries(
    ORDINALS.flatMap((ordinal, index) => {
      const line = index < 3 ? "19a" : "19b";
      return [
        [`2.line.${line}_${ordinal}_preceding_year_month`, (value: unknown) => String(value)],
        [`2.line.${line}_${ordinal}_preceding_year_year`, (value: unknown) => String(value)],
      ];
    }),
  );
