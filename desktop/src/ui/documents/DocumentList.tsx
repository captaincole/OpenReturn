/* The files on the shelf, under the tax year of each. */
import type { DocumentGroup } from "../../viewModels/documentGroups";
import { DocumentRow } from "./DocumentRow";

const HEADING = "text-[12px] font-semibold uppercase tracking-wider";

export function DocumentList(props: {
  groups: DocumentGroup[];
  canAnalyze: boolean;
  onAnalyze: (documentId: string) => void;
  onRemove: (documentId: string) => void;
}) {
  return (
    <>
      {props.groups.map((group) => (
        <section key={group.year ?? "unknown"}>
          <div className={`mb-2 ${HEADING}`} style={{ color: "var(--text-tertiary)" }}>
            {group.year ?? "Tax year not known"}
          </div>
          <div
            className="overflow-hidden rounded-xl border"
            style={{ background: "var(--bg-panel)" }}
          >
            {group.rows.map((row) => (
              <DocumentRow
                key={row.id}
                row={row}
                canAnalyze={props.canAnalyze}
                onAnalyze={() => props.onAnalyze(row.id)}
                onRemove={() => props.onRemove(row.id)}
              />
            ))}
          </div>
        </section>
      ))}

      {props.groups.length === 0 && (
        <div className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
          No documents yet.
        </div>
      )}
    </>
  );
}
