import { TOKEN_CHAR } from "./idText";

/*
 * Text as an address needs it: lines, cut into cells where two spaces part one
 * column from the next, and each cell into words with their places. A cell of a
 * page is a phrase of it; in a chat message a line is one cell.
 */

export interface PlaceWord {
  /* Without the punctuation around it: "(Denver," is "Denver". */
  text: string;
  start: number;
  end: number;
  /* What stands right after it, up to the next word: "," or "." or ")". */
  after: string;
}

export interface Cell {
  words: PlaceWord[];
  /* Which line it is on, and its columns there. */
  line: number;
  left: number;
  right: number;
}

/* A comma ends a word, with a space after it or not, but not inside "1,200". "# 12" is one. */
const PIECE = /(?:# (?=\d)|[^\s,]|,(?=\d))+,?|,/g;
const LEAD = /^["'\u201c(*_[]+/;
/* A token is one word, dealt with already. */
const TAIL = new RegExp(`[^\\p{L}\\d${TOKEN_CHAR}]*$`, "u");
/* "CA94612" is a state and its ZIP code. */
const GLUED = /^([A-Z]{2})(\d{5}(?:-\d{4})?\W*)$/;

function wordOf(piece: string, at: number): PlaceWord {
  const lead = LEAD.exec(piece)?.[0] ?? "";
  const after = TAIL.exec(piece)![0];
  const end = Math.max(lead.length, piece.length - after.length);
  return { text: piece.slice(lead.length, end), start: at + lead.length, end: at + end, after };
}

function wordsOf(src: string, start: number, end: number): PlaceWord[] {
  const words: PlaceWord[] = [];
  for (const { 0: piece, index } of src.slice(start, end).matchAll(PIECE)) {
    const at = start + index;
    const glued = GLUED.exec(piece);
    const word = wordOf(glued ? glued[1] : piece, at);
    const last = words.at(-1);
    /* A dash or a bullet by itself is no word, and parts the ones beside it. */
    if (word.text) words.push(word);
    else if (last) last.after += `;${piece}`;
    if (glued) words.push(wordOf(glued[2], at + 2));
  }
  return words;
}

/* The cells of one line of `src`. */
export function cellsOf(src: string, start: number, end: number, line: number): Cell[] {
  const cells: Cell[] = [];
  for (const { 0: phrase, index } of src.slice(start, end).matchAll(/\S+(?: \S+)*/g)) {
    const at = start + index;
    const words = wordsOf(src, at, at + phrase.length);
    if (words.length > 0) cells.push({ words, line, left: index, right: index + phrase.length });
  }
  return cells;
}

/* Whether a sentence, a clause or a phrase ends after this word: "St." and "N." only shorten one. */
export const isEnd = ({ text, after }: PlaceWord) =>
  /[,;:!?)"\u201d|]/.test(after) || (after.includes(".") && text.length > 4);
