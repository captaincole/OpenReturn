import { readFile } from "node:fs/promises";
import { z } from "zod";

/*
 * A chart of boxes and arrows cannot be read from a PDF's text: the arrows are
 * drawings, and the boxes of two columns mix. A figures file next to the
 * document's sidecar (`blank.figures.json`) holds the chart as a person read
 * it: each box word for word, and each arrow with its answer.
 */

const arrowSchema = z.object({
  from: z.string(),
  /** The words on the arrow ("Yes", "No", "Family coverage"), as printed; none for an arrow with no word. */
  answer: z.string().optional(),
  to: z.string(),
});

const figureSchema = z.object({
  /** Short and stable: it names the section, `figure-<id>`. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  page: z.number().int().positive(),
  /** The chart's printed title, word for word. */
  title: z.string().min(1),
  /** True when the title also heads other content of the page (a worksheet): it stays in the page's text. */
  keepTitle: z.boolean().optional(),
  /** Text printed with the chart that is not a box: a line under the title, a footnote. Word for word. */
  notes: z.array(z.string().min(1)).optional(),
  /** The box at "Start here"; a list when one figure prints two charts, each with its own start. */
  start: z.union([z.string(), z.array(z.string()).min(1)]),
  /** Box name → the box's text, word for word. */
  boxes: z.record(z.string(), z.string().min(1)),
  /**
   * Boxes whose text is not checked against the page: a box that holds a small
   * table, which cannot be spelled as running text. Their text is as a person
   * reads the box aloud.
   */
  uncheckedBoxes: z.array(z.string()).optional(),
  arrows: z.array(arrowSchema),
});

const figureFileSchema = z.object({ figures: z.array(figureSchema) });

export type FigureArrow = z.infer<typeof arrowSchema>;
export type Figure = z.infer<typeof figureSchema>;

/* The figures file of a source file: `blank.pdf` → `blank.figures.json`. */
export function figuresPathOf(sourcePath: string): string {
  return sourcePath.replace(/\.(pdf|html)$/i, ".figures.json");
}

/* The boxes a reader starts at: one, or one for each chart of the figure. */
export function startsOf(figure: Figure): string[] {
  return typeof figure.start === "string" ? [figure.start] : figure.start;
}

function checkBoxNames(figure: Figure): void {
  const names = new Set(Object.keys(figure.boxes));
  const used = [
    ...startsOf(figure),
    ...(figure.uncheckedBoxes ?? []),
    ...figure.arrows.flatMap((arrow) => [arrow.from, arrow.to]),
  ];
  const unknown = used.find((name) => !names.has(name));
  if (unknown) throw new Error(`figure ${figure.id}: no box is named "${unknown}"`);
  const reached = new Set([...startsOf(figure), ...figure.arrows.map((arrow) => arrow.to)]);
  const alone = [...names].find((name) => !reached.has(name));
  if (alone) throw new Error(`figure ${figure.id}: no arrow goes to box "${alone}"`);
}

export function parseFigureFile(json: string): Figure[] {
  const { figures } = figureFileSchema.parse(JSON.parse(json));
  figures.forEach(checkBoxNames);
  return figures;
}

/* A document with no figures file has no figures. */
export async function loadFigures(sourcePath: string): Promise<Figure[]> {
  let json: string;
  try {
    json = await readFile(figuresPathOf(sourcePath), "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  return parseFigureFile(json);
}
