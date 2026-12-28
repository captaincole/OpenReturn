/*
 * What a button does that Cade can do too: the button calls Cade's own tool, with the return
 * it is on. So a click and a sentence to Cade write the same facts under the same keys.
 */
import { attachDocument } from "../../../cade/src/tools/core/attachDocument";
import { confirmPriorYearCarryforward } from "../../../cade/src/tools/ingest/priorYearTools";
import type { FilingRecord, FilingStore } from "./filingStore";
import { requestContextFor } from "./tools";

interface CadeTool {
  inputSchema?: { parse(input: unknown): unknown };
  execute?: (input: never, context: never) => Promise<unknown>;
}

async function runTool<T>(filing: FilingRecord, tool: CadeTool, input: unknown): Promise<T> {
  const parsed = tool.inputSchema ? tool.inputSchema.parse(input) : input;
  const context = { requestContext: requestContextFor(filing.ownerId) };
  return (await tool.execute?.(parsed as never, context as never)) as T;
}

/** Copies one field of last year's Form 1040 that the person confirmed is unchanged. */
export function confirmUnchanged(
  filing: FilingRecord,
  field: string,
): Promise<{ recorded: string[]; skipped: { key: string; reason: string }[] }> {
  const tool = confirmPriorYearCarryforward as unknown as CadeTool;
  return runTool(filing, tool, { year: filing.taxYear, fields: [field] });
}

/** The same for a file that the person chose on a screen. */
export async function attachFile(
  store: FilingStore,
  filing: FilingRecord,
  attachmentKey: string,
  file: File,
): Promise<void> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  await attachToReturn(store, filing, attachmentKey, { name: file.name, type: file.type, bytes });
}

/** Stores a file and records it as one of the return's required attachments. */
export async function attachToReturn(
  store: FilingStore,
  filing: FilingRecord,
  attachmentKey: string,
  file: { name: string; type: string; bytes: Uint8Array },
): Promise<void> {
  await store.saveUserDocument({
    filingId: filing.id,
    category: "uploads",
    filename: file.name,
    mimeType: file.type || "application/pdf",
    bytes: file.bytes,
  });
  const tool = attachDocument as unknown as CadeTool;
  const input = { attachmentKey, filename: file.name };
  const result = await runTool<{ recorded: boolean; reason?: string }>(filing, tool, input);
  if (!result.recorded) throw new Error(result.reason ?? "The document was not attached.");
}
