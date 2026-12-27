import { isReadHere } from "./setting";

/*
 * With local reading on no model gets a file. One that a person sends with a message
 * is read on this computer (documents/forModel.ts). One that turns up anywhere
 * else, in a tool's result or written out as text, is not: this line stands
 * where it was.
 */
export const ATTACHMENT_WITHHELD = "[Attachment withheld for ID redaction.]";

/* The part types that carry a file, as Mastra, the AI SDK and the providers name them. */
const FILE_PART = /^(?:file|image|audio|media|source-document|(?:image|file)-(?:data|url))$/;

export const isFilePart = (part: { type?: unknown }) =>
  typeof part.type === "string" && FILE_PART.test(part.type);

export class OutboundFileError extends Error {
  constructor() {
    super(
      "The request to the model was stopped and nothing was sent: it held something other than " +
        "text. This is a fault in local reading, not in your file. Please report it.",
    );
    this.name = "OutboundFileError";
  }
}

/*
 * A model call outside a conversation has no chat history to redact, so one that can carry a
 * file checks its messages here first: with local reading on they hold text or
 * nothing is sent. Text is the only part let through, so a kind of file part that
 * no list knows is stopped too.
 */
export function stopIfFilesRemain(messages: ReadonlyArray<{ content: unknown }>): void {
  if (!isReadHere()) return;
  const isText = (part: unknown) =>
    typeof part === "string" || (part as { type?: unknown } | null)?.type === "text";
  const parts = messages.flatMap(({ content }) => content);
  if (!parts.every(isText)) throw new OutboundFileError();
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
