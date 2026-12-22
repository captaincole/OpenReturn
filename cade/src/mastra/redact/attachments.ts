import { redactIds } from "../models";

/*
 * With REDACT_IDS on no model gets a file. One that a person sends with a message
 * is read on this computer (documents/forModel.ts). One that turns up anywhere
 * else, in a tool's result or written out as text, is not: this line stands
 * where it was.
 */
export const ATTACHMENT_WITHHELD = "[Attachment withheld for ID redaction.]";

/* What the taxpayer reads where nothing can carry on without the file (prior-year import). */
export const ATTACHMENT_NOTICE =
  "ID redaction is on, and the import of last year's return sends its pages to the model as pictures. Please type the relevant details in chat instead.";

/* Every model call that carries file bytes or rendered pages calls this first. */
export function requireVisionAllowed(): void {
  if (redactIds()) throw new Error(ATTACHMENT_NOTICE);
}

/* The part types that carry a file, as Mastra, the AI SDK and the providers name them. */
const FILE_PART = /^(?:file|image|audio|media|source-document|(?:image|file)-(?:data|url))$/;

export const isFilePart = (part: { type?: unknown }) =>
  typeof part.type === "string" && FILE_PART.test(part.type);

/*
 * The bytes and the name of a file part, in each shape Mastra, the AI SDK and
 * the providers give one. No bytes for a link: it is never followed.
 */
export function fileOf(part: Record<string, unknown>): { bytes?: Uint8Array; name?: string } {
  const { data, image, url, filename } = part;
  const name = typeof filename === "string" ? filename : undefined;
  const held = [data, image, url].find((each) => !!each);
  if (held instanceof Uint8Array) return { bytes: held, name };
  if (typeof held !== "string") return { name };
  const comma = /^data:/i.test(held) ? held.indexOf(",") : -1;
  if (comma < 0 && /^[a-z][a-z0-9+.-]*:/i.test(held)) return { name };
  return { bytes: Buffer.from(held.slice(comma + 1), "base64"), name };
}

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
