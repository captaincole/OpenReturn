/*
 * The documents a Form 8865 needs with the return that the engine does not
 * fill.
 *
 * - The partnership's Schedules K-2 and K-3 (Form 1065). Schedule K line 16
 *   asks for Schedules K-2 and K-3 when "the partnership had items of
 *   international tax relevance" (irs-8865-inst-2025::sec::line-16::b01).
 *   When the partnership files Form 1065, "Category 1 and 2 filers may use a
 *   copy of the completed Form 1065 schedules in place of the equivalent
 *   schedules of Form 8865": the filer "may attach to its Form 8865 ... Form
 *   1065 Schedules K, K-2, L, M-1, M-2, K-1, and K-3 (including the Schedules
 *   K-1 and K-3 for Partner A and all other U.S. persons owning 10% or greater
 *   direct interests in FPS)"
 *   (irs-8865-inst-2025::sec::relief-for-category-1-and-2-filers-when-the::b01).
 *   The partnership prepares them, so the filer attaches its copies. The
 *   engine takes the relief exactly when the filer's K-1 does (ownK1.ts
 *   usesForm1065Relief): then every K-1 and K-3 he attaches is the
 *   partnership's own.
 *
 *   DECISION (2026-12-11, by the author, 8865-5): the relief applies schedule
 *   by schedule, so the engine fills Form 8865's own Schedule K and the filer
 *   attaches the partnership's Schedules K-2 and K-3 (Form 1065). The first
 *   sentence of relief-for-category-1-and-2-filers-when-the::b01 says the
 *   filer "may use a copy of the completed Form 1065 schedules in place of the
 *   equivalent schedules of Form 8865"; the example in the same block replaces
 *   all of Schedules B, K, K-2, L, M-1, M-2, K-1 and K-3 at once. The engine
 *   follows the first sentence: it is the rule, and the example shows one use
 *   of it. No dollars change: Schedule K holds the same amounts on either form.
 * - The statement for the other Category 1 filers. Under the multiple Category
 *   1 filers exception, "items B, C, and D on page 1 and Schedule A on page 2
 *   of Form 8865 must be completed for each Category 1 filer not filing the
 *   form. Attach a separate statement listing this information to the single
 *   Form 8865" (irs-8865-inst-2025::sec::exceptions-to-filing::b01). The filer
 *   writes it, one for each Form 8865.
 *
 * No line reads either document.
 */

import type { AttachmentNeed, DeclaredAttachment } from "../../requiredAttachments.js";
import type { Form8865Copy, Form8865GapCopy } from "./copy.js";
import type { Form8865FilingInfo } from "./filingInfo.js";
import { usesForm1065Relief } from "./ownK1.js";

const isFullCopy = (copy: Form8865Copy | Form8865GapCopy): copy is Form8865Copy => !("gap" in copy);

/* Schedule K line 16 is checked: the filer completes Schedule K and the partnership has international items. */
export const hasInternationalItems = (copy: Form8865Copy): boolean =>
  copy.completes.scheduleK && copy.statements?.scheduleK.internationalItems === true;

/* The filer attaches the partnership's own Form 1065 Schedules K-2 and K-3. */
export const attachesForm1065K2K3 = (copy: Form8865Copy): boolean =>
  usesForm1065Relief({ key: copy.key, slug: copy.slug, value: copy.partnership });

/* Item F lists another Category 1 filer that does not file (item-f::b01). */
export const reportsOtherCategory1Filers = (copy: Form8865Copy): boolean =>
  copy.categories.category1 &&
  (copy.partnership.otherFilers ?? []).some((filer) => filer.category === 1);

/* One need for each Form 8865 that passes the test, named by its partnership. */
function copiesThat(
  info: Form8865FilingInfo,
  test: (copy: Form8865Copy) => boolean,
): AttachmentNeed[] {
  return (info.form8865Copies ?? [])
    .filter(isFullCopy)
    .flatMap((copy) => (test(copy) ? [{ instance: copy.slug, about: copy.partnership.name }] : []));
}

export const form8865Attachments: ReadonlyArray<DeclaredAttachment<Form8865FilingInfo>> = [
  {
    id: "8865.form-1065-schedules-k2-k3",
    title:
      "Copy of the partnership's Schedules K-2 and K-3 (Form 1065), with the Schedule K-3 of each U.S. partner owning a 10% or greater direct interest",
    kind: "from_another_person",
    source: "irs-8865-inst-2025::sec::relief-for-category-1-and-2-filers-when-the::b01",
    requiredFor: (info) =>
      copiesThat(info, (copy) => hasInternationalItems(copy) && attachesForm1065K2K3(copy)),
  },
  {
    id: "8865.other-category-1-filers-statement",
    title:
      "Statement of items B, C and D and Schedule A for each Category 1 filer not filing Form 8865",
    kind: "taxpayer_statement",
    source: "irs-8865-inst-2025::sec::exceptions-to-filing::b01",
    requiredFor: (info) => copiesThat(info, reportsOtherCategory1Filers),
  },
];
