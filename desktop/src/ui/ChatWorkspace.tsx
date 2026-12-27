import { useEffect, useRef, useState } from "react";
import { saveDocumentAs } from "../core/documentExport";
import type { FilingRecord, FilingStore, RequestedActionRecord } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { PlanItem } from "../core/memory";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { DesktopKernel } from "../kernel/types";
import { ChatMessage } from "./chat/ChatMessage";
import { Composer } from "./chat/Composer";
import { ConversationStart } from "./chat/ConversationStart";
import { FileDropArea } from "./chat/FileDropArea";
import { NoModelNotice } from "./chat/NoModelNotice";
import { useCadeConversation, type AttachedFile } from "./chat/useCadeConversation";
import { DeductionReplies } from "./DeductionReplies";
import { DeductionsStrip } from "./DeductionsStrip";
import { UploadCards } from "./UploadCards";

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
  const { kernel, store, filing, conversation, summary, modelReady, onStateMutated } = props;
  const { messages, busy, send, show } = useCadeConversation(props);
  const [input, setInput] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const deductions = conversation === "deductions" && summary ? summary.deductions : null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  /* `card`: the file came through an upload card, not through the composer. */
  async function sendMessage(overrideText?: string, card?: Required<AttachedFile>) {
    const text = (overrideText ?? input).trim();
    if ((!text && !pendingFile) || busy) return;
    await send(text, card ?? (pendingFile && { file: pendingFile }), () => {
      if (card) return;
      setInput("");
      setPendingFile(null);
    });
  }

  return (
    <FileDropArea onFile={setPendingFile}>
      {deductions && <DeductionsStrip deductions={deductions} />}
      {!modelReady && <NoModelNotice onOpenSettings={props.onOpenSettings} />}

      {/* Conversation feed — Claude Desktop 15px prose & generous line height */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-[740px] space-y-5">
          {messages.length === 0 && (
            <ConversationStart
              conversation={conversation}
              filingTitle={filing.title}
              onSend={(prompt) => void sendMessage(prompt)}
            />
          )}
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              show={show}
              busy={busy}
              onOpenDocument={(id) => void saveDocumentAs(kernel, id)}
            />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Spacious Claude Desktop-style Composer */}
      <div className="border-t px-8 py-4" style={{ background: "var(--bg-toolbar)" }}>
        <div className="mx-auto max-w-[740px]">
          <UploadCards
            actions={props.requestedActions}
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
          {deductions && modelReady && !busy && messages.length > 0 && (
            <DeductionReplies
              next={deductions.next}
              onSend={(text) => void sendMessage(text)}
              onOpenReturn={props.onOpenReturn}
            />
          )}
          <Composer
            conversation={conversation}
            input={input}
            onInput={setInput}
            pendingFile={pendingFile}
            onAttach={setPendingFile}
            onRemoveFile={() => setPendingFile(null)}
            busy={busy}
            onSend={() => void sendMessage()}
          />
        </div>
      </div>
    </FileDropArea>
  );
}
