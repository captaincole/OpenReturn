import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/*
 * The ask-turn workflow around a fake Canon: a completed answer lands on
 * the turn row, a failed run result marks the turn failed with Canon's
 * log, and a throw (Canon unreachable) marks it failed from the
 * workflow's onError. app.db is a throwaway file.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-ask-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");

type AskFn = (input: unknown) => Promise<unknown>;
let ask: AskFn = async () => {
  throw new Error("no fake set");
};

vi.mock("../../../../src/mastra/canon/client", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../../../src/mastra/canon/client")>();
  return { ...real, askCanon: (input: unknown) => ask(input) };
});

const client = await import("../../../../src/mastra/canon/client");
const threads = await import("../../../../src/mastra/db/askThreads");
const filings = await import("../../../../src/mastra/db/filings");
const { tokenFor } = await import("../../../../src/mastra/db/idVault");
const { askTurnWorkflow } = await import("../../../../src/mastra/workflows/askTurn");

const userId = "owner";

const answered = {
  status: "ok" as const,
  answer: "Yes [1].",
  coverage: "covered" as const,
  citations: [],
  missingDocuments: [],
  log: { steps: [{ kind: "answer" }] },
};

async function runTurn(
  question: string,
  jurisdictions: ("federal" | "CA")[] = ["federal", "CA"],
  userId = "owner",
) {
  const { threadId, turnId } = await threads.createAskThread(userId, question, jurisdictions);
  const run = await askTurnWorkflow.createRun({ resourceId: userId });
  const result = await run.start({ inputData: { userId, threadId, turnId } });
  const thread = await threads.getAskThread(userId, threadId);
  return { result, threadId, turn: thread?.turns.find((turn) => turn.id === turnId) };
}

beforeAll(async () => {
  const { Mastra } = await import("@mastra/core");
  new Mastra({ workflows: { askTurn: askTurnWorkflow } });
});

afterEach(() => {
  ask = async () => {
    throw new Error("no fake set");
  };
});

describe("askTurn workflow", () => {
  it("sends Canon tokens, not ID numbers, with REDACT_IDS on", async () => {
    let sent: unknown;
    ask = async (input) => {
      sent = input;
      return answered;
    };
    process.env.REDACT_IDS = "1";
    try {
      await runTurn("Can I claim my mother? Her SSN is 666-12-3456.");
    } finally {
      delete process.env.REDACT_IDS;
    }
    expect(JSON.stringify(sent)).not.toContain("666-12-3456");
    expect(sent).toMatchObject({ question: "Can I claim my mother? Her SSN is [SSN-1]." });
  });

  /* A question names people as one speaks of them. What they are called stands in a filing. */
  it("sends no name that one of the person's filings holds, and puts it back in the answer", async () => {
    const sent: unknown[] = [];
    ask = async (input) => {
      sent.push((input as { question: string }).question);
      return { ...answered, answer: "[NAME-1] can [1]." };
    };
    for (const [taxYear, value] of [
      [2024, "Adeyemi"],
      [2025, "Okonedo"],
      [2025, "Dana"],
    ] as const) {
      const scope = { userId: "named", filingId: crypto.randomUUID() };
      await filings.createOwnerFiling({ ...scope, taxYear });
      await tokenFor(scope, "NAME", value);
    }
    vi.stubEnv("REDACT_IDS", "1");
    try {
      const { turn } = await runTurn(
        "Can Okonedo deduct the home office? Dana and Okonedo live apart.",
        ["federal"],
        "named",
      );
      expect(turn?.answer).toBe("Okonedo can [1].");
      await runTurn("Adeyemi is my last name after the divorce.", ["federal"], "named");
      /* Nobody else's filing says so. */
      await runTurn("Adeyemi is my last name after the divorce.", ["federal"]);
    } finally {
      vi.unstubAllEnvs();
    }
    expect(sent).toEqual([
      "Can [NAME-1] deduct the home office? [NAME-2] and [NAME-1] live apart.",
      "[NAME-1] is my last name after the divorce.",
      "[NAME-1] is my last name after the divorce.",
    ]);
  });

  it("masks bare replies in the question and history and reuses known account tokens", async () => {
    const sent: unknown[] = [];
    const prompt = "Which checking account should receive the refund for 2025?";
    ask = async (input) => {
      sent.push(input);
      return {
        ...answered,
        jurisdictions: ["federal"],
        answer: sent.length === 1 ? prompt : "Thanks.",
      };
    };
    vi.stubEnv("REDACT_IDS", "1");
    try {
      const { threadId, turnId } = await threads.createAskThread(userId, "Can I get a refund?", [
        "federal",
      ]);
      const start = async (id: string) => {
        const run = await askTurnWorkflow.createRun({ resourceId: userId });
        const result = await run.start({ inputData: { userId, threadId, turnId: id } });
        expect(result.status).toBe("success");
      };
      await start(turnId);
      for (const question of ["87654321", "Use 87654321 this time."]) {
        const next = await threads.addAskTurn(userId, threadId, question);
        if ("error" in next) throw new Error(next.error);
        await start(next.turnId);
      }
    } finally {
      vi.unstubAllEnvs();
    }
    expect(JSON.stringify(sent)).not.toContain("87654321");
    expect(sent[1]).toMatchObject({ question: "[ACCT-1]" });
    expect(sent[2]).toEqual({
      question: "Use [ACCT-1] this time.",
      history: [
        { question: "Can I get a refund?", answer: prompt },
        { question: "[ACCT-1]", answer: "Thanks." },
      ],
      jurisdictions: ["federal"],
    });
  });

  /* Canon's judge writes each of these from the question, so each can repeat a token. */
  const echo = (text: string) => ({
    ...answered,
    answer: `Yes, ${text} [1].`,
    missingDocuments: [`A letter for ${text}`],
    conflicts: [
      {
        kind: "instruction_vs_statute" as const,
        a: { blockId: "a", quote: "may" },
        b: { blockId: "b", quote: "shall" },
        note: `They disagree about ${text}.`,
      },
    ],
    log: { steps: [{ kind: "formulate", queries: [`dependent ${text}`] }] },
  });
  const storedRow = async (turnId: string) => {
    const db = await import("../../../../src/mastra/db/appDb");
    const res = await db.getAppDb().execute({
      sql: "SELECT * FROM ask_turns WHERE id = ?",
      args: [turnId],
    });
    return JSON.stringify(res.rows[0]);
  };

  it("stores Canon's answer with the number in place of the token, and masks it again next time", async () => {
    const sent: { question: string; history: unknown[] }[] = [];
    ask = async (input) => {
      sent.push(input as (typeof sent)[number]);
      return echo(sent.at(-1)!.question.match(/\[SSN-1\]/)?.[0] ?? "no token");
    };
    vi.stubEnv("REDACT_IDS", "1");
    try {
      const first = await runTurn("Can I claim my mother? Her SSN is 666-12-3456.");
      expect(first.turn).toMatchObject({
        status: "completed",
        answer: "Yes, 666-12-3456 [1].",
        missingDocuments: ["A letter for 666-12-3456"],
        conflicts: [{ note: "They disagree about 666-12-3456." }],
      });
      const row = await storedRow(first.turn!.id);
      expect(row).toContain("dependent 666-12-3456");
      expect(row).not.toMatch(/\[SSN-\d+\]/);

      /* The stored turn holds the number, so the follow-up's history is masked afresh. */
      const next = await threads.addAskTurn(userId, first.threadId, "Is SSN 666-12-3456 hers?");
      if ("error" in next) throw new Error(next.error);
      const run = await askTurnWorkflow.createRun({ resourceId: userId });
      await run.start({
        inputData: { userId, threadId: first.threadId, turnId: next.turnId },
      });
    } finally {
      vi.unstubAllEnvs();
    }
    expect(JSON.stringify(sent)).not.toContain("666");
    expect(sent[1]).toMatchObject({
      question: "Is SSN [SSN-1] hers?",
      history: [
        { question: "Can I claim my mother? Her SSN is [SSN-1].", answer: "Yes, [SSN-1] [1]." },
      ],
    });
  });

  it.each([
    [
      "a failed run",
      async () => ({ status: "failed", error: "no passage for [SSN-1]", log: { steps: [] } }),
      "The answer failed: no passage for 666-12-3456",
    ],
    [
      "a throw that quotes the question",
      async () => {
        throw new client.CanonToolError('Canon run_ask failed: bad input "SSN [SSN-1]"');
      },
      'The answer failed: Canon run_ask failed: bad input "SSN 666-12-3456"',
    ],
  ])("shows no token in the reason for %s", async (_name, fake, reason) => {
    ask = fake;
    vi.stubEnv("REDACT_IDS", "1");
    try {
      const { turn } = await runTurn("Can I claim my mother? Her SSN is 666-12-3456.");
      expect(turn).toMatchObject({ status: "failed", error: reason });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("stores the answer as Canon wrote it with redaction disabled", async () => {
    ask = async () => echo("[SSN-1]");
    vi.stubEnv("REDACT_IDS", "0");
    try {
      const { turn } = await runTurn("What does [SSN-1] mean? Mine is 666-12-3456.");
      expect(turn).toMatchObject({ status: "completed", answer: "Yes, [SSN-1] [1]." });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("leaves the question unchanged with redaction disabled", async () => {
    const question = "My SSN is 666-12-3456.";
    const fake = vi.fn(async () => answered);
    ask = fake;
    vi.stubEnv("REDACT_IDS", "0");
    try {
      await runTurn(question);
    } finally {
      vi.unstubAllEnvs();
    }
    expect(fake).toHaveBeenCalledWith(expect.objectContaining({ question }));
  });

  it("records the answer on the turn", async () => {
    ask = async () => answered;
    const { result, turn } = await runTurn("Is it deductible?");
    expect(result.status).toBe("success");
    expect(turn).toMatchObject({ status: "completed", answer: "Yes [1].", coverage: "covered" });
    expect(turn?.durationMs).toBeGreaterThanOrEqual(0);
  });

  it("keeps the statute round and the conflicts in the query log, and shows the conflicts", async () => {
    const conflict = {
      kind: "instruction_vs_statute" as const,
      a: { blockId: "irs-pub-225-2025::sec::excess-business-loss::b01", quote: "are included" },
      b: {
        blockId: "usc-26-2025::sec::s461::l-3-B",
        quote: "shall not be taken into account",
        citation: "26 U.S.C. § 461(l)(3)(B)",
      },
      note: "They disagree on capital losses.",
    };
    ask = async () => ({
      ...answered,
      statuteConsulted: true,
      conflicts: [conflict],
      log: { steps: [{ kind: "statute", queries: [] }] },
    });
    const { turn } = await runTurn("Does a business capital loss count?");
    expect(turn?.conflicts).toEqual([conflict]);
    const db = await import("../../../../src/mastra/db/appDb");
    const row = await db.getAppDb().execute({
      sql: "SELECT log_json FROM ask_turns WHERE id = ?",
      args: [turn!.id],
    });
    expect(JSON.parse(String(row.rows[0].log_json))).toEqual({
      steps: [{ kind: "statute", queries: [] }],
      statuteConsulted: true,
      conflicts: [conflict],
      jurisdictions: ["federal", "CA"],
    });
  });

  it("asks Canon for the turn's jurisdictions and stores the ones it searched", async () => {
    const seen: unknown[] = [];
    ask = async (input) => {
      seen.push((input as { jurisdictions?: unknown }).jurisdictions);
      return { ...answered, jurisdictions: ["CA"] };
    };
    const { turn } = await runTurn("Is it deductible in California?", ["CA"]);
    expect(seen).toEqual([["CA"]]);
    expect(turn?.jurisdictions).toEqual(["CA"]);
  });

  it("keeps the jurisdictions asked for when the run fails", async () => {
    ask = async () => ({ status: "failed", error: "answer: no output", log: { steps: [] } });
    const failed = await runTurn("Is it deductible?", ["CA"]);
    expect(failed.turn).toMatchObject({ status: "failed", jurisdictions: ["CA"] });
    ask = async () => {
      throw new client.CanonUnreachableError("down");
    };
    const thrown = await runTurn("Is it deductible?", ["federal"]);
    expect(thrown.turn).toMatchObject({ status: "failed", jurisdictions: ["federal"] });
  });

  it("marks the turn failed when Canon's run failed, keeping its log", async () => {
    ask = async () => ({ status: "failed", error: "answer: no output", log: { steps: [] } });
    const { result, turn } = await runTurn("Is it deductible?");
    expect(result.status).toBe("success");
    expect(turn).toMatchObject({ status: "failed", error: "The answer failed: answer: no output" });
  });

  it("marks the turn failed from onError when the call threw", async () => {
    ask = async () => {
      throw new client.CanonUnreachableError("Canon run_ask: Request timed out");
    };
    const { result, turn } = await runTurn("Is it deductible?");
    expect(result.status).toBe("failed");
    expect(turn?.status).toBe("failed");
    expect(turn?.error).toContain("Request timed out");
  });
});
