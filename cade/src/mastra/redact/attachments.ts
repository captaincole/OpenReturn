import { redactIds } from "../models";

/*
 * Redaction covers text only: the matcher cannot see a number inside a PDF, a
 * photo or their base64. So with REDACT_IDS on no model gets a file. A chat
 * message keeps its text, and this line stands where the file was.
 */
export const ATTACHMENT_WITHHELD = "[Attachment withheld for ID redaction.]";

/* What the taxpayer reads where nothing can carry on without the file (prior-year import). */
export const ATTACHMENT_NOTICE =
  "ID redaction is on. Cade can't read attachments because PDFs and photos can show unmasked IDs. Please type the relevant details in chat instead.";

/* What the model reads when it asks for an upload of a document it could not read. */
export const UPLOAD_REFUSAL =
  "ID redaction is on, so an uploaded document can't be read and no upload card was created. Ask for the values you need from the document, typed in chat. Only a document the return must include (an attachment. key) can be requested.";

/* Every model call that carries file bytes or rendered pages calls this first. */
export function requireVisionAllowed(): void {
  if (redactIds()) throw new Error(ATTACHMENT_NOTICE);
}

/* The part types that carry a file, as Mastra, the AI SDK and the providers name them. */
const FILE_PART = /^(?:file|image|audio|media|source-document|(?:image|file)-(?:data|url))$/;

export const isFilePart = (part: { type?: unknown }) =>
  typeof part.type === "string" && FILE_PART.test(part.type);

/*
 * A file written out as text: `data:<type>;base64,` and its bytes, also wrapped
 * into lines. Twelve base64 characters hold nine digits, so nothing shorter can
 * hide an ID, and no ordinary sentence has that prefix with a base64 run right
 * after it.
 */
const DATA_URL =
  /data:[^,\n]{0,200};base64,\s*[A-Za-z0-9+/_=\\-]{12,}(?:\s+[A-Za-z0-9+/_=\\-]{40,})*(?:\s+[A-Za-z0-9+/_\\-]*={1,2})?/gi;

export const withholdDataUrls = (text: string) => text.replace(DATA_URL, ATTACHMENT_WITHHELD);

const isPlainObject = (value: object) => {
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/*
 * The same for a tool's arguments or result, whatever shape the tool gave them:
 * a file part that holds its bytes or address as a string becomes the withheld
 * line, and so does a data URL inside any string. Returns the value itself when
 * nothing changed, so a caller can tell by identity.
 */
export function withholdFiles(value: unknown): unknown {
  if (typeof value === "string") return withholdDataUrls(value);
  if (Array.isArray(value)) {
    const items = value.map(withholdFiles);
    return items.every((item, index) => item === value[index]) ? value : items;
  }
  if (value === null || typeof value !== "object" || !isPlainObject(value)) return value;
  const row = value as Record<string, unknown>;
  if (isFilePart(row) && [row.data, row.image, row.url].some((each) => typeof each === "string")) {
    return { type: "text", text: ATTACHMENT_WITHHELD };
  }
  const entries = Object.entries(row);
  const mapped = entries.map(([key, item]) => [key, withholdFiles(item)] as const);
  return mapped.every(([, item], index) => item === entries[index][1])
    ? value
    : Object.fromEntries(mapped);
}
