/*
 * What reading a file gives back, whoever read it: a PDF's text layer, its form
 * fields, or OCR of a picture. Everything after a reader works on these words
 * and their places, so it does not matter where they came from.
 *
 * A reader runs on this computer and sends nothing anywhere. What it cannot read
 * safely it refuses, with one of the reasons below and nothing from the file: an
 * error's own message may quote the document, so it is never passed on.
 */

/* A word and its box in points, from the page's top-left corner, y down. */
export interface Word {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /* Read from a picture, where a digit can be taken for a letter. A text layer says what it means. */
  ocr?: true;
  /* Hard to read, so it may be wrong. The model is told, and asks the taxpayer. */
  unsure?: true;
}

export interface Page {
  /* From 1, in the file. */
  number: number;
  width: number;
  height: number;
  words: Word[];
  /* What stands on the page and is not among its words. */
  notes?: Note[];
}

export interface UnreadPage {
  number: number;
  refused: Refusal;
}

export interface ReadDocument {
  pages: Array<Page | UnreadPage>;
}

export type DocumentRead = ReadDocument | { refused: Refusal };

/* How much of a file is read. The pages past it are named as not read. */
export interface Limits {
  pages: number;
  /* Of those, the ones that are pictures: OCR takes seconds for each. */
  pictures: number;
}

/* What the model is told of a page that was read in part. */
export const NOTES = {
  picture: "This page also has a picture that was not read.",
  damaged: "This page is damaged, so a part of it may be missing.",
} as const;
export type Note = keyof typeof NOTES;

/* Why nothing of a file or a page is passed on, and what the taxpayer can do. */
export const REFUSALS = {
  type: "This type of file can't be read here. A PDF, JPEG, PNG or WebP can.",
  link: "It is a link, not a file.",
  damaged: "The file is damaged, or it is not what its name says.",
  password: "The file is password-protected. An unlocked copy can be read.",
  xfa: "It is a form that only Adobe Reader can open. Printed to a new PDF, it can be read.",
  picture:
    "It is a picture that is too hard to read safely. A sharper one may work: in good light, from straight above, with the page filling the picture.",
  empty: "No print was found on it. If it is not blank, a darker copy may work.",
  limit: "The file is too long to read in one go. The rest can be uploaded as a file of its own.",
  crowded: "It holds more names and numbers than a page of a tax document can.",
  failed:
    "It could not be read this time. It may work when it is sent again, or as a clearer or smaller copy.",
} as const;
export type Refusal = keyof typeof REFUSALS;
