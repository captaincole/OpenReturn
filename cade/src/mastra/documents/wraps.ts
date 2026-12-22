import type { Word } from "./page";

/*
 * A value that a line of prose breaks in two is one value again: the part on the
 * next line moves up to the first. "… identification number 666 47" and "3826, in
 * connection with …" are no number to anyone who reads line by line, so half of
 * an SSN, or all of it, would be sent to the model.
 *
 * Two breaks count. A word goes on after its hyphen ("LN-" and "208-7194",
 * "tax-" and "exempt"), and the three groups of an SSN may part at a space. A
 * column of amounts is left alone: "500-" is how some statements print a loss.
 */

const height = ({ y0, y1 }: Word) => y1 - y0;

/* The phrase right under this one that carries on its text: the same size of print, no gap, no other column. */
function below(phrase: Word[], next: Word[][]): Word[] | undefined {
  const size = height(phrase[0]);
  return next.find((words) => {
    const gap = words[0].y0 - phrase[0].y1;
    return (
      words[0].x0 < phrase.at(-1)!.x1 &&
      phrase[0].x0 < words.at(-1)!.x1 &&
      Math.abs(height(words[0]) - size) < size / 5 &&
      gap > -size / 2 &&
      gap < size
    );
  });
}

/* Whether a word that ends in a hyphen goes on with this one: a word, an SSN, an EIN, a number in three groups. */
function goesOn(head: string, tail: string): boolean {
  if (!/[\p{L}\d]-$/u.test(head) || !/^[\p{L}\d]/u.test(tail)) return false;
  return /\p{L}/u.test(head) || /^\D?(?:\d+-\d+-\d+|\d{2}-\d{7})(?!\d)/.test(head + tail);
}

/* How many words of the next line belong to the SSN that starts at the end of this one. */
function groupsLeft(phrase: Word[], next: Word[]): number {
  const text = (words: Word[]) => words.map((word) => word.text).join(" ");
  const ssn = /(?:^|\s)\d{3} \d{2} \d{4}(?!\d)\S*$/;
  if (/(?:^|\s)\d{3}( \d{2})?$/.test(text(phrase))) {
    const missing = /\d{3} \d{2}$/.test(text(phrase)) ? 1 : 2;
    if (ssn.test(text([...phrase, ...next.slice(0, missing)]))) return missing;
  }
  return 0;
}

/* The lines of a page, each a list of phrases, with every broken value whole on the line it starts on. */
export function unwrapped(rows: Word[][][]): Word[][][] {
  const out = rows.map((phrases) => phrases.map((words) => [...words]));
  out.forEach((phrases, index) => {
    for (const phrase of phrases) {
      const next =
        phrase.length > 0 &&
        below(
          phrase,
          (out[index + 1] ?? []).filter((each) => each.length > 0),
        );
      if (!next) continue;
      const last = phrase.at(-1)!;
      if (goesOn(last.text, next[0].text)) {
        const tail = next.shift()!;
        const marks = last.unsure || tail.unsure ? { unsure: true as const } : {};
        phrase.splice(-1, 1, { ...last, ...marks, text: last.text + tail.text });
      } else {
        const place = { x0: last.x1, x1: last.x1, y0: last.y0, y1: last.y1 };
        const groups = next.splice(0, groupsLeft(phrase, next));
        phrase.push(...groups.map((word) => ({ ...word, ...place })));
      }
    }
  });
  return out
    .map((phrases) => phrases.filter((words) => words.length > 0))
    .filter((row) => row.length > 0);
}
