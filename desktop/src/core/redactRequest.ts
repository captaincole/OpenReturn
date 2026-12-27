/*
 * The last step before either provider formats a chat turn. Always rebuild from
 * the stored messages, including files from before local reading was enabled.
 */
import { isOwnInstructions } from "../../../cade/src/mastra/agents/redaction.instructions";
import { createTokenizer, type Tokenizer } from "../../../cade/src/mastra/db/idVault";
import { requireDocumentReader } from "../../../cade/src/mastra/documents/apart";
import { documentMessage, messageText } from "../../../cade/src/mastra/documents/forModel";
import { retryFailures } from "../../../cade/src/mastra/documents/read";
import {
  OutboundFileError,
  withholdDataUrls,
  withholdFiles,
} from "../../../cade/src/mastra/redact/attachments";
import { replyContext } from "../../../cade/src/mastra/redact/idQuestion";
import { stopIfHeldIdsRemain } from "../../../cade/src/mastra/redact/outboundCheck";
import { requireUserContext } from "../../../cade/src/mastra/tools/core/userContext";
import type { LlmMessage } from "./llm";
import { requestContextFor } from "./tools";

/* Keep the field names on structured results. They identify values that bare text cannot. */
async function toolResult(content: string, tokenizer: Tokenizer): Promise<string> {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch {
    return tokenizer.text(withholdDataUrls(content));
  }
  return JSON.stringify(await tokenizer.deep(withholdFiles(value)));
}

async function coveredMessages(
  messages: LlmMessage[],
  tokenizer: Tokenizer,
  signal?: AbortSignal,
): Promise<LlmMessage[]> {
  const covered: LlmMessage[] = [];
  let lastReply = "";
  for (const message of messages) {
    signal?.throwIfAborted();
    const { attachment, toolCalls, ...rest } = message;
    const { role, content } = message;
    const words: string[] = [];
    if (attachment) {
      /* A file already prepared for the provider (pages or native PDF) must never pass. */
      if (!attachment.unread) throw new OutboundFileError();
      requireDocumentReader();
      words.push(
        await documentMessage(
          tokenizer,
          { bytes: attachment.unread, name: attachment.filename },
          signal,
          message === messages.at(-1) && role === "user",
        ),
      );
    }
    const context = role === "user" && content.length <= 300 ? replyContext(lastReply) : "";
    words.push(
      role === "tool"
        ? await toolResult(content, tokenizer)
        : await messageText(tokenizer, withholdDataUrls(content), context),
    );
    if (role === "assistant" && content) lastReply = content;
    const next: LlmMessage = { ...rest, content: words.join("\n\n") };
    if (toolCalls)
      next.toolCalls = await Promise.all(
        toolCalls.map(async (call) => ({
          ...call,
          arguments: await tokenizer.modelWrote(
            withholdFiles(call.arguments) as typeof call.arguments,
          ),
        })),
      );
    covered.push(next);
  }
  return covered;
}

export async function redacted(args: {
  system: string[];
  messages: LlmMessage[];
  userId: string;
  signal?: AbortSignal;
}): Promise<{ system: string[]; messages: LlmMessage[] }> {
  const { system, messages, userId, signal } = args;
  if (messages.at(-1)?.role === "user") retryFailures();
  /* Use the same filing as the tools that will have to restore the tokens. */
  const context = { requestContext: requestContextFor(userId) };
  const { scope } = await requireUserContext(
    context as unknown as Parameters<typeof requireUserContext>[0],
  );
  const tokenizer = await createTokenizer(scope);
  /* Revisit early messages when a later page names a value already in them. */
  const ready = await tokenizer.settled(async () => ({
    system: await Promise.all(
      system.map(async (text) =>
        isOwnInstructions(text) ? text : tokenizer.text(withholdDataUrls(text)),
      ),
    ),
    messages: await coveredMessages(messages, tokenizer, signal),
  }));
  await stopIfHeldIdsRemain(
    {
      system: ready.system.filter((text) => !isOwnInstructions(text)),
      messages: ready.messages,
    },
    scope,
  );
  return ready;
}
