import { useEffect, useMemo, useRef, useState } from "react";
import { runAgentTurn } from "../core/agent";
import {
  buildFullCadeRegistry,
  CADE_DEDUCTIONS_SYSTEM_PROMPT,
  CADE_RETURN_SYSTEM_PROMPT,
} from "../core/cadeTools";
import { LOCAL_USER_ID, type FilingRecord, type FilingStore } from "../core/filingStore";
import type { LlmAttachment, ModelConfig } from "../core/llm";
import { ThreadMemoryStore, type PlanItem } from "../core/memory";
import { rasterizePdfInWebView } from "../core/pdfRasterizer";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import { formatMoney } from "./format";
import { IconUpload } from "./Icons";

interface DisplayMsg {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function ChatWorkspace(props: {
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord;
  conversation: "return" | "deductions";
  summary: EngineEvaluationSummary | null;
  cadeModel: ModelConfig;
  judgeModel: ModelConfig;
  onPlanChanged: (plan: PlanItem[]) => void;
  onStateMutated: () => Promise<EngineEvaluationSummary | null>;
}) {
  const {
    kernel,
    store,
    filing,
    conversation,
    summary,
    cadeModel,
    judgeModel,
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

  async function sendMessage(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if ((!text && !pendingAttachment) || busy) return;

    setInput("");
    setBusy(true);

    let llmAttachment: LlmAttachment | undefined;
    const attached = pendingAttachment;
    setPendingAttachment(null);

    try {
      if (attached) {
        const bytes = new Uint8Array(await attached.file.arrayBuffer());
        await store.saveUserDocument({
          filingId: filing.id,
          category: "uploads",
          filename: attached.file.name,
          mimeType: attached.file.type || "application/pdf",
          bytes,
        });

        const isPdf =
          attached.file.type === "application/pdf" ||
          attached.file.name.toLowerCase().endsWith(".pdf");

        if (isPdf && cadeModel.provider === "anthropic") {
          llmAttachment = {
            filename: attached.file.name,
            mimeType: "application/pdf",
            base64Pages: [uint8ToBase64(bytes)],
            isPdfNative: true,
          };
        } else if (isPdf) {
          const pages = await rasterizePdfInWebView(bytes, 6);
          llmAttachment = {
            filename: attached.file.name,
            mimeType: "image/png",
            base64Pages: pages.map((p) => p.pngBase64),
            isPdfNative: false,
          };
        } else {
          llmAttachment = {
            filename: attached.file.name,
            mimeType: attached.file.type || "image/png",
            base64Pages: [uint8ToBase64(bytes)],
            isPdfNative: false,
          };
        }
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

      const registry = buildFullCadeRegistry({
        kernel,
        store,
        memory,
        threadId,
        conversation,
        judgeModel,
        getSummary: () => summary,
        onStateMutated,
      });

      await runAgentTurn({
        kernel,
        memory,
        registry,
        model: cadeModel,
        systemPrompt:
          conversation === "deductions" ? CADE_DEDUCTIONS_SYSTEM_PROMPT : CADE_RETURN_SYSTEM_PROMPT,
        threadId,
        conversation,
        ctx: { filingId: filing.id, taxYear: filing.taxYear, userId: LOCAL_USER_ID },
        userText: finalUserText,
        attachment: llmAttachment,
        onEvent: (event) => {
          if (event.type === "text-delta") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantBubbleId ? { ...m, content: m.content + event.delta } : m,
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
      const msg = err instanceof Error ? err.message : String(err);
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: "assistant", content: `Error: ${msg}` },
      ]);
    } finally {
      setBusy(false);
    }
  }

  const fedDed = summary?.deductions.comparison.federal;
  const caDed = summary?.deductions.comparison.ca;

  return (
    <div
      className="relative flex h-full flex-col overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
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

      {/* Deductions conversation top comparison strip */}
      {conversation === "deductions" && summary && (
        <div className="border-b px-6 py-4" style={{ background: "var(--bg-inspector)" }}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 text-[14px]">
              <div>
                <span style={{ color: "var(--text-tertiary)" }}>Federal: </span>
                <span className="font-semibold uppercase" style={{ color: "var(--accent-fg)" }}>
                  {fedDed?.recommendation ?? "pending"}
                </span>
                <span className="tabular-nums ml-2" style={{ color: "var(--text-secondary)" }}>
                  Std {formatMoney(fedDed?.standard)} vs Item {formatMoney(fedDed?.itemized)}
                </span>
              </div>
              <div>
                <span style={{ color: "var(--text-tertiary)" }}>California: </span>
                <span className="font-semibold uppercase" style={{ color: "var(--accent-fg)" }}>
                  {caDed?.recommendation ?? "pending"}
                </span>
                <span className="tabular-nums ml-2" style={{ color: "var(--text-secondary)" }}>
                  Std {formatMoney(caDed?.standard)} vs Item {formatMoney(caDed?.itemized)}
                </span>
              </div>
            </div>
            <div className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
              Next step:{" "}
              <span className="font-mono font-medium" style={{ color: "var(--text-primary)" }}>
                {summary.deductions.next.step}
              </span>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {summary.deductions.items.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[13px]"
                style={{ background: "var(--bg-canvas)", color: "var(--text-secondary)" }}
              >
                <span>{item.title}</span>
                {item.amount != null && (
                  <span className="tabular-nums font-semibold" style={{ color: "var(--text-primary)" }}>
                    {formatMoney(item.amount)}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Conversation feed — Claude Desktop 15px prose & generous line height */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-[740px] space-y-5">
          {messages.length === 0 && (
            <div className="rounded-2xl border p-6" style={{ background: "var(--bg-panel)" }}>
              <div className="text-[17px] font-semibold">
                {conversation === "deductions"
                  ? "Deductions Review with Cade"
                  : `Cade CPA — ${filing.title}`}
              </div>
              <p className="mt-1.5 text-[14.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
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
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--accent)" }} />
                <span className="truncate">{msg.content}</span>
              </div>
            ) : msg.role === "user" ? (
              <div key={msg.id} className="flex justify-end">
                <div
                  className="max-w-[82%] whitespace-pre-wrap rounded-2xl border px-4 py-3 text-[15px] leading-relaxed"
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
                <div className="whitespace-pre-wrap text-[15px] leading-[1.68]">
                  {msg.content || (busy ? "Thinking…" : "")}
                </div>
              </div>
            ),
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Spacious Claude Desktop-style Composer */}
      <div className="border-t px-8 py-4" style={{ background: "var(--bg-toolbar)" }}>
        <div className="mx-auto max-w-[740px]">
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
            onSubmit={(e) => {
              e.preventDefault();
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
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void stageFile(file);
                  e.target.value = "";
                }}
              />
            </label>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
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
