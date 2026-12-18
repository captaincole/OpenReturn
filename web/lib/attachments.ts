/*
 * The documents a return must include that are not tax forms: an explanation
 * the taxpayer writes, or an appraisal another person signs. /app/state
 * carries them; keep this shape in sync by hand with AttachmentForWeb in
 * cade/src/mastra/tools/core/attachments.ts.
 */

export type AttachmentKind = "taxpayer_statement" | "from_another_person";

export interface ReturnAttachment {
  key: string;
  formId: string;
  formName: string;
  title: string;
  about: string | null;
  kind: AttachmentKind;
  /* Null while the return waits for the document. */
  document: { id: string; filename: string; url: string } | null;
}

const KIND_LABELS: Record<AttachmentKind, string> = {
  taxpayer_statement: "You write this",
  from_another_person: "Signed by someone else",
};

export const kindLabel = (kind: AttachmentKind): string => KIND_LABELS[kind];

/* An older Cade sends no list: show nothing then. */
export const attachmentsOf = (state: { attachments?: ReturnAttachment[] } | null) =>
  state?.attachments ?? [];

/* How many of the documents are still to come, for the card's header. */
export function waitingLabel(attachments: readonly ReturnAttachment[]): string {
  const waiting = attachments.filter((attachment) => attachment.document === null).length;
  if (waiting === 0) return "All in";
  return waiting === 1 ? "1 to upload" : `${waiting} to upload`;
}
