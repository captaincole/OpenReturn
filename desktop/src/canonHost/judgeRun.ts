/* How Canon's judges reach the model that the person chose in Settings. */
import type { JudgeRun } from "../../../canon/src/judge";
import { askStructured } from "../core/askStructured";
import type { ModelConfig } from "../core/llm";
import { tracedTransport } from "../core/trace";
import type { DesktopKernel } from "../kernel/types";

/** Each judge of the run stops with the signal. */
export const judgeRunWith = (
  kernel: Pick<DesktopKernel, "llm" | "db">,
  config: ModelConfig,
  signal: AbortSignal,
): JudgeRun => ({
  async call({ judge, prompt, schema }) {
    const { output } = await askStructured({
      transport: tracedTransport(kernel.llm, kernel.db, `judge: ${judge.name}`),
      config,
      name: judge.name,
      system: judge.instructions,
      parts: [{ type: "text", text: prompt }],
      schema,
      signal,
    });
    return output;
  },
  warn: (message, detail) => console.warn(message, detail),
});
