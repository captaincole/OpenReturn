/*
 * The app's Model over a real SQLite database, for the tests of the view models. The engine
 * computes for real. Filling a PDF and Cade's answers wait until the test lets them end.
 */
import type { FilledForm } from "../../../cade/src/fillForms";
import { connectCade } from "../../src/core/cade";
import type { ModelConfig } from "../../src/core/llm";
import { createAppModel, type AppModel } from "../../src/core/state/appModel";
import type { Evaluator } from "../../src/core/state/returnStates";
import { handleEngineRequest } from "../../src/engine/engine.worker";
import type { ProtectedEngineClient } from "../../src/engine/engineClient";
import type { LlmStreamChunk } from "../../src/kernel/types";
import { createSqliteKernel } from "./sqliteKernel";

type Inputs = Parameters<Evaluator["evaluate"]>[0];

/** Work that waits for the test. */
export interface Waiting<Answer> {
  about: string;
  end(answer: Answer): void;
  fail(reason: string): void;
}

/** A form that is being filled. */
export interface WaitingFill extends Waiting<Uint8Array> {
  end(pdf: Uint8Array, unfinished?: boolean): void;
}

/** One request of Cade to the model: the test says his words, and then ends the answer. */
export interface WaitingAnswer {
  says(words: string): void;
  /** Calls the one tool that the request gives. */
  calls(tool: string, input: object): void;
  end(): void;
  fail(reason: string): void;
}

const evaluate = async (inputs: Inputs) => {
  const response = await handleEngineRequest({ id: 1, type: "evaluate", inputs });
  if (!response.ok || response.type !== "evaluate") throw new Error("the engine gave no return");
  return response.summary;
};

const sse = (data: unknown): LlmStreamChunk => ({
  type: "data",
  chunk: `data: ${JSON.stringify(data)}\n\n`,
});

export const HAIKU = { provider: "anthropic", model: "claude-haiku-5-5" } as ModelConfig;

export interface TestApp {
  model: AppModel;
  fills: WaitingFill[];
  answers: WaitingAnswer[];
}

export async function openTestApp(): Promise<TestApp> {
  const fills: WaitingFill[] = [];
  const answers: WaitingAnswer[] = [];
  const kernel = await createSqliteKernel({
    loadBlankPdf: async () => new Uint8Array([1]),
    onStreamRequest: (_request, emit) =>
      new Promise<void>((resolve) => {
        answers.push({
          says: (text) =>
            emit(
              sse({
                type: "content_block_delta",
                index: 0,
                delta: { type: "text_delta", text },
              }),
            ),
          calls(name, input) {
            const content_block = { type: "tool_use", id: "call-1", name };
            const partial_json = JSON.stringify(input);
            const delta = { type: "input_json_delta", partial_json };
            emit(sse({ type: "content_block_start", index: 0, content_block }));
            emit(sse({ type: "content_block_delta", index: 0, delta }));
            emit(sse({ type: "content_block_stop", index: 0 }));
          },
          end() {
            emit(sse({ type: "message_delta", delta: { stop_reason: "end_turn" } }));
            resolve();
          },
          fail(message) {
            emit({ type: "error", message });
            resolve();
          },
        });
      }),
  });
  const fillForms: ProtectedEngineClient["fillForms"] = (inputs, [{ formId }]) =>
    new Promise<FilledForm[]>((resolve, reject) => {
      fills.push({
        about: `${inputs.filing.id} ${formId}`,
        end: (pdfBytes, unfinished = false) =>
          resolve([{ formId, pdfBytes, linesPopulated: 1, unfinished, warnings: [] }]),
        fail: (reason) => reject(new Error(reason)),
      });
    });
  const model = createAppModel(kernel, { evaluate, fillForms });
  await connectCade(model.kernel);
  model.connection.set({ cadeModel: HAIKU, ready: true, canonReady: true });
  return { model, fills, answers };
}
