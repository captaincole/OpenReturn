/* The files on the shelf, under the tax year of each. */
import type { ShelfDocument, ShelfReading } from "../../core/documentShelf";
import { DocumentRow } from "./DocumentRow";
import { documentsByYear, readingsPerDocument } from "./shelfGroups";

const HEADING = "text-[12px] font-semibold uppercase tracking-wider";

export function DocumentList(props: {
  documents: ShelfDocument[];
  readings: ShelfReading[];
  /** The facts, in all returns, that came from each document. */
  factCounts: Map<string, number>;
  canAnalyze: boolean;
  onAnalyze: (document: ShelfDocument) => void;
  onRemove: (document: ShelfDocument) => void;
}) {
  const { documents, readings, factCounts } = props;
  const readingsByDocument = readingsPerDocument(readings);
  return (
    <>
      {documentsByYear(documents, readingsByDocument).map((group) => (
        <section key={group.year ?? "unknown"}>
          <div className={`mb-2 ${HEADING}`} style={{ color: "var(--text-tertiary)" }}>
            {group.year ?? "Tax year not known"}
          </div>
          <div
            className="overflow-hidden rounded-xl border"
            style={{ background: "var(--bg-panel)" }}
          >
            {group.documents.map((document) => (
              <DocumentRow
                key={document.id}
                document={document}
                readings={readingsByDocument.get(document.id) ?? []}
                factCount={factCounts.get(document.id) ?? 0}
                canAnalyze={props.canAnalyze}
                onAnalyze={() => props.onAnalyze(document)}
                onRemove={() => props.onRemove(document)}
              />
            ))}
          </div>
        </section>
      ))}

      {documents.length === 0 && (
        <div className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
          No documents yet.
        </div>
      )}
    </>
  );
}
