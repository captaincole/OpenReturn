import { startsOf, type Figure } from "./figureFile";

/*
 * A chart is one passage: its title, its notes, then one row per box that an
 * arrow leaves. A row is the box word for word, then where each arrow goes.
 * A box that no arrow leaves is an outcome: it has no row, and each arrow to
 * it states its text. An arrow to any other box names that box by its label.
 */

// "11. Is the item…", "2a. Will your…", "A Were you employed…": the label a chart prints in a box.
const PRINTED_LABEL_RE = /^(\d{1,2}[a-z]?|[A-Z])\.? /;

function printedLabel(text: string): string | null {
  return PRINTED_LABEL_RE.exec(text)?.[1] ?? null;
}

/*
 * The label of each box that an arrow leaves. The chart's own labels when it
 * prints one in each such box; else our numbers, in the order of the file.
 */
function boxLabels(figure: Figure, asking: readonly string[]): Map<string, string> {
  const printed = asking.map((name) => printedLabel(figure.boxes[name]));
  const allPrinted = printed.every((label) => label !== null);
  return new Map(
    asking.map((name, i) => [name, allPrinted ? (printed[i] as string) : String(i + 1)]),
  );
}

/* The chart's rows: the title, its notes, then each box that an arrow leaves. */
export function figureRows(figure: Figure): string[] {
  const leaves = (name: string) => figure.arrows.filter((arrow) => arrow.from === name);
  const asking = Object.keys(figure.boxes).filter((name) => leaves(name).length > 0);
  const labels = boxLabels(figure, asking);
  const ownLabels = asking.every((name) => printedLabel(figure.boxes[name]) !== null);

  const arrowText = (answer: string | undefined, to: string): string => {
    const label = labels.get(to);
    const lead = answer ? `If ${answer}` : "Then";
    return label ? `${lead}, go to box ${label}.` : `${lead}: ${figure.boxes[to]}`;
  };
  const boxRows = asking.map((name) => {
    const start = startsOf(figure).includes(name);
    const ours = `Box ${labels.get(name)}${start ? " (start here)" : ""}: `;
    const lead = ownLabels ? (start ? "Start here: " : "") : ours;
    const arrows = leaves(name).map((arrow) => arrowText(arrow.answer, arrow.to));
    return [`${lead}${figure.boxes[name]}`, ...arrows].join(" ");
  });
  // A chart of one box has no arrow: the box is the whole chart.
  const rows = boxRows.length > 0 ? boxRows : Object.values(figure.boxes);
  return [figure.title, ...(figure.notes ?? []), ...rows];
}
