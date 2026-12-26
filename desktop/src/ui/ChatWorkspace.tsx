import { useEffect, useMemo, useRef, useState } from "react";
import { workSignal } from "../../../cade/src/mastra/returnWork";
import { runAgentTurn } from "../core/agent";
import { cadeAgent } from "../core/cade";
import { saveDocumentAs } from "../core/documentExport";
import type { FilingRecord, FilingStore, RequestedActionRecord } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import { ThreadMemoryStore, type PlanItem } from "../core/memory";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import { DeductionReplies } from "./DeductionReplies";
import { DeductionsStrip } from "./DeductionsStrip";
import { modelErrorText } from "./format";
import { IconUpload } from "./Icons";
import { Markdown } from "./Markdown";
import { UploadCards } from "./UploadCards";

interface DisplayMsg {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
}

export function ChatWorkspace(props: {
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord;
  conversation: "return" | "deductions";
  summary: EngineEvaluationSummary | null;
  requestedActions: RequestedActionRecord[];
  cadeModel: ModelConfig;
  judgeModel: ModelConfig;
  /** False when the chosen provider has no key or address yet. */
  modelReady: boolean;
  onOpenSettings: () => void;
  onOpenReturn: () => void;
  onPlanChanged: (plan: PlanItem[]) => void;
  onStateMutated: () => Promise<EngineEvaluationSummary | null>;
}) {
  const {
    kernel,
    store,
    filing,
    conversation,
    summary,
    requestedActions,
    cadeModel,
    judgeModel,
    modelReady,
    onOpenSettings,
    onOpenReturn,
    onPlanChanged,
    onStateMutated,
  } = props;

  const threadId = `${filing.id}::${conversation}`;
  const memory = useMemo(() => new ThreadMemoryStore(kernel.db), [kernel.db]);
  const [messages, setMessages] = useState<DisplayMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<{
    file: File;
    info: string;
  } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      await memory.ensureTables();
      await memory.ensureThread(threadId, filing.id, conversation);
      const [rows, wm] = await Promise.all([
        memory.listMessages(threadId),
        memory.getWorkingMemory(threadId),
      ]);
      if (!active) return;
      onPlanChanged(wm.plan);
      const mapped: DisplayMsg[] = [];
      for (const row of rows) {
        if (row.role === "tool") {
          mapped.push({
            id: row.id,
            role: "tool",
            content: `${row.toolName ?? "tool"} → ${row.content.slice(0, 140)}`,
          });
        } else if (row.content.trim()) {
          mapped.push({ id: row.id, role: row.role, content: row.content });
        }
      }
      setMessages(mapped);
    })();
    return () => {
      active = false;
    };
  }, [memory, threadId, filing.id, conversation, onPlanChanged]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  async function stageFile(file: File) {
    setPendingAttachment({
      file,
      info: `${file.name} (${Math.round(file.size / 1024)} KB)`,
    });
  }

  /* `card`: the file came through an upload card, not through the composer. */
  async function sendMessage(
    overrideText?: string,
    card?: { file: File; action: RequestedActionRecord },
  ) {
    const text = (overrideText ?? input).trim();
    if ((!text && !pendingAttachment) || busy) return;

    if (!card) setInput("");
    setBusy(true);

    let attachment: { documentId: string; filename: string } | undefined;
    const attached = card ?? pendingAttachment;
    if (!card) setPendingAttachment(null);

    try {
      if (attached) {
        const bytes = new Uint8Array(await attached.file.arrayBuffer());
        const saved = await store.saveUserDocument({
          filingId: filing.id,
          category: "uploads",
          filename: attached.file.name,
          mimeType: attached.file.type || "application/pdf",
          bytes,
        });

        if (card) await store.markActionProcessing(card.action.id, saved.id);

        attachment = { documentId: saved.id, filename: saved.filename };
        await onStateMutated();
      }

      const finalUserText =
        text || `I uploaded ${attached?.file.name ?? "a document"} — please review and record it.`;
      const assistantBubbleId = `stream-${Date.now()}`;

      setMessages((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          role: "user",
          content: attached ? `[Attached ${attached.file.name}]\n${finalUserText}` : finalUserText,
        },
        { id: assistantBubbleId, role: "assistant", content: "" },
      ]);

      const { instructions, registry } = cadeAgent(conversation, memory, threadId);

      await runAgentTurn({
        kernel,
        memory,
        registry,
        model: cadeModel,
        systemPrompt: instructions,
        threadId,
        conversation,
        ctx: { filingId: filing.id, taxYear: filing.taxYear, userId: filing.ownerId },
        userText: finalUserText,
        attachment,
        onEvent: (event) => {
          if (event.type === "text-delta") {
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantBubbleId
                  ? { ...message, content: message.content + event.delta }
                  : message,
              ),
            );
          } else if (event.type === "tool-start") {
            setMessages((prev) => [
              ...prev,
              {
                id: `tool-${event.toolCall.id}`,
                role: "tool",
                content: `${event.toolCall.name}(${JSON.stringify(event.toolCall.arguments)})`,
              },
            ]);
          }
        },
      });

      const wm = await memory.getWorkingMemory(threadId);
      onPlanChanged(wm.plan);
      await onStateMutated();
    } catch (err) {
      if (workSignal(filing.id).aborted) return;
      /* The chat says what to do; the server's own words are for the page's console. */
      console.error("[chat] the turn failed:", err);
      const msg = modelErrorText(err);
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: "assistant", content: `Error: ${msg}` },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="relative flex h-full flex-col overflow-hidden"
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        const file = event.dataTransfer.files?.[0];
        if (file) void stageFile(file);
      }}
    >
      {dragOver && (
        <div
          className="pointer-events-none absolute inset-4 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed"
          style={{
            borderColor: "var(--accent)",
            background: "color-mix(in srgb, var(--bg-canvas) 92%, transparent)",
          }}
        >
          <div className="text-[16px] font-medium" style={{ color: "var(--accent-fg)" }}>
            Drop W-2, 1099, or Form 1098 PDF to attach &amp; vault locally
          </div>
        </div>
      )}

      {conversation === "deductions" && summary && (
        <DeductionsStrip deductions={summary.deductions} />
      )}

      {!modelReady && (
        <div
          className="flex items-center justify-between gap-4 border-b px-6 py-2.5 text-[13.5px]"
          style={{ background: "var(--warning-bg)" }}
        >
          <span>
            No model is connected, so Cade cannot answer. Everything recorded for this return is
            still here.
          </span>
          <button onClick={onOpenSettings} className="desktop-btn h-8 shrink-0 px-3 text-[12.5px]">
            Connect a model
          </button>
        </div>
      )}

      {/* Conversation feed — Claude Desktop 15px prose & generous line height */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-[740px] space-y-5">
          {messages.length === 0 && (
            <div className="rounded-2xl border p-6" style={{ background: "var(--bg-panel)" }}>
              <div className="text-[17px] font-semibold">
                {conversation === "deductions"
                  ? `Deductions for ${filing.title}`
                  : `Cade, your CPA for ${filing.title}`}
              </div>
              <p
                className="mt-1.5 text-[14.5px] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {conversation === "deductions"
                  ? "Walk through mortgage interest, property taxes, charitable giving, and medical expenses to verify whether itemizing beats the standard deduction."
                  : "Drop a W-2, 1099, or 1098 PDF anywhere in this window, or ask Cade what your return still needs. Every fact is stored with a citation and evaluated in the protected engine."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {(conversation === "deductions"
                  ? [
                      "Check my deductions and ask the life questions.",
                      "Should I itemize or take the standard deduction?",
                    ]
                  : [
                      "Check my case state and tell me what's still missing.",
                      "Walk me through my current Form 1040 and CA 540 numbers.",
                      "I have a new W-2 to add.",
                    ]
                ).map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => void sendMessage(prompt)}
                    className="desktop-btn"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) =>
            msg.role === "tool" ? (
              <div
                key={msg.id}
                className="flex items-center gap-2.5 rounded-lg border px-3.5 py-2 font-mono text-[12.5px]"
                style={{ background: "var(--bg-panel)", color: "var(--text-secondary)" }}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: "var(--accent)" }}
                />
                <span className="truncate">{msg.content}</span>
              </div>
            ) : msg.role === "user" ? (
              <div key={msg.id} className="flex justify-end">
                <div
                  className="max-w-[82%] rounded-2xl border px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap"
                  style={{ background: "var(--bg-panel)", borderColor: "var(--border-hairline)" }}
                >
                  {msg.content}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="space-y-1.5">
                <div className="text-[13px] font-semibold" style={{ color: "var(--accent-fg)" }}>
                  Cade
                </div>
                <Markdown onOpenDocument={(id) => void saveDocumentAs(kernel, id)}>
                  {msg.content || (busy ? "Thinking…" : "")}
                </Markdown>
              </div>
            ),
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Spacious Claude Desktop-style Composer */}
      <div className="border-t px-8 py-4" style={{ background: "var(--bg-toolbar)" }}>
        <div className="mx-auto max-w-[740px]">
          <UploadCards
            actions={requestedActions}
            conversation={conversation}
            busy={busy}
            canRead={modelReady}
            onUpload={(action, file) =>
              void sendMessage(`Uploaded ${action.documentType ?? action.title} — ${file.name}`, {
                file,
                action,
              })
            }
            onSkip={(action) =>
              void store.setRequestedActionStatus(action.id, "skipped").then(onStateMutated)
            }
          />
          {conversation === "deductions" &&
            summary &&
            modelReady &&
            !busy &&
            messages.length > 0 && (
              <DeductionReplies
                next={summary.deductions.next}
                onSend={(text) => void sendMessage(text)}
                onOpenReturn={onOpenReturn}
              />
            )}
          {pendingAttachment && (
            <div
              className="mb-2.5 flex items-center justify-between rounded-lg border px-3.5 py-2 text-[13.5px]"
              style={{ background: "var(--bg-canvas)" }}
            >
              <span>Attached: {pendingAttachment.info}</span>
              <button
                onClick={() => setPendingAttachment(null)}
                className="text-[13px] hover:underline"
                style={{ color: "var(--text-tertiary)" }}
              >
                Remove
              </button>
            </div>
          )}

          <form
            className="flex items-center gap-2.5 rounded-xl border p-2 shadow-sm"
            style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <label
              className="desktop-btn h-9 shrink-0 cursor-pointer border-0"
              style={{ background: "var(--bg-panel)" }}
              title="Attach W-2, 1099, or 1098 PDF/image"
            >
              <IconUpload className="h-4 w-4" />
              <span>Attach</span>
              <input
                type="file"
                accept="application/pdf,image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void stageFile(file);
                  event.target.value = "";
                }}
              />
            </label>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={
                conversation === "deductions"
                  ? "Answer Cade's deductions question or list an expense…"
                  : "Reply to Cade, or drop a tax PDF anywhere…"
              }
              className="h-9 flex-1 bg-transparent px-2 text-[15px] outline-none"
              style={{ color: "var(--text-primary)" }}
            />
            <button
              type="submit"
              disabled={busy || (!input.trim() && !pendingAttachment)}
              className="desktop-btn desktop-btn-primary h-9 shrink-0 px-4"
            >
              {busy ? "Working…" : "Send"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
