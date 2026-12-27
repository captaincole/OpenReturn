/* The first screen of "Analyze a Return": add a file, and the returns added before. */
import type { ShelfDocument } from "../../core/documentShelf";
import type { StudyState } from "../../core/returnStudy";
import { formatBytes } from "../format";
import { Notice } from "./Notice";

function AddReturn(props: {
  modelReady: boolean;
  working: string | null;
  notice: string | null;
  onAdd: () => void;
  onDropFile: (file: File) => void;
  onOpenSettings: () => void;
}) {
  return (
    <div
      className="rounded-2xl border border-dashed p-6"
      style={{ background: "var(--bg-panel)" }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = Array.from(event.dataTransfer.files).find((file) =>
          file.name.toLowerCase().endsWith(".pdf"),
        );
        if (file) props.onDropFile(file);
      }}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={props.onAdd}
          disabled={!props.modelReady || props.working !== null}
          className="desktop-btn desktop-btn-primary"
        >
          Add a return (PDF)
        </button>
        <span className="text-[13.5px]" style={{ color: "var(--text-tertiary)" }}>
          or drop it here
        </span>
      </div>
      {!props.modelReady && (
        <p className="mt-3 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
          Reading a return needs a model.{" "}
          <button onClick={props.onOpenSettings} className="underline">
            Connect a model
          </button>
        </p>
      )}
      {props.working && (
        <p className="mt-3 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
          {props.working}
        </p>
      )}
      {props.notice && (
        <p className="mt-3 text-[13.5px]" style={{ color: "var(--danger-fg)" }}>
          {props.notice}
        </p>
      )}
    </div>
  );
}

function AddedReturns(props: {
  documents: ShelfDocument[];
  stateOf: (document: ShelfDocument) => StudyState;
  onOpen: (documentId: string) => void;
}) {
  return (
    <section>
      <h2
        className="mb-3 text-[12.5px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Returns you added
      </h2>
      <div className="overflow-hidden rounded-xl border" style={{ background: "var(--bg-panel)" }}>
        {props.documents.map((document) => {
          const state = props.stateOf(document);
          return (
            <button
              key={document.id}
              onClick={() => props.onOpen(document.id)}
              className="flex w-full items-baseline justify-between gap-4 border-b px-4 py-3 text-left last:border-b-0"
            >
              <span className="text-[14.5px] font-medium">
                {state.kind === "ready" ? state.title : document.filename}
              </span>
              <span className="shrink-0 text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
                {state.kind === "ready"
                  ? `${document.filename} · ${formatBytes(document.sizeBytes)}`
                  : state.kind === "waiting"
                    ? "Not read yet"
                    : "Not read"}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function StartScreen(props: {
  documents: ShelfDocument[];
  stateOf: (document: ShelfDocument) => StudyState;
  modelReady: boolean;
  working: string | null;
  notice: string | null;
  onAdd: () => void;
  onDropFile: (file: File) => void;
  onOpen: (documentId: string) => void;
  onOpenSettings: () => void;
}) {
  return (
    <div className="mx-auto max-w-[860px] space-y-7 px-8 py-10">
      <header>
        <h1 className="text-[28px] font-semibold tracking-tight">Analyze a return</h1>
        <p className="mt-2 text-[15px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Add a filed 2024 or 2025 federal return: your own, a relative&apos;s, or a public
          figure&apos;s. OpenReturn reads it, draws its picture, and Cade answers your questions
          about it.
        </p>
      </header>

      <AddReturn
        modelReady={props.modelReady}
        working={props.working}
        notice={props.notice}
        onAdd={props.onAdd}
        onDropFile={props.onDropFile}
        onOpenSettings={props.onOpenSettings}
      />

      <Notice>
        <strong style={{ color: "var(--text-primary)" }}>Kept apart from your own taxes.</strong> A
        return you add here is not used in any return you prepare, and it does not appear in
        Documents. That changes only when you open it and choose &quot;This is my own return&quot;.
      </Notice>
      <Notice>
        <strong style={{ color: "var(--text-primary)" }}>Where the file goes.</strong> The file
        stays on this computer. The model you connected gets its pages once, to read them into tax
        facts, with everything printed on them. After that, a question sends only those facts, with
        no Social Security number.
      </Notice>

      {props.documents.length > 0 && (
        <AddedReturns documents={props.documents} stateOf={props.stateOf} onOpen={props.onOpen} />
      )}
    </div>
  );
}
