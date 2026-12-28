/*
 * "Analyze a Return": a person adds a filed return, of anybody, and asks Cade about it.
 *
 * A studied return lives on the document shelf under the owner "study". No return of the
 * person is ever offered its reading, so it cannot change their own taxes. The file goes to the
 * model once, to be read into tax facts with no Social Security number. A question sends those
 * facts, and never the file.
 */
import { PRIOR_YEAR_RETURN_KEYS } from "@openreturn/engine/facts";
import { renamedLines } from "../../../cade/src/workflows/ingestPriorReturn/formYears";
import type { DesktopKernel } from "../kernel/types";
import { FILED_RETURN_READER, type ShelfDocument, type ShelfReading } from "./documentShelf";
import { filedReturnIn, withoutSsns } from "./filedReturn";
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

/* A model that is only told "short answers" lists the whole return for a broad question. */
const LENGTH_RULES = [
  "- Start short. The first answer to a question has at most 100 words, in plain words: the answer in one or two sentences, then at most three points of one line each. It has no table and no headings.",
  '- For a broad question ("What stands out?", "Give me a summary"), choose the three things that matter most: the largest or the least usual. Do not go through the lines of the return.',
  "- Then offer one thing that you can explain further, in one short sentence.",
  "- Go longer only when the person asks for it: for more detail, for each line, or for a comparison. Only then use a table, when amounts are compared across lines, forms or years.",
];

function instructions(reading: ShelfReading, taxYear: number): string {
  const filedReturn = filedReturnIn(reading.input);
  /* Also for a reading that an earlier version stored. */
  const facts = filedReturn ? withoutSsns(filedReturn).facts : [];
  const renamed = renamedLines(taxYear);
  return [
    `You are Cade, the CPA of OpenReturn. A person studies a filed ${taxYear} income tax return and asks you about it. The return may be another person's: a public figure's, a relative's. It is not the return you prepare for them.`,
    "You have the tax facts that were read from the return, below. You do not have the file.",
    "Rules:",
    "- Answer from the facts. Put the form, the line and the page of each amount in brackets after it, for example (Form 1040 line 11a, page 1). The page is in the fact's sourceNote.",
    "- Never invent a number. A line that is not in the facts was blank, or was not read: say that you do not have it, and which form and line to look at in the file.",
    "- When the person asks about a line, explain why it is what it is: which amounts feed it, which rule applies. Say when you are not sure.",
    `- The return is for tax year ${taxYear}. Limits and rates change each year: when you state one from memory, name the year you mean.`,
    ...(renamed
      ? [
          `- The facts keep the older names of some Form 1040 lines. On the ${taxYear} form, ${renamed}.`,
        ]
      : []),
    "- Do not give advice about the person's own taxes from this return, and do not record anything. This is a reading room.",
    ...LENGTH_RULES,
    "",
    "The tax facts of the return, as JSON:",
    JSON.stringify(facts),
  ].join("\n");
}

/** One question about a studied return, answered from its tax facts. */
export async function askAboutReturn(args: {
  kernel: DesktopKernel;
  model: ModelConfig;
  reading: ShelfReading;
  taxYear: number;
  /** The conversation so far, the new question last. */
  messages: StudyMessage[];
  onText: (textSoFar: string) => void;
}): Promise<string> {
  const { kernel, model } = args;
  const messages: LlmMessage[] = args.messages.map(({ role, content }) => ({ role, content }));

  let text = "";
  const ask = () =>
    streamModelTurn({
      transport: kernel.llm,
      config: model,
      system: instructions(args.reading, args.taxYear),
      messages,
      tools: [],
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
