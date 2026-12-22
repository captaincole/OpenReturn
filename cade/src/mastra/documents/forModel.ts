import type { Tokenizer } from "../db/idVault";
import { findIds } from "../redact/find";
import { type Found, labelFromPrint } from "../redact/idFields";
import { UNSURE } from "../redact/idText";
import { KINDS } from "../redact/kinds";
import { boxesOf } from "./boxes";
import { layOut, type Layout } from "./layout";
import { NOTES, type Page, type Refusal, REFUSALS, type UnreadPage } from "./page";
import { CHAT_LIMITS, readDocument } from "./read";

/*
 * A file as a model may see it: each page's text with a token in place of every
 * value that must not leave this computer. Only text that was read goes out, so
 * what a reader missed (a number in a stamp, a signature) is lost to the model
 * and never sent to it. The text says where that happened.
 */

/*
 * What a box of the form gives away and the page's text, read line by line, may
 * not: a value next to its own label, away from the columns beside it. A number
 * that holds a word without a digit is the next box's label ("OMB No. 1545-0008").
 */
const isLabel = (value: string) => value.split(/\s+/).some((word) => /^[^\d]{2,}$/.test(word));
function foundInBoxes(layout: Layout): Found[] {
  return boxesOf(layout).flatMap(({ label, text, starts }) =>
    findIds(text, labelFromPrint(label))
      .filter(({ kind, value }) => KINDS[kind].family !== "number" || !isLabel(value))
      .flatMap((match) => {
        const line = text.slice(0, match.start).split("\n").length - 1;
        const from = text.lastIndexOf("\n", match.start - 1) + 1;
        const start = starts[line] + match.start - from;
        /* A value is on one line. */
        const across = match.value.includes("\n");
        return across ? [] : [{ ...match, start, end: start + match.value.length }];
      }),
  );
}

/*
 * A value is one phrase on the page. Digits that only stand beside each other,
 * in two columns or two lines, are no number, but an SSN or EIN may be printed
 * with each group in a cell of its own.
 */
const CELLS = /^(?:\d{3} +\d{2} +\d{4}|\d{2} +\d{7})$/;
const isWhole = (value: string) => !/ {2}|\n/.test(value) || CELLS.test(value);

/* A token and the space after it, so that the columns to its right stay in place. */
function inColumn(text: string, end: number, length: number, token: string): [number, string] {
  const gap = / {2,}(?=\S)/y;
  gap.lastIndex = end;
  const space = gap.exec(text)?.[0].length ?? 0;
  if (!space) return [end, token];
  return [end + space, token + " ".repeat(Math.max(2, space + length - token.length))];
}

async function pageText(page: Page, tokenizer: Tokenizer): Promise<string> {
  const layout = layOut(page);
  const { text } = layout;
  const unsure = layout.lines
    .flat()
    .flatMap((phrase) => phrase.words)
    .filter((word) => word.unsure);
  const spans = await tokenizer.spans(text, { boxed: foundInBoxes(layout), whole: isWhole });
  const inside = (word: { start: number; end: number }) =>
    spans.find((span) => word.start < span.end && word.end > span.start);
  const marked = new Set(unsure.map(inside));
  const changes = [
    ...spans.map((span) => ({ ...span, token: span.token + (marked.has(span) ? UNSURE : "") })),
    ...unsure
      .filter((word) => !inside(word))
      .map((word) => ({ start: word.end, end: word.end, token: UNSURE })),
  ].sort((left, right) => left.start - right.start);
  let out = "";
  let at = 0;
  for (const { start, end, token } of changes) {
    const [next, shown] = inColumn(text, end, end - start, token);
    out += text.slice(at, start) + shown;
    at = next;
  }
  const notes = (page.notes ?? []).map((note) => `[${NOTES[note]}]`);
  return [out + text.slice(at), ...notes].join("\n");
}

export interface PageText {
  /* From 1, in the file. */
  number: number;
  /* The page with its tokens; for a page that was not read, nothing. */
  text: string;
  refused?: Refusal;
}

export type DocumentText = { pages: PageText[] } | { refused: Refusal };

/* Twice: a value that one page names is only a number or a word on the page before it. */
export async function withPageTokens(
  tokenizer: Tokenizer,
  pages: ReadonlyArray<Page | UnreadPage>,
): Promise<PageText[]> {
  const once = async () => {
    const out: PageText[] = [];
    for (const page of pages) {
      if ("refused" in page) out.push({ ...page, text: "" });
      else out.push({ number: page.number, text: await pageText(page, tokenizer) });
    }
    return out;
  };
  await once();
  return once();
}

/* The pages of a file with their tokens. Every model call that needs a document's text gets it here. */
export async function tokenizedPages(
  tokenizer: Tokenizer,
  bytes: Uint8Array,
  limits = CHAT_LIMITS,
): Promise<DocumentText> {
  const read = await readDocument(bytes, limits);
  return "refused" in read ? read : { pages: await withPageTokens(tokenizer, read.pages) };
}

/*
 * A file in a message, as the text that stands in its place. The first line is
 * fixed: the web app knows a document by it and shows the file's name, not its
 * text (web/lib/documents.ts).
 */
export async function documentMessage(
  tokenizer: Tokenizer,
  { bytes, name = "file" }: { bytes?: Uint8Array; name?: string },
): Promise<string> {
  const read: DocumentText = bytes ? await tokenizedPages(tokenizer, bytes) : { refused: "link" };
  /* After the pages: a name in the file's name may be known only from them. */
  const title = (await tokenizer.text(name)).replace(/["\n\r]+/g, " ");
  if ("refused" in read) return `[Document "${title}" was not read. ${REFUSALS[read.refused]}]`;
  const { pages } = read;
  const count = `${pages.length} page${pages.length === 1 ? "" : "s"}`;
  return [
    `[Document "${title}", ${count}, read on the user's computer]`,
    ...pages.map(({ number, text, refused }) =>
      refused
        ? `--- Page ${number}: not read. ${REFUSALS[refused]} ---`
        : `--- Page ${number} ---\n${text}`,
    ),
    `[End of document "${title}"]`,
  ].join("\n");
}
