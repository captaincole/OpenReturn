import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

/*
 * An Ask turn around a fake Canon: a completed answer lands on
 * the turn row, a failed run result marks the turn failed with Canon's
 * log, and a throw (Canon unreachable) marks it failed
 * too. app.db is a throwaway file.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-ask-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

type AskFn = (input: unknown) => Promise<unknown>;
let ask: AskFn = async () => {
  throw new Error("no fake set");
};

vi.mock("../../../src/canon/client", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../../src/canon/client")>();
  return { ...real, askCanon: (input: unknown) => ask(input) };
});

const client = await import("../../../src/canon/client");
const threads = await import("../../../src/db/askThreads");
const { runAskTurn } = await import("../../../src/workflows/askTurn");

const userId = "owner";

const answered = {
  status: "ok" as const,
  answer: "Yes [1].",
  coverage: "covered" as const,
  citations: [],
  missingDocuments: [],
  log: { steps: [{ kind: "answer" }] },
};

async function runTurn(question: string, jurisdictions: ("federal" | "CA")[] = ["federal", "CA"]) {
  const { threadId, turnId } = await threads.createAskThread(userId, question, jurisdictions);
  const status = await runAskTurn({ userId, threadId, turnId });
  const thread = await threads.getAskThread(userId, threadId);
  return { status, turn: thread?.turns.find((turn) => turn.id === turnId) };
}

afterEach(() => {
  ask = async () => {
    throw new Error("no fake set");
  };
});

describe("an Ask turn", () => {
  it("records the answer on the turn", async () => {
    ask = async () => answered;
    const { status, turn } = await runTurn("Is it deductible?");
    expect(status).toBe("completed");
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
    const db = await import("../../../src/db/appDb");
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
    const { status, turn } = await runTurn("Is it deductible?");
    expect(status).toBe("failed");
    expect(turn).toMatchObject({ status: "failed", error: "The answer failed: answer: no output" });
  });

  it("marks the turn failed when the call threw", async () => {
    ask = async () => {
      throw new client.CanonUnreachableError("Canon run_ask: Request timed out");
    };
    const { status, turn } = await runTurn("Is it deductible?");
    expect(status).toBe("failed");
    expect(turn?.status).toBe("failed");
    expect(turn?.error).toContain("Request timed out");
  });
});
