import { saveDocumentAs } from "../../core/documentExport";
import { draftNote } from "../../core/draftStatus";
import type { UserDocumentRecord } from "../../core/filingStore";
import type { EngineEvaluationSummary } from "../../engine/engineClient";
import type { DesktopKernel } from "../../kernel/types";
import { AttachmentStatus } from "../AttachmentStatus";
import { formatBytes } from "../format";

function DraftNote({ note }: { note: string | null }) {
  if (!note) return null;
  return (
    <div className="mt-0.5 text-[12.5px] font-normal" style={{ color: "var(--warning-fg)" }}>
      {note}
    </div>
  );
}

function RequiredAttachments(props: {
  attachments: EngineEvaluationSummary["attachments"];
  onAttachRequiredDoc: (attachmentKey: string, file: File) => void;
}) {
  const { attachments, onAttachRequiredDoc } = props;
  return (
    <div className="border-b p-5">
      <h3
        className="mb-2.5 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Required Return Attachments ({attachments.length})
      </h3>
      <div className="divide-y rounded-xl border text-[14px]">
        {attachments.map((att) => (
          <div key={att.key} className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              <div className="font-medium">{att.title}</div>
              <div className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                {att.formId}
                {att.about ? ` · ${att.about}` : ""}
              </div>
            </div>
            <AttachmentStatus attachment={att} onAttach={onAttachRequiredDoc} />
          </div>
        ))}
      </div>
    </div>
  );
}

function DocumentsTable(props: {
  kernel: DesktopKernel;
  summary: EngineEvaluationSummary | null;
  documents: UserDocumentRecord[];
  inputsChangedAt: string | null;
}) {
  const { kernel, summary, documents, inputsChangedAt } = props;
  return (
    <table className="w-full text-left text-[14px]">
      <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
        <tr style={{ color: "var(--text-secondary)" }}>
          <th className="px-5 py-2.5 font-medium">Filename</th>
          <th className="px-5 py-2.5 font-medium">Category</th>
          <th className="px-5 py-2.5 text-right font-medium">Size</th>
          <th className="px-5 py-2.5 text-right font-medium">Export</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {documents.length === 0 ? (
          <tr>
            <td
              colSpan={4}
              className="px-5 py-10 text-center"
              style={{ color: "var(--text-tertiary)" }}
            >
              No uploaded or generated documents yet. Attach a PDF in Cade Chat or fill a form PDF
              in Forms &amp; PDFs.
            </td>
          </tr>
        ) : (
          documents.map((doc) => (
            <tr key={doc.id} className="hover:bg-[var(--bg-hover)]">
              <td className="px-5 py-3 font-medium">
                {doc.filename}
                <DraftNote note={draftNote(doc, summary?.forms ?? [], inputsChangedAt)} />
              </td>
              <td className="px-5 py-3 capitalize" style={{ color: "var(--text-secondary)" }}>
                {doc.category}
              </td>
              <td className="px-5 py-3 text-right tabular-nums">{formatBytes(doc.sizeBytes)}</td>
              <td className="px-5 py-3 text-right">
                {kernel.blobs.saveExportPdf && (
                  <button
                    onClick={() => void saveDocumentAs(kernel, doc.id)}
                    className="font-medium hover:underline"
                    style={{ color: "var(--accent-fg)" }}
                  >
                    Save As…
                  </button>
                )}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

export function DocumentsTab(props: {
  kernel: DesktopKernel;
  summary: EngineEvaluationSummary | null;
  documents: UserDocumentRecord[];
  /** The last change of an answer: a PDF filled before it is out of date. */
  inputsChangedAt: string | null;
  onAttachRequiredDoc: (attachmentKey: string, file: File) => void;
}) {
  const { kernel, summary, documents, inputsChangedAt, onAttachRequiredDoc } = props;
  return (
    <div className="space-y-4">
      {summary && summary.attachments.length > 0 && (
        <RequiredAttachments
          attachments={summary.attachments}
          onAttachRequiredDoc={onAttachRequiredDoc}
        />
      )}

      <DocumentsTable
        kernel={kernel}
        summary={summary}
        documents={documents}
        inputsChangedAt={inputsChangedAt}
      />
    </div>
  );
}
