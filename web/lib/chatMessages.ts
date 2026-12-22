import { type SentFile, sentFileOf } from "./documents";

/* A message as the chat shows it. With REDACT_IDS on, its text holds tokens (lib/tokens.ts). */
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  files?: SentFile[];
  /* Why the attachment is not in the filing's documents, when its upload failed. */
  attachmentError?: string;
  /* A reply to a message with a file, before its first word: with REDACT_IDS on, the file is read first. */
  awaitsFile?: boolean;
}

/* A saved message, as much of it as the chat shows. */
export interface ThreadMessage {
  id: string;
  role: string;
  content?: {
    parts?: Array<{ type: string; text?: string }>;
    experimental_attachments?: Array<{ name?: string }>;
  };
}

/* The person's own words, and the files whose text stands among them. */
function wordsAndFiles({ role, content }: ThreadMessage): { words: string; files: SentFile[] } {
  const words: string[] = [];
  const files: SentFile[] = [];
  for (const { type, text = "" } of content?.parts ?? []) {
    if (type !== "text") continue;
    const file = role === "user" ? sentFileOf(text) : null;
    if (file) files.push(file);
    else words.push(text);
  }
  const attached = content?.experimental_attachments?.[0]?.name;
  if (attached) files.push({ name: attached });
  return { words: words.join(""), files };
}

export function chatMessagesOf(thread: ThreadMessage[]): ChatMessage[] {
  const messages: ChatMessage[] = [];
  for (const message of thread) {
    const { id, role } = message;
    if (role !== "user" && role !== "assistant") continue;
    const { words, files } = wordsAndFiles(message);
    if (!words && files.length === 0) continue;
    messages.push({
      id,
      role,
      content: words || `Uploaded ${files.map((file) => file.name).join(", ")}`,
      ...(files.length > 0 ? { files } : {}),
    });
  }
  return messages;
}
