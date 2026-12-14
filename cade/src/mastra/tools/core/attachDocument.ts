/*
 * attach-document: records which stored upload satisfies a required
 * attachment of the return (an explanation, a signed appraisal). Code finds
 * the document, never the model: a model that writes a document id can
 * invent one, and the hand-off would then link a file that is not there.
 */

import { createTool } from "@mastra/core/tools";
import type { AttachedDocumentFactValue } from "@openreturn/engine/facts";
import { z } from "zod";
import type { Scope } from "../../db/appDb";
import { resolveUploads, uploadedForCard } from "../../db/requestedActions";
import { recordFacts } from "../../db/taxFacts";
import { newestUploadNamed, uploadsById, type UserDocumentRow } from "../../db/userDocuments";
import { loadAndEvaluateScenario } from "../../loadScenario";
import { cadeRequestContextSchema } from "../../server/requestContext";
import { requireUserContext, type UserContext } from "./userContext";

const notRequired = (key: string, keys: readonly string[]) =>
  `"${key}" is not a required attachment of this return. Nothing was recorded. Use a key from attachments in get-case-state${keys.length > 0 ? `: ${keys.join(", ")}` : "; this return needs none"}.`;

const noDocument = (key: string) =>
  `No uploaded document was found for "${key}". Nothing was recorded. Ask the taxpayer to upload it with the card: call request-document-upload with documentType "${key}". After the upload, call attach-document again.`;

/* The card's document, when it is an upload of this filing: the browser wrote its id. */
async function fromCard(scope: Scope, attachmentKey: string): Promise<UserDocumentRow | null> {
  const id = await uploadedForCard(scope, attachmentKey);
  if (id === null) return null;
  return (await uploadsById(scope, [id])).get(id) ?? null;
}

/* The card first: it names the document exactly. The file name is the fallback for a chat upload. */
export async function findAttachmentDocument(
  scope: Scope,
  attachmentKey: string,
  filename: string | undefined,
): Promise<UserDocumentRow | null> {
  const carded = await fromCard(scope, attachmentKey);
  if (carded) return carded;
  const name = filename?.trim();
  return name ? newestUploadNamed(scope, name) : null;
}

/* The same write path as record-tax-facts, then the cards for this document close. */
async function recordAttachment(user: UserContext, attachmentKey: string, doc: UserDocumentRow) {
  const value: AttachedDocumentFactValue = { documentId: doc.id };
  await recordFacts(user.scope, [
    {
      id: crypto.randomUUID(),
      userId: user.userId,
      filingId: user.filingId,
      taxYear: user.taxYear,
      category: "other",
      key: attachmentKey,
      value,
      sourceNote: `Uploaded: ${doc.filename}`,
    },
  ]);
  await resolveUploads(user.scope, attachmentKey);
}

export const attachDocument = createTool({
  id: "attach-document",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Attach an uploaded document to the return as one of its required attachments (attachments in get-case-state). Call it after the taxpayer uploads the document. The tool finds the stored file itself, from the upload card for this attachment or from the file name; you never give a document id. It records the attachment and closes the upload card. If it returns recorded false, read reason: either the key is not one of the return's attachments, or no upload was found and you ask the taxpayer to upload it with request-document-upload.",
  inputSchema: z.object({
    attachmentKey: z
      .string()
      .describe("The key of one attachment from attachments in get-case-state, copied exactly."),
    filename: z
      .string()
      .optional()
      .describe(
        "The name of the uploaded file as the taxpayer's message shows it, for example 'inventory-note.pdf'. Used only to find the upload when no card names it.",
      ),
  }),
  outputSchema: z.object({
    recorded: z.boolean(),
    reason: z.string().optional().describe("Why nothing was recorded, and what to do next."),
    attachmentKey: z.string().optional(),
    documentId: z.string().optional(),
    filename: z.string().optional(),
  }),
  execute: async (input, context) => {
    const user = await requireUserContext(context);
    const scenario = await loadAndEvaluateScenario(
      user.scope,
      { id: user.filingId, taxYear: user.taxYear },
      user.authEmail,
    );
    const keys = scenario.attachments.map((attachment) => attachment.key);
    if (!keys.includes(input.attachmentKey)) {
      return { recorded: false, reason: notRequired(input.attachmentKey, keys) };
    }
    const doc = await findAttachmentDocument(user.scope, input.attachmentKey, input.filename);
    if (!doc) return { recorded: false, reason: noDocument(input.attachmentKey) };
    await recordAttachment(user, input.attachmentKey, doc);
    return {
      recorded: true,
      attachmentKey: input.attachmentKey,
      documentId: doc.id,
      filename: doc.filename,
    };
  },
});
