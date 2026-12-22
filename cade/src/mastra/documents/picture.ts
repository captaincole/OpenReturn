import type { Refusal, Word } from "./page";

/*
 * Reads the text of a picture: a photo, a scan, a page of a PDF that is an image.
 *
 * No OCR engine is wired in yet, so a picture is refused and its page is named as
 * not read. A misread digit would be filed as if it were on the form, so a
 * picture that reads badly is refused as well: a refusal costs a better scan.
 */

export interface PictureRead {
  /* In points: the height that goes with the width the caller gave. */
  height: number;
  /* Each marked `ocr`, with its place in the picture, not on the page the picture stands on. */
  words: Word[];
}

/* `image` is a PNG, JPEG or WebP; `width` is how wide it is on the page, in points. */
export async function readPicture(
  _image: Uint8Array,
  _width: number,
): Promise<PictureRead | { refused: Refusal }> {
  return { refused: "picture" };
}
