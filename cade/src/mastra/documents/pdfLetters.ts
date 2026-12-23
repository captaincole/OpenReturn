/*
 * Which letter a glyph is. A PDF's font draws shapes by number and may say, in a map
 * of its own, which letter each number stands for. Without that map, or with a false
 * one, a page that reads "Tara" gives "7DUD" as its text, and no digit at all.
 */

/* The parts of pdf.js's own objects this needs. */
export interface PdfGlyph {
  unicode: string;
  width: number;
  originalCharCode: number;
  isSpace: boolean;
  vmetric?: number[] | null;
}
export interface PdfFont {
  name?: string;
  isType3Font?: boolean;
  vertical?: boolean;
  fontMatrix?: number[];
  bbox?: number[];
  /* The map from number to letter. pdf.js makes one up for a font without: it has a first and a last number. */
  toUnicode?: { _map?: string[]; firstChar?: number };
}

/* The marks a form is ticked with, and the empty boxes: one look for each, the one of a form field. */
const TICKS = /^[\u2611\u2612\u2713-\u2718\u2327]$/;
const EMPTY = /^[\u2610\u25a1\u25fb\u2751\u274f-\u2752]$/;

/* Two fonts of symbols that say nothing of what they draw. A tick in one of them has the number of a "4". */
const SYMBOLS: Array<[name: RegExp, letters: Record<number, string>]> = [
  [
    /zapf|^(?:\w+\+)?(?:itc)?dingbats/i,
    {
      ...{ 0x33: "\u2713", 0x34: "\u2714", 0x35: "\u2715", 0x36: "\u2716", 0x37: "\u2717" },
      ...{ 0x38: "\u2718", 0x48: "\u2605", 0x6c: "\u25cf", 0x6e: "\u25a0", 0x6f: "\u274f" },
      ...{ 0x70: "\u2750", 0x71: "\u2751", 0x72: "\u2752", 0x73: "\u25b2", 0x74: "\u25bc" },
      ...{ 0x75: "\u25c6" },
    },
  ],
  [
    /wingdings(?![- ]?[23])/i,
    {
      ...{ 0x6c: "\u25cf", 0x6e: "\u25a0", 0x6f: "\u25a1", 0x71: "\u2751", 0x72: "\u2752" },
      ...{ 0x78: "\u2612", 0x9f: "\u2022", 0xa7: "\u25aa", 0xa8: "\u25fb", 0xd8: "\u27a2" },
      ...{ 0xe0: "\u2192", 0xf0: "\u21e8", 0xfb: "\u2717", 0xfc: "\u2713", 0xfd: "\u2612" },
      ...{ 0xfe: "\u2611" },
    },
  ],
];

const symbol = ({ originalCharCode }: PdfGlyph, { name = "" }: PdfFont): string | undefined =>
  SYMBOLS.find(([font]) => font.test(name))?.[1][originalCharCode & 0xff];

/* A letter that is none: a private number, a sign for "unknown", a control code. */
const PRIVATE = /[\ue000-\uf8ff\ufffd\ufffe\uffff]/;
const CONTROL = /[\u0000-\u0008\u000e-\u001f\u007f-\u009f]/;

/*
 * A glyph as text. A soft hyphen that has a width is printed: some PDFs write an SSN
 * with it. Other marks of its kind have no look at all.
 */
export function printed(glyph: PdfGlyph, font: PdfFont): string {
  const text = symbol(glyph, font) ?? glyph.unicode;
  if (TICKS.test(text)) return "[x]";
  if (EMPTY.test(text)) return "[ ]";
  if (/^\p{Cf}+$/u.test(text)) return text === "\u00ad" && glyph.width > 0 ? "-" : "";
  return text.replace(/[\ufb00-\ufb06]/g, (letters) => letters.normalize("NFKC"));
}

export function isKnown(glyph: PdfGlyph, font: PdfFont): boolean {
  if (symbol(glyph, font)) return true;
  if (PRIVATE.test(glyph.unicode) || CONTROL.test(glyph.unicode)) return false;
  return !font.toUnicode || font.toUnicode._map?.[glyph.originalCharCode] !== undefined;
}

/*
 * A font that prints a control code numbers its shapes its own way, and so what looks
 * like a letter of it is none either ("7DUD" for "Tara"). Some files hide this behind
 * a map that gives every number as its own letter.
 */
export function isSound(glyph: PdfGlyph, { toUnicode }: PdfFont): boolean {
  const isItself = (code: number) => toUnicode?._map?.[code] === String.fromCharCode(code);
  return !(CONTROL.test(glyph.unicode) && glyph.width > 0) && !(isItself(3) && isItself(19));
}
