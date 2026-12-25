/*
 * "Analyze a Return": add a filed 2024 or 2025 return, of anybody, see its picture and
 * ask Cade about it. A studied return is kept apart from the person's own taxes until
 * they say it is their own.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyzeAsFiledReturn } from "../core/documentAnalysis";
import type {
  DocumentShelf,
  ShelfDocument,
  ShelfProfile,
  ShelfReading,
} from "../core/documentShelf";
import { filedReturnIn } from "../core/filedReturn";
import { lastYearPicture } from "../core/lastYearPicture";
import type { ModelConfig } from "../core/llm";
import {
  askAboutReturn,
  StudyChat,
  studyStateOf,
  type StudyMessage,
  type StudyState,
} from "../core/returnStudy";
import type { DesktopKernel } from "../kernel/types";
import { formatBytes, modelErrorText } from "./format";
import { Markdown } from "./Markdown";
import { TaxPictureView } from "./TaxPictureView";

const STUDY: ShelfProfile = "study";

const SAMPLE_QUESTIONS = [
  "Where did the income come from?",
  "Why is the total tax what it is?",
  "Which deductions did they take?",
  "What stands out on this return?",
];

function Notice(props: { children: React.ReactNode }) {
  return (
    <div
      className="rounded-xl border px-4 py-3 text-[13.5px] leading-relaxed"
      style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
    >
      {props.children}
    </div>
  );
}

function StartScreen(props: {
  documents: ShelfDocument[];
  stateOf: (document: ShelfDocument) => StudyState;
  modelReady: boolean;
  /** The model takes the PDF itself, for each question. */
  sendsFile: boolean;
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

      <Notice>
        <strong style={{ color: "var(--text-primary)" }}>Kept apart from your own taxes.</strong> A
        return you add here is not used in any return you prepare, and it does not appear in
        Documents. That changes only when you open it and choose &quot;This is my own return&quot;.
      </Notice>
      <Notice>
        <strong style={{ color: "var(--text-primary)" }}>Where the file goes.</strong>{" "}
        {props.sendsFile
          ? "The file stays on this computer. To read it, and again for each question, the app sends it to Anthropic with everything printed on it, Social Security numbers too. For another person's return, use a copy with the numbers covered."
          : "The file stays on this computer. To read it, the app sends pictures of its pages to the model you chose in Settings, with everything printed on them."}
      </Notice>

      {props.documents.length > 0 && (
        <section>
          <h2
            className="mb-3 text-[12.5px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--text-tertiary)" }}
          >
            Returns you added
          </h2>
          <div
            className="overflow-hidden rounded-xl border"
            style={{ background: "var(--bg-panel)" }}
          >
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
                  <span
                    className="shrink-0 text-[12.5px]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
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
      )}
    </div>
  );
}

function Conversation(props: {
  messages: StudyMessage[];
  answering: string | null;
  error: string | null;
  onAsk: (question: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const busy = props.answering !== null;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [props.messages.length, props.answering]);

  function send(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setDraft("");
    props.onAsk(text);
  }

  return (
    <section className="space-y-4">
      <h2
        className="text-[12.5px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Ask Cade about this return
      </h2>
      {props.messages.length === 0 && !busy && (
        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((question) => (
            <button
              key={question}
              onClick={() => send(question)}
              className="desktop-btn h-8 px-3 text-[13px]"
            >
              {question}
            </button>
          ))}
        </div>
      )}
      {props.messages.map((message) =>
        message.role === "user" ? (
          <div key={message.id} className="flex justify-end">
            <div
              className="max-w-[82%] rounded-2xl border px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap"
              style={{ background: "var(--bg-panel)" }}
            >
              {message.content}
            </div>
          </div>
        ) : (
          <Markdown key={message.id}>{message.content}</Markdown>
        ),
      )}
      {busy &&
        (props.answering ? (
          <Markdown>{props.answering}</Markdown>
        ) : (
          <div className="text-[15px]" style={{ color: "var(--text-tertiary)" }}>
            Cade reads the return…
          </div>
        ))}
      {props.error && (
        <p className="text-[13.5px]" style={{ color: "var(--danger-fg)" }}>
          {props.error}
        </p>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
      >
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send(draft);
            }
          }}
          rows={2}
          placeholder="Ask about a line, a form, or the whole return"
          className="min-h-[52px] flex-1 resize-none rounded-xl border px-3.5 py-2.5 text-[15px] outline-none"
          style={{ background: "var(--bg-panel)" }}
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          className="desktop-btn desktop-btn-primary"
        >
          Ask
        </button>
      </form>
      <div ref={end} />
    </section>
  );
}

function ReturnScreen(props: {
  document: ShelfDocument;
  state: StudyState;
  working: string | null;
  modelReady: boolean;
  canReadFile: boolean;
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
            disabled={!props.modelReady || props.working !== null}
            className="desktop-btn h-8 px-2.5 text-[12.5px]"
          >
            Read again
          </button>
          <button
            onClick={() => setConfirm("own")}
            className="desktop-btn h-8 px-2.5 text-[12.5px]"
          >
            This is my own return
          </button>
          <button
            onClick={() => setConfirm("remove")}
            className="desktop-btn h-8 px-2.5 text-[12.5px]"
          >
            Remove
          </button>
        </div>
      </header>

      {confirm === "own" && (
        <Notice>
          This moves the file to your Documents. A return you prepare for the next tax year can then
          take its figures as last year&apos;s return. The questions you asked here are removed.
          <div className="mt-3 flex gap-2">
            <button
              onClick={props.onMarkOwn}
              className="desktop-btn desktop-btn-primary h-8 px-3 text-[12.5px]"
            >
              Yes, it is my own return
            </button>
            <button onClick={() => setConfirm(null)} className="desktop-btn h-8 px-3 text-[12.5px]">
              Keep it apart
            </button>
          </div>
        </Notice>
      )}
      {confirm === "remove" && (
        <Notice>
          This removes the file, its reading and the questions you asked.
          <div className="mt-3 flex gap-2">
            <button
              onClick={props.onRemove}
              className="desktop-btn h-8 px-3 text-[12.5px]"
              style={{ color: "var(--danger-fg)" }}
            >
              Remove the return
            </button>
            <button onClick={() => setConfirm(null)} className="desktop-btn h-8 px-3 text-[12.5px]">
              Keep
            </button>
          </div>
        </Notice>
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
        <>
          {!props.canReadFile && (
            <Notice>
              The model you chose cannot open the PDF, so Cade answers only from the lines shown
              above. An Anthropic model reads the whole return.
            </Notice>
          )}
          <Conversation
            messages={props.messages}
            answering={props.answering}
            error={props.error}
            onAsk={props.onAsk}
          />
        </>
      )}
    </div>
  );
}

export function AnalyzeView(props: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  model: ModelConfig;
  modelReady: boolean;
  /** Where a return goes when the person says it is their own. */
  ownProfile: ShelfProfile;
  onOpenSettings: () => void;
  /** A return moved to the person's own documents. */
  onMovedToOwn: () => void;
}) {
  const { kernel, shelf, model, modelReady } = props;
  const chat = useMemo(() => new StudyChat(kernel), [kernel]);
  const [documents, setDocuments] = useState<ShelfDocument[]>([]);
  const [readings, setReadings] = useState<ShelfReading[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [messages, setMessages] = useState<StudyMessage[]>([]);
  const [working, setWorking] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [answering, setAnswering] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    const [docs, reads] = await Promise.all([
      shelf.listDocuments(STUDY),
      shelf.listReadings(STUDY),
    ]);
    setDocuments(docs);
    setReadings(reads);
  }, [shelf]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    setMessages([]);
    setError(null);
    if (openId) void chat.list(openId).then(setMessages);
  }, [chat, openId]);

  const stateOf = (document: ShelfDocument) =>
    studyStateOf(
      document,
      readings.filter((reading) => reading.documentId === document.id),
    );
  const open = documents.find((document) => document.id === openId) ?? null;

  async function read(document: ShelfDocument) {
    await analyzeAsFiledReturn({
      kernel,
      shelf,
      model,
      document,
      onStage: (stage) => setWorking(`Reading ${document.filename}: ${stage}`),
    });
    setWorking(null);
    await refresh();
  }

  async function addFile(file: { name: string; bytes: Uint8Array }) {
    setNotice(null);
    try {
      setWorking(`Adding ${file.name}`);
      const added = await shelf.addFile({ profile: STUDY, filename: file.name, bytes: file.bytes });
      await refresh();
      setOpenId(added.document.id);
      if (added.duplicate) setWorking(null);
      else await read(added.document);
    } catch (err) {
      setWorking(null);
      setNotice(`The return was not added: ${modelErrorText(err)}`);
    }
  }

  async function pick() {
    const pickFiles = kernel.blobs.pickFiles;
    if (!pickFiles) {
      fileInput.current?.click();
      return;
    }
    try {
      const picked = await pickFiles({ folder: false, extensions: ["pdf"] });
      const first = picked?.files[0];
      if (first) await addFile(first);
    } catch (err) {
      setNotice(`The return was not added: ${modelErrorText(err)}`);
    }
  }

  async function ask(question: string) {
    if (!open) return;
    const state = stateOf(open);
    if (state.kind !== "ready") return;
    setError(null);
    const asked = await chat.add(open.id, "user", question);
    const conversation = [...messages, asked];
    setMessages(conversation);
    setAnswering("");
    try {
      const answer = await askAboutReturn({
        kernel,
        shelf,
        model,
        document: open,
        reading: state.reading,
        taxYear: state.taxYear,
        messages: conversation,
        onText: setAnswering,
      });
      const answered = await chat.add(open.id, "assistant", answer);
      setMessages([...conversation, answered]);
    } catch (err) {
      setError(modelErrorText(err));
    } finally {
      setAnswering(null);
    }
  }

  async function markOwn(document: ShelfDocument) {
    await chat.clear(document.id);
    await shelf.setProfile(document.id, props.ownProfile);
    setOpenId(null);
    await refresh();
    props.onMovedToOwn();
  }

  async function remove(document: ShelfDocument) {
    await chat.clear(document.id);
    await shelf.remove(document);
    setOpenId(null);
    await refresh();
  }

  return (
    <div className="h-full overflow-y-auto">
      {open ? (
        <ReturnScreen
          key={open.id}
          document={open}
          state={stateOf(open)}
          working={working}
          modelReady={modelReady}
          canReadFile={model.provider === "anthropic"}
          messages={messages}
          answering={answering}
          error={error}
          onBack={() => setOpenId(null)}
          onReadAgain={() => void read(open)}
          onMarkOwn={() => void markOwn(open)}
          onRemove={() => void remove(open)}
          onAsk={(question) => void ask(question)}
        />
      ) : (
        <StartScreen
          documents={documents}
          stateOf={stateOf}
          modelReady={modelReady}
          sendsFile={model.provider === "anthropic"}
          working={working}
          notice={notice}
          onAdd={() => void pick()}
          onDropFile={(file) =>
            void file
              .arrayBuffer()
              .then((buffer) => addFile({ name: file.name, bytes: new Uint8Array(buffer) }))
          }
          onOpen={setOpenId}
          onOpenSettings={props.onOpenSettings}
        />
      )}
      <input
        ref={fileInput}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file)
            void file
              .arrayBuffer()
              .then((buffer) => addFile({ name: file.name, bytes: new Uint8Array(buffer) }));
        }}
      />
    </div>
  );
}
