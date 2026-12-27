/*
 * What the reader of a filed return needs from the app that runs it: a model, and pictures of
 * pages. The desktop app gives both (desktop/src/core/filedReturn.ts).
 */
import type { z } from "zod";
import { isReadHere } from "../../redact/setting";

/* Unlike a file sent to Cade in a chat, this reader needs the pages themselves. */
export function stopIfReadingLocally(): void {
  if (isReadHere())
    throw new Error(
      'Reading a filed return is off while "Read documents on this computer" is on. ' +
        "This reader sends pages to a model. Give the file to Cade in a return or enter the amounts manually.",
    );
}

/** A part of a message to the model: words, a picture of a page, or a PDF of some pages. */
export type MessagePart =
  | { type: "text"; text: string }
  | { type: "file"; data: string; mediaType: "image/png" | "application/pdf" };

export interface ModelAnswer<Output> {
  output: Output;
  inputTokens: number;
  outputTokens: number;
}

export interface RenderedPage {
  page: number;
  base64Png: string;
}

export interface ReaderTools {
  /** The model takes a PDF as it is. Any other model gets a picture of each page. */
  readsPdf: boolean;
  /** One question to the model, whose answer fits the schema. No memory and no tools. */
  ask<Schema extends z.ZodType>(args: {
    name: string;
    instructions: string;
    parts: MessagePart[];
    schema: Schema;
  }): Promise<ModelAnswer<z.infer<Schema>>>;
  /** Draws pages, counted from 1. */
  renderPages(bytes: Uint8Array, pages: readonly number[], scale: number): Promise<RenderedPage[]>;
}
