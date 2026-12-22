import type { Layout, Phrase } from "./layout";

/*
 * The boxes of a form, by where things stand: a label, and the value to its
 * right or in the lines below it. A form's text read line by line parts a value
 * from its label when boxes stand side by side; on the page it never does.
 *
 * This only says what stands together. What a value is, the finders decide
 * (redact/find.ts), with the label as its context.
 */

export interface Box {
  /* As printed: "b Employer identification number (EIN)". */
  label: string;
  /* The value's lines, joined by line breaks, and where each starts in the layout's text. */
  text: string;
  starts: number[];
}

const height = ({ y0, y1 }: Phrase) => y1 - y0;
const overlaps = (left: Phrase, right: Phrase) => left.x0 < right.x1 && right.x0 < left.x1;

/* Lines right under each other, in one size, from one left edge: a name and its address. */
type Block = Phrase[];
function continues(block: Block, phrase: Phrase): boolean {
  const last = block.at(-1)!;
  const size = height(last);
  const gap = phrase.y0 - last.y1;
  return (
    Math.abs(phrase.x0 - block[0].x0) < size / 2 &&
    Math.abs(height(phrase) - size) < size / 5 &&
    gap > -size / 2 &&
    gap < size
  );
}

function blocksOf(lines: Phrase[][]): Block[] {
  const blocks: Block[] = [];
  for (const phrase of lines.flat()) {
    const block = blocks.find((each) => continues(each, phrase));
    if (block) block.push(phrase);
    else blocks.push([phrase]);
  }
  return blocks;
}

const textOf = ({ words }: Phrase) => words.map((word) => word.text).join(" ");

/* The block whose last line stands closest above this one, no further than three lines. */
function above(blocks: Block[], block: Block): Block | undefined {
  const [first] = block;
  let best: Block | undefined;
  for (const each of blocks) {
    const last = each.at(-1)!;
    const gap = first.y0 - last.y1;
    if (each === block || gap < -height(last) / 2 || gap > 3 * height(first)) continue;
    if (overlaps(last, first) && (!best || last.y1 > best.at(-1)!.y1)) best = each;
  }
  return best;
}

export function boxesOf({ lines }: Layout): Box[] {
  const blocks = blocksOf(lines);
  const boxes: Box[] = [];
  for (const block of blocks) {
    const label = above(blocks, block);
    if (!label) continue;
    boxes.push({
      label: label.map(textOf).join(" "),
      text: block.map(textOf).join("\n"),
      starts: block.map((phrase) => phrase.start),
    });
  }
  for (const line of lines) {
    for (const [index, phrase] of line.entries()) {
      if (index === 0) continue;
      boxes.push({ label: textOf(line[index - 1]), text: textOf(phrase), starts: [phrase.start] });
    }
  }
  return boxes;
}
