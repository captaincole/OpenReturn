/* One studied return: its picture, the questions about it, and what to do with the file. */
import { useMemo, useState } from "react";
import type { ShelfDocument } from "../../core/documentShelf";
import { filedReturnIn } from "../../core/filedReturn";
import { lastYearPicture } from "../../core/lastYearPicture";
import type { StudyMessage, StudyState } from "../../core/returnStudy";
import { formatBytes } from "../format";
import { TaxPictureView } from "../TaxPictureView";
import { Conversation } from "./Conversation";
import { Notice } from "./Notice";

function ReturnHeader(props: {
  document: ShelfDocument;
  state: StudyState;
  canRead: boolean;
  onReadAgain: () => void;
  onMarkOwn: () => void;
  onRemove: () => void;
}) {
  const { document, state } = props;
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[24px] font-semibold tracking-tight">
          {state.kind === "ready" ? state.title : document.filename}
        </h1>
        <p className="mt-1 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
          {document.filename} · {formatBytes(document.sizeBytes)} · kept apart from your own taxes
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          onClick={props.onReadAgain}
          disabled={!props.canRead}
          className="desktop-btn h-8 px-2.5 text-[12.5px]"
        >
          Read again
        </button>
        <button onClick={props.onMarkOwn} className="desktop-btn h-8 px-2.5 text-[12.5px]">
          This is my own return
        </button>
        <button onClick={props.onRemove} className="desktop-btn h-8 px-2.5 text-[12.5px]">
          Remove
        </button>
      </div>
    </header>
  );
}

function ConfirmOwn(props: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <Notice>
      This moves the file to your Documents. A return you prepare for the next tax year can then
      take its figures as last year&apos;s return. The questions you asked here are removed.
      <div className="mt-3 flex gap-2">
        <button
          onClick={props.onConfirm}
          className="desktop-btn desktop-btn-primary h-8 px-3 text-[12.5px]"
        >
          Yes, it is my own return
        </button>
        <button onClick={props.onCancel} className="desktop-btn h-8 px-3 text-[12.5px]">
          Keep it apart
        </button>
      </div>
    </Notice>
  );
}

function ConfirmRemove(props: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <Notice>
      This removes the file, its reading and the questions you asked.
      <div className="mt-3 flex gap-2">
        <button
          onClick={props.onConfirm}
          className="desktop-btn h-8 px-3 text-[12.5px]"
          style={{ color: "var(--danger-fg)" }}
        >
          Remove the return
        </button>
        <button onClick={props.onCancel} className="desktop-btn h-8 px-3 text-[12.5px]">
          Keep
        </button>
      </div>
    </Notice>
  );
}

export function ReturnScreen(props: {
  document: ShelfDocument;
  state: StudyState;
  working: string | null;
  modelReady: boolean;
  messages: StudyMessage[];
  answering: string | null;
  error: string | null;
  onBack: () => void;
  onReadAgain: () => void;
  onMarkOwn: () => void;
  onRemove: () => void;
  onAsk: (question: string) => void;
}) {
  const { document, state } = props;
  const [confirm, setConfirm] = useState<"own" | "remove" | null>(null);
  const picture = useMemo(
    () =>
      state.kind === "ready"
        ? lastYearPicture(filedReturnIn(state.reading.input)?.facts ?? [], "other")
        : null,
    [state],
  );

  return (
    <div className="mx-auto max-w-[980px] space-y-7 px-8 py-8">
      <button
        onClick={props.onBack}
        className="text-[13.5px]"
        style={{ color: "var(--text-secondary)" }}
      >
        ← All returns
      </button>
      <ReturnHeader
        document={document}
        state={state}
        canRead={props.modelReady && props.working === null}
        onReadAgain={props.onReadAgain}
        onMarkOwn={() => setConfirm("own")}
        onRemove={() => setConfirm("remove")}
      />

      {confirm === "own" && (
        <ConfirmOwn onConfirm={props.onMarkOwn} onCancel={() => setConfirm(null)} />
      )}
      {confirm === "remove" && (
        <ConfirmRemove onConfirm={props.onRemove} onCancel={() => setConfirm(null)} />
      )}

      {props.working && <Notice>{props.working}</Notice>}
      {!props.working && state.kind === "problem" && (
        <Notice>
          <span style={{ color: "var(--danger-fg)" }}>{state.problem}</span>
        </Notice>
      )}
      {!props.working && state.kind === "waiting" && (
        <Notice>This file is not read yet. Press &quot;Read again&quot;.</Notice>
      )}

      {picture && <TaxPictureView data={picture} />}

      {state.kind === "ready" && (
        <Conversation
          messages={props.messages}
          answering={props.answering}
          error={props.error}
          onAsk={props.onAsk}
        />
      )}
    </div>
  );
}
