/*
 * The documents a Form 926 needs with the return. Line 14c: "To apply this
 * 20-year inclusion period, a taxpayer must attach a statement titled
 * 'Application of the 20-year Inclusion Period to Section 367(d) Transfer' to
 * a timely filed original federal income tax return (including extensions)
 * for the year of the transfer" (irs-926-inst-2025::sec::line-14c::b01;
 * 26 CFR 1.367(d)-1(c)(3)(ii)). The taxpayer writes it. The form itself still
 * describes the property and the estimate in Supplemental Part III
 * (line-14c-2::b01, line-14d::b01), so the statement changes no line.
 *
 * One statement for each Form 926 whose line 14c is "Yes": each transferee
 * corporation files its own Form 926, and the choice is made for the
 * property transferred to it.
 */

import { makeForeignCorporationTransferFactKey } from "../../facts/index.js";
import type { AttachmentNeed, DeclaredAttachment } from "../../requiredAttachments.js";
import { completeTransferOf } from "./answers.js";
import type { Form926Copy, Form926FilingInfo } from "./filingInfo.js";
import { eligibleForTwentyYearInclusion } from "./lines.js";

/* "foreign_corporation_transfer.<slug>" names its transferee by the slug. */
const slugOf = (key: string): string => key.slice(makeForeignCorporationTransferFactKey("").length);

/* Line 14c is "Yes": an eligible intangible and the choice made (plan.ts sectionC). */
export function choosesTwentyYearInclusion(copy: Form926Copy): boolean {
  if (copy.answers === undefined || copy.missing.length > 0 || copy.gap !== undefined) return false;
  const transfer = completeTransferOf(copy.answers);
  return (
    eligibleForTwentyYearInclusion(transfer.intangibles) &&
    transfer.twentyYearInclusion?.chosen === true
  );
}

function twentyYearStatements(info: Form926FilingInfo): AttachmentNeed[] {
  return (info.form926Copies ?? []).flatMap((copy) =>
    copy.key !== undefined && choosesTwentyYearInclusion(copy)
      ? [{ instance: slugOf(copy.key), about: copy.answers?.transferee.name }]
      : [],
  );
}

export const form926Attachments: ReadonlyArray<DeclaredAttachment<Form926FilingInfo>> = [
  {
    id: "926.twenty-year-inclusion-statement",
    title:
      "Application of the 20-year Inclusion Period to Section 367(d) Transfer(s) (Form 926 line 14c)",
    kind: "taxpayer_statement",
    source: "irs-926-inst-2025::sec::line-14c::b01",
    requiredFor: twentyYearStatements,
  },
];
