import type { MastraDBMessage } from "@mastra/core/agent";
import type {
  ProcessInputArgs,
  ProcessInputStepArgs,
  ProcessLLMRequestArgs,
  Processor,
} from "@mastra/core/processors";
import { createTokenizer, type Tokenizer } from "../db/idVault";
import { redactIds } from "../models";
import { ATTACHMENT_NOTICE } from "../redact/attachments";
import { requireProcessorUserContext } from "../tools/core/userContext";

/*
 * Replace ID numbers with this filing's tokens before each model call. Check
 * incoming messages, replayed history and the final prompt. Mastra adds working
 * memory, attachment notices and stored tool outputs during prompt conversion,
 * after processInputStep. Tools resolve tokens in redact/withIdTokens.ts.
 *
 * A bare reply takes its labels from the end of Cade's preceding question.
 * Refuse new files and omit historical files without disabling text follow-ups.
 */

type Part = Record<string, unknown> & { type?: string; providerOptions?: unknown };
type Prompt = ProcessLLMRequestArgs["prompt"];

const REPLY_CONTEXT = 200;

/* Mastra messages, provider prompts and multimodal tool results use different part types. */
const isAttachment = (part: { type?: string }) =>
  /^(?:file|image|media|source-document|(?:image|file)-(?:data|url))$/.test(part.type ?? "");

const hasAttachment = (message: MastraDBMessage) =>
  !!message.content.experimental_attachments?.length || message.content.parts?.some(isAttachment);

/* Only inspect visible fields. A signature or an encrypted block is opaque. */
function isSigned(part: Part): boolean {
  const details = Array.isArray(part.details) ? (part.details as Part[]) : [];
  if (details.some((detail) => detail.type === "redacted" || detail.signature !== undefined)) {
    return true;
  }
  for (const metadata of [part.providerMetadata, part.providerOptions]) {
    const options = Object.values((metadata ?? {}) as Record<string, Part>);
    if (
      options.some(
        (each) =>
          each?.signature != null ||
          each?.redactedData != null ||
          each?.thoughtSignature != null ||
          each?.reasoningEncryptedContent != null,
      )
    ) {
      return true;
    }
  }
  return part.signature !== undefined;
}

/* Preserve the original object when nothing changed, including missing optional fields. */
async function tokenizeFields(part: Part, tokenizer: Tokenizer, fields: string[]): Promise<Part> {
  let next = part;
  for (const field of fields) {
    const value = part[field];
    if (value === undefined) continue;
    const replacement = await tokenizer.deep(value instanceof Error ? value.message : value);
    if (replacement !== value) next = { ...next, [field]: replacement };
  }
  return next;
}

async function tokenizeReasoning(part: Part, tokenizer: Tokenizer): Promise<Part | null> {
  let next = await tokenizeFields(part, tokenizer, ["text", "reasoning"]);
  if (Array.isArray(part.details)) {
    const details = part.details as Part[];
    const updated = await Promise.all(
      details.map((detail) => tokenizeFields(detail, tokenizer, ["text"])),
    );
    if (updated.some((item, index) => item !== details[index])) {
      next = { ...next, details: updated };
    }
  }
  /* Providers verify signed blocks byte for byte. Omit a sensitive one as a unit. */
  return next !== part && isSigned(part) ? null : next;
}

const tokenizeInvocation = (invocation: Part, tokenizer: Tokenizer) =>
  tokenizeFields(invocation, tokenizer, [
    "args",
    "result",
    "rawInput",
    "errorText",
    "error",
    "approval",
  ]);

/* A model-facing tool result may contain both text and image data. */
async function tokenizeResult(part: Part, tokenizer: Tokenizer): Promise<Part> {
  const next = await tokenizeFields(part, tokenizer, ["input", "result"]);
  const output = next.output as Part | undefined;
  if (output?.type !== "content" || !Array.isArray(output.value)) {
    return tokenizeFields(next, tokenizer, ["output"]);
  }
  const value = await tokenizeParts(output.value, tokenizer, "");
  return value === output.value ? next : { ...next, output: { ...output, value } };
}

async function tokenizePart(
  part: Part,
  tokenizer: Tokenizer,
  context: string,
): Promise<Part | null> {
  if (isAttachment(part)) return { type: "text", text: "[Attachment withheld for ID redaction.]" };
  switch (part.type) {
    case "text": {
      const text = String(part.text ?? "");
      const next = await tokenizer.text(text, context);
      return next === text ? part : { ...part, text: next };
    }
    case "reasoning":
      return tokenizeReasoning(part, tokenizer);
    case "tool-invocation": {
      const invocation = part.toolInvocation as Part;
      const next = await tokenizeInvocation(invocation, tokenizer);
      return next === invocation ? part : { ...part, toolInvocation: next };
    }
    case "tool-call":
      return tokenizeFields(part, tokenizer, ["input", "args"]);
    case "tool-result":
      return tokenizeResult(part, tokenizer);
    case "error":
    case "tool-error":
      return tokenizeFields(part, tokenizer, ["error", "errorText", "rawInput"]);
    default:
      return part;
  }
}

async function tokenizeParts(
  parts: Part[],
  tokenizer: Tokenizer,
  context: string,
): Promise<Part[]> {
  const next = await Promise.all(parts.map((part) => tokenizePart(part, tokenizer, context)));
  if (next.every((part, index) => part === parts[index])) return parts;
  return next.filter((part) => part !== null);
}

const textOf = (parts: Part[]) =>
  parts
    .filter((part) => part.type === "text")
    .map((part) => String(part.text ?? ""))
    .join("\n");

async function tokenizeMessage(
  message: MastraDBMessage,
  tokenizer: Tokenizer,
  context: string,
): Promise<MastraDBMessage> {
  const content = message.content;
  const parts = (content.parts ?? []) as unknown as Part[];
  const nextParts = await tokenizeParts(parts, tokenizer, context);
  let changed = nextParts !== parts;
  const next = { ...content, parts: nextParts } as typeof content;
  if (typeof content.content === "string") {
    next.content = await tokenizer.text(content.content, context);
    changed ||= next.content !== content.content;
  }
  /* Dropping a signed part must not cause Mastra to replay its legacy copy. */
  if (nextParts.length !== parts.length) delete next.reasoning;
  else if (content.reasoning) {
    next.reasoning = await tokenizer.text(content.reasoning);
    changed ||= next.reasoning !== content.reasoning;
  }
  if (content.toolInvocations) {
    const invocations = content.toolInvocations as unknown as Part[];
    const updated = await Promise.all(
      invocations.map((each) => tokenizeInvocation(each, tokenizer)),
    );
    next.toolInvocations = updated as unknown as typeof content.toolInvocations;
    changed ||= updated.some((each, index) => each !== invocations[index]);
  }
  if (content.experimental_attachments?.length) {
    delete next.experimental_attachments;
    changed = true;
  }
  return changed ? { ...message, content: next } : message;
}

async function tokenizeMessages(
  args: ProcessInputArgs | ProcessInputStepArgs,
): Promise<MastraDBMessage[] | undefined> {
  const { scope } = await requireProcessorUserContext(args);
  const tokenizer = await createTokenizer(scope);
  const out: MastraDBMessage[] = [];
  let lastReply = "";
  for (const message of args.messages) {
    const labels = message.role === "user" ? lastReply.slice(-REPLY_CONTEXT) : "";
    out.push(await tokenizeMessage(message, tokenizer, labels));
    if (message.role === "assistant") {
      lastReply = textOf((message.content.parts ?? []) as unknown as Part[]) || lastReply;
    }
  }
  return out.some((message, index) => message !== args.messages[index]) ? out : undefined;
}

/*
 * Mastra copies the original modelOutput into the provider options on both the
 * tool call and the result. The provider already gets its tokenized output.
 * Remove this internal metadata after conversion, preserving other providers.
 */
function withoutMastraMetadata<T extends { providerOptions?: unknown }>(item: T): T {
  const options = item.providerOptions as Record<string, unknown> | undefined;
  if (!options?.mastra) return item;
  const providerOptions = { ...options };
  delete providerOptions.mastra;
  return { ...item, providerOptions };
}

export class IdRedactor implements Processor {
  readonly id = "id-redactor";
  readonly description = "Replaces ID numbers with vault tokens before the model sees them";

  async processInput(args: ProcessInputArgs) {
    if (!redactIds()) return args.messages;
    /* Mastra may have populated args.messages with history before this processor runs. */
    const input = args.messageList?.get.input.db() ?? args.messages;
    if (input.some(hasAttachment)) args.abort(ATTACHMENT_NOTICE);
    return (await tokenizeMessages(args)) ?? args.messages;
  }

  async processInputStep(args: ProcessInputStepArgs) {
    if (!redactIds()) return;
    return await tokenizeMessages(args);
  }

  /* Mastra calls this with the completed provider prompt, including tagged system messages. */
  async processLLMRequest(args: ProcessLLMRequestArgs) {
    if (!redactIds()) return;
    const { scope } = await requireProcessorUserContext(args);
    const tokenizer = await createTokenizer(scope);
    const prompt: Prompt = [];
    let lastReply = "";
    for (const entry of args.prompt) {
      const message = withoutMastraMetadata(entry);
      if (message.role === "system") {
        prompt.push({ ...message, content: await tokenizer.text(message.content) });
        continue;
      }
      const labels = message.role === "user" ? lastReply.slice(-REPLY_CONTEXT) : "";
      const parts = message.content as unknown as Part[];
      const content = await tokenizeParts(parts.map(withoutMastraMetadata), tokenizer, labels);
      if (message.role === "assistant") lastReply = textOf(parts) || lastReply;
      /*
       * Attachments become plain text. Other parts keep their provider types
       * unless we drop a signed block that would expose an ID.
       */
      if (content.length) prompt.push({ ...message, content } as unknown as Prompt[number]);
    }
    return { prompt };
  }
}
