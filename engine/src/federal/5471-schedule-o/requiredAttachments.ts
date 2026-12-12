/*
 * The statements a Schedule O Part II needs with the return. The form prints
 * no entry space for them:
 *
 * - The Part II Note: "If this return is required because one or more
 *   shareholders became U.S. persons, attach a list showing the names of such
 *   persons and the date each became a U.S. person"
 *   (irs-5471-scho-face-2025::sec::face-part-ii::b01; 26 CFR
 *   1.6046-1(c)(4)(ii)(b)).
 * - Section F item (a): "If the foreign corporation or a predecessor U.S.
 *   corporation filed (or joined with a consolidated group in filing) a U.S.
 *   income tax return for any of the last 3 years, attach a statement
 *   indicating the year for which a return was filed ..., the taxable income
 *   or loss, and the U.S. income tax paid (after all credits)" (::face-part-ii::b03).
 *   Form 5471 line 2b's return for this year is one of the 3.
 * - Section F item (c): "If the foreign corporation is a member of a group
 *   constituting a chain of ownership, attach a chart ..." (::face-part-ii::b03).
 *
 * The taxpayer writes each one; each corporation's Schedule O needs its own.
 * The lines of the schedule are right without them.
 */

import type { ForeignCorporationScheduleOValue } from "../../facts/index.js";
import type { AttachmentNeed, DeclaredAttachment } from "../../requiredAttachments.js";
import type { ScheduleOCopy } from "./copies.js";
import type { Form5471ScheduleOFilingInfo } from "./filingInfo.js";

const NOTE = "irs-5471-scho-face-2025::sec::face-part-ii::b01";
const SECTION_F = "irs-5471-scho-face-2025::sec::face-part-ii::b03";

/* One need for each corporation whose Schedule O completes Part II and passes the test. */
function corporationsThat(
  info: Form5471ScheduleOFilingInfo,
  test: (answers: ForeignCorporationScheduleOValue, copy: ScheduleOCopy) => boolean,
): AttachmentNeed[] {
  const copies = info.form5471ScheduleO?.copies ?? [];
  return copies.flatMap((copy) => {
    const answers = copy.answers;
    if (!copy.partII || answers === undefined || !test(answers, copy)) return [];
    return [{ instance: copy.corporation.slug, about: copy.corporation.fact.name }];
  });
}

export const scheduleOAttachments: ReadonlyArray<DeclaredAttachment<Form5471ScheduleOFilingInfo>> =
  [
    {
      id: "form-5471-schedule-o.became-us-persons",
      title:
        "List of the shareholders who became U.S. persons and the date each became one (Schedule O Part II Note)",
      kind: "taxpayer_statement",
      source: NOTE,
      requiredFor: (info) => corporationsThat(info, (answers) => answers.becameUsPerson === true),
    },
    {
      id: "form-5471-schedule-o.us-income-tax-returns",
      title:
        "Statement of the U.S. income tax returns filed for the last 3 years: the year, the taxable income or loss and the U.S. income tax paid (Schedule O Part II, Section F item (a))",
      kind: "taxpayer_statement",
      source: SECTION_F,
      requiredFor: (info) =>
        corporationsThat(
          info,
          (answers, copy) =>
            answers.filedUsReturnLast3Years === true ||
            copy.corporation.fact.usIncomeTaxReturn !== undefined,
        ),
    },
    {
      id: "form-5471-schedule-o.ownership-chain-chart",
      title:
        "Chart of the chain of ownership, with the corporation's position and the percentages of stock owned (Schedule O Part II, Section F item (c))",
      kind: "taxpayer_statement",
      source: SECTION_F,
      requiredFor: (info) =>
        corporationsThat(info, (answers) => answers.memberOfOwnershipChain === true),
    },
  ];
