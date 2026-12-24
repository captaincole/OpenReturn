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

/* What a scan makes of the edge of a box: "| 0070-4419". */
const EDGE = /^(?:[|~_*\u2018] )*/;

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

/*
 * The block whose last line stands closest above this one, no further than three
 * lines. In a column of a table that is the row before, and a cell between may be empty.
 */
function above(blocks: Block[], block: Block): Block | undefined {
  const [first] = block;
  let best: Block | undefined;
  for (const each of blocks) {
    const last = each.at(-1)!;
    const gap = first.y0 - last.y1;
    const reach = last.x0 === first.x0 ? 9 : 3;
    if (each === block || gap < -height(last) / 2 || gap > reach * height(first)) continue;
    if (overlaps(last, first) && (!best || last.y1 > best.at(-1)!.y1)) best = each;
  }
  return best;
}

/* Longer lines in one size are prose, and a line of it is no label for the next. */
const LABEL_WORDS = 8;
/* Every word has a digit in it, or is no word: a row of a table. The label of its column stands further up. */
const VALUE = /^(?:(?:\S*\d\S*|[^\s\w]|\w{1,2})(?: |$))+$/;
/* The end of a remark that a narrow box breaks: "Account number (see" and "instructions)". */
const REST = /^[^(]*\)$/;

/*
 * Every value with its label, the closest label first: the line above it in the
 * same print, the lines above it, and what stands to its left. One value may have
 * all three.
 */
export function boxesOf({ text, lines }: Layout): Box[] {
  const textOf = ({ start, end }: Phrase) => text.slice(start, end);
  const edgeOf = (phrase: Phrase) => EDGE.exec(textOf(phrase))![0].length;
  const box = (label: Phrase[], value: Phrase[]): Box => ({
    label: label.map(textOf).join(" "),
    text: value.map((phrase) => textOf(phrase).slice(edgeOf(phrase))).join("\n"),
    starts: value.map((phrase) => phrase.start + edgeOf(phrase)),
  });
  const blocks = blocksOf(lines);
  const isRow = (phrase: Phrase) => VALUE.test(textOf(phrase));
  const isLabel = (phrase: Phrase) => !isRow(phrase) && !REST.test(textOf(phrase));
  const inside = blocks.flatMap((block) =>
    block.slice(1).flatMap((phrase, index) => {
      const label = block
        .slice(0, index + 1)
        .filter(isLabel)
        .at(-1);
      return !label || label.words.length > LABEL_WORDS ? [] : [box([label], [phrase])];
    }),
  );
  const labels = new Map(blocks.map((block) => [block, above(blocks, block)]));
  const under = blocks.flatMap((block) => {
    let label = labels.get(block);
    while (label && !isLabel(label.at(-1)!) && labels.get(label)) label = labels.get(label);
    return label ? [box(label, block)] : [];
  });
  const beside = lines.flatMap((line) =>
    line.slice(1).map((phrase, index) => box([line[index]], [phrase])),
  );
  return [...inside, ...under, ...beside];
}
