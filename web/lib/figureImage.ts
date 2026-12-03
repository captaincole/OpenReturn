import { canonUrl } from "./canonBase";

const FIGURE_SLUG_PREFIX = "figure-";

/* The picture of a cited chart (a block of the section `figure-<id>`); null for any other block. */
export function figureImageUrl(citation: { blockId: string; docId: string }): string | null {
  const slug = citation.blockId.split("::")[2] ?? "";
  if (!slug.startsWith(FIGURE_SLUG_PREFIX)) return null;
  const figureId = slug.slice(FIGURE_SLUG_PREFIX.length);
  return canonUrl(
    `/app/refdocs/${encodeURIComponent(citation.docId)}/figures/${encodeURIComponent(figureId)}`,
  );
}
