/* The passages a search found. */
import type { LibraryHit } from "../../canonHost/librarySearch";
import { LawCitation } from "../LawCitation";

export function SearchHits(props: {
  hits: LibraryHit[];
  query: string;
  onClose: () => void;
  onOpenLaw: (citation: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div
        className="flex items-center justify-between gap-3 text-[14px]"
        style={{ color: "var(--text-secondary)" }}
      >
        <span>
          {props.hits.length} passages found for &ldquo;{props.query.trim()}&rdquo;
        </span>
        <button type="button" onClick={props.onClose} className="hover:underline">
          Back to the documents
        </button>
      </div>
      {props.hits.map((hit) => (
        <article
          key={hit.blockId}
          className="rounded-xl border p-4"
          style={{ background: "var(--bg-panel)" }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="text-[14.5px] font-semibold" style={{ color: "var(--accent-fg)" }}>
              <LawCitation blockId={hit.blockId} onOpen={props.onOpenLaw}>
                {hit.citation}
              </LawCitation>
            </div>
          </div>
          <p
            className="max-w-[820px] text-[14.5px] leading-relaxed whitespace-pre-wrap"
            style={{ color: "var(--text-primary)" }}
          >
            {hit.text.slice(0, 750)}
            {hit.text.length > 750 ? "…" : ""}
          </p>
        </article>
      ))}
    </div>
  );
}
