/*
 * The appraisals that go with Form 8283. "Generally, you do not need to
 * attach the appraisals to your return" (irs-8283-inst-2025::sec::part-i-information-on-donated-property::b01).
 * Three cases need the appraisal itself:
 *
 * - Art: "If your deduction for art is $20,000 or more, you must attach a
 *   complete copy of the signed appraisal to your return" (::b01). That is the
 *   Section B form with box 2a checked.
 * - "You must include with your return a qualified appraisal of any single
 *   item of clothing or any household item that is not in good used condition
 *   or better for which you are claiming a deduction of more than $500"
 *   (::b02). Such an item is in Section B only for that reason (rows.ts).
 * - "If you are claiming a deduction of more than $500,000 for an item (or
 *   group of similar items) donated to one or more donees, you must attach
 *   the qualified appraisal of the property to your return unless an
 *   exception applies" (::b02). The exceptions are the kinds of property
 *   Section A takes at any amount, so a Section B row has none.
 *
 * One appraisal covers an item or a group of similar items
 * (irs-8283-inst-2025::sec::appraisal-requirements::b02), so the return needs
 * one document for each.
 *
 * A member of a pass-through entity attaches the entity's own Form 8283: "you
 * must attach the following: A copy of the Form(s) 8283 from the donating
 * entity where the contribution was originally reported"
 * (irs-8283-inst-2025::sec::business-entities::b02). One copy for each entity.
 *
 * DECISION (2026-12-10, by the author, 8283-3): a member attaches the
 * entity's Form 8283 and not the appraisal. ::part-i-information-on-donated-property::b01
 * says "If your deduction for art is $20,000 or more, you must attach a
 * complete copy of the signed appraisal to your return" and names no
 * exception for a member. ::business-entities::b02 lists what a member
 * attaches, the entity's Form 8283 and the member's own, and names no
 * appraisal. The engine follows the list written for members: the entity gets
 * the appraisal and attaches it to its own return, and the member's form
 * copies the entity's (line-2::b03, line-3::b02). No dollars change.
 */

import type { AttachmentNeed, DeclaredAttachment } from "../../requiredAttachments.js";
import type { SectionBPage } from "./copies.js";
import type { Form8283FilingInfo } from "./filingInfo.js";
import { groupKeyOf } from "./rows.js";

const SOURCE = "irs-8283-inst-2025::sec::part-i-information-on-donated-property::b01";
/* "a deduction of more than $500,000 for an item (or group of similar items)" (::b02). */
export const APPRAISAL_ATTACHED_OVER = 500000;

const belowGoodUsedCondition = (page: SectionBPage): boolean =>
  page.rows.some(
    (row) => row.gift.propertyType === "clothing_household" && row.gift.goodUsedCondition === false,
  );

const needsAppraisalAttached = (page: SectionBPage): boolean =>
  page.box === "2a" ||
  belowGoodUsedCondition(page) ||
  page.rows.some((row) => row.groupDeduction > APPRAISAL_ATTACHED_OVER);

/* "charitable.noncash_gift.<slug>" names its gift by the slug. */
const slugOf = (factKey: string): string => factKey.slice(factKey.lastIndexOf(".") + 1);

/* One appraisal for each item or group, though a group of more than three items prints on several forms. */
function appraisalsToAttach(info: Form8283FilingInfo): AttachmentNeed[] {
  const needs = new Map<string, AttachmentNeed>();
  for (const copy of info.form8283Copies ?? []) {
    const page = copy.sectionB;
    if (page === undefined || copy.entity !== undefined || !needsAppraisalAttached(page)) continue;
    const first = page.rows[0];
    const unit = groupKeyOf(first);
    if (needs.has(unit)) continue;
    needs.set(unit, { instance: slugOf(first.factKey), about: first.gift.description });
  }
  return [...needs.values()];
}

/* One copy of the entity's Form 8283 for each entity whose gifts are on the return. */
function entityFormsToAttach(info: Form8283FilingInfo): AttachmentNeed[] {
  const needs = new Map<string, AttachmentNeed>();
  for (const copy of info.form8283Copies ?? []) {
    const entity = copy.entity;
    const first = copy.sectionA[0] ?? copy.sectionB?.rows[0];
    if (entity === undefined || first === undefined) continue;
    const unit = `${entity.entityName.trim()}|${entity.identifyingNumber.trim()}`;
    if (needs.has(unit)) continue;
    needs.set(unit, { instance: slugOf(first.factKey), about: entity.entityName.trim() });
  }
  return [...needs.values()];
}

export const form8283Attachments: ReadonlyArray<DeclaredAttachment<Form8283FilingInfo>> = [
  {
    id: "form-8283.qualified-appraisal",
    title: "Signed qualified appraisal of the donated property (Form 8283 Section B)",
    kind: "from_another_person",
    source: SOURCE,
    requiredFor: appraisalsToAttach,
  },
  {
    id: "form-8283.entity-form-8283",
    title: "Copy of the pass-through entity's Form 8283",
    kind: "from_another_person",
    source: "irs-8283-inst-2025::sec::business-entities::b02",
    requiredFor: entityFormsToAttach,
  },
];
