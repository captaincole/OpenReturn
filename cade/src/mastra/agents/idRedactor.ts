import type { MastraDBMessage } from "@mastra/core/agent";
import type {
  ProcessInputArgs,
  ProcessInputStepArgs,
  ProcessLLMRequestArgs,
  Processor,
} from "@mastra/core/processors";
import { createTokenizer, type Tokenizer } from "../db/idVault";
import { redactIds } from "../models";
import {
  ATTACHMENT_WITHHELD,
  isFilePart,
  withholdDataUrls,
  withholdFiles,
} from "../redact/attachments";
import { requireProcessorUserContext } from "../tools/core/userContext";

/*
 * Keeps ID numbers and files away from the model while REDACT_IDS is on. It has
 * three hooks, and each one is needed.
 *
 * processInput and processInputStep rewrite the messages themselves, which is
 * also what Mastra saves. They run while the context is richest: Cade's question
 * is still in view, so a bare reply ("021000021 / 4455667788") takes its labels
 * from the end of that question and is stored as tokens. A later request then
 * holds the token even when the question has left Mastra's history window.
 * processInput sees a new message once, before the PDF rasterizer and before
 * the message is saved. processInputStep runs before every model call, so it
 * also covers what the turn itself adds: tool calls and their results.
 *
 * processLLMRequest rewrites the finished provider prompt. Only this hook sees
 * the system text, working memory and what Mastra adds while it converts the
 * messages: attachment notices, stored tool outputs, a file passed as context.
 *
 * A file is never sent, new or replayed. Its part becomes a line that says it
 * was withheld (redact/attachments.ts) and the turn carries on with the text
 * typed with it. Tools turn tokens back into numbers in redact/withIdTokens.ts.
 */

type Part = Record<string, unknown> & { type?: string; providerOptions?: unknown };
type Prompt = ProcessLLMRequestArgs["prompt"];

/* How much of Cade's question a bare reply is read against. */
const REPLY_CONTEXT = 200;

/* Files out, then IDs out: every string the hooks pass on goes through one of these. */
async function tokenizerFor(
  args: Parameters<typeof requireProcessorUserContext>[0],
): Promise<Tokenizer> {
  const { scope } = await requireProcessorUserContext(args);
  const tokenizer = await createTokenizer(scope);
  return {
    text: (text, context) => tokenizer.text(withholdDataUrls(text), context),
    deep: (value) => tokenizer.deep(withholdFiles(value) as typeof value),
  };
}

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

/* A tool result for the model is plain data or a list of content parts. */
async function tokenizeResult(part: Part, tokenizer: Tokenizer): Promise<Part> {
  const next = await tokenizeFields(part, tokenizer, ["input", "result"]);
  const output = next.output as Part | undefined;
  if (output?.type !== "content" || !Array.isArray(output.value)) {
    return tokenizeFields(next, tokenizer, ["output"]);
  }
  const value = await tokenizeParts(output.value, tokenizer, "", true);
  return value === output.value ? next : { ...next, output: { ...output, value } };
}

/*
 * A message's parts include tool calls and reasoning, so a file is known by its
 * type name. A tool result's content list holds text and media only: there,
 * whatever is not text is withheld, including a media type added after this was written.
 */
async function tokenizePart(
  part: Part,
  tokenizer: Tokenizer,
  context: string,
  textOnly: boolean,
): Promise<Part | null> {
  if (textOnly ? part.type !== "text" : isFilePart(part)) {
    return { type: "text", text: ATTACHMENT_WITHHELD };
  }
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
  textOnly = false,
): Promise<Part[]> {
  const next = await Promise.all(
    parts.map((part) => tokenizePart(part, tokenizer, context, textOnly)),
  );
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
  /* Mastra makes a file part again from this legacy list when the parts hold none. */
  if (content.experimental_attachments?.length) {
    delete next.experimental_attachments;
    changed = true;
  }
  return changed ? { ...message, content: next } : message;
}

/* Both message hooks: the new message and the replayed ones, each read against the reply before it. */
async function tokenizeMessages(
  args: ProcessInputArgs | ProcessInputStepArgs,
): Promise<MastraDBMessage[] | undefined> {
  const tokenizer = await tokenizerFor(args);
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
  readonly description =
    "Replaces ID numbers with vault tokens and withholds files before the model sees them";

  async processInput(args: ProcessInputArgs) {
    if (!redactIds()) return args.messages;
    return (await tokenizeMessages(args)) ?? args.messages;
  }

  async processInputStep(args: ProcessInputStepArgs) {
    if (!redactIds()) return;
    return await tokenizeMessages(args);
  }

  /* Mastra calls this with the completed provider prompt, including tagged system messages. */
  async processLLMRequest(args: ProcessLLMRequestArgs) {
    if (!redactIds()) return;
    const tokenizer = await tokenizerFor(args);
    const prompt: Prompt = [];
    for (const entry of args.prompt) {
      const message = withoutMastraMetadata(entry);
      if (message.role === "system") {
        prompt.push({ ...message, content: await tokenizer.text(message.content) });
        continue;
      }
      /* A bare reply needs no label here: the message hooks stored it as tokens. */
      const parts = (message.content as unknown as Part[]).map(withoutMastraMetadata);
      const content = await tokenizeParts(parts, tokenizer, "");
      /* A message whose only part was a signed reasoning block with an ID has nothing left to send. */
      if (content.length) prompt.push({ ...message, content } as unknown as Prompt[number]);
    }
    return { prompt };
  }
}
