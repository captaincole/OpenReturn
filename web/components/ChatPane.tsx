"use client";

import { type ChatMessage, useAppShell } from "@/components/AppShell";
import { DeductionReplies } from "@/components/DeductionReplies";
import { Markdown } from "@/components/Markdown";
import { PlanRail } from "@/components/PlanRail";
import { useStickToBottom } from "@/components/useStickToBottom";
import { cn } from "@/lib/cn";
import { type SentFile } from "@/lib/documents";
import { type TaxReturn } from "@/lib/returns";
import { withoutCutToken, withValues } from "@/lib/tokens";
import { type FormEvent, useEffect, useRef, useState } from "react";

interface ChatPaneProps {
  activeReturn: TaxReturn;
}

export function ChatPane({ activeReturn }: ChatPaneProps) {
  const { messages, cadeBusy, mobilePane, conversation, state } = useAppShell();
  const scrollRef = useRef<HTMLDivElement>(null);

  const isPlaceholder = !activeReturn.realDataAvailable;
  const inDeductions = conversation === "deductions";

  /*
   * mobilePane: a hidden element cannot scroll, so scroll again when the Chat tab shows.
   * cadeBusy and the step: the answers to tap show when a turn ends and take room from the
   * messages, so scroll again or they cover the end of Cade's message.
   */
  useStickToBottom(scrollRef);
  const deductionsStep = state?.deductions.next.step;
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, mobilePane, conversation, cadeBusy, deductionsStep]);

  const renderMessages: ChatMessage[] = isPlaceholder
    ? [placeholderMessageFor(activeReturn)]
    : messages;
  const isEmpty = renderMessages.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pt-6 pb-3">
        {isEmpty && (
          <div className="flex items-start gap-2.5 text-sm text-ink-muted">
            <CadeAvatar />
            <div className="pt-0.5">
              {inDeductions
                ? "Here Cade finds out whether you itemize or take the standard deduction."
                : "Say hi to start."}
            </div>
          </div>
        )}
        {renderMessages.map((msg, index) => (
          <MessageBubble
            key={msg.id}
            msg={msg}
            cadeBusy={cadeBusy}
            isLast={index === renderMessages.length - 1}
          />
        ))}
      </div>

      {inDeductions && !isPlaceholder && <DeductionReplies />}
      <ChatComposer isPlaceholder={isPlaceholder} />
    </div>
  );
}

interface MessageBubbleProps {
  msg: ChatMessage;
  cadeBusy: boolean;
  isLast: boolean;
}

function MessageBubble({ msg, cadeBusy, isLast }: MessageBubbleProps) {
  const { tokenValues, state } = useAppShell();
  const arriving = cadeBusy && isLast && tokenValues !== null;
  const content = arriving ? withoutCutToken(msg.content) : msg.content;
  return (
    <div className={msg.role === "user" ? "flex justify-end" : "flex items-start gap-2.5"}>
      {msg.role === "assistant" && <CadeAvatar />}
      <div
        data-message-role={msg.role}
        className={cn(
          msg.role === "user"
            ? "max-w-[80%] rounded-2xl rounded-br-sm bg-accent px-3.5 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap text-white"
            : "max-w-full pt-0.5 text-[14px] leading-relaxed text-ink-primary",
        )}
      >
        {msg.files?.map((file, index) => (
          <FileChip key={index} file={file} />
        ))}
        {msg.attachmentError && (
          <div role="alert" className="mb-1.5 rounded-md bg-bg-panel px-2 py-1 text-xs text-danger">
            Not saved to your documents: {msg.attachmentError}
          </div>
        )}
        {content ? (
          msg.role === "assistant" ? (
            <Markdown values={tokenValues}>{content}</Markdown>
          ) : (
            withValues(content, tokenValues)
          )
        ) : cadeBusy && msg.awaitsFile && state?.redacting ? (
          <span role="status" className="animate-pulse-soft text-ink-muted">
            Reading your document…
          </span>
        ) : (
          cadeBusy && <TypingDots />
        )}
      </div>
    </div>
  );
}

function FileChip({ file }: { file: SentFile }) {
  const { tokenValues } = useAppShell();
  return (
    <div className="mb-1.5 text-xs">
      <div className="flex items-center gap-1.5 opacity-80">
        <span>📎</span>
        <span className="truncate">{withValues(file.name, tokenValues)}</span>
      </div>
      {file.problem && (
        <div className="mt-1 rounded-md bg-bg-panel px-2 py-1 text-warn">{file.problem}</div>
      )}
    </div>
  );
}

function ChatComposer({ isPlaceholder }: { isPlaceholder: boolean }) {
  const { state, cadeBusy, sendChat, conversation } = useAppShell();
  const [input, setInput] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);

  /* cadeBusy disables the textarea, which drops focus. Restore it. */
  useEffect(() => {
    if (!cadeBusy && !isPlaceholder) messageInputRef.current?.focus();
  }, [cadeBusy, isPlaceholder]);

  function clearAttachment() {
    setAttachment(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function onSubmit(event?: FormEvent) {
    event?.preventDefault();
    if (isPlaceholder || cadeBusy) return;
    const text = input.trim();
    const file = attachment;
    if (!text && !file) return;

    setInput("");
    clearAttachment();

    await sendChat({ text, file: file ?? undefined });
  }

  return (
    <footer className="shrink-0 px-3.5 pb-3.5">
      {attachment && <AttachmentChip attachment={attachment} onClear={clearAttachment} />}

      <form
        onSubmit={(event) => void onSubmit(event)}
        className={cn(
          "rounded-2xl border border-border-subtle bg-bg-panel transition-colors",
          "focus-within:border-border-strong",
          isPlaceholder && "opacity-60",
        )}
      >
        <PlanRail plan={state?.plan ?? []} hidden={isPlaceholder || conversation !== "return"} />

        <input
          ref={fileInputRef}
          type="file"
          aria-label="Attach a file for Cade"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
          className="hidden"
        />
        <textarea
          ref={messageInputRef}
          aria-label="Message Cade"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void onSubmit();
            }
          }}
          rows={2}
          placeholder={
            isPlaceholder
              ? "This return is a placeholder."
              : cadeBusy
                ? "Cade is thinking…"
                : attachment
                  ? "Add a note (optional)…"
                  : "Reply to Cade…"
          }
          disabled={cadeBusy || isPlaceholder}
          autoFocus={!isPlaceholder}
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[14px] leading-relaxed text-ink-primary placeholder:text-ink-muted focus:outline-none disabled:cursor-not-allowed"
        />
        <div className="flex items-center gap-1 px-2.5 pb-2.5">
          <IconButton
            title="Attach a document"
            onClick={() => fileInputRef.current?.click()}
            disabled={cadeBusy || isPlaceholder}
          >
            <PlusIcon />
          </IconButton>
          <IconButton title="Suggest what to ask next" disabled>
            <SparkleIcon />
          </IconButton>

          <div className="flex-1" />

          <div className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-ink-secondary">
            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-accent/40 bg-accent/20">
              <span className="font-serif text-[9px] leading-none text-accent">C</span>
            </span>
            <span>Cade</span>
          </div>

          <button
            type="submit"
            disabled={cadeBusy || isPlaceholder || (!input.trim() && !attachment)}
            title="Send"
            className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover disabled:bg-bg-elevated disabled:text-ink-muted"
          >
            <SendIcon />
          </button>
        </div>
      </form>
    </footer>
  );
}

function AttachmentChip({ attachment, onClear }: { attachment: File; onClear: () => void }) {
  return (
    <div className="mb-2 flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-panel px-3 py-2 text-sm">
      <span>📎</span>
      <span className="flex-1 truncate text-ink-primary">{attachment.name}</span>
      <span className="text-xs text-ink-muted tabular-nums">
        {(attachment.size / 1024).toFixed(0)} KB
      </span>
      <button
        type="button"
        onClick={onClear}
        className="text-lg leading-none text-ink-muted hover:text-ink-primary"
        aria-label="Remove attachment"
      >
        ×
      </button>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3l1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z" />
      <path d="M19 4l.5 1.5L21 6l-1.5.5L19 8l-.5-1.5L17 6l1.5-.5z" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </svg>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ink-muted" />
      <span
        className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ink-muted"
        style={{ animationDelay: "0.2s" }}
      />
      <span
        className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ink-muted"
        style={{ animationDelay: "0.4s" }}
      />
    </span>
  );
}

function CadeAvatar() {
  return (
    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/15">
      <span className="font-serif text-[11px] leading-none text-accent">C</span>
    </div>
  );
}

function IconButton({
  children,
  title,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  title: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-bg-elevated hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function placeholderMessageFor(ret: TaxReturn): ChatMessage {
  /* Unreachable today: the return layout redirects years without a filing. Defense in depth. */
  if (ret.state === "filed") {
    return {
      id: "placeholder",
      role: "assistant",
      content: `This is your filed ${ret.year} return — read-only for now.`,
    };
  }
  return {
    id: "placeholder",
    role: "assistant",
    content: `Placeholder for ${ret.label}.`,
  };
}
