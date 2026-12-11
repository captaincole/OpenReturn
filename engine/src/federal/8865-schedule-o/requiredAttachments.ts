/*
 * The documents a Schedule O (Form 8865) needs with the return. Part II
 * reports a disposition by the partnership of property the filer contributed,
 * and two of its cases print "See Attached" in a column and need a statement
 * the taxpayer writes:
 *
 * - Columns (a) and (b), substituted basis property: "enter 'See Attached'
 *   and attach a statement providing brief descriptions of both the property
 *   contributed by you to the partnership and the substituted basis property
 *   received by the partnership in exchange for that property", and "a
 *   statement showing both the date you transferred the appreciated property
 *   to the partnership and the date the partnership exchanged the property for
 *   substituted basis property in a nonrecognition transaction"
 *   (irs-8865-inst-2025::sec::part-ii-4::b01). One statement covers both
 *   columns of the row.
 * - Column (h), section 1254 recapture: "enter 'See Attached' and attach a
 *   statement figuring the amount of recapture" (part-ii-4::b02).
 *
 * Neither statement changes an amount on the return: Schedule O reports the
 * disposition, and the filer's share reaches Form 1040 through the K-1. One
 * statement for each Part II row that needs it, on each partnership's copy.
 */

import { foreignPartnershipSlugOf, type ScheduleODisposition } from "../../facts/index.js";
import type { AttachmentNeed, DeclaredAttachment } from "../../requiredAttachments.js";
import type { Form8865ScheduleOFilingInfo } from "./filingInfo.js";

const PART_II = "irs-8865-inst-2025::sec::part-ii-4::b01";
const COLUMN_H = "irs-8865-inst-2025::sec::part-ii-4::b02";

/* The text "See Attached" that the instructions tell the filer to enter. */
export const SEE_ATTACHED = "See Attached";

/* One need for each Part II row of a complete copy that passes the test: "<slug>-row-<n>". */
function rowsThat(
  info: Form8865ScheduleOFilingInfo,
  test: (row: ScheduleODisposition) => boolean,
): AttachmentNeed[] {
  return (info.form8865ScheduleOCopies ?? []).flatMap((copy) => {
    if (copy.answers === undefined || copy.missing.length > 0) return [];
    const slug = foreignPartnershipSlugOf(copy.partnershipKey) ?? copy.partnershipKey;
    const rows = copy.answers.dispositions as ScheduleODisposition[];
    return rows.flatMap((row, index) =>
      test(row) ? [{ instance: `${slug}-row-${index + 1}`, about: row.propertyDescription }] : [],
    );
  });
}

export const scheduleOAttachments: ReadonlyArray<DeclaredAttachment<Form8865ScheduleOFilingInfo>> =
  [
    {
      id: "8865-schedule-o.substituted-basis-statement",
      title:
        "Statement of the contributed property and the substituted basis property, with both dates (Schedule O (Form 8865) Part II columns (a) and (b))",
      kind: "taxpayer_statement",
      source: PART_II,
      requiredFor: (info) => rowsThat(info, (row) => row.substitutedBasisProperty === true),
    },
    {
      id: "8865-schedule-o.section-1254-recapture-statement",
      title:
        "Statement figuring the section 1254 recapture (Schedule O (Form 8865) Part II column (h))",
      kind: "taxpayer_statement",
      source: COLUMN_H,
      requiredFor: (info) => rowsThat(info, (row) => row.section1254Recapture === true),
    },
  ];
