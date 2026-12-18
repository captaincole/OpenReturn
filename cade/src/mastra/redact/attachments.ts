import { redactIds } from "../models";

/* Redaction covers text only. No provider gets the original file or rendered pages. */
export const ATTACHMENT_NOTICE =
  "ID redaction is on. Cade can't read attachments because PDFs and photos can show unmasked IDs. Please type the relevant details in chat instead.";

export function requireVisionAllowed(): void {
  if (redactIds()) throw new Error(ATTACHMENT_NOTICE);
}
