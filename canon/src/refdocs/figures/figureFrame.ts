import type { FigureRegion } from "./placeFigures";

/*
 * A chart's words do not reach its borders: a box has a frame, a diamond has
 * points, a line runs to the chart's edge. The picture therefore takes more of
 * the page than the words, on each side up to the nearest other text.
 */

// How far past the chart's words the picture can go.
const MAX_SIDE_POINTS = 48;
const MAX_BOTTOM_POINTS = 60;
// The region's top already has one line of height above the title.
const MAX_TOP_POINTS = 4;
// The picture stops this far from other text.
const CLEAR_POINTS = 2;

const sharesRows = (one: FigureRegion, other: FigureRegion): boolean =>
  other.bottom < one.top && other.top > one.bottom;
const sharesColumns = (one: FigureRegion, other: FigureRegion): boolean =>
  other.left < one.right && other.right > one.left;

/* `words` is where the chart's words sit; `others` is the page's other text and charts. */
export function frameOf(words: FigureRegion, others: readonly FigureRegion[]): FigureRegion {
  const beside = others.filter((other) => sharesRows(words, other));
  const inColumn = others.filter((other) => sharesColumns(words, other));
  const leftText = beside.filter((other) => other.right <= words.left).map((other) => other.right);
  const rightText = beside.filter((other) => other.left >= words.right).map((other) => other.left);
  const textBelow = inColumn.filter((other) => other.top <= words.bottom).map((other) => other.top);
  const textAbove = inColumn
    .filter((other) => other.bottom >= words.top)
    .map((other) => other.bottom);
  return {
    left: Math.max(words.left - MAX_SIDE_POINTS, ...leftText.map((edge) => edge + CLEAR_POINTS)),
    right: Math.min(words.right + MAX_SIDE_POINTS, ...rightText.map((edge) => edge - CLEAR_POINTS)),
    bottom: Math.max(
      words.bottom - MAX_BOTTOM_POINTS,
      ...textBelow.map((edge) => edge + CLEAR_POINTS),
    ),
    top: Math.min(words.top + MAX_TOP_POINTS, ...textAbove.map((edge) => edge - CLEAR_POINTS)),
  };
}
