/*
 * A document that goes with the return and that no IRS or FTB form holds: an
 * explanation the taxpayer writes, an appraisal that another person signs. A
 * form declares which ones its return needs (requiredAttachments.ts); this
 * fact says which stored document satisfies one.
 *
 * DECISION (2026-12-10, facts-7): the fact's value names the document by its
 * id, `{ documentId }`, and a required attachment with no such fact is a
 * missing input of its form, so the return is not ready to file. Schedule C
 * line 33c reads "Other (attach explanation)" and line 34 reads "If 'Yes,'
 * attach explanation" (irs-1040sc-face-2025::sec::face-part-iii::b01); the
 * engine had no way to say "attach", so such a line was a gap. A yes or no
 * answer ("I have it") does not do: the hand-off of the return lists each
 * document, so it must know which one. The id is the application's own (a row
 * of its documents table), never a path or a URL: a path is a storage detail,
 * and a URL is made for one signed-in person. The engine never opens the
 * document; it reads only that an id is there.
 */

const PREFIX = "attachment";

export interface AttachedDocumentFactValue {
  /* The application's id of the stored document. */
  documentId: string;
}

/* `attachment.<id>`, or `attachment.<id>.<instance>` when a return can need several (one for each business). */
export function attachmentFactKey(attachmentId: string, instance?: string): string {
  return instance === undefined
    ? `${PREFIX}.${attachmentId}`
    : `${PREFIX}.${attachmentId}.${instance}`;
}

export const isAttachmentFactKey = (key: string): boolean => key.startsWith(`${PREFIX}.`);

/* The document a fact names; undefined for no fact or a value of another shape, so the attachment still waits. */
export function attachedDocumentId(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { documentId } = value as Partial<AttachedDocumentFactValue>;
  return typeof documentId === "string" && documentId.trim() !== "" ? documentId : undefined;
}
