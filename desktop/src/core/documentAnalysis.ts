/*
 * Analyzes one shelf document with the model, and records its readings in a
 * return. Two kinds of model call, each with one tool and no memory of another
 * document:
 *   1. sort: which forms are in this file, and which reader fits each;
 *   2. read: one call per form, with that reader's schema and Cade's rules for it.
 * The reader's own check (its input schema) decides whether a reading stands.
 * Recording a reading in a return runs the reader's code and calls no model.
 */
import { z } from "zod";
import type { DesktopKernel } from "../kernel/types";
import { documentReaders, readerInstructions } from "./cade";
import { attachmentFor } from "./documentAttachment";
import {
  FILED_RETURN_READER,
  withoutPagesOfFiledReturn,
  type DocumentShelf,
  type NewReading,
  type ShelfDocument,
  type ShelfReading,
} from "./documentShelf";
import { filedReturnIn, readReturnPdf, recordFiledReturn, withoutSsns } from "./filedReturn";
import type { FilingRecord, FilingStore } from "./filingStore";
import type { LlmAttachment, ModelConfig } from "./llm";
import { callOneTool } from "./oneToolCall";
import { stopIfReadHere } from "./readHere";
import { zodToParameters, type AgentTool } from "./tools";

const NO_READER = "none";
const MAX_PAGES = 12;

const sortSchema = z.object({
  forms: z
    .array(
      z.object({
        reader: z
          .string()
          .describe(`The reader's name from the list, or "${NO_READER}" when no reader fits.`),
        label: z
          .string()
          .describe('What the form is, as a person names it: "W-2", "Form 1099-DIV".'),
        issuer: z
          .string()
          .default("")
          .describe("Who issued it: the employer, the bank, the broker. Empty when not printed."),
        taxYear: z
          .number()
          .int()
          .nullable()
          .default(null)
          .describe("The tax year printed on the form; null when none is printed."),
      }),
    )
    .default([]),
});

const SORT_TOOL = "describe_document";

function readerList(readers: AgentTool[]): string {
  const documentLines = readers.map(
    (reader) => `- ${reader.name}: ${reader.description.split("\n")[0]}`,
  );
  const filedReturnLine = `- ${FILED_RETURN_READER}: A complete filed income tax return: Form 1040 or California Form 540 with its schedules, forms and worksheets.`;
  return [filedReturnLine, ...documentLines].join("\n");
}

/** A whole filed return is one reading: the lines the next year's return carries forward. */
async function readAsFiledReturn(args: {
  kernel: DesktopKernel;
  model: ModelConfig;
  document: ShelfDocument;
  bytes: Uint8Array;
  onStage: (stage: string) => void;
}): Promise<NewReading> {
  const { kernel, model, document, bytes, onStage } = args;
  const base = {
    toolName: FILED_RETURN_READER,
    label: "Filed tax return",
    issuer: "",
    taxYear: null,
  };
  if (document.mimeType !== "application/pdf") {
    return { ...base, input: null, problem: "A filed return must be a PDF." };
  }
  try {
    const reading = await readReturnPdf({
      kernel,
      model,
      bytes,
      filename: document.filename,
      onStage,
    });
    return {
      ...base,
      label: `${reading.returnYear} filed tax return`,
      taxYear: reading.returnYear,
      input: { ...reading },
      problem: null,
    };
  } catch (err) {
    return { ...base, input: null, problem: problemOf(err) };
  }
}

function problemOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function yearIn(input: Record<string, unknown>, fallback: number | null): number | null {
  return typeof input.year === "number" ? input.year : fallback;
}

async function readOneForm(args: {
  kernel: DesktopKernel;
  model: ModelConfig;
  attachment: LlmAttachment;
  reader: AgentTool;
  form: SortedForm;
}): Promise<NewReading> {
  const { reader, form } = args;
  const base = {
    toolName: reader.name,
    label: form.label,
    issuer: form.issuer,
    taxYear: form.taxYear,
  };
  try {
    const raw = await callOneTool({
      kernel: args.kernel,
      model: args.model,
      attachment: args.attachment,
      system: [
        "You read one tax document for OpenReturn and return its values with the tool.",
        "Read only what is printed. Leave out a value that is not printed; never guess one.",
        readerInstructions(reader.name),
      ].join("\n\n"),
      prompt: `Call ${reader.name} once for the ${form.label}${form.issuer ? ` from ${form.issuer}` : ""} in the attached file.`,
      tool: {
        name: reader.name,
        description: reader.description,
        parameters: zodToParameters(reader.inputSchema),
      },
    });
    const checked = reader.inputSchema.safeParse(raw);
    if (!checked.success) {
      return {
        ...base,
        input: null,
        problem: `The reading did not pass the reader's check: ${checked.error.message}`,
      };
    }
    const input = checked.data as Record<string, unknown>;
    return { ...base, taxYear: yearIn(input, form.taxYear), input, problem: null };
  } catch (err) {
    return { ...base, input: null, problem: problemOf(err) };
  }
}

interface OpenedDocument {
  kernel: DesktopKernel;
  model: ModelConfig;
  document: ShelfDocument;
  bytes: Uint8Array;
  attachment: LlmAttachment;
  onStage: (stage: string) => void;
}

type SortedForm = z.infer<typeof sortSchema>["forms"][number];

/* The first model call: which forms are in the file, and which reader fits each. */
async function sortForms(args: OpenedDocument): Promise<SortedForm[]> {
  const { kernel, model, document, attachment, onStage } = args;
  const pages = attachment.isPdfNative
    ? "the PDF"
    : `${attachment.base64Pages.length} page pictures`;
  onStage(`Finding the forms in the file (${pages} sent to ${model.model})`);
  const sorted = sortSchema.parse(
    await callOneTool({
      kernel,
      model,
      attachment,
      system: [
        "You sort tax documents for OpenReturn. Look at the attached file and list each tax form or statement in it.",
        "One file can hold several forms: a broker's statement often has a 1099-B, a 1099-DIV and a 1099-INT. List each one.",
        `A file that is a filed tax return (Form 1040 or Form 540 with its schedules) is ONE entry with the reader ${FILED_RETURN_READER}. Do not list its schedules, forms or worksheets as entries of their own.`,
        `For each form, name the reader that fits it, or "${NO_READER}" when none does. The readers:`,
        readerList(documentReaders()),
      ].join("\n"),
      prompt: `Call ${SORT_TOOL} for the attached file "${document.filename}".`,
      tool: {
        name: SORT_TOOL,
        description: "Lists the tax forms in the file.",
        parameters: zodToParameters(sortSchema),
      },
    }),
  );
  return sorted.forms;
}

const notRead = (
  form: Pick<SortedForm, "label" | "issuer" | "taxYear">,
  problem: string,
): NewReading => ({
  toolName: null,
  label: form.label,
  issuer: form.issuer,
  taxYear: form.taxYear,
  input: null,
  problem,
});

/* The second kind of model call: each form with the reader that fits it, one after the other. */
async function readForms(args: OpenedDocument, sorted: SortedForm[]): Promise<NewReading[]> {
  const { kernel, model, document, bytes, attachment, onStage } = args;
  if (sorted.length === 0) {
    const nothing = { label: "Not recognized", issuer: "", taxYear: null };
    return [notRead(nothing, "No tax form was found in this file.")];
  }
  const readers = documentReaders();
  const forms = withoutPagesOfFiledReturn(
    sorted,
    readers.map((reader) => reader.name),
  );
  const readings: NewReading[] = [];
  for (const [index, form] of forms.entries()) {
    const name = form.issuer ? `${form.label} from ${form.issuer}` : form.label;
    onStage(`Reading form ${index + 1} of ${forms.length}: ${name}`);
    if (form.reader === FILED_RETURN_READER) {
      readings.push(await readAsFiledReturn({ kernel, model, document, bytes, onStage }));
      continue;
    }
    const reader = readers.find((candidate) => candidate.name === form.reader);
    readings.push(
      reader
        ? await readOneForm({ kernel, model, attachment, reader, form })
        : notRead(form, "OpenReturn has no reader for this form yet. The file is kept."),
    );
  }
  return readings;
}

/**
 * Sorts and reads one document, then stores the readings. An earlier analysis of
 * the document is replaced. A failure is stored on the document, not thrown.
 */
export async function analyzeDocument(args: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  model: ModelConfig;
  document: ShelfDocument;
  /** Called at each step with words for the person who waits. */
  onStage?: (stage: string) => void;
}): Promise<void> {
  const { kernel, shelf, model, document } = args;
  const stage = args.onStage ?? (() => undefined);
  await shelf.setStatus(document.id, "reading", null);
  stage("Opening the file");
  try {
    stopIfReadHere("The Documents page");
    const bytes = await shelf.readBytes(document);
    const attachment = await attachmentFor({
      bytes,
      filename: document.filename,
      mimeType: document.mimeType,
      provider: model.provider,
      maxPages: MAX_PAGES,
    });
    const reading = { kernel, model, document, bytes, attachment, onStage: stage };
    const readings = await readForms(reading, await sortForms(reading));
    stage("Saving the reading");
    // A refusal mid-read must not replace earlier readings or remove their linked facts.
    stopIfReadHere("The Documents page");
    await shelf.replaceReadings(document.id, readings);
  } catch (err) {
    await shelf.setStatus(document.id, "failed", problemOf(err));
  }
}

/**
 * Reads a file as one filed return, with no sorting step first: the person said what
 * the file is. Used by "Analyze a Return".
 */
export async function analyzeAsFiledReturn(args: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  model: ModelConfig;
  document: ShelfDocument;
  onStage?: (stage: string) => void;
}): Promise<void> {
  const { kernel, shelf, model, document } = args;
  const stage = args.onStage ?? (() => undefined);
  await shelf.setStatus(document.id, "reading", null);
  stage("Opening the file");
  try {
    stopIfReadHere("Analyze a Return");
    const bytes = await shelf.readBytes(document);
    const reading = await readAsFiledReturn({ kernel, model, document, bytes, onStage: stage });
    const read = filedReturnIn(reading.input);
    if (read) reading.input = { ...withoutSsns(read) };
    stage("Saving the reading");
    stopIfReadHere("Analyze a Return");
    await shelf.replaceReadings(document.id, [reading]);
  } catch (err) {
    await shelf.setStatus(document.id, "failed", problemOf(err));
  }
}

export interface UseResult {
  recorded: ShelfReading[];
  failed: Array<{ reading: ShelfReading; problem: string }>;
}

/**
 * Records readings in a return with each reader's own code: the same facts,
 * with their source, that Cade writes when he reads the file in a conversation.
 */
export async function recordReadingsInFiling(args: {
  shelf: DocumentShelf;
  store: FilingStore;
  filing: FilingRecord;
  readings: ShelfReading[];
  filenameOf: (documentId: string) => string;
}): Promise<UseResult> {
  const { shelf, store, filing } = args;
  const readers = documentReaders();
  const userId = await store.owner(filing.id);
  const result: UseResult = { recorded: [], failed: [] };

  /*
   * A reader's own code writes the facts, so the facts of one reading are the facts that
   * exist after its run and did not exist before it. Each is linked to its document.
   */
  const factIds = async () => new Set((await store.listFacts(filing.id)).map((fact) => fact.id));
  const linkNewFacts = async (reading: ShelfReading, before: Set<string>) => {
    const after = await factIds();
    await shelf.linkFacts(
      reading,
      filing.id,
      [...after].filter((id) => !before.has(id)),
    );
  };

  for (const reading of args.readings) {
    const before = await factIds();
    if (reading.toolName === FILED_RETURN_READER && reading.input !== null) {
      try {
        const filed = filedReturnIn(reading.input);
        if (!filed) throw new Error("An earlier version read this file. Analyze it again.");
        await recordFiledReturn(store, filing, filed);
        await linkNewFacts(reading, before);
        await shelf.markUsed(reading, filing.id);
        result.recorded.push(reading);
      } catch (err) {
        result.failed.push({ reading, problem: problemOf(err) });
      }
      continue;
    }
    const reader = readers.find((candidate) => candidate.name === reading.toolName);
    if (!reader || reading.input === null) continue;
    const sourceNote = `${reading.label} read from the file ${args.filenameOf(reading.documentId)}`;
    const input = "sourceNote" in reading.input ? { ...reading.input, sourceNote } : reading.input;
    try {
      await reader.execute(input, { filingId: filing.id, taxYear: filing.taxYear, userId });
      await linkNewFacts(reading, before);
      await shelf.markUsed(reading, filing.id);
      result.recorded.push(reading);
    } catch (err) {
      result.failed.push({ reading, problem: problemOf(err) });
    }
  }
  return result;
}
