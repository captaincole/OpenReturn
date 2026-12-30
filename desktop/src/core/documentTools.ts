/*
 * What Cade can do with the person's Documents: look at what is there, and add a file to the
 * return of the conversation. A person can have several returns for one year, so a file goes
 * into a return only when the person asks for it, there. The values were read when the file
 * was added to Documents: nothing here calls a model.
 */
import { z } from "zod";
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import type { MoreForCade } from "./cade";
import { recordReadingsInFiling } from "./documentAnalysis";
import {
  FILED_RETURN_READER,
  readingsToUse,
  readingTitle,
  yearServed,
  type DocumentShelf,
  type ShelfDocument,
  type ShelfReading,
  type ShelfUse,
} from "./documentShelf";
import { valueWithoutSsns } from "./filedReturn";
import type { FilingRecord, FilingStore } from "./filingStore";
import type { AgentTool } from "./tools";

const instructions = `## The user's Documents

The user keeps files (a W-2, a 1099, last year's return) in Documents, a screen of the app that all their returns share. The app has already read each file. No file there is in this return until you add it.

- When the user says that they uploaded, added or already have a document, and no file came with the message, call \`list-documents\` first. Do this before you say that you cannot find it, and before \`request-document-upload\`.
- At the start of a return, call \`list-documents\` once. If it lists files for this return that are not in it, name them and ask whether to add them. Then ask for other documents.
- Add files with \`add-documents\` when the user asks for it or says yes. When the user already said that they uploaded a file for this return, that is a yes. Never add a file that the user did not mean: it can belong to another person or to another return.
- Do not call an ingest tool for a file in Documents. \`add-documents\` records the values that were read from it. Activate the skill of the document for the questions that follow it.
- After it, say in one or two sentences what was recorded. When a file was not added, say the reason that the tool gives.`;

type FormState = "in this return" | "can be added" | "cannot be added";

interface Shelf {
  filing: FilingRecord;
  documents: ShelfDocument[];
  readings: ShelfReading[];
  uses: ShelfUse[];
}

const STATUS_WORDS: Record<ShelfDocument["status"], string> = {
  new: "not read yet: the user presses Analyze in Documents",
  reading: "being read now: ready in a minute",
  read: "read",
  failed: "could not be read",
};

/* Why this return cannot take a form; null when it can. */
function whyNot(reading: ShelfReading, taxYear: number): string | null {
  if (reading.problem !== null) return reading.problem;
  if (reading.toolName === null || reading.input === null)
    return "The app has no reader for this form.";
  const year = yearServed(reading);
  if (year === taxYear) return null;
  if (year === null) return "The file shows no tax year.";
  return reading.toolName === FILED_RETURN_READER
    ? `It is the ${reading.taxYear} return. It goes into a ${year} return, as last year's.`
    : `It is for tax year ${year}, and this return is for ${taxYear}.`;
}

function formOf(reading: ShelfReading, { filing, uses }: Shelf) {
  const reason = whyNot(reading, filing.taxYear);
  const isUsed = uses.some(({ readingId }) => readingId === reading.id);
  const state: FormState = isUsed
    ? "in this return"
    : reason === null
      ? "can be added"
      : "cannot be added";
  return {
    form: readingTitle(reading),
    taxYear: reading.taxYear,
    state,
    ...(state === "cannot be added" && reason ? { reason } : {}),
  };
}

/* A Social Security number is in the return, and not in the conversation. */
const shownFact = ({ key, value }: TaxFactRow) => ({
  key,
  value: key.endsWith("ssn") ? "recorded" : valueWithoutSsns(value),
});

async function openShelf(store: FilingStore, shelf: DocumentShelf, filingId: string) {
  const filing = (await store.listFilings()).find(({ id }) => id === filingId);
  if (!filing) throw new Error("This return is not there any more.");
  const profile = filing.demo ? "demo" : "you";
  const [documents, readings, usesByFiling] = await Promise.all([
    shelf.listDocuments(profile),
    shelf.listReadings(profile),
    shelf.listUsesByFiling(),
  ]);
  return { filing, documents, readings, uses: usesByFiling[filingId] ?? [] };
}

const nameIn = ({ documents }: Shelf, documentId: string) =>
  documents.find(({ id }) => id === documentId)?.filename ?? "a stored file";

interface NotAdded {
  file: string;
  form?: string;
  reason: string;
}

/* What the person asked for and this return cannot take, each with its reason. */
function leftOut(found: Shelf, documentIds: string[]): NotAdded[] {
  const { documents, readings } = found;
  const unknown = documentIds.filter((id) => !documents.some((document) => document.id === id));
  const wanted = documents.filter(({ id }) => documentIds.includes(id));
  const forms = readings
    .filter(({ documentId }) => documentIds.includes(documentId))
    .map((reading) => ({ file: nameIn(found, reading.documentId), ...formOf(reading, found) }));
  return [
    ...unknown.map((id) => ({ file: id, reason: "Documents has no file with this documentId." })),
    ...wanted
      .filter(({ status }) => status !== "read")
      .map(({ filename, status }) => ({ file: filename, reason: STATUS_WORDS[status] })),
    ...forms
      .filter(({ state }) => state !== "can be added")
      .map(({ file, form, state, reason }) => ({ file, form, reason: reason ?? state })),
  ];
}

const listTool = (store: FilingStore, shelf: DocumentShelf): AgentTool => ({
  name: "list-documents",
  description:
    "List the files in the user's Documents: the forms in each file, their tax years, and whether each is in this return, can be added to it with add-documents, or cannot. It gives no amounts. Call it when the user says that they uploaded or have a document.",
  inputSchema: z.object({}),
  async execute(_input, { filingId }) {
    const found = await openShelf(store, shelf, filingId);
    return {
      taxYearOfThisReturn: found.filing.taxYear,
      documents: found.documents.map((document) => ({
        documentId: document.id,
        filename: document.filename,
        addedOn: document.createdAt.slice(0, 10),
        status: STATUS_WORDS[document.status],
        ...(document.error ? { problem: document.error } : {}),
        forms: found.readings
          .filter(({ documentId }) => documentId === document.id)
          .map((reading) => formOf(reading, found)),
      })),
    };
  },
});

const addTool = (store: FilingStore, shelf: DocumentShelf): AgentTool => ({
  name: "add-documents",
  description:
    "Add files from the user's Documents to this return: it records the values that the app read from each file, with the file as their source. Call list-documents first, and pass the documentId of each file that the user wants in this return. It returns the facts that were recorded, and why a form was not added.",
  inputSchema: z.object({
    documentIds: z
      .array(z.string())
      .describe("The documentId of each file, copied from list-documents."),
  }),
  async execute(input, { filingId }) {
    const { documentIds } = input as { documentIds: string[] };
    const found = await openShelf(store, shelf, filingId);
    const { filing, uses } = found;
    const readings = found.readings.filter(({ documentId }) => documentIds.includes(documentId));
    const before = new Set((await store.listFacts(filingId)).map(({ id }) => id));
    const { recorded, failed } = await recordReadingsInFiling({
      shelf,
      store,
      filing,
      readings: readingsToUse(readings, uses, filing.taxYear),
      filenameOf: (documentId) => nameIn(found, documentId),
    });
    const facts = await store.listFacts(filingId);
    const named = (reading: ShelfReading) => ({
      file: nameIn(found, reading.documentId),
      form: readingTitle(reading),
    });
    return {
      added: recorded.map(named),
      notAdded: [
        ...leftOut(found, documentIds),
        ...failed.map(({ reading, problem }) => ({ ...named(reading), reason: problem })),
      ],
      factsRecorded: facts.filter(({ id }) => !before.has(id)).map(shownFact),
    };
  },
});

/** The tools, and how Cade uses them. */
export const documentTools = (store: FilingStore, shelf: DocumentShelf): MoreForCade => ({
  instructions,
  tools: [listTool(store, shelf), addTool(store, shelf)],
});
