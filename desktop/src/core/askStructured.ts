/*
 * One question to the model whose answer must fit a schema: no memory, no tools. Canon's
 * judges ask with words; the reader of a filed return adds pages.
 *
 * Claude gets the schema as its native output format: with a tool call instead, Claude
 * sometimes sends a list as a string, and the parse fails. Other servers get the schema in the
 * instructions.
 */
import { z } from "zod";
import type { LlmTransport } from "../kernel/types";
import {
  defaultEndpoint,
  keychainProviderFor,
  reasoningField,
  type ModelConfig,
  type TokenUsage,
} from "./llm";
import { googleUsageOf } from "./llmGoogle";
import { outputFormatSchema } from "./outputFormat";
import { zodToParameters } from "./tools";

/* The newer Claude models think first, and the thinking counts toward this limit. */
const MAX_OUTPUT_TOKENS = 16_384;

export type QuestionPart =
  | { type: "text"; text: string }
  | { type: "file"; data: string; mediaType: "image/png" | "application/pdf" };

interface Question<Schema extends z.ZodType> {
  transport: LlmTransport;
  config: ModelConfig;
  /** Names the call in an error. */
  name: string;
  system: string;
  parts: QuestionPart[];
  schema: Schema;
  signal?: AbortSignal;
}

export interface StructuredAnswer<Output> {
  output: Output;
  usage?: TokenUsage;
}

function claudePart(part: QuestionPart): unknown {
  if (part.type === "text") return part;
  return {
    type: part.mediaType === "application/pdf" ? "document" : "image",
    source: { type: "base64", media_type: part.mediaType, data: part.data },
  };
}

function openAiPart(part: QuestionPart): unknown {
  if (part.type === "text") return part;
  if (part.mediaType === "application/pdf")
    throw new Error("This server takes pictures of pages, not a PDF.");
  return { type: "image_url", image_url: { url: `data:${part.mediaType};base64,${part.data}` } };
}

/* Words alone go as one text: a server for words only may refuse a list of parts. */
function contentOf(parts: QuestionPart[], toBlock: (part: QuestionPart) => unknown): unknown {
  const words = parts.flatMap((part) => (part.type === "text" ? [part.text] : []));
  return words.length === parts.length ? words.join("\n\n") : parts.map(toBlock);
}

async function send(question: Question<z.ZodType>, headers: Record<string, string>, body: object) {
  const { transport, config, name, signal } = question;
  const request = {
    provider: config.provider,
    url: defaultEndpoint(config),
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    keychainProvider: keychainProviderFor(config.provider),
  };
  const response = await transport.jsonRequest(request, signal);
  if (response.status < 200 || response.status >= 300)
    throw new Error(`${name} (${response.status}): ${response.body.slice(0, 300)}`);
  return JSON.parse(response.body) as unknown;
}

interface ClaudeAnswer {
  stop_reason?: string;
  content?: { type: string; text?: string }[];
  usage?: { input_tokens?: number; output_tokens?: number };
}

async function askClaude(question: Question<z.ZodType>): Promise<StructuredAnswer<unknown>> {
  const answer = (await send(
    question,
    { "anthropic-version": "2023-06-01" },
    {
      model: question.config.model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: question.system,
      messages: [{ role: "user", content: contentOf(question.parts, claudePart) }],
      output_config: {
        format: { type: "json_schema", schema: outputFormatSchema(question.schema) },
      },
    },
  )) as ClaudeAnswer;
  const text = answer.content?.find((block) => block.type === "text")?.text;
  /* With any other stop reason the text may be cut off, or not fit the schema. */
  if (!text || answer.stop_reason !== "end_turn")
    throw new Error(`${question.name}: the model stopped with "${answer.stop_reason}"`);
  const { input_tokens: input = 0, output_tokens: output = 0 } = answer.usage ?? {};
  return { output: JSON.parse(text), usage: answer.usage && { input, output } };
}

interface OpenAiAnswer {
  choices?: { message?: { content?: string } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

async function askOpenAiCompatible(
  question: Question<z.ZodType>,
): Promise<StructuredAnswer<unknown>> {
  const { config, system, schema } = question;
  const rules = `Respond ONLY with valid JSON matching this schema:\n${JSON.stringify(zodToParameters(schema))}`;
  const answer = (await send(
    question,
    {},
    {
      model: config.model,
      max_tokens: MAX_OUTPUT_TOKENS,
      ...reasoningField(config),
      messages: [
        { role: "system", content: `${system}\n\n${rules}` },
        {
          role: "user",
          content: contentOf(question.parts, openAiPart),
        },
      ],
      response_format: { type: "json_object" },
    },
  )) as OpenAiAnswer;
  const text = answer.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${question.name}: the model gave no answer`);
  const { prompt_tokens: input = 0, completion_tokens: output = 0 } = answer.usage ?? {};
  return { output: JSON.parse(text), usage: answer.usage && { input, output } };
}

function googlePart(part: QuestionPart): unknown {
  if (part.type === "text") return { text: part.text };
  return { inlineData: { mimeType: part.mediaType, data: part.data } };
}

interface GoogleStructuredAnswer {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    finishReason?: string;
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
}

async function askGoogle(question: Question<z.ZodType>): Promise<StructuredAnswer<unknown>> {
  const answer = (await send(
    question,
    {},
    {
      systemInstruction: { parts: [{ text: question.system }] },
      contents: [{ role: "user", parts: question.parts.map(googlePart) }],
      generationConfig: {
        ...(question.config.maxOutputTokens === undefined
          ? {}
          : { maxOutputTokens: question.config.maxOutputTokens }),
        responseMimeType: "application/json",
        responseJsonSchema: outputFormatSchema(question.schema),
      },
    },
  )) as GoogleStructuredAnswer;
  const candidate = answer.candidates?.[0];
  const text = candidate?.content?.parts?.find((part) => !part.thought && part.text)?.text;
  if (!text || candidate?.finishReason !== "STOP")
    throw new Error(`${question.name}: the model stopped with "${candidate?.finishReason}"`);
  return { output: JSON.parse(text), usage: googleUsageOf(answer.usageMetadata) };
}

export async function askStructured<Schema extends z.ZodType>(
  question: Question<Schema>,
): Promise<StructuredAnswer<z.infer<Schema>>> {
  const ask =
    question.config.provider === "anthropic"
      ? askClaude
      : question.config.provider === "google"
        ? askGoogle
        : askOpenAiCompatible;
  const { output, usage } = await ask(question);
  return { output: question.schema.parse(output), usage };
}
