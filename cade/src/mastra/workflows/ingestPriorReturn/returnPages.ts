import type { z } from "zod";
import type { VisionJudgeResult } from "./visionJudge";

/*
 * What the import's two model steps are shown of the return, and their one way to
 * ask about it. There are two: pictures of the pages or a slice of the PDF
 * (pdfPages.ts) and, with REDACT_IDS on, the pages' text with tokens in it
 * (pageTexts.ts). A step names pages by their numbers in the file and gets real
 * values back, so nothing after it knows which of the two it was.
 */

export interface PageRequest<Schema extends z.ZodType> {
  step: "triage" | "extract";
  /* Names the request, as the model's id and in the file names of what is attached. */
  id: string;
  label: string;
  instructions: string;
  prompt: string;
  pages: readonly number[];
  schema: Schema;
}

export interface ReturnPages {
  /* The pages of the file. */
  count: number;
  /* The ones a model can be shown, by their numbers in the file. */
  readable: number[];
  /* What the taxpayer is told of the others, and of what an answer had to leave out. Grows as pages are asked about. */
  warnings: string[];
  ask<Schema extends z.ZodType>(
    request: PageRequest<Schema>,
  ): Promise<VisionJudgeResult<z.infer<Schema>>>;
}
