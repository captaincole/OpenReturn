import { beforeAll, describe, expect, it, vi } from "vitest";
import type { JudgeRun } from "../../../src/judge";
import type { AnswerQuestionInput, AskStepLog } from "../../../src/workflows/ask";
import { fakeJudges } from "../../support/judges";

// A failed turn's log is the record we diagnose from, so a throw must keep the steps.

vi.mock("../../../src/db/corpusSearch", () => ({
  hybridSearchRefDocs: async ({ query }: { query: string }) => [
    {
      blockId: "doc::sec::b01",
      docId: "doc",
      documentTitle: "Doc",
      format: "pdf",
      published: null,
      sectionId: "sec",
      sectionHeading: "Section",
      pageNum: 1,
      blockType: "paragraph",
      text: `passage for ${query}`,
      snippet: "",
      score: 1,
    },
  ],
}));

type AnswerQuestion = (run: JudgeRun, input: AnswerQuestionInput) => Promise<unknown>;
let answerQuestion: AnswerQuestion;

beforeAll(async () => {
  ({ answerQuestion } = await import("../../../src/workflows/ask"));
});

describe("answerQuestion's query log", () => {
  it("leaves the completed steps with the caller when a judge throws", async () => {
    const steps: AskStepLog[] = [];
    const judges = fakeJudges({
      askQueryFormulator: async () => ({ queries: ["q1"], namedDocuments: [] }),
      askAnswerer: async () => {
        throw new Error("model down");
      },
    });

    await expect(answerQuestion(judges, { question: "?", steps })).rejects.toThrow("model down");
    expect(steps.map((step) => step.kind)).toEqual(["formulate", "retrieve"]);
  });
});
