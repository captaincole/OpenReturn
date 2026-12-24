/* The page's half of the prior-year eval: one filed return, through the app's one reader. */
import { readReturnPdf } from "../../src/core/filedReturn";
import type { ModelConfig } from "../../src/core/llm";
import { createTauriKernel } from "../../src/kernel/tauriKernel";
import type { TimedReading } from "./reading";

export async function readReturn(args: {
  model: ModelConfig;
  filename: string;
  base64: string;
}): Promise<TimedReading> {
  const started = Date.now();
  const reading = await readReturnPdf({
    kernel: createTauriKernel(),
    model: args.model,
    filename: args.filename,
    bytes: Uint8Array.from(atob(args.base64), (char) => char.charCodeAt(0)),
  });
  return { ...reading, durationMs: Date.now() - started };
}
