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
import { useShown } from "../useShown";

export function useStudyChat(kernel: DesktopKernel, model: ModelConfig, openId: string | null) {
  const chat = useMemo(() => new StudyChat(kernel), [kernel]);
  const [messages, setMessages] = useState<StudyMessage[]>([]);
  /* The answer being written, for each return: Cade goes on when another one opens. */
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [error, setError] = useState<string | null>(null);

  const isOpen = useShown(openId);

  useEffect(() => {
    setMessages([]);
    setError(null);
    if (!openId) return;
    void chat.list(openId).then((stored) => {
      if (isOpen(openId)) setMessages(stored);
    });
  }, [chat, openId, isOpen]);

  async function ask(documentId: string, state: StudyState, question: string) {
    if (state.kind !== "ready") return;
    const setAnswer = (text: string | null) =>
      setAnswers((earlier) => ({ ...earlier, [documentId]: text }));
    setError(null);
    setAnswer("");
    try {
      const asked = await chat.add(documentId, "user", question);
      const conversation = [...messages, asked];
      if (isOpen(documentId)) setMessages(conversation);
      const answer = await askAboutReturn({
        kernel,
        model,
        reading: state.reading,
        taxYear: state.taxYear,
        messages: conversation,
        onText: setAnswer,
      });
      const answered = await chat.add(documentId, "assistant", answer);
      if (isOpen(documentId)) setMessages([...conversation, answered]);
    } catch (err) {
      if (isOpen(documentId)) setError(modelErrorText(err));
    } finally {
      setAnswer(null);
    }
  }

  const answering = openId ? (answers[openId] ?? null) : null;
  return { messages, answering, error, ask, clear: (documentId: string) => chat.clear(documentId) };
}
