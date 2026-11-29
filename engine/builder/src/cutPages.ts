/*
 * A blank form that the FTB or the IRS prints only inside a larger PDF (a
 * worksheet in a publication) is the publication's own pages, cut from the
 * official file. The cut keeps the page objects as they are, with their
 * widgets, the AcroForm and the field scripts, so the fields still fill.
 * The pdf-lib page copy drops the AcroForm, so the cut removes the other
 * pages instead, and then drops the objects that nothing reaches.
 */

import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFObject,
  PDFRef,
  PDFStream,
} from "@cantoo/pdf-lib";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

/* blank.cut.json, next to blank.pdf: where the cut pages come from. */
export interface BlankCut {
  /** The corpus docId of the source document. */
  docId: string;
  sourceUrl: string;
  /** The sha256 of the source PDF, as its corpus sidecar records it. */
  sha256: string;
  /** The pages to keep, 1-based, as the PDF viewer numbers them. */
  pages: number[];
  note: string;
}

export const blankCutPath = (blankPdfPath: string) =>
  resolve(dirname(blankPdfPath), "blank.cut.json");

export function readBlankCut(blankPdfPath: string): BlankCut {
  return JSON.parse(readFileSync(blankCutPath(blankPdfPath), "utf8")) as BlankCut;
}

export const sha256Of = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/*
 * The catalog entries that point into the whole document: the bookmarks, the
 * tag tree, the page the viewer opens at. They name pages the cut removes.
 */
const WHOLE_DOCUMENT_ENTRIES = ["Outlines", "StructTreeRoot", "MarkInfo", "OpenAction"];

function childrenOf(object: PDFObject | undefined): PDFObject[] {
  if (object instanceof PDFRef) return [object];
  if (object instanceof PDFArray) return object.asArray();
  if (object instanceof PDFDict) return [...object.values()];
  if (object instanceof PDFStream) return [...object.dict.values()];
  return [];
}

/* Every indirect object that the trailer reaches. */
function reachableRefs(doc: PDFDocument): Set<string> {
  const { context } = doc;
  const seen = new Set<string>();
  const trailer = context.trailerInfo;
  const pending: PDFObject[] = [trailer.Root, trailer.Info].filter(
    (object): object is PDFObject => object !== undefined,
  );
  while (pending.length > 0) {
    const object = pending.pop();
    if (object instanceof PDFRef) {
      if (seen.has(object.toString())) continue;
      seen.add(object.toString());
      pending.push(...childrenOf(context.lookup(object)));
    } else {
      pending.push(...childrenOf(object));
    }
  }
  return seen;
}

function dropUnreachable(doc: PDFDocument): void {
  const reachable = reachableRefs(doc);
  for (const [ref] of doc.context.enumerateIndirectObjects()) {
    if (!reachable.has(ref.toString())) doc.context.delete(ref);
  }
}

export async function cutPages(sourceBytes: Uint8Array, pages: number[]): Promise<Uint8Array> {
  const doc = await PDFDocument.load(sourceBytes, { updateMetadata: false });
  const keep = new Set(pages.map((page) => page - 1));
  const total = doc.getPageCount();
  const missing = pages.filter((page) => page < 1 || page > total);
  if (missing.length > 0) throw new Error(`pages ${missing.join(", ")} not in a ${total}-page PDF`);
  for (let index = total - 1; index >= 0; index -= 1) {
    if (!keep.has(index)) doc.removePage(index);
  }
  for (const entry of WHOLE_DOCUMENT_ENTRIES) doc.catalog.delete(PDFName.of(entry));
  dropUnreachable(doc);
  return doc.save({ updateFieldAppearances: false });
}
