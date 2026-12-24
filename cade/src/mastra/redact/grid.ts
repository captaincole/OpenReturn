/*
 * What stands over and under each other, in a text that keeps its columns or on a page
 * (rowsOn in documents/layout.ts). The rules for names, dates and addresses all look for a
 * label or a value this way.
 */

/* A piece of a line between wide gaps, and where its line has it: in characters, or in points on a page. */
export interface Cell {
  text: string;
  /* Where it starts in the text. */
  start: number;
  from: number;
  to: number;
}

/*
 * Where a value in a piece of print begins and ends: a bullet, a quote, a bracket or a pen's
 * tick by it is none of it, "(Dana Whitfield)", nor is the number of its row in a list.
 */
export const OPENING = "(?:[^\\p{L}\\p{N}\\p{Co}\\s$(.,:;|-]|\\((?!\\d)|-(?= ))";
const LEAD = new RegExp(`^\\s*(?:${OPENING}\\s*)*`, "u");
const NUMBERED = new RegExp(`${LEAD.source}(?:(?:Line )?\\(?\\d{1,3}[.):,]? +(?=\\p{Lu}))?`, "u");
export function bare(text: string, inList = false) {
  const lead = (inList ? NUMBERED : LEAD).exec(text)![0].length;
  return { lead, value: text.slice(lead).replace(/[^\p{L}\p{N}\p{Co}]+$/u, "") };
}

/* The cells of each line of a text that starts at `at`. An empty line is a row with none. */
export function rowsOf(text: string, at = 0): Cell[][] {
  let start = at;
  return text.split("\n").map((line) => {
    const cells = [...line.matchAll(/\S+(?: \S+)*/g)].map(({ index, 0: piece }) => ({
      text: piece,
      start: start + index,
      from: index,
      to: index + piece.length,
    }));
    start += line.length + 1;
    return cells;
  });
}

/*
 * The same rows with the cells of a line as one where a narrow gap parts them and no column of
 * the lines over and under it begins: "FORT COLLINS CO  80524", "2417  LARKSPUR RD". A slip of
 * the space bar, or the two spaces the post office asks for before a ZIP code, makes no column.
 */
const NARROW = 6;
/*
 * A line of an address set wide, "Fort  Collins,  CO  80524": every word by itself with the same
 * gap, and a number before them or a comma among them, which a row of a table has not.
 */
const gapsOf = (cells: Cell[]) =>
  cells.slice(1).map((cell, index) => cell.start - endOf(cells[index]));
const isSetWide = (cells: Cell[]) =>
  cells.length > 2 &&
  cells.every(({ text }) => !text.includes(" ")) &&
  Math.max(...gapsOf(cells)) - Math.min(...gapsOf(cells)) < 2 &&
  (/^\d/.test(cells[0].text) || cells.some(({ text }) => /\p{L},$/u.test(text)));
export function joined(rows: Cell[][]): Cell[][] {
  /* A gap over it, and a cell from one edge. Or as many cells: "Employer  State  Wages" over "Kroger  CO  80524". */
  const isColumn = (over: Cell[] = [], left: Cell, right: Cell, count: number) => {
    const isEdge = (one: number, other: number) =>
      Math.abs(one - other) <= (right.to - right.from) / right.text.length;
    return (
      (count > 2 && over.length === count) ||
      over.some(
        ({ from, to }, index) =>
          index > 0 &&
          over[index - 1].to < right.from &&
          from > left.to &&
          (isEdge(from, right.from) || isEdge(to, right.to)),
      )
    );
  };
  /* The next line, past an empty one. */
  const next = (row: number, way: number) =>
    rows[row + way]?.length ? rows[row + way] : rows[row + 2 * way];
  return rows.map((cells, row) => {
    const beside = isSetWide(cells) ? [] : [next(row, -1), next(row, 1)];
    const out: Cell[] = [];
    for (const cell of cells) {
      const last = out.at(-1);
      /* In characters, also on a page, where a place is in points. */
      const gap = last ? cell.start - endOf(last) : Infinity;
      if (!last || gap > NARROW || beside.some((each) => isColumn(each, last, cell, cells.length)))
        out.push(cell);
      else
        out[out.length - 1] = {
          ...last,
          to: cell.to,
          text: last.text + " ".repeat(gap) + cell.text,
        };
    }
    return out.length < cells.length ? out : cells;
  });
}

/* The row and the columns of what stands from `start` to `end`, and the cell it is in. */
export function placeIn(rows: Cell[][], start: number, end: number) {
  const row = rows.findIndex((cells) => cells.length > 0 && start < endOf(cells.at(-1)!));
  const cell = rows[row]?.find((each) => start < endOf(each));
  if (!cell || start < cell.start) return undefined;
  /* In print letters are not all as wide: its share of the cell is near enough. */
  const unit = (cell.to - cell.from) / cell.text.length;
  const across = (place: number) => cell.from + (place - cell.start) * unit;
  return { row, cell, from: across(start), to: across(end) };
}
const endOf = ({ start, text }: Cell) => start + text.length;

/*
 * Each row over (-1) or under (1) this one, from the closest on, with the first cell that
 * reaches into these columns. A row with a gap there has none.
 */
export function* walk<C extends Cell>(
  rows: C[][],
  row: number,
  { from, to }: Pick<Cell, "from" | "to">,
  way: 1 | -1,
) {
  for (let next = row + way; rows[next]; next += way) {
    const shared = (each: Cell) => Math.min(to, each.to) - Math.max(from, each.from);
    const reaching = rows[next].filter((each) => shared(each) > 0);
    /* A neighbor may reach in a little: a label wider than what is under it. */
    const isUnder = (each: Cell) => shared(each) * 2 >= Math.min(to - from, each.to - each.from);
    const cell = reaching.find(isUnder) ?? reaching[0];
    yield { cell, isEmpty: rows[next].length === 0, row: rows[next] };
  }
}
