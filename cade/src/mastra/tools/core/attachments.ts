/*
 * The required attachments of a return, as each reader needs them: Cade's
 * case state, the app's screens, and the hand-off list of
 * generate-tax-documents. The engine names each stored document by its id
 * only; these helpers add the file name and the link from user_documents.
 */

import { type AttachmentKind, type RequiredAttachment } from "@openreturn/engine";
import type { UserDocumentRow } from "../../db/userDocuments";

/* What Cade sees: whether the document is in, never its id. */
export interface AttachmentForCade {
  key: string;
  formId: string;
  title: string;
  about: string | null;
  kind: AttachmentKind;
  supplied: boolean;
}

/* One line of the hand-off: a document that goes with the return. */
export interface HandOffAttachment {
  title: string;
  about: string | null;
  formId: string;
  filename: string;
  url: string;
}

export const documentUrl = (documentId: string): string => `/documents/${documentId}`;

/* The ids of the stored documents the attachments name. */
export const attachedDocumentIds = (attachments: readonly RequiredAttachment[]): string[] =>
  attachments.flatMap((attachment) =>
    attachment.documentId === undefined ? [] : [attachment.documentId],
  );

export const attachmentForCade = (attachment: RequiredAttachment): AttachmentForCade => ({
  key: attachment.key,
  formId: attachment.formId,
  title: attachment.title,
  about: attachment.about ?? null,
  kind: attachment.kind,
  supplied: attachment.documentId !== undefined,
});

/* The documents that go with a ready return. An id with no upload row keeps the title as its name. */
export function handOffAttachments(
  attachments: readonly RequiredAttachment[],
  uploads: ReadonlyMap<string, UserDocumentRow>,
): HandOffAttachment[] {
  return attachments.flatMap((attachment) => {
    if (attachment.documentId === undefined) return [];
    const stored = uploads.get(attachment.documentId);
    return [
      {
        title: attachment.title,
        about: attachment.about ?? null,
        formId: attachment.formId,
        filename: stored?.filename ?? attachment.title,
        url: documentUrl(attachment.documentId),
      },
    ];
  });
}

/* Brackets in a business name or a file name would end the link text early. */
const escapeLinkText = (text: string): string => text.split("[").join("\\[").split("]").join("\\]");

const handOffLine = (attachment: HandOffAttachment): string => {
  const about = attachment.about ? ` — ${attachment.about}` : "";
  const text = escapeLinkText(`${attachment.title}${about}`);
  return `- [${text}](${attachment.url}) (${escapeLinkText(attachment.filename)})`;
};

/* The hand-off's attachment links, composed in code like the form links. Empty for none. */
export function attachmentLinks(attachments: readonly HandOffAttachment[]): string[] {
  if (attachments.length === 0) return [];
  return ["", "These documents go with the return:", ...attachments.map(handOffLine)];
}
