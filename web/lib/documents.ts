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
const PAGE_NOT_READ = /^--- Page (\d+): not read\. /gm;

/* "2, 5–7": 2, 5, 6 and 7. */
function rangesOf(pages: number[]): string {
  const ranges: [number, number][] = [];
  for (const page of pages) {
    const last = ranges.at(-1);
    if (last && page === last[1] + 1) last[1] = page;
    else ranges.push([page, page]);
  }
  return ranges.map(([from, to]) => (from === to ? `${from}` : `${from}–${to}`)).join(", ");
}

/*
 * A page's reason stays out, only its number shows: a page can print such a line
 * itself, and its words must not pass for the app's.
 */
function pagesProblem(text: string, count: number): string | undefined {
  const found = [...text.matchAll(PAGE_NOT_READ)].map(([, page]) => Number(page));
  const pages = [...new Set(found)].filter((page) => page >= 1 && page <= count);
  if (pages.length === 0) return undefined;
  if (count === 1) return "It was not read.";
  pages.sort((left, right) => left - right);
  return pages.length === 1
    ? `Page ${pages[0]} was not read.`
    : `Pages ${rangesOf(pages)} were not read.`;
}

/* The file a text part stands for, or null when the part is the person's own words. */
export function sentFileOf(text: string): SentFile | null {
  const unread = NOT_READ.exec(text);
  if (unread) return { name: unread[1], problem: `It was not read. ${unread[2]}` };
  const read = READ.exec(text);
  if (!read || !text.endsWith(`\n[End of document "${read[1]}"]`)) return null;
  return { name: read[1], problem: pagesProblem(text, Number(read[2])) };
}
