import { amountsIn } from "../redact/amounts";
import type { Found } from "../redact/idFields";
import { layOut, type Layout, type PlacedWord } from "./layout";
import type { Page, Word } from "./page";
import { contactsMended, misreadContacts } from "./slipContacts";
import { labelsMended } from "./slipLabels";
import { namesByPlace } from "./slipNames";
import { numbersMended, trimmed } from "./slipNumbers";
import { placesMended } from "./slipPlaces";
import { POINTLESS } from "./slipShapes";

/*
 * What OCR misread on a page, mended or hidden before anything is looked for. The
 * rules that hide a value know it by its form and its label, and a slip in either
 * loses it.
 *
 * First the words, each pass on what the last one left: the labels, since every
 * later pass goes by them, then what has a form of its own, the end of an address
 * ("Denver, C0 8O212") and a phone number, an email address or a date. Then the page
 * is laid out, and what can't be mended is found where it stands: a contact, then a
 * number. The numbers come last because the rest of one has no form at all:
 * "720-555-010" after "Phone" would pass for an SSN that lost a digit, and a ZIP
 * code of nine digits for one with its dash in the wrong place.
 *
 * No pass undoes another. A word that was mended reads well to the next one, and
 * what a label called a phone number is taken when the numbers are mended.
 */

export interface Span {
  start: number;
  end: number;
}
export interface Edit extends Span {
  text: string;
  /* Only a point: nothing to ask about. */
  sure?: true;
}

export interface Mended {
  layout: Layout;
  /* What can't be mended, as spans of the layout's text. The surest is last. */
  hidden: Found[];
}

export const overlap = (left: Span, right: Span) =>
  left.start < right.end && left.end > right.start;

/*
 * No amount is touched, by any pass. Its digits go on the return, and "$12,500" has those of a
 * ZIP code. So the words are mended with the amounts off the page, and no pass goes by one
 * either (`wordsMended`); an edit over one is dropped (`edited`), and it is cut out of what is
 * hidden (`besideAmounts`). An amount may still get its point back, and the end of an SSN in
 * its three groups is none: "666 47 3,826".
 */
const SSN = /^\w{3}\W{1,3}\w\w\W{1,3}\d,\d{3}$/;

function besideAmounts(found: Found[], text: string): Found[] {
  const cut = (finds: Found[], amount: Span) =>
    finds.flatMap((find) => {
      if (!overlap(find, amount)) return [find];
      const sides = [trimmed(text, find.start, amount.start), trimmed(text, amount.end, find.end)];
      return sides.flatMap((side) => (side.end - side.start > 1 ? [{ ...find, ...side }] : []));
    });
  return amountsIn(text).reduce(cut, found);
}

/* The layout with these edits in its text, each one word now, and the words under `unsure` marked with them. */
function edited(layout: Layout, wanted: Edit[], unsure: Span[]): Layout {
  let { text } = layout;
  const amounts = amountsIn(text);
  const edits = wanted.filter((edit) => {
    const printed = text.slice(edit.start, edit.end);
    const isAllowed = SSN.test(printed) || POINTLESS.test(printed);
    return isAllowed || !amounts.some((each) => overlap(each, edit));
  });
  for (const { start, end, text: number } of edits) {
    text = text.slice(0, start) + number.padEnd(end - start) + text.slice(end);
  }
  const wordOf = (word: PlacedWord): PlacedWord[] => {
    const edit = edits.find((each) => overlap(word, each));
    if (!edit)
      return [unsure.some((each) => overlap(word, each)) ? { ...word, unsure: true } : word];
    if (word.start > edit.start) return [];
    const end = Math.max(word.end, edit.end);
    const own = { ...word, text: text.slice(word.start, end).trim(), end };
    return [edit.sure ? own : { ...own, unsure: true }];
  };
  const lines = layout.lines.map((line) =>
    line.map((phrase) => ({ ...phrase, words: phrase.words.flatMap(wordOf) })),
  );
  return { text, lines };
}

/* A piece of its box's line, read with a word: "|-Linnea". */
const LINE = /^(?:\|?[-_~=:;]+|\|(?=\p{Lu}))(?=\p{L}{2})/u;
/* A number in groups with dashes has no point or comma, so that is a speck: "666-47-5,279". */
const DASHED = /^\W*(?:\d[\d.,]*-){2,}\d[\d.,]*$/;
const SPECK = /(?<=\d)[.,](?=\d)/g;
/* No word starts so, but an email address may: "lnterest", "lturbide". */
const SMALL_L = /(?<=^[^\p{L}\d]*)l(?=[bcdfghjkmnpqrstvwxz]\p{Ll}{2,}[^\p{L}\d]*$)/u;
function dirtGone(page: Page): Page {
  const clean = (text: string) =>
    DASHED.test(text) ? text.replace(SPECK, "") : text.replace(LINE, "").replace(SMALL_L, "I");
  const words = page.words.map((word) => (word.ocr ? { ...word, text: clean(word.text) } : word));
  return { ...page, words };
}

const WORD_PASSES = [dirtGone, labelsMended, placesMended, contactsMended];
function wordsMended(page: Page): Page {
  const isAmount = ({ text }: Word) => amountsIn(text).length > 0;
  const amounts = page.words.filter(isAmount);
  const others = { ...page, words: page.words.filter((word) => !isAmount(word)) };
  const { words } = WORD_PASSES.reduce((last, pass) => pass(last), others);
  return { ...page, words: [...words, ...amounts] };
}

export function mended(page: Page): Mended {
  if (!page.words.some((word) => word.ocr)) return { layout: layOut(page), hidden: [] };
  const layout = layOut(wordsMended(page));
  const contacts = misreadContacts(layout);
  const { edits, hidden, unsure } = numbersMended(
    layout,
    contacts.filter((contact) => contact.explicit),
  );
  const numbered = edited(layout, edits, [...unsure, ...contacts]);
  const names = namesByPlace(numbered, hidden);
  return {
    layout: edited(numbered, names.edits, []),
    hidden: besideAmounts([...names.hidden, ...contacts, ...hidden], layout.text),
  };
}
