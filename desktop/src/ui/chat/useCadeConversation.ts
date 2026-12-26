/* One conversation with Cade: its stored messages, and the turn that runs now. */
import { useEffect, useMemo, useState } from "react";
import { workSignal } from "../../../../cade/src/mastra/returnWork";
import { runAgentTurn } from "../../core/agent";
import { cadeAgent } from "../../core/cade";
import type { FilingRecord, FilingStore, RequestedActionRecord } from "../../core/filingStore";
import type { ModelConfig } from "../../core/llm";
import { ThreadMemoryStore, type PlanItem } from "../../core/memory";
import type { DesktopKernel } from "../../kernel/types";
import { modelErrorText } from "../format";
import { displayedMessages, showTurnEvent, type DisplayMsg } from "./messages";

export interface AttachedFile {
  file: File;
  /** The upload card the file came through; none when it came through the composer. */
  action?: RequestedActionRecord;
}

interface ConversationOptions {
  kernel: DesktopKernel;
  store: FilingStore;
  filing: FilingRecord;
  conversation: "return" | "deductions";
  cadeModel: ModelConfig;
  onPlanChanged: (plan: PlanItem[]) => void;
  onStateMutated: () => Promise<unknown>;
}

function useStoredMessages(
  memory: ThreadMemoryStore,
  threadId: string,
  { filing, conversation, onPlanChanged }: ConversationOptions,
) {
  const [messages, setMessages] = useState<DisplayMsg[]>([]);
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
      setMessages(displayedMessages(rows));
    })();
    return () => {
      active = false;
    };
  }, [memory, threadId, filing.id, conversation, onPlanChanged]);
  return [messages, setMessages] as const;
}

async function saveAttachment(store: FilingStore, filingId: string, attached: AttachedFile) {
  const bytes = new Uint8Array(await attached.file.arrayBuffer());
  const saved = await store.saveUserDocument({
    filingId,
    category: "uploads",
    filename: attached.file.name,
    mimeType: attached.file.type || "application/pdf",
    bytes,
  });
  if (attached.action) await store.markActionProcessing(attached.action.id, saved.id);
  return { documentId: saved.id, filename: saved.filename };
}

export function useCadeConversation(options: ConversationOptions) {
  const { kernel, store, filing, conversation, cadeModel, onPlanChanged, onStateMutated } = options;
  const threadId = `${filing.id}::${conversation}`;
  const memory = useMemo(() => new ThreadMemoryStore(kernel.db), [kernel.db]);
  const [messages, setMessages] = useStoredMessages(memory, threadId, options);
  const [busy, setBusy] = useState(false);

  async function send(text: string, attached: AttachedFile | null) {
    setBusy(true);
    try {
      const attachment = attached ? await saveAttachment(store, filing.id, attached) : undefined;
      if (attached) await onStateMutated();

      const userText =
        text || `I uploaded ${attached?.file.name ?? "a document"} — please review and record it.`;
      const shownText = attached ? `[Attached ${attached.file.name}]\n${userText}` : userText;
      const replyId = `stream-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: "user", content: shownText },
        { id: replyId, role: "assistant", content: "" },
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
        userText,
        attachment,
        onEvent: (event) => showTurnEvent(event, replyId, setMessages),
      });

      const wm = await memory.getWorkingMemory(threadId);
      onPlanChanged(wm.plan);
      await onStateMutated();
    } catch (err) {
      if (workSignal(filing.id).aborted) return;
      /* The chat says what to do; the server's own words are for the page's console. */
      console.error("[chat] the turn failed:", err);
      const content = `Error: ${modelErrorText(err)}`;
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, role: "assistant", content }]);
    } finally {
      setBusy(false);
    }
  }

  return { messages, busy, send };
}
