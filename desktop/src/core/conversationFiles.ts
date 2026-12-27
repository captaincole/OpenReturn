/*
 * The files of a conversation. A message keeps the id of the stored document that came with
 * it, and each later turn sends the document again.
 * Without it Cade sees only a file name, and says that it never read the file.
 */
import { requireDocumentReader } from "../../../cade/src/mastra/documents/apart";
import type { DbAdapter, DesktopKernel } from "../kernel/types";
import { attachmentFor } from "./documentAttachment";
import type { LlmAttachment, LlmMessage, ModelConfig } from "./llm";
import { isReadHere } from "./readHere";

/* Claude's API takes at most four cache marks in a request, and each PDF carries one. */
const MAX_FILES_SENT = 4;

const MAX_PAGES = 6;

const SCHEMA = `CREATE TABLE IF NOT EXISTS desktop_message_files (
  message_id  TEXT PRIMARY KEY REFERENCES desktop_messages(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL
)`;

/** Reads a stored document in the form the model takes; null when it is no longer stored. */
export type FileLoader = (documentId: string) => Promise<LlmAttachment | null>;

/** Loads each document once, for the turns of one conversation with one model. */
export function fileLoader(kernel: DesktopKernel, model: ModelConfig): FileLoader {
  const loaded = new Map<string, Promise<LlmAttachment | null>>();
  const load: FileLoader = async (documentId) => {
    if (isReadHere()) {
      try {
        requireDocumentReader();
      } catch {
        /* Replay on a web view that cannot open the old file. Keep manual entry available. */
        return null;
      }
    }
    const [row] = await kernel.db.query(
      `SELECT filename, mime_type, storage_path FROM user_documents WHERE id = ?`,
      [documentId],
    );
    if (!row) return null;
    return attachmentFor({
      bytes: await kernel.blobs.readBlob(String(row.storage_path)),
      filename: String(row.filename),
      mimeType: String(row.mime_type ?? ""),
      provider: model.provider,
      maxPages: MAX_PAGES,
    });
  };
  return (documentId) => {
    const known = loaded.get(documentId) ?? load(documentId);
    loaded.set(documentId, known);
    return known;
  };
}

export async function rememberFile(
  db: DbAdapter,
  messageId: string,
  documentId: string,
): Promise<void> {
  await db.execute(SCHEMA);
  await db.execute(`INSERT INTO desktop_message_files (message_id, document_id) VALUES (?, ?)`, [
    messageId,
    documentId,
  ]);
}

/* A file that is not sent again still says that it was read: its facts are on record. */
const NOT_REPEATED =
  "(You read this file when it arrived. It is not repeated here. Ask for it again if you need to look at it.)";

/** Puts each message's file back on it: the newest files as they are, an older one as a note. */
export async function withFiles(
  db: DbAdapter,
  messages: (LlmMessage & { id: string })[],
  loadFile: FileLoader,
): Promise<LlmMessage[]> {
  await db.execute(SCHEMA);
  const rows = await db.query(`SELECT message_id, document_id FROM desktop_message_files`);
  const documentOf = new Map(
    rows.map((row) => [String(row.message_id), String(row.document_id)] as const),
  );
  const omitted = isReadHere()
    ? "(The file is omitted. If the figures are still needed, ask the person to enter them by hand.)"
    : NOT_REPEATED;
  const withFile = messages.filter((message) => documentOf.has(message.id));
  const sent = new Set(withFile.slice(-MAX_FILES_SENT).map((message) => message.id));
  return Promise.all(
    messages.map(async ({ id, ...message }) => {
      const documentId = documentOf.get(id);
      if (!documentId) return message;
      const attachment = sent.has(id) ? await loadFile(documentId) : null;
      return attachment
        ? { ...message, attachment }
        : { ...message, content: `${message.content}\n${omitted}` };
    }),
  );
}
