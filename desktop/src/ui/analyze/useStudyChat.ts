/* The questions about the open return, and the answer Cade writes now. */
import { useEffect, useMemo, useState } from "react";
import type { ModelConfig } from "../../core/llm";
import {
  askAboutReturn,
  StudyChat,
  type StudyMessage,
  type StudyState,
} from "../../core/returnStudy";
import type { DesktopKernel } from "../../kernel/types";
import { modelErrorText } from "../format";

export function useStudyChat(kernel: DesktopKernel, model: ModelConfig, openId: string | null) {
  const chat = useMemo(() => new StudyChat(kernel), [kernel]);
  const [messages, setMessages] = useState<StudyMessage[]>([]);
  const [answering, setAnswering] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMessages([]);
    setError(null);
    if (openId) void chat.list(openId).then(setMessages);
  }, [chat, openId]);

  async function ask(documentId: string, state: StudyState, question: string) {
    if (state.kind !== "ready") return;
    setError(null);
    const asked = await chat.add(documentId, "user", question);
    const conversation = [...messages, asked];
    setMessages(conversation);
    setAnswering("");
    try {
      const answer = await askAboutReturn({
        kernel,
        model,
        reading: state.reading,
        taxYear: state.taxYear,
        messages: conversation,
        onText: setAnswering,
      });
      const answered = await chat.add(documentId, "assistant", answer);
      setMessages([...conversation, answered]);
    } catch (err) {
      setError(modelErrorText(err));
    } finally {
      setAnswering(null);
    }
  }

  return { messages, answering, error, ask, clear: (documentId: string) => chat.clear(documentId) };
}
