import type { Word } from "./page";
import { TooMuch } from "./pdfPaint";
import { type Box, boxOf, isInside, type Matrix } from "./pdfPlace";

/*
 * The form fields of a page, as words where the page shows them. A field keeps its
 * value apart from its looks, and the value is taken: the looks may be missing, or
 * hold each digit in a cell of its own.
 *
 * A box to check becomes "[x]" or "[ ]", next to its label. Both say something: a
 * return is read by what is not checked as well.
 */

/* What pdf.js says of an annotation that is a field. */
export interface Annotation {
  id: string;
  subtype?: string;
  rect: number[];
  fieldType?: string | null;
  fieldValue?: string | string[] | null;
  /* The value a box or a radio button has when it is on. */
  exportValue?: string | null;
  buttonValue?: string | null;
  checkBox?: boolean;
  radioButton?: boolean;
  pushButton?: boolean;
  options?: Array<{ exportValue: string | null; displayValue: string | null }>;
  hidden?: boolean;
  password?: boolean;
  textAlignment?: number | null;
  defaultAppearanceData?: { fontSize?: number };
}

/* A field and the lines it shows. One that shows nothing is a field too: what it paints is not read. */
export interface Field {
  annotation: Annotation;
  lines: string[];
}

function isOn({ fieldValue, exportValue, buttonValue }: Annotation): boolean {
  const own = exportValue ?? buttonValue;
  return !!fieldValue && fieldValue !== "Off" && (own == null || own === fieldValue);
}

/* The lines a field shows, or nothing when what it paints says more. */
function linesOf(field: Annotation): string[] | undefined {
  const { fieldType, fieldValue, options = [] } = field;
  if (field.checkBox || field.radioButton) return [isOn(field) ? "[x]" : "[ ]"];
  if (field.pushButton || field.hidden || field.password) return [];
  const values = [fieldValue ?? []].flat();
  if (fieldType === "Ch") {
    const shown = (value: string) => options.find((each) => each.exportValue === value);
    return values.length ? values.map((value) => shown(value)?.displayValue ?? value) : undefined;
  }
  const text = fieldType === "Tx" ? values.join("\n").trim() : "";
  return text ? text.split(/\r\n?|\n/) : undefined;
}

/* A letter is about half as wide as it is high. A line that is too long for its field is set closer. */
const LETTER = 0.5;
const MARGIN = 2;
/* The most that is one line of print. */
const TALL = 14;
function placed(line: string, [left, , right]: Box, middle: number, size: number, align: number) {
  const room = Math.max(1, right - left - 2 * MARGIN);
  const width = Math.min(room, line.length * size * LETTER);
  const start = left + MARGIN + ((room - width) * align) / 2;
  const letter = width / Math.max(1, line.length);
  return [...line.matchAll(/\[ \]|\S+/g)].map((match): Word => ({
    text: match[0],
    x0: start + match.index * letter,
    x1: start + (match.index + match[0].length) * letter,
    y0: middle - size / 2,
    y1: middle + size / 2,
  }));
}

function wordsIn(field: Annotation, lines: string[], box: Box): Word[] {
  const [left, top, right, bottom] = box;
  /* As high as it is drawn: its label may stand anywhere beside it. */
  if (field.checkBox || field.radioButton)
    return [{ text: lines[0], x0: left, y0: top, x1: right, y1: Math.min(bottom, top + TALL) }];
  const room = (bottom - top) / lines.length;
  const size = Math.min(field.defaultAppearanceData?.fontSize || 10, Math.max(4, room * 0.85));
  const step = lines.length > 1 ? Math.min(room, size * 1.2) : room;
  return lines.flatMap((line, index) =>
    placed(line, box, top + step * (index + 0.5), size, field.textAlignment ?? 0),
  );
}

const bare = (text: string) => text.replace(/[\s,]/g, "");

/*
 * What the page itself already prints in a field's place: a form that was flattened
 * and kept its fields, or a cross drawn in an empty box.
 */
function isPrinted(field: Annotation, lines: string[], [x0, y0, x1, y1]: Box, words: Word[]) {
  const box: Box = [x0 - 1, y0 - 1, x1 + 1, y1 + 1];
  const own = words.filter((word) =>
    isInside(box, (word.x0 + word.x1) / 2, (word.y0 + word.y1) / 2),
  );
  if (own.length === 0) return false;
  if (field.checkBox || field.radioButton) return !isOn(field);
  return bare(own.map((word) => word.text).join("")).includes(bare(lines.join("")));
}

/* The fields whose value is known. The others are read from what they paint. */
export function fieldsOf(annotations: Annotation[]): Field[] {
  return annotations
    .filter(({ subtype }) => subtype === "Widget")
    .flatMap((annotation) => {
      const lines = linesOf(annotation);
      return lines ? [{ annotation, lines }] : [];
    });
}

/* The most letters a page has in its fields. A field may hold a book. */
const MOST = 60_000;

/* The words of the fields, but for those the page prints itself. */
export function fieldWords(fields: Field[], toPage: Matrix, words: Word[]): Word[] {
  const letters = fields.flatMap(({ lines }) => lines).reduce((sum, line) => sum + line.length, 0);
  if (letters > MOST) throw new TooMuch();
  return fields.flatMap(({ annotation, lines }) => {
    const box = boxOf(toPage, annotation.rect);
    if (lines.length === 0 || isPrinted(annotation, lines, box, words)) return [];
    return wordsIn(annotation, lines, box);
  });
}
