/*
 * With REDACT_IDS on, a file is read on this computer, and the saved message
 * holds the text that was read where the file was. That text is for the model.
 * The person sent a file, so the chat shows its name, and what was not read.
 *
 * The lines are fixed by documentMessage in cade/src/mastra/documents/forModel.ts.
 */

export interface SentFile {
  /* May hold tokens: a file is often named for its owner. */
  name: string;
  /* What of the file Cade did not get, in a sentence. */
  problem?: string;
}

const READ = /^\[Document "([^"\n]*)", (\d+) pages?, read on the user's computer\]\n/;
const NOT_READ = /^\[Document "([^"\n]*)" was not read\. ([^\n]*)\]$/;
const PAGES_NOT_READ = /^--- Pages? (\d+)(?:-(\d+))?: not read\. /gm;

/* Only the numbers show: a reason is for the model, which says what to do about it. */
function pagesProblem(text: string, count: number): string | undefined {
  const found = [...text.matchAll(PAGES_NOT_READ)];
  if (found.length === 0) return undefined;
  if (count === 1) return "It was not read.";
  const pages = found.map(([, from, to]) => (to ? `${from}–${to}` : from)).join(", ");
  return /\D/.test(pages) ? `Pages ${pages} were not read.` : `Page ${pages} was not read.`;
}

/* The file a text part stands for, or null when the part is the person's own words. */
export function sentFileOf(text: string): SentFile | null {
  const unread = NOT_READ.exec(text);
  if (unread) return { name: unread[1], problem: `It was not read. ${unread[2]}` };
  const read = READ.exec(text);
  if (!read || !text.endsWith(`\n[End of document "${read[1]}"]`)) return null;
  return { name: read[1], problem: pagesProblem(text, Number(read[2])) };
}
