import type { MastraDBMessage } from "@mastra/core/agent";
import type {
  ProcessInputArgs,
  ProcessInputStepArgs,
  Processor,
  ProcessorContext,
} from "@mastra/core/processors";
import type { RequestContext } from "@mastra/core/request-context";
import { createTokenizer, type Tokenizer } from "../db/idVault";
import { redactIds } from "../models";
import type { CadeRequestContext } from "../server/requestContext";
import { requireUserContext } from "../tools/core/userContext";

/*
 * The text side of REDACT_IDS: before each model call, every SSN, ITIN, ATIN, EIN,
 * routing or account number in the conversation becomes a token from the filing's
 * vault ([SSN-1]), in the user's words, Cade's replies, tool-call arguments and
 * tool results. It runs at processInputStep too, because thread history replays
 * old messages that never went through processInput. Tools get the real numbers
 * back (redact/withIdTokens.ts). With REDACT_IDS off it does nothing.
 *
 * A user's bare reply ("021000021 / 4455667788") takes its labels from the end of
 * Cade's message before it ("What are your routing and account numbers?").
 *
 * Not covered: a PDF or image part is sent as it is, so a page's own pixels still
 * carry its ID numbers (only its type is logged). System messages (the
 * instructions and working memory) are left as they are. A reasoning part that
 * carries a provider signature is left as it is too: the provider rejects a
 * signed block that was changed.
 */

type Part = Record<string, unknown> & { type?: string };
type ToolInvocation = Record<string, unknown> & { args?: unknown; result?: unknown };

/* Characters of Cade's last message passed as labels for the user's reply. */
const REPLY_CONTEXT = 200;

const isFilePart = (part: Part) => part.type === "file" || part.type === "image";

/* Signed or redacted thinking: the provider checks it byte for byte on the way back. */
function isSigned(part: Part): boolean {
  const details = Array.isArray(part.details) ? (part.details as Part[]) : [];
  if (details.some((detail) => detail.type === "redacted" || detail.signature !== undefined)) {
    return true;
  }
  const metadata = part.providerMetadata as Record<string, Record<string, unknown>> | undefined;
  return Object.values(metadata ?? {}).some(
    (each) => each?.signature !== undefined || each?.redactedData !== undefined,
  );
}

/* The part with its ID numbers tokenized, or the same object when nothing changed. */
async function tokenizePart(part: Part, tokenizer: Tokenizer, context: string): Promise<Part> {
  switch (part.type) {
    case "text": {
      const text = String(part.text ?? "");
      const next = await tokenizer.text(text, context);
      return next === text ? part : { ...part, text: next };
    }
    case "reasoning": {
      if (isSigned(part)) return part;
      const reasoning = await tokenizer.deep(part.reasoning);
      const details = await tokenizer.deep(part.details);
      return reasoning === part.reasoning && details === part.details
        ? part
        : { ...part, reasoning, details };
    }
    case "tool-invocation": {
      const invocation = part.toolInvocation as ToolInvocation;
      const next = await tokenizeInvocation(invocation, tokenizer);
      return next === invocation ? part : { ...part, toolInvocation: next };
    }
    default:
      return part;
  }
}

async function tokenizeInvocation(
  invocation: ToolInvocation,
  tokenizer: Tokenizer,
): Promise<ToolInvocation> {
  const next: ToolInvocation = {
    ...invocation,
    args: await tokenizer.deep(invocation.args),
    result: await tokenizer.deep(invocation.result),
    rawInput: await tokenizer.deep(invocation.rawInput),
  };
  if (typeof invocation.errorText === "string") {
    next.errorText = await tokenizer.text(invocation.errorText);
  }
  const fields = ["args", "result", "rawInput", "errorText"] as const;
  if (fields.every((field) => next[field] === invocation[field])) return invocation;
  for (const field of fields) if (invocation[field] === undefined) delete next[field];
  return next;
}

/* The text of a message's text parts, for the labels of the reply that follows it. */
const textOf = (message: MastraDBMessage) =>
  ((message.content?.parts ?? []) as unknown as Part[])
    .filter((part) => part.type === "text")
    .map((part) => String(part.text ?? ""))
    .join("\n");

async function tokenizeMessage(
  message: MastraDBMessage,
  tokenizer: Tokenizer,
  fileTypes: Set<string>,
  context: string,
): Promise<MastraDBMessage> {
  if (message.role === "system") return message;
  const content = message.content;
  const parts = (content?.parts ?? []) as unknown as Part[];
  const nextParts = await Promise.all(
    parts.map(async (part) => {
      if (!isFilePart(part)) return tokenizePart(part, tokenizer, context);
      fileTypes.add(String(part.mimeType ?? part.mediaType ?? part.type));
      return part;
    }),
  );
  let changed = nextParts.some((part, index) => part !== parts[index]);
  const next = { ...content, parts: nextParts } as typeof content;
  if (typeof content?.content === "string") {
    next.content = await tokenizer.text(content.content, context);
    changed ||= next.content !== content.content;
  }
  if (content?.toolInvocations) {
    const invocations = content.toolInvocations as unknown as ToolInvocation[];
    const nextInvocations = await Promise.all(
      invocations.map((each) => tokenizeInvocation(each, tokenizer)),
    );
    next.toolInvocations = nextInvocations as unknown as typeof content.toolInvocations;
    changed ||= nextInvocations.some((each, index) => each !== invocations[index]);
  }
  return changed ? { ...message, content: next } : message;
}

async function tokenizeMessages(
  messages: MastraDBMessage[],
  context: Pick<ProcessorContext, "requestContext" | "agent">,
): Promise<MastraDBMessage[] | undefined> {
  const { scope } = await requireUserContext({
    requestContext: context.requestContext as RequestContext<CadeRequestContext> | undefined,
  });
  const tokenizer = await createTokenizer(scope);
  const fileTypes = new Set<string>();
  const out: MastraDBMessage[] = [];
  let lastReply = "";
  for (const message of messages) {
    const labels = message.role === "user" ? lastReply.slice(-REPLY_CONTEXT) : "";
    out.push(await tokenizeMessage(message, tokenizer, fileTypes, labels));
    if (message.role === "assistant") lastReply = textOf(message) || lastReply;
  }
  if (fileTypes.size > 0) {
    context.agent
      ?.getMastraInstance()
      ?.getLogger()
      ?.debug("id-redactor: file parts sent as they are (pages are not masked)", {
        types: [...fileTypes],
      });
  }
  return out.some((message, index) => message !== messages[index]) ? out : undefined;
}

export class IdRedactor implements Processor {
  readonly id = "id-redactor";
  readonly description = "Replaces ID numbers with vault tokens before the model sees them";

  async processInput(args: ProcessInputArgs) {
    if (!redactIds()) return args.messages;
    return (await tokenizeMessages(args.messages, args)) ?? args.messages;
  }

  async processInputStep(args: ProcessInputStepArgs) {
    if (!redactIds()) return;
    return await tokenizeMessages(args.messages, args);
  }
}
