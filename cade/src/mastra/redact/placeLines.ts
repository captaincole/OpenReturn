import { type Cell, joined, rowsOf } from "./grid";
import { TOKEN_CHAR } from "./idText";

/*
 * Text as an address needs it: each cell of a line (grid.ts) cut into words with their
 * places. In a chat message a line is one cell.
 */

export interface PlaceWord {
  /* Without the punctuation around it: "(Denver," is "Denver". */
  text: string;
  start: number;
  end: number;
  /* What stands right after it, up to the next word: "," or "." or ")". */
  after: string;
}

/* A cell with its words, on a line of the text or in a value of its own. */
export interface PlaceCell extends Cell {
  words: PlaceWord[];
  line: number;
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

/* A line's cells with their words. They are cut into words when they are looked at. */
const HAS_WORD = new RegExp(`[\\p{L}\\d${TOKEN_CHAR}]`, "u");
const withWords = (src: string, cells: Cell[], line: number): PlaceCell[] =>
  cells
    .filter(({ text }) => HAS_WORD.test(text))
    .map((cell) => {
      let words: PlaceWord[] | undefined;
      return {
        ...cell,
        line,
        get words() {
          return (words ??= wordsOf(src, cell.start, cell.start + cell.text.length));
        },
      };
    });
/* The cells of `src` from `start` to `end`, line by line. */
export const wordRowsOf = (src: string, start: number, end = src.length): PlaceCell[][] =>
  rowsOf(src.slice(start, end), start).map((cells, line) => withWords(src, cells, line));
/* The same where a narrow gap parts none (grid.ts). A row that this changes nothing in is itself. */
export const joinedRowsOf = (src: string, rows: PlaceCell[][]): PlaceCell[][] =>
  joined(rows).map((cells, line) =>
    cells.length === rows[line].length ? rows[line] : withWords(src, cells, line),
  );

/* Whether a sentence, a clause or a phrase ends after this word: "St." and "N." only shorten one. */
export const isEnd = ({ text, after }: PlaceWord) =>
  /[,;:!?)"\u201d|]/.test(after) || (after.includes(".") && text.length > 4);
