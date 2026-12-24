import { isKnown, isSound, type PdfFont, type PdfGlyph, printed } from "./pdfLetters";
import { type Box, boxOf, grown, isInside, type Matrix, meet, multiply, place } from "./pdfPlace";
import { shapesOf } from "./pdfShapes";

/*
 * What a page of a PDF paints, in the order it paints it: letters, filled areas
 * and pictures, each with its place on the page as seen.
 *
 * pdf.js also gives a page's text as runs (`getTextContent`), and leaves out what
 * matters here: whether a letter can be seen, where each one stands, and whether
 * its font says what letter it is. So this follows the page's own instructions, as
 * the part of pdf.js that draws them does.
 */

export interface Glyph {
  text: string;
  /* Whether the font says which letter it is. If not, `text` is a guess, and often a wrong one. */
  known: boolean;
  /* Where its baseline starts, how far it goes along it, and the size of the letters, in points. */
  x: number;
  y: number;
  width: number;
  size: number;
  /* From its start to where the next letter is meant to stand: letters may be spaced out. */
  reach: number;
  /* Where the line goes, in degrees: 0 to the right, 90 down, -90 up the page. */
  angle: number;
  /* The step that painted it. A later step paints over an earlier one. */
  step: number;
  /* "#rrggbb"; none for a pattern. */
  color?: string;
  /* Not painted at all: invisible ink, a layer that is off, outside the page or its frame, too small. */
  hidden: boolean;
}

/* A filled shape. `whole` when it is one color and fills its box, so nothing under it can be seen. */
export interface Area {
  box: Box;
  step: number;
  color?: string;
  whole: boolean;
}

export interface Painting {
  glyphs: Glyph[];
  areas: Area[];
  /* Each image, and each small shape that is no rectangle: a letter may be drawn as one. */
  images: Box[];
  shapes: Box[];
  /* How many lines and outlines are drawn. */
  lines: number;
}

export interface PageSource {
  width: number;
  height: number;
  /* From the PDF's own units to the page as seen, y down. */
  toPage: Matrix;
  operations: { fnArray: number[]; argsArray: unknown[][] };
  codes: Record<string, number>;
  font(name: string): PdfFont | undefined;
  isLayerOn(layer: unknown): boolean;
  /* Annotations whose looks are not read, because their value is. */
  skipped: ReadonlySet<string>;
}

interface State {
  matrix: Matrix;
  /* What may be painted on, at most: a frame's own shape can be smaller than its box. */
  frame: Box;
  fill?: string;
  stroke?: string;
  fillAlpha: number;
  strokeAlpha: number;
  /* Whether paint covers what is under it: not in a mask, not mixed with it. */
  covers: boolean;
  font?: PdfFont;
  size: number;
  letterSpace: number;
  wordSpace: number;
  stretch: number;
  leading: number;
  rise: number;
  mode: number;
}

const FRESH = {
  fill: "#000000",
  stroke: "#000000",
  fillAlpha: 1,
  strokeAlpha: 1,
  covers: true,
  size: 0,
  letterSpace: 0,
  wordSpace: 0,
  stretch: 1,
  leading: 0,
  rise: 0,
  mode: 0,
};
const INVISIBLE = 3;
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/* Smaller print than this is there for a search engine, not for a reader. */
export const TINY = 1.5;
/*
 * A page with more letters or shapes than this is no page of a form. It would fill the
 * memory, or keep the server busy: each letter may be compared with each area. The most
 * a tax form has is 8,000 letters and 1,300 areas.
 */
const MOST = { glyphs: 60_000, areas: 200_000, pairs: 2e8 };
export class TooMuch extends Error {}

/* The name of an instruction, and what it does. */
type Handlers = Record<string, (painter: Painter, args: never[]) => void>;

class Painter implements Painting {
  readonly glyphs: Glyph[] = [];
  readonly areas: Area[] = [];
  readonly images: Box[] = [];
  readonly shapes: Box[] = [];
  lines = 0;
  state: State;
  step = 0;
  /* One entry for each that is open: whether what is in it shows. The two may overlap. */
  readonly layers: boolean[] = [];
  readonly groups: boolean[] = [];
  /* Fonts that name a letter wrongly, so none of their letters can be believed. */
  private readonly unsound = new Set<PdfFont>();
  private readonly fonts: PdfFont[] = [];
  private readonly saved: State[] = [];
  private readonly depths: number[] = [];
  /* In an annotation whose value is known, so that nothing it paints is taken. */
  private isRead = false;
  private framing = false;
  /* The text's own place: the matrix of the line, and how far along it the next letter stands. */
  private line: Matrix = IDENTITY;
  private pen: [along: number, up: number] = [0, 0];
  private lineStart: [along: number, up: number] = [0, 0];

  constructor(readonly source: PageSource) {
    this.state = this.fresh();
  }

  private fresh(): State {
    const { toPage, width, height } = this.source;
    return { ...FRESH, matrix: toPage, frame: [0, 0, width, height] };
  }

  save() {
    this.saved.push({ ...this.state });
  }

  restore() {
    this.state = this.saved.pop() ?? this.state;
  }

  enter(matrix?: ArrayLike<number> | null, frame?: ArrayLike<number> | null) {
    this.save();
    this.transform(matrix);
    this.clip(frame);
  }

  transform(matrix?: ArrayLike<number> | null) {
    if (matrix) this.state.matrix = multiply(this.state.matrix, Array.from(matrix) as Matrix);
  }

  clip(frame?: ArrayLike<number> | null) {
    if (frame) this.state.frame = meet(this.state.frame, boxOf(this.state.matrix, frame));
  }

  /* An annotation starts from the page, whatever the page left open, and has its own look. */
  annotate(id: string, frame: number[], toFrame: number[], turn: number[]) {
    this.depths.push(this.saved.length);
    this.save();
    this.state = this.fresh();
    this.clip(frame);
    this.transform(toFrame);
    this.transform(turn);
    this.isRead = this.source.skipped.has(id);
  }

  endAnnotation() {
    this.saved.length = (this.depths.pop() ?? 0) + 1;
    this.restore();
    this.isRead = false;
  }

  startText() {
    this.setLine(IDENTITY);
  }

  setLine(matrix: ArrayLike<number>) {
    this.line = Array.from(matrix) as Matrix;
    this.pen = [0, 0];
    this.lineStart = [0, 0];
  }

  moveText(along: number, up: number) {
    this.lineStart = [this.lineStart[0] + along, this.lineStart[1] + up];
    this.pen = [...this.lineStart];
  }

  startFrame() {
    this.framing = true;
  }

  private isPainted() {
    return !this.isRead && !this.layers.includes(false) && !this.groups.includes(false);
  }

  private glyph(glyph: PdfGlyph) {
    const { font = {}, size, stretch, letterSpace, wordSpace } = this.state;
    const scale = (font.fontMatrix?.[0] ?? 0.001) * size;
    const space = letterSpace + (glyph.isSpace ? wordSpace : 0);
    const down = font.vertical ? (glyph.vmetric?.[0] ?? -1000) * scale : 0;
    const across = font.vertical ? 0 : glyph.width * scale * stretch;
    const text = printed(glyph, font);
    if (!isSound(glyph, font)) this.unsound.add(font);
    if (text && !this.isRead)
      this.print(text, isKnown(glyph, font), [across, down], space * stretch);
    this.pen[0] += font.vertical ? 0 : across + space * stretch;
    this.pen[1] += font.vertical ? down - space : 0;
  }

  private print(text: string, known: boolean, [across, down]: [number, number], space: number) {
    if (this.glyphs.length > MOST.glyphs) throw new TooMuch();
    const { font = {}, matrix, frame, size, stretch, mode, rise } = this.state;
    const look = multiply(matrix, this.line);
    const start = place(look, this.pen[0], this.pen[1] + rise);
    const end = place(look, this.pen[0] + across, this.pen[1] + rise + down);
    const width = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const high = Math.abs(size) * Math.hypot(look[2], look[3]) * tallness(font);
    const isLine = mode % 4 === 1;
    const alpha = isLine ? this.state.strokeAlpha : this.state.fillAlpha;
    const isInFrame = isInside(grown(frame, 1), (start[0] + end[0]) / 2, (start[1] + end[1]) / 2);
    const isPrint = high > TINY || font.isType3Font;
    this.fonts.push(font);
    this.glyphs.push({
      text,
      known,
      x: start[0],
      y: start[1],
      width,
      size: high,
      reach: across ? (width * (across + space)) / across : width,
      angle: angleOf(start, end, look, Math.sign(size * stretch) || 1),
      step: this.step,
      color: isLine ? this.state.stroke : this.state.fill,
      hidden: !this.isPainted() || mode === INVISIBLE || alpha < 0.05 || !isPrint || !isInFrame,
    });
  }

  /* What is known only once the whole page is painted. */
  finish(): Painting {
    if (this.glyphs.length * this.areas.length > MOST.pairs) throw new TooMuch();
    this.glyphs.forEach((glyph, index) => {
      if (this.unsound.has(this.fonts[index])) glyph.known = false;
    });
    return this;
  }

  showText(items: ReadonlyArray<PdfGlyph | number>) {
    const { font, size, stretch } = this.state;
    for (const item of items) {
      if (typeof item === "object") this.glyph(item);
      else if (font?.vertical) this.pen[1] -= (item * size) / 1000;
      else this.pen[0] -= (item * size * stretch) / 1000;
    }
  }

  image(size?: { masked: boolean }) {
    if (!this.isPainted() || this.state.fillAlpha < 0.05) return;
    const box = meet(boxOf(this.state.matrix, [0, 0, 1, 1]), this.state.frame);
    this.images.push(box);
    this.area(box, undefined, !size?.masked && this.state.covers && this.state.fillAlpha > 0.95);
  }

  dot() {
    if (this.isPainted() && this.state.fillAlpha >= 0.05) this.fill([0, 0, 1, 1], true);
  }

  /* `isFull` when the shape fills the box it stands in. */
  private fill(shape: ArrayLike<number>, isFull: boolean): Box {
    const { matrix, frame, fill, fillAlpha, covers } = this.state;
    const box = meet(boxOf(matrix, shape), frame);
    const isUpright = matrix[1] === 0 || matrix[0] === 0;
    this.area(box, fill, isFull && isUpright && covers && fillAlpha > 0.95);
    return box;
  }

  shade() {
    this.area(this.state.frame, undefined, false);
  }

  private area(box: Box, color: string | undefined, whole: boolean) {
    if (this.areas.length > MOST.areas) throw new TooMuch();
    this.areas.push({ box, step: this.step, color, whole });
  }

  /* A path: the shapes in it, each filled, and the frame it sets for what follows. */
  path(how: Fill, path: Float32Array | null, bounds: Float32Array | null) {
    const { isFilled, isDrawn, isEvenOdd } = how;
    if (this.framing && bounds) this.clip(bounds);
    if (this.framing && !path) this.state.frame = [0, 0, 0, 0];
    this.framing = false;
    if (!path || !this.isPainted()) return;
    if (isDrawn) this.lines += 1;
    if (!isFilled || this.state.fillAlpha < 0.05) return;
    const shapes = shapesOf(path);
    for (const { box, corners, isRectangle } of shapes) {
      const own = this.fill(box, isRectangle && shapes.length === 1 && !isEvenOdd);
      if (!isRectangle && corners > 4 && own[3] - own[1] < 40 && own[2] - own[0] < 40)
        this.shapes.push(own);
    }
  }
}

interface Fill {
  isFilled: boolean;
  /* An outline only. */
  isDrawn: boolean;
  isEvenOdd: boolean;
}

type Point = readonly [number, number];

/* The direction of a line of text; a letter without a width goes the way its matrix does. */
function angleOf(start: Point, end: Point, look: Matrix, sign: number): number {
  const [across, down] = [end[0] - start[0], end[1] - start[1]];
  const wide = Math.hypot(across, down) > 0.01;
  const radians = wide ? Math.atan2(down, across) : Math.atan2(look[1] * sign, look[0] * sign);
  return (radians * 180) / Math.PI;
}

/*
 * A font drawn by the PDF itself (Type 3) may count in units of its own. Then its
 * size says nothing, and its letters are as high as its box.
 */
function tallness({ isType3Font, fontMatrix, bbox }: PdfFont): number {
  if (!isType3Font || !fontMatrix || !bbox || fontMatrix[0] === 0.001) return 1;
  return Math.abs((bbox[3] - bbox[1]) * fontMatrix[3]) || 1;
}

/* What becomes of a path. One that is only a frame for what follows has none of these names. */
const PATHS = [
  "stroke",
  "closeStroke",
  "fill",
  "eoFill",
  "fillStroke",
  "eoFillStroke",
  "closeFillStroke",
  "closeEOFillStroke",
];

type PathArgs = [number, [Float32Array | null], Float32Array | null];
type Settings = Array<[name: string, value: unknown]>;
function settings({ state, source }: Painter, [pairs]: [Settings]) {
  for (const [name, value] of pairs) {
    if (name === "ca") state.fillAlpha = value as number;
    if (name === "CA") state.strokeAlpha = value as number;
    if (name === "BM") state.covers = value === "source-over" || value === "Normal";
    if (name === "SMask" && value) state.covers = false;
    if (name === "Font") {
      const [font, size] = value as [string, number];
      state.font = source.font(font);
      state.size = size;
    }
  }
}

const HANDLERS: Handlers = {
  save: (painter) => painter.save(),
  restore: (painter) => painter.restore(),
  transform: (painter, args) => painter.transform(args),
  setGState: (painter, args) => settings(painter, args as unknown as [Settings]),
  beginText: (painter) => painter.startText(),
  setTextMatrix: (painter, [matrix]) => painter.setLine(matrix),
  moveText: (painter, [along, up]) => painter.moveText(along, up),
  setLeadingMoveText: (painter, [along, up]) => {
    painter.state.leading = up;
    painter.moveText(along, up);
  },
  nextLine: (painter) => painter.moveText(0, painter.state.leading),
  setLeading: ({ state }, [leading]) => (state.leading = -leading),
  setCharSpacing: ({ state }, [space]) => (state.letterSpace = space),
  setWordSpacing: ({ state }, [space]) => (state.wordSpace = space),
  setHScale: ({ state }, [percent]) => (state.stretch = percent / 100),
  setTextRise: ({ state }, [rise]) => (state.rise = rise),
  setTextRenderingMode: ({ state }, [mode]) => (state.mode = mode),
  setFont: ({ state, source }, [name, size]) => {
    state.font = source.font(name);
    state.size = size;
  },
  showText: (painter, [items]) => painter.showText(items),
  setFillRGBColor: ({ state }, [color]) => (state.fill = color),
  setStrokeRGBColor: ({ state }, [color]) => (state.stroke = color),
  setFillColorN: ({ state }) => (state.fill = undefined),
  setStrokeColorN: ({ state }) => (state.stroke = undefined),
  clip: (painter) => painter.startFrame(),
  eoClip: (painter) => painter.startFrame(),
  constructPath: (painter, args) => {
    const [code, [path], bounds] = args as unknown as PathArgs;
    const name = PATHS.find((each) => painter.source.codes[each] === code) ?? "";
    const isFilled = /fill/i.test(name);
    painter.path(
      { isFilled, isDrawn: !!name && !isFilled, isEvenOdd: /eo/i.test(name) },
      path,
      bounds,
    );
  },
  shadingFill: (painter) => painter.shade(),
  paintImageXObject: (painter) => painter.image(),
  paintInlineImageXObject: (painter) => painter.image(),
  paintImageMaskXObject: (painter) => painter.image({ masked: true }),
  /* A mask of one dot: how some programs fill a rectangle. */
  paintSolidColorImageMask: (painter) => painter.dot(),
  paintFormXObjectBegin: (painter, [matrix, frame]) => painter.enter(matrix, frame),
  paintFormXObjectEnd: (painter) => painter.restore(),
  /* A group's own matrix is applied by the form in it. One that is a mask paints nothing. */
  beginGroup: (painter, [group]) => {
    painter.save();
    painter.groups.push(!(group as { smask?: unknown }).smask && painter.state.fillAlpha >= 0.05);
  },
  endGroup: (painter) => {
    painter.restore();
    painter.groups.pop();
  },
  beginMarkedContent: (painter) => painter.layers.push(true),
  beginMarkedContentProps: (painter, [tag, layer]) =>
    painter.layers.push(tag !== "OC" || painter.source.isLayerOn(layer)),
  endMarkedContent: (painter) => painter.layers.pop(),
  beginAnnotation: (painter, [id, frame, toFrame, turn]) =>
    painter.annotate(id, frame, toFrame, turn),
  endAnnotation: (painter) => painter.endAnnotation(),
};

export function paintingOf(source: PageSource): Painting {
  const byCode = new Map(
    Object.entries(HANDLERS).map(([name, handle]) => [source.codes[name], handle]),
  );
  const painter = new Painter(source);
  const { fnArray, argsArray } = source.operations;
  fnArray.forEach((code, step) => {
    painter.step = step;
    byCode.get(code)?.(painter, (argsArray[step] ?? []) as never[]);
  });
  return painter.finish();
}
