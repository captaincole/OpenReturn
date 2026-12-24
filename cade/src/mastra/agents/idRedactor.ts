import type { MastraDBMessage } from "@mastra/core/agent";
import type {
  ProcessInputArgs,
  ProcessInputStepArgs,
  ProcessLLMRequestArgs,
  Processor,
} from "@mastra/core/processors";
import { createTokenizer, type Tokenizer } from "../db/idVault";
import { documentMessage, messageText } from "../documents/forModel";
import { retryFailures } from "../documents/read";
import { redactIds } from "../models";
import {
  ATTACHMENT_WITHHELD,
  fileOf,
  isFilePart,
  withholdDataUrls,
  withholdFiles,
} from "../redact/attachments";
import { replyContext } from "../redact/idQuestion";
import { stopIfHeldIdsRemain } from "../redact/outboundCheck";
import { requireUserContext } from "../tools/core/userContext";
import { isOwnInstructions } from "./redaction.instructions";

/*
 * Keeps ID numbers and files away from the model while REDACT_IDS is on. It has three
 * hooks, and each one is needed:
 *
 * - processInput sees a new message once, before the PDF rasterizer and before Mastra saves
 *   it. Cade's question is still in view then, so a bare reply ("021000021 / 4455667788")
 *   takes its labels from it and is stored as tokens. A later request holds the token even
 *   when the question has left Mastra's history window;
 * - processInputStep does the same before every model call, so it also covers what the turn
 *   itself adds: tool calls and their results;
 * - processLLMRequest rewrites the finished provider prompt. Only here are the system text,
 *   working memory and what Mastra adds while it converts the messages: attachment notices,
 *   stored tool outputs, a file passed as context.
 *
 * A file is never sent, new or replayed. Its part becomes the text read from it
 * (documents/forModel.ts), or a line that says why it was not read, and Mastra saves that.
 * A file in a tool's result is withheld (redact/attachments.ts). Tools turn tokens back
 * into values in redact/withIdTokens.ts.
 */

type Part = Record<string, unknown> & { type?: string; providerOptions?: unknown };
type Prompt = ProcessLLMRequestArgs["prompt"];

/* The tools' own rule picks the filing, so a token is issued in the vault that resolves it. */
const scopeOf = async (args: { requestContext?: unknown }) =>
  (await requireUserContext(args as Parameters<typeof requireUserContext>[0])).scope;

interface FileTokenizer extends Tokenizer {
  /* A file part as text. Reading it stops when the request is called off. */
  file(part: Part): Promise<string>;
}

/* Files out, then IDs out: every string the hooks pass on goes through one of these. */
async function tokenizerFor(args: {
  requestContext?: unknown;
  abortSignal?: AbortSignal;
}): Promise<FileTokenizer> {
  const tokenizer = await createTokenizer(await scopeOf(args));
  const own: FileTokenizer = {
    ...tokenizer,
    text: (text, context) => tokenizer.text(withholdDataUrls(text), context),
    deep: (value) => tokenizer.deep(withholdFiles(value) as typeof value),
    modelWrote: (value) => tokenizer.modelWrote(withholdFiles(value) as typeof value),
    file: (part) => documentMessage(own, fileOf(part), args.abortSignal),
  };
  return own;
}

/* A tool call's arguments, and their copy on its result: the model's words, which label nothing. */
const MODEL_WROTE = new Set(["args", "input", "rawInput"]);

/* Preserve the original object when nothing changed, including missing optional fields. */
async function tokenizeFields(part: Part, tokenizer: Tokenizer, fields: string[]): Promise<Part> {
  let next = part;
  for (const field of fields) {
    const value = part[field];
    if (value === undefined) continue;
    const replacement = await (MODEL_WROTE.has(field)
      ? tokenizer.modelWrote(value)
      : tokenizer.deep(value));
    if (replacement !== value) next = { ...next, [field]: replacement };
  }
  return next;
}

/*
 * A provider checks a reasoning block it signed byte for byte, and each provider
 * marks a signed block in its own way. So a block is never edited: one that
 * holds an ID is left out whole, and any other passes as it is.
 */
async function reasoningWithoutIds(part: Part, tokenizer: Tokenizer): Promise<Part | null> {
  const details = Array.isArray(part.details) ? (part.details as Part[]) : [];
  const shown = [part.text, part.reasoning, ...details.map((detail) => detail.text)];
  return (await tokenizer.deep(shown)) === shown ? part : null;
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
async function tokenizeResult(part: Part, tokenizer: FileTokenizer): Promise<Part> {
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
 * type name, and read. A tool result's content list holds text and media only: there,
 * whatever is not text is withheld, including a media type added after this was written.
 */
async function tokenizePart(
  part: Part,
  tokenizer: FileTokenizer,
  context: string,
  textOnly: boolean,
): Promise<Part | null> {
  if (textOnly && part.type !== "text") return { type: "text", text: ATTACHMENT_WITHHELD };
  if (isFilePart(part)) return { type: "text", text: await tokenizer.file(part) };
  switch (part.type) {
    case "text": {
      const text = String(part.text ?? "");
      const next = await messageText(tokenizer, text, context);
      return next === text ? part : { ...part, text: next };
    }
    case "reasoning":
      return reasoningWithoutIds(part, tokenizer);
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
  tokenizer: FileTokenizer,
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

/*
 * A stored message lists its files a second time, in an older shape. Mastra makes
 * a file part again from that list when the parts hold none, so then it counts.
 */
const legacyFiles = ({ parts, experimental_attachments: listed }: MastraDBMessage["content"]) =>
  ((parts ?? []) as unknown as Part[]).some(isFilePart)
    ? []
    : (listed ?? []).map(({ name, url }): Part => ({ type: "file", filename: name, data: url }));

async function tokenizeMessage(
  message: MastraDBMessage,
  tokenizer: FileTokenizer,
  context: string,
): Promise<MastraDBMessage> {
  const content = message.content;
  const parts = [...((content.parts ?? []) as unknown as Part[]), ...legacyFiles(content)];
  const nextParts = await tokenizeParts(parts, tokenizer, context);
  let changed = nextParts !== parts;
  const next = { ...content, parts: nextParts } as typeof content;
  if (typeof content.content === "string") {
    next.content = await messageText(tokenizer, content.content, context);
    changed ||= next.content !== content.content;
  }
  /* The legacy copy of the reasoning goes with its block: Mastra would replay it. */
  const leftOut = nextParts.length !== parts.length;
  if (
    content.reasoning &&
    (leftOut || (await tokenizer.text(content.reasoning)) !== content.reasoning)
  ) {
    delete next.reasoning;
    changed = true;
  }
  if (content.toolInvocations) {
    const invocations = content.toolInvocations as unknown as Part[];
    const updated = await Promise.all(
      invocations.map((each) => tokenizeInvocation(each, tokenizer)),
    );
    next.toolInvocations = updated as unknown as typeof content.toolInvocations;
    changed ||= updated.some((each, index) => each !== invocations[index]);
  }
  /* The files are read by now. */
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
  const out = await tokenizer.settled(async () => {
    const next: MastraDBMessage[] = [];
    let lastReply = "";
    for (const message of args.messages) {
      const labels = message.role === "user" ? replyContext(lastReply) : "";
      next.push(await tokenizeMessage(message, tokenizer, labels));
      if (message.role === "assistant") {
        lastReply = textOf((message.content.parts ?? []) as unknown as Part[]) || lastReply;
      }
    }
    return next;
  });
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

/*
 * All that a finished request may hold besides a file, whose text goes in its place. A
 * part of another type is withheld: a type that a later provider adds may carry a file.
 */
const PROMPT_PARTS = /^(?:text|reasoning|tool-(?:call|result|approval-(?:request|response)))$/;
const isKnownPart = (part: Part) => PROMPT_PARTS.test(part.type ?? "") || isFilePart(part);

/* As long as an answer gets, in characters. A file's text is no answer. */
const ANSWER = 300;

async function tokenizePrompt(entries: Prompt, tokenizer: FileTokenizer): Promise<Prompt> {
  const prompt: Prompt = [];
  let lastReply = "";
  for (const entry of entries) {
    const message = withoutMastraMetadata(entry);
    if (message.role === "system") {
      const own = isOwnInstructions(message.content);
      const content = own ? message.content : await tokenizer.text(message.content);
      prompt.push({ ...message, content });
      continue;
    }
    const parts = (message.content as unknown as Part[])
      .map(withoutMastraMetadata)
      .map((part) => (isKnownPart(part) ? part : { type: "text", text: ATTACHMENT_WITHHELD }));
    /* The question again, which says as well what a bare reply is not: "Which county?" "Harris". */
    const isAnswer = message.role === "user" && textOf(parts).length <= ANSWER;
    const labels = isAnswer ? replyContext(lastReply) : "";
    const content = await tokenizeParts(parts, tokenizer, labels);
    if (message.role === "assistant") lastReply = textOf(parts) || lastReply;
    /* A message whose only part was a reasoning block with an ID has nothing left to send. */
    if (content.length) prompt.push({ ...message, content } as unknown as Prompt[number]);
  }
  return prompt;
}

export class IdRedactor implements Processor {
  readonly id = "id-redactor";
  readonly description =
    "Replaces ID numbers with vault tokens and files with their text before the model sees them";

  async processInput(args: ProcessInputArgs) {
    if (!redactIds()) return args.messages;
    /* A new message: the person may have sent a file again that failed. */
    retryFailures();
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
    const prompt = await tokenizer.settled(() => tokenizePrompt(args.prompt, tokenizer));
    /* Last, sharing nothing with the tokenizer: a number the vault holds stops the request. */
    const theirs = prompt.filter(
      ({ role, content }) => role !== "system" || !isOwnInstructions(content),
    );
    await stopIfHeldIdsRemain(theirs, await scopeOf(args));
    return { prompt };
  }
}
