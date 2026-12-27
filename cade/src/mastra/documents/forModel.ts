import type { Tokenizer } from "../db/idVault";
import { findIds, TooManyValues } from "../redact/find";
import { type Found, labelFromPrint } from "../redact/idFields";
import { boxedIds, namedIds } from "../redact/idPrinted";
import { Claims, cusipValid, isSold, UNSURE } from "../redact/idText";
import { fieldKind, type Kind, KINDS } from "../redact/kinds";
import { misreadNames } from "../redact/knownNames";
import { isStreet } from "../redact/placeWords";
import { kindOf } from "../redact/tokens";
import { type Box, boxesOf } from "./boxes";
import { rowsOn } from "./layout";
import { NOTES, type Page, type Refusal, REFUSALS, type UnreadPage } from "./page";
import { CHAT_LIMITS, readDocument } from "./read";
import { mended, overlap, type Span } from "./slips";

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
 * A birth date is read against the whole page: a table's dates have their label
 * far above (redact/birthDates.ts).
 */
const isNumber = ({ kind }: { kind: Kind }) => KINDS[kind].family === "number";
const isLabel = (value: string) => value.split(/\s+/).some((word) => /^[^\d]{2,}$/.test(word));
/* Under "address" may stand a name or the next label: here a street has a number or a street word. */
const isValue = (match: { kind: Kind; value: string }) =>
  match.kind === "ADDR" ? isStreet(match.value) : !(isNumber(match) && isLabel(match.value));
function foundInBox({ label, text, starts }: Box, page: string): Found[] {
  const context = labelFromPrint(label);
  if (fieldKind(context) === "DOB") return [];
  const found = findIds(text, context).filter((match) => match.kind !== "DOB" && isValue(match));
  const placeOf = (at: number) => {
    const before = text.slice(0, at).split("\n");
    return starts[before.length - 1] + before.at(-1)!.length;
  };
  return [...boxedIds(text, context), ...found].flatMap((match) => {
    const [start, end] = [placeOf(match.start), placeOf(match.end)];
    /* A value is on one line, unless its cell is so narrow that nothing else stands between its groups. */
    const inBox = text.slice(match.start, match.end).replace(/\s+/g, " ");
    return page.slice(start, end).replace(/\s+/g, " ") === inBox ? [{ ...match, start, end }] : [];
  });
}

/*
 * A number may stand by two labels, the one above it and the one to its left. The
 * first that says outright what it is counts: boxesOf lists the closest first.
 */
function foundInBoxes(boxes: Box[], page: string): Found[] {
  const found = boxes.flatMap((box) => foundInBox(box, page));
  const claims = new Claims(page.length);
  const numbers = found.filter(isNumber);
  return [
    ...found.filter((match) => !isNumber(match)),
    ...[
      ...numbers.filter((each) => each.explicit),
      ...numbers.filter((each) => !each.explicit),
    ].filter(({ start, end }) => claims.take(start, end)),
  ];
}

/* What the page calls a CUSIP is public, and nine digits of one look like a taxpayer's number. */
function cusipsOn(text: string, boxes: Box[]): Set<string> {
  const columns = boxes.filter(({ label }) => /\bcusip\b/i.test(label));
  const named = text.matchAll(/\bcusip(?: ?(?:no\.?|number|#))?:? ?(\w{9})\b/gi);
  return new Set([
    ...columns.flatMap((box) => box.text.split("\n")),
    ...[...named].map(([, cusip]) => cusip),
  ]);
}

/*
 * A value is one phrase on the page. Digits that only stand beside each other,
 * in two columns or two lines, are no number, but an SSN, an EIN or a birth date
 * may be printed with each group in a cell of its own, and a wide gap may follow
 * an area code. A gap in a value with a word is one that the address rules looked at.
 */
const CELLS =
  /^(?:\d{3} +(?:[-|] +)?\d{2} +(?:[-|] +)?\d{4}|\d{2} +(?:[-|] +)?\d{7}|\d{1,2} +\d{1,2} +\d{4}|\(\d{3}\) +\d{3}[-. ]\d{4})$/;
const isWhole = (value: string) =>
  !/\n/.test(value) && (!/ {2}/.test(value) || /\p{L}{2}/u.test(value) || CELLS.test(value));

type Tokened = Span & { token: string };

/*
 * `text` with its changes, in order. A token is seldom as long as its value, so the next
 * space between two columns takes up the difference: an amount says what it is only by
 * the heading it stands under, and the cells before it may be empty.
 */
function inColumns(text: string, changes: ReadonlyArray<Tokened>): string {
  const columnOf = (place: number) => place - text.lastIndexOf("\n", place - 1) - 1;
  let out = "";
  let at = 0;
  /* How far the line is to the right of its place by now. */
  let drift = 0;
  const upTo = (place: number) =>
    text.slice(at, place).replace(/\n| {2,}/g, (space) => {
      const width = space === "\n" ? 0 : Math.max(2, space.length - drift);
      drift = width ? drift + width - space.length : 0;
      return width ? " ".repeat(width) : space;
    });
  for (const { start, end, token } of changes) {
    out += upTo(start) + token;
    drift += columnOf(start) + token.length - columnOf(end);
    at = end;
  }
  return out + upTo(text.length);
}

/*
 * Words in square brackets are ours: a token, a note, where a document ends. So is
 * "--- Page". A page that prints "[SSN-1]" would have the taxpayer's own number taken for
 * what it says, so in its text both get another form, as long as they were, also with a mark
 * in them that nobody sees.
 */
const OURS =
  /\[([\p{M}\p{Cf} ]*\p{L}[\p{M}\p{Cf}]*\p{L}[^[\]\n]*)(\]?)|^( *)---(?= *(?:original )?pages?\b)/gimu;
const printed = (text: string) =>
  text.replace(OURS, (_, words?: string, end?: string, indent?: string) =>
    words ? `(${words}${end && ")"}` : `${indent}===`,
  );

/*
 * A page of a payroll list has some 500 values. One with more than this is no tax
 * document, and its values would slow down every later request of the filing.
 */
const MOST_VALUES = 1000;

/* All that a page says without the filing's vault. */
function prepared(page: Page) {
  const { layout: read, hidden } = mended(page);
  const layout = { ...read, text: printed(read.text) };
  const { text } = layout;
  const words = layout.lines.flat().flatMap((phrase) => phrase.words);
  const boxes = boxesOf(layout);
  const cusips = cusipsOn(text, boxes);
  const isPrivate = (value: string) => !cusips.has(value);
  return {
    text,
    words,
    scanned: words.some((word) => word.ocr),
    boxed: [...namedIds(text), ...foundInBoxes(boxes, text), ...hidden].filter(
      ({ start, end, explicit }) =>
        isPrivate(text.slice(start, end)) && (explicit || !isSold(text, start, end)),
    ),
    whole: (value: string) => isWhole(value) && isPrivate(value),
    rows: rowsOn(layout),
    notes: (page.notes ?? []).map((note) => `[${NOTES[note]}]`),
    most: MOST_VALUES,
  };
}

/* Whether the field of its kind takes a value: not a date with no such day, or a phone number short of a digit. */
function isReadable(kind: Kind, value: string): boolean {
  try {
    KINDS[kind].inField?.(value, []);
    return true;
  } catch {
    return false;
  }
}

/* "TBCOO88431297": in a code a zero or a one reads as well as the letter that it looks like. */
const isAmbiguous = (kind: Kind, value: string) =>
  (kind === "ACCT" || kind === "ID") && /\d[OI]|[OI]\d/.test(value);

/*
 * The finds that OCR misread, where it shows only once they are found: in what they
 * hold, and for a name, which no word list calls wrong, beside the page's other names.
 */
function misreadIn(spans: Tokened[], text: string): Span[] {
  const values = spans.map((span) => ({
    span,
    kind: kindOf(span.token),
    value: text.slice(span.start, span.end),
  }));
  const names = misreadNames(
    values.filter(({ kind }) => kind === "NAME").map(({ value }) => value),
  );
  return values
    .filter(
      ({ kind, value }) =>
        !isReadable(kind, value) ||
        isAmbiguous(kind, value) ||
        (kind === "NAME" && names.has(value)),
    )
    .map(({ span }) => span);
}

async function textOf(page: ReturnType<typeof prepared>, tokenizer: Tokenizer): Promise<string> {
  const { text, notes } = page;
  const spans = await tokenizer.spans(text, page);
  const slips = page.scanned ? misreadIn(spans, text) : [];
  const unsure = page.words.filter(
    (word) => word.unsure || (word.ocr && slips.some((slip) => overlap(word, slip))),
  );
  const inside = (word: Span) => spans.find((span) => overlap(word, span));
  const marked = new Set(unsure.map(inside));
  const changes = [
    ...spans.map((span) => ({ ...span, token: span.token + (marked.has(span) ? UNSURE : "") })),
    ...unsure
      .filter((word) => !inside(word))
      .map((word) => ({ start: word.end, end: word.end, token: UNSURE })),
  ].sort((left, right) => left.start - right.start);
  return [inColumns(text, changes), ...notes].join("\n");
}

export interface PageText {
  /* From 1, in the file. */
  number: number;
  /* The page with its tokens; for a page that was not read, nothing. */
  text: string;
  refused?: Refusal;
}

export type DocumentText = { pages: PageText[] } | { refused: Refusal };

async function pageText(
  number: number,
  page: ReturnType<typeof prepared>,
  tokenizer: Tokenizer,
): Promise<PageText> {
  try {
    return { number, text: await textOf(page, tokenizer) };
  } catch (error) {
    if (!(error instanceof TooManyValues)) throw error;
    return { number, text: "", refused: "crowded" };
  }
}

/* All pages again when they put new values on file: what one page names is only a word on the page before it. */
export async function withPageTokens(
  tokenizer: Tokenizer,
  pages: ReadonlyArray<Page | UnreadPage>,
): Promise<PageText[]> {
  /*
   * In the app, finding and covering values runs on the window thread.
   * A resolved promise alone never lets it paint. Give typing and drawing
   * a turn between pages of either pass, including any repeat of the second.
   */
  const onScreen = "document" in globalThis;
  let last = onScreen ? performance.now() : 0;
  const needsBreak = () => onScreen && performance.now() - last >= 32;
  const pause = async () => {
    await new Promise<void>((done) => setTimeout(done, 0));
    last = performance.now();
  };
  const ready: Array<UnreadPage | { number: number; said: ReturnType<typeof prepared> }> = [];
  for (const page of pages) {
    if (needsBreak()) await pause();
    ready.push("refused" in page ? page : { number: page.number, said: prepared(page) });
  }
  return tokenizer.settled(async () => {
    const out: PageText[] = [];
    for (const page of ready) {
      if (needsBreak()) await pause();
      if ("refused" in page) out.push({ ...page, text: "" });
      else out.push(await pageText(page.number, page.said, tokenizer));
    }
    return out;
  });
}

/* The pages of a file with their tokens. Every model call that needs a document's text gets it here. */
export async function tokenizedPages(
  tokenizer: Tokenizer,
  bytes: Uint8Array,
  limits = CHAT_LIMITS,
  signal?: AbortSignal,
): Promise<DocumentText> {
  const read = await readDocument(bytes, limits, signal);
  return "refused" in read ? read : { pages: await withPageTokens(tokenizer, read.pages) };
}

/* The page under its line. Pages side by side with the same refusal share one: a long file has thousands past the limit. */
function withLine({ number, text, refused }: PageText, index: number, pages: PageText[]): string[] {
  if (!refused) return [`--- Page ${number} ---\n${text}`];
  if (pages[index - 1]?.refused === refused) return [];
  const next = pages.findIndex((page, at) => at > index && page.refused !== refused);
  const last = pages.at(next < 0 ? -1 : next - 1)!.number;
  const which = last === number ? `Page ${number}` : `Pages ${number}-${last}`;
  return [`--- ${which}: not read. ${REFUSALS[refused]} ---`];
}

/*
 * A file in a message, as the text that stands in its place. The first line is
 * fixed, so that a page can know a document by it and show the file's name, not its
 * text.
 */
export async function documentMessage(
  tokenizer: Tokenizer,
  { bytes, name = "file" }: { bytes?: Uint8Array; name?: string },
  signal?: AbortSignal,
  requireText = false,
): Promise<string> {
  const read: DocumentText = bytes
    ? await tokenizedPages(tokenizer, bytes, CHAT_LIMITS, signal)
    : { refused: "link" };
  if (requireText && ("refused" in read || !read.pages.some((page) => page.text.trim()))) {
    const reason = "refused" in read ? read.refused : (read.pages[0]?.refused ?? "empty");
    throw new Error(`${REFUSALS[reason]} Enter the figures by hand. Nothing was sent.`);
  }
  /* After the pages: a name in the file's name may be known only from them. */
  const title = (await tokenizer.text(printed(name))).replace(/["\n\r]+/g, " ");
  if ("refused" in read) return `[Document "${title}" was not read. ${REFUSALS[read.refused]}]`;
  const { pages } = read;
  const count = `${pages.length} page${pages.length === 1 ? "" : "s"}`;
  return [
    `[Document "${title}", ${count}, read on the user's computer]`,
    ...pages.flatMap(withLine),
    `[End of document "${title}"]`,
  ].join("\n");
}

const DOCUMENT = /^\[Document "[^"\n]*", \d+ pages?, read on the user's computer\]\n/;

/*
 * A text part of a message, on its way to a model. A document's text comes by once
 * more in every request after the one that read it, with nothing left but the words.
 * It is still a page: "5,270.00" at the end of one line and "1800" at the start of
 * the next are no number, as they might be in what a person writes. Nor is a CUSIP
 * that the page named and the words alone do not.
 */
export async function messageText(
  tokenizer: Tokenizer,
  text: string,
  context: string,
): Promise<string> {
  if (!DOCUMENT.test(text)) return tokenizer.text(text, context);
  const whole = (value: string) => isWhole(value) && !cusipValid(value);
  return tokenizer.settled(async () =>
    inColumns(text, await tokenizer.spans(text, { boxed: [], whole })),
  );
}
