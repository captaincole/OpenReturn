/* One judge call of Canon's: a prompt goes in, an object that fits the schema comes out. */
import { askStructured } from "../core/askStructured";
import type { ModelConfig } from "../core/llm";
import { tracedTransport } from "../core/trace";
import type { DesktopKernel } from "../kernel/types";
import type { JudgeRequest } from "../shims/mastra/agent";

export function judgeCallWith(kernel: Pick<DesktopKernel, "llm" | "db">, config: ModelConfig) {
  return async (request: JudgeRequest): Promise<unknown> => {
    const { output } = await askStructured({
      transport: tracedTransport(kernel.llm, kernel.db, `judge: ${request.name}`),
      config,
      name: request.name,
      system: request.system,
      parts: [{ type: "text", text: request.prompt }],
      schema: request.schema,
      signal: request.signal,
    });
    return output;
  };
}
