import type { Figure } from "./figureFile";

/*
 * A chart is one passage: its title, then one row per box. A row is the box
 * word for word, then where each of its arrows goes. The box numbers are
 * ours (the order of the figures file), so a row can name the next box
 * without its text again.
 */

function arrowText(answer: string | undefined, boxNumber: number): string {
  return answer ? `If ${answer}, go to box ${boxNumber}.` : `Then go to box ${boxNumber}.`;
}

/* The chart's rows: the title first, then each box in the order of the file. */
export function figureRows(figure: Figure): string[] {
  const names = Object.keys(figure.boxes);
  const numberOf = (name: string): number => names.indexOf(name) + 1;
  const boxRows = names.map((name) => {
    const label =
      name === figure.start ? `Box ${numberOf(name)} (start here)` : `Box ${numberOf(name)}`;
    const arrows = figure.arrows
      .filter((arrow) => arrow.from === name)
      .map((arrow) => arrowText(arrow.answer, numberOf(arrow.to)));
    return [`${label}: ${figure.boxes[name]}`, ...arrows].join(" ");
  });
  return [figure.title, ...boxRows];
}
