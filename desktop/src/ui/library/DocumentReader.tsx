/* One document of the library: its passages by section, or the publisher's own PDF. */
import type { LibraryBlock, LibraryDocument, LibrarySection } from "../../kernel/types";
import type { ChartOf } from "../../viewModels/charts";
import type { LibraryScreenActions, OpenDocument } from "../../viewModels/libraryScreen";
import { ChartPicture } from "../ChartPicture";
import { useObjectUrl } from "../useObjectUrl";

function DocumentHeader(props: {
  document: LibraryDocument;
  pdfOpen: boolean;
  error: string | null;
  onClose: () => void;
  onTogglePdf: () => void;
}) {
  const { document } = props;
  return (
    <div className="px-8 pt-5 pb-4">
      <div className="mx-auto max-w-[740px]">
        <button
          onClick={props.onClose}
          className="text-[13.5px] hover:underline"
          style={{ color: "var(--text-secondary)" }}
        >
          ← All documents
        </button>
        <div className="mt-2 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[19px] leading-snug font-semibold">{document.title}</div>
            <div className="mt-0.5 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
              {document.publisher}
              {document.published ? ` · Issued ${document.published}` : ""}
              {document.totalPages > 1 ? ` · ${document.totalPages} pages` : ""}
            </div>
          </div>
          {document.format === "pdf" && document.hasSourceBlob && (
            <button onClick={props.onTogglePdf} className="desktop-btn shrink-0">
              {props.pdfOpen ? "Back to the text" : "Open the PDF"}
            </button>
          )}
        </div>
        {props.error && (
          <div className="mt-3 text-[13.5px]" style={{ color: "var(--danger-fg)" }}>
            {props.error}
          </div>
        )}
      </div>
    </div>
  );
}

function SectionText({ blocks, chartOf }: { blocks: LibraryBlock[] | null; chartOf: ChartOf }) {
  return (
    <div className="flex-1 overflow-y-auto px-8 pb-8">
      <div className="mx-auto max-w-[740px] space-y-4">
        {blocks?.map((block) => (
          <div key={block.blockId} title={block.blockId}>
            <p className="text-[15.5px] leading-[1.7] whitespace-pre-wrap">{block.text}</p>
            <ChartPicture blockId={block.blockId} chartOf={chartOf} />
          </div>
        ))}
        {blocks?.length === 0 && (
          <div className="text-[14.5px]" style={{ color: "var(--text-tertiary)" }}>
            This section has no text.
          </div>
        )}
      </div>
    </div>
  );
}

function SectionList(props: {
  sections: LibrarySection[];
  openId: string | null;
  onOpen: (sectionId: string) => void;
}) {
  return (
    <nav className="w-60 shrink-0 overflow-y-auto border-l py-5 pr-3 pl-4">
      <div
        className="mb-2 px-2 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        In this document
      </div>
      {props.sections.map((sec) => {
        const active = props.openId === sec.sectionId;
        return (
          <button
            key={sec.sectionId}
            onClick={() => props.onOpen(sec.sectionId)}
            className="block w-full rounded-md px-2 py-1.5 text-left text-[13px] leading-snug hover:bg-[var(--bg-hover)]"
            style={{
              color: active ? "var(--accent-fg)" : "var(--text-secondary)",
              fontWeight: active ? 600 : 400,
            }}
          >
            <span className="line-clamp-2">{sec.heading}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function DocumentReader(props: {
  open: OpenDocument;
  chartOf: ChartOf;
  actions: LibraryScreenActions;
}) {
  const { open, actions } = props;
  const { document, sections } = open;
  const pdfUrl = useObjectUrl(open.pdf);
  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <DocumentHeader
          document={document}
          pdfOpen={pdfUrl !== null}
          error={open.problem}
          onClose={actions.closeDocument}
          onTogglePdf={actions.togglePdf}
        />
        {pdfUrl ? (
          <iframe title={document.title} src={pdfUrl} className="h-full w-full flex-1 bg-white" />
        ) : (
          <SectionText blocks={open.blocks} chartOf={props.chartOf} />
        )}
      </div>

      {!pdfUrl && sections.length > 1 && (
        <SectionList sections={sections} openId={open.openSectionId} onOpen={actions.openSection} />
      )}
    </div>
  );
}
