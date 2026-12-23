import type { Layout, Phrase } from "./layout";

const textOf = ({ words }: Phrase) => words.map((word) => word.text).join(" ");

/*
 * What stands over (-1) or under (1) a place of a page's text, line by line, and
 * nothing where a line has a gap there. By the places on the page: small print is
 * wider in the text than on paper, and shifts what stands beside it.
 */
export function* column({ lines }: Layout, place: number, way: 1 | -1) {
  const holds = (phrase: Phrase) => phrase.start <= place && place < phrase.end;
  const at = lines.findIndex((line) => line.some(holds));
  const cell = lines[at]?.find(holds);
  if (!cell) return;
  /* A signature's date is a word of a longer phrase: where it stands itself. */
  const { x0, x1 } = cell.words.find((word) => place < word.end) ?? cell;
  for (let row = at + way; lines[row]; row += way) {
    let best: Phrase | undefined;
    let most = 0;
    for (const phrase of lines[row]) {
      const shared = Math.min(x1, phrase.x1) - Math.max(x0, phrase.x0);
      if (shared > most) [best, most] = [phrase, shared];
    }
    yield best && textOf(best);
  }
}
