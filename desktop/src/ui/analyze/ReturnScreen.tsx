/* One studied return: its picture, the questions about it, and what to do with the file. */
import { useState } from "react";
import type { AnalyzeScreenActions, OpenStudy } from "../../viewModels/analyzeScreen";
import { formatBytes } from "../format";
import { TaxPictureView } from "../TaxPictureView";
import { Conversation } from "./Conversation";
import { Notice } from "./Notice";

const SMALL_BUTTON = "desktop-btn h-8 px-2.5 text-[12.5px]";

function ReturnHeader(props: {
  study: OpenStudy;
  onReadAgain: () => void;
  onMarkOwn: () => void;
  onRemove: () => void;
}) {
  const { study } = props;
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[24px] font-semibold tracking-tight">{study.title}</h1>
        <p className="mt-1 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
          {study.filename} · {formatBytes(study.sizeBytes)} · kept apart from your own taxes
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button onClick={props.onReadAgain} disabled={!study.canRead} className={SMALL_BUTTON}>
          Read again
        </button>
        <button onClick={props.onMarkOwn} disabled={!study.canTakeAway} className={SMALL_BUTTON}>
          This is my own return
        </button>
        <button onClick={props.onRemove} disabled={!study.canTakeAway} className={SMALL_BUTTON}>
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
  study: OpenStudy;
  /** The work that goes on now, in words. */
  working: string | null;
  actions: AnalyzeScreenActions;
}) {
  const { study, working, actions } = props;
  const [confirm, setConfirm] = useState<"own" | "remove" | null>(null);

  return (
    <div className="mx-auto max-w-[980px] space-y-7 px-8 py-8">
      <button
        onClick={actions.close}
        className="text-[13.5px]"
        style={{ color: "var(--text-secondary)" }}
      >
        ← All returns
      </button>
      <ReturnHeader
        study={study}
        onReadAgain={actions.readAgain}
        onMarkOwn={() => setConfirm("own")}
        onRemove={() => setConfirm("remove")}
      />

      {confirm === "own" && (
        <ConfirmOwn onConfirm={actions.markOwn} onCancel={() => setConfirm(null)} />
      )}
      {confirm === "remove" && (
        <ConfirmRemove onConfirm={actions.remove} onCancel={() => setConfirm(null)} />
      )}

      {working && <Notice>{working}</Notice>}
      {!working && study.result === "problem" && (
        <Notice>
          <span style={{ color: "var(--danger-fg)" }}>{study.problem}</span>
        </Notice>
      )}
      {!working && study.result === "waiting" && (
        <Notice>This file is not read yet. Press &quot;Read again&quot;.</Notice>
      )}

      {study.picture && <TaxPictureView data={study.picture} />}

      {study.canAsk && (
        <Conversation
          messages={study.messages}
          answering={study.answering}
          error={study.chatProblem}
          onAsk={actions.ask}
        />
      )}
    </div>
  );
}
