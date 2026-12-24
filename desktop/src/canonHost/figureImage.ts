/*
 * The picture of a chart, cut from the publisher's page when the library was built. Search
 * and Canon read the chart's words; a person sees the chart. Read as hex text, because the
 * kernel's library query returns rows of text and numbers.
 */
import { getLibraryDb } from "./libraryDb";

const FIGURE_SECTION = "figure-";

/** The chart that a block id names ("<doc>::sec::figure-<id>::b01"); null for any other block. */
export function figureOf(blockId: string): { docId: string; figureId: string } | null {
  const [docId, , section = ""] = blockId.split("::");
  if (!section.startsWith(FIGURE_SECTION)) return null;
  return { docId, figureId: section.slice(FIGURE_SECTION.length) };
}

function bytesOfHex(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++)
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

/** The PNG of a chart, or null when the library file has none. */
export async function figureImage(blockId: string): Promise<Blob | null> {
  const figure = figureOf(blockId);
  if (!figure) return null;
  const { rows } = await getLibraryDb("corpus").execute({
    sql: `SELECT hex(image) AS image FROM ref_figures WHERE doc_id = ? AND figure_id = ?`,
    args: [figure.docId, figure.figureId],
  });
  const hex = rows[0]?.image;
  return typeof hex === "string" ? new Blob([bytesOfHex(hex)], { type: "image/png" }) : null;
}
