import { useEffect, useRef } from "react";
import type { FilingRecord } from "../core/filingStore";
import type { AppModel } from "../core/state/appModel";
import { chatScreen } from "../viewModels/chatScreen";
import { ChatMessage } from "./chat/ChatMessage";
import { Composer } from "./chat/Composer";
import { ConversationStart } from "./chat/ConversationStart";
import { FileDropArea } from "./chat/FileDropArea";
import { NoModelNotice } from "./chat/NoModelNotice";
import { DeductionReplies } from "./DeductionReplies";
import { DeductionsStrip } from "./DeductionsStrip";
import { UploadCards } from "./UploadCards";
import { useViewModel } from "./useViewModel";

export function ChatWorkspace(props: {
  model: AppModel;
  filing: FilingRecord;
  conversation: "return" | "deductions";
  onOpenSettings: () => void;
  onOpenReturn: () => void;
}) {
  const { model, filing, conversation } = props;
  const [screen, actions] = useViewModel(() => chatScreen(model, filing, conversation));
  const { messages, busy, modelReady, deductions } = screen;
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  return (
    <FileDropArea onFile={actions.attach}>
      {deductions && <DeductionsStrip deductions={deductions} />}
      {!modelReady && <NoModelNotice onOpenSettings={props.onOpenSettings} />}

      {/* Conversation feed — Claude Desktop 15px prose & generous line height */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-[740px] space-y-5">
          {messages.length === 0 && (
            <ConversationStart
              conversation={conversation}
              filingTitle={filing.title}
              onSend={actions.say}
            />
          )}
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              show={screen.show}
              busy={busy}
              onOpenDocument={actions.saveDocument}
            />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Spacious Claude Desktop-style Composer */}
      <div className="border-t px-8 py-4" style={{ background: "var(--bg-toolbar)" }}>
        <div className="mx-auto max-w-[740px]">
          <UploadCards
            cards={screen.uploadCards}
            busy={busy}
            canRead={modelReady}
            onUpload={actions.upload}
            onSkip={actions.skip}
          />
          {deductions && screen.canTapAnswer && (
            <DeductionReplies
              next={deductions.next}
              onSend={actions.say}
              onAnswers={actions.answerLifeQuestions}
              onOpenReturn={props.onOpenReturn}
            />
          )}
          <Composer
            conversation={conversation}
            input={screen.input}
            onInput={actions.write}
            pendingFile={screen.pendingFile}
            onAttach={actions.attach}
            onRemoveFile={() => actions.attach(null)}
            busy={busy}
            onSend={actions.submit}
          />
        </div>
      </div>
    </FileDropArea>
  );
}
