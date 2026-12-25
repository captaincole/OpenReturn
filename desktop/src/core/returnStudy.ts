/*
 * "Analyze a Return": a person adds a filed return, of anybody, and asks Cade about it.
 *
 * A studied return lives on the document shelf under the owner "study". No return of the
 * person is ever offered its reading, so it cannot change their own taxes. Cade answers
 * from the reading and, where the provider can read a PDF, from the file itself. The stored
 * reading holds no Social Security number. The file does, when the return prints one.
 */
import { PRIOR_YEAR_RETURN_KEYS } from "@openreturn/engine/facts";
import type { DesktopKernel } from "../kernel/types";
import { attachmentFor } from "./documentAttachment";
import {
  FILED_RETURN_READER,
  type DocumentShelf,
  type ShelfDocument,
  type ShelfReading,
} from "./documentShelf";
import { filedReturnIn } from "./filedReturn";
import { streamModelTurn, type LlmMessage, type ModelConfig } from "./llm";
import { traceLoneCall } from "./trace";

/** The tax years this tool takes. */
export const STUDY_YEARS = [2024, 2025];

export interface StudyMessage {
  id: string;
  documentId: string;
  role: "user" | "assistant";
  content: string;
}

const SCHEMA = `CREATE TABLE IF NOT EXISTS study_messages (
  id          TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  role        TEXT NOT NULL,
  content     TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
)`;

export class StudyChat {
  private ready: Promise<unknown> | null = null;

  constructor(private readonly kernel: DesktopKernel) {}

  private ensureSchema(): Promise<unknown> {
    this.ready ??= this.kernel.db.execute(SCHEMA, []);
    return this.ready;
  }

  async list(documentId: string): Promise<StudyMessage[]> {
    await this.ensureSchema();
    const rows = await this.kernel.db.query(
      `SELECT id, document_id, role, content FROM study_messages
       WHERE document_id = ? AND content <> '' ORDER BY created_at, rowid`,
      [documentId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      documentId: String(row.document_id),
      role: row.role === "assistant" ? "assistant" : "user",
      content: String(row.content),
    }));
  }

  async add(
    documentId: string,
    role: StudyMessage["role"],
    content: string,
  ): Promise<StudyMessage> {
    await this.ensureSchema();
    const id = crypto.randomUUID();
    await this.kernel.db.execute(
      `INSERT INTO study_messages (id, document_id, role, content) VALUES (?, ?, ?, ?)`,
      [id, documentId, role, content],
    );
    return { id, documentId, role, content };
  }

  async clear(documentId: string): Promise<void> {
    await this.ensureSchema();
    await this.kernel.db.execute(`DELETE FROM study_messages WHERE document_id = ?`, [documentId]);
  }
}

/** What the tool can say about one studied file. */
export type StudyState =
  | { kind: "ready"; reading: ShelfReading; taxYear: number; title: string }
  | { kind: "waiting" }
  | { kind: "problem"; problem: string };

function nameOf(person: unknown): string {
  if (!person || typeof person !== "object") return "";
  const { firstName, lastName } = person as { firstName?: string; lastName?: string };
  return [firstName, lastName].filter(Boolean).join(" ");
}

/** "Alex Morales and Sam Morales", from the names printed on the return; empty when none is. */
function namesOn(reading: ShelfReading): string {
  const facts = filedReturnIn(reading.input)?.facts ?? [];
  const form = (facts.find((fact) => fact.key === PRIOR_YEAR_RETURN_KEYS.form1040)?.value ??
    {}) as { taxpayer?: unknown; spouse?: unknown };
  return [nameOf(form.taxpayer), nameOf(form.spouse)].filter(Boolean).join(" and ");
}

export function studyStateOf(document: ShelfDocument, readings: ShelfReading[]): StudyState {
  if (document.status === "failed")
    return { kind: "problem", problem: document.error ?? "The file was not read." };
  const reading = readings.find((candidate) => candidate.toolName === FILED_RETURN_READER);
  if (!reading) return { kind: "waiting" };
  if (reading.problem !== null || reading.input === null) {
    return { kind: "problem", problem: reading.problem ?? "The file was not read." };
  }
  if (!filedReturnIn(reading.input))
    return { kind: "problem", problem: "An earlier version read this file. Read it again." };
  if (reading.taxYear === null || !STUDY_YEARS.includes(reading.taxYear)) {
    const found = reading.taxYear === null ? "no tax year" : `tax year ${reading.taxYear}`;
    return {
      kind: "problem",
      problem: `This tool reads 2024 and 2025 returns. The file shows ${found}.`,
    };
  }
  const names = namesOn(reading);
  const title = names
    ? `${names} · ${reading.taxYear} return`
    : `${reading.taxYear} return · ${document.filename}`;
  return { kind: "ready", reading, taxYear: reading.taxYear, title };
}

function instructions(args: { taxYear: number; reading: ShelfReading; hasFile: boolean }): string {
  const source = args.hasFile
    ? "The first message carries the return itself as a PDF. Read it for every answer; the reading below holds only some of its lines."
    : "You cannot see the file. You have only the reading below, which holds some of the return's lines. When a question needs a line that is not in it, say that this model cannot open the file and that an Anthropic model can.";
  return [
    `You are Cade, the CPA of OpenReturn. A person studies a filed ${args.taxYear} income tax return and asks you about it. The return may be another person's: a public figure's, a relative's. It is not the return you prepare for them.`,
    source,
    "Rules:",
    "- Answer from the return. Name the form and the line of each amount you give, and the page when you see it.",
    "- Never invent a number. When the return does not show something, say so.",
    "- Explain why a line is what it is when you can: which amounts feed it, which rule applies. Say when you are not sure.",
    `- The return is for tax year ${args.taxYear}. Limits and rates change each year: when you state one from memory, name the year you mean.`,
    "- Never write a Social Security number, a bank account number or a PIN, even when the person asks for it.",
    "- Do not give advice about the person's own taxes from this return, and do not record anything. This is a reading room.",
    "- Short answers. Plain words first, then the form and line.",
    "- The screen shows Markdown. Use a table when you compare amounts across lines, forms or years, and a list for separate points.",
    "",
    "The reading of the return (the lines of its forms, with the pages they are on, as JSON):",
    JSON.stringify(filedReturnIn(args.reading.input)?.facts),
  ].join("\n");
}

/**
 * One question about a studied return. The file rides on the first message of the
 * conversation every time, so the provider can reuse its cached copy for a later question.
 */
export async function askAboutReturn(args: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  model: ModelConfig;
  document: ShelfDocument;
  reading: ShelfReading;
  taxYear: number;
  /** The conversation so far, the new question last. */
  messages: StudyMessage[];
  onText: (textSoFar: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const { kernel, shelf, model, document } = args;
  const canReadPdf = model.provider === "anthropic" && document.mimeType === "application/pdf";
  const attachment = canReadPdf
    ? await attachmentFor({
        bytes: await shelf.readBytes(document),
        filename: document.filename,
        mimeType: document.mimeType,
        provider: model.provider,
        maxPages: 0,
      })
    : undefined;

  const messages: LlmMessage[] = args.messages.map((message, index) => ({
    role: message.role,
    content: message.content,
    ...(index === 0 && attachment ? { attachment } : {}),
  }));

  let text = "";
  const ask = () =>
    streamModelTurn({
      transport: kernel.llm,
      config: model,
      system: instructions({
        taxYear: args.taxYear,
        reading: args.reading,
        hasFile: attachment !== undefined,
      }),
      messages,
      tools: [],
      signal: args.signal,
      onEvent: (event) => {
        if (event.type !== "text-delta") return;
        text += event.delta;
        args.onText(text);
      },
    });
  const result = await traceLoneCall(kernel.db, "study a return", ask, (turn) => turn.usage);
  const answer = result.text || text;
  if (answer.trim() === "") throw new Error(emptyAnswerProblem(result.stopReason));
  return answer;
}

/** Why an answer came back with no words, for the person who asked. */
function emptyAnswerProblem(stopReason: string | undefined): string {
  if (stopReason === "max_tokens") {
    return "Cade ran out of room before he wrote an answer: the model used its whole answer limit on thinking. Ask again, or ask a narrower question.";
  }
  if (stopReason === "refusal") return "The model declined to answer this question.";
  const reason = stopReason ? ` (the model stopped with "${stopReason}")` : "";
  return `Cade returned no answer${reason}. Ask again.`;
}
