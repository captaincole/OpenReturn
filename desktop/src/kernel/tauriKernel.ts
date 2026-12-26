/*
 * Tauri v2 IPC implementation of DesktopKernel.
 * Talks directly to the Rust native kernel (src-tauri/src/*) with zero localhost HTTP hops
 * and zero API keys exposed to WebView JavaScript.
 */

import { Channel, invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import type {
  CorpusLibrary,
  CorpusStatus,
  DesktopKernel,
  DocumentSourcePayload,
  KeySource,
  LibraryBlock,
  LibraryDocument,
  LibrarySection,
  LlmProxyRequest,
  LlmStreamChunk,
  PickedFiles,
  ProviderId,
  SqlResult,
  SqlValue,
} from "./types";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/* An abort reaches the request itself: Rust drops it, and the provider stops writing the answer. */
async function cancellable<T>(
  signal: AbortSignal | undefined,
  send: (requestId: string) => Promise<T>,
): Promise<T> {
  signal?.throwIfAborted();
  const requestId = crypto.randomUUID();
  const cancel = () => void invoke("llm_cancel_request", { requestId });
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    return await send(requestId);
  } finally {
    signal?.removeEventListener("abort", cancel);
  }
}

export function createTauriKernel(): DesktopKernel {
  return {
    mode: "tauri",

    db: {
      async query(sql: string, params: SqlValue[] = []): Promise<Record<string, unknown>[]> {
        return invoke<Record<string, unknown>[]>("db_query", { sql, params });
      },
      async execute(sql: string, params: SqlValue[] = []): Promise<SqlResult> {
        return invoke<SqlResult>("db_execute", { sql, params });
      },
      async run(sql: string, params: SqlValue[] = []): Promise<SqlResult> {
        return invoke<SqlResult>("db_run", { sql, params });
      },
      async batch(statements: Array<{ sql: string; params?: SqlValue[] }>): Promise<SqlResult[]> {
        return invoke<SqlResult[]>("db_batch", {
          statements: statements.map((statement) => ({
            sql: statement.sql,
            params: statement.params ?? [],
          })),
        });
      },
      async exportBackup(defaultFilename: string): Promise<string | null> {
        const target = await save({
          defaultPath: defaultFilename,
          filters: [{ name: "SQLite Database", extensions: ["db"] }],
        });
        if (!target) return null;
        await invoke("db_export_backup", { targetPath: target });
        return target;
      },
    },

    blobs: {
      async saveBlob(relativePath: string, bytes: Uint8Array): Promise<string> {
        return invoke<string>("save_blob", { relativePath, bytes: Array.from(bytes) });
      },
      async readBlob(relativePath: string): Promise<Uint8Array> {
        const data = await invoke<number[]>("read_blob", { relativePath });
        return Uint8Array.from(data);
      },
      async deleteBlob(relativePath: string): Promise<void> {
        await invoke("delete_blob", { relativePath });
      },
      async loadBlankPdf(taxYear: number, relativeDir: string): Promise<Uint8Array> {
        const data = await invoke<number[]>("load_blank_pdf", { taxYear, relativeDir });
        return Uint8Array.from(data);
      },
      async saveExportPdf(defaultFilename: string, bytes: Uint8Array): Promise<string | null> {
        const target = await save({
          defaultPath: defaultFilename,
          filters: [{ name: "Document", extensions: [defaultFilename.split(".").pop() ?? "pdf"] }],
        });
        if (!target) return null;
        await invoke("write_export_file", { path: target, bytes: Array.from(bytes) });
        return target;
      },
      async pickFiles(choice: {
        folder: boolean;
        extensions: string[];
      }): Promise<PickedFiles | null> {
        const chosen = choice.folder
          ? await open({ directory: true, multiple: false })
          : await open({
              multiple: true,
              filters: [{ name: "Documents", extensions: choice.extensions }],
            });
        if (chosen === null) return null;
        const paths = typeof chosen === "string" ? [chosen] : chosen;
        const read = await invoke<{ files: { name: string; bytes: number[] }[]; skipped: number }>(
          "read_picked_files",
          { paths, extensions: choice.extensions },
        );
        return {
          files: read.files.map((file) => ({
            name: file.name,
            bytes: Uint8Array.from(file.bytes),
          })),
          skipped: read.skipped,
        };
      },
    },

    corpus: {
      async status(): Promise<CorpusStatus> {
        return invoke<CorpusStatus>("corpus_status");
      },
      async query(library, sql, params) {
        return invoke<Record<string, unknown>[]>("corpus_query", { library, sql, params });
      },
      async listDocuments(library: CorpusLibrary = "corpus"): Promise<LibraryDocument[]> {
        return invoke<LibraryDocument[]>("corpus_list_documents", { library });
      },
      async getSections(
        docId: string,
        library: CorpusLibrary = "corpus",
        limit = 300,
      ): Promise<LibrarySection[]> {
        return invoke<LibrarySection[]>("corpus_get_sections", { library, docId, limit });
      },
      async getBlocks(
        docId: string,
        sectionId: string | null = null,
        library: CorpusLibrary = "corpus",
        limit = 120,
      ): Promise<LibraryBlock[]> {
        return invoke<LibraryBlock[]>("corpus_get_blocks", {
          library,
          docId,
          sectionId,
          limit,
        });
      },
      async getSource(
        docId: string,
        library: CorpusLibrary = "corpus",
      ): Promise<DocumentSourcePayload> {
        const raw = await invoke<{ docId: string; format: string; bytes: number[] }>(
          "corpus_get_source",
          { library, docId },
        );
        return {
          docId: raw.docId,
          format: raw.format,
          bytes: Uint8Array.from(raw.bytes),
        };
      },
      async installLibrary(library: CorpusLibrary): Promise<boolean> {
        const sourcePath = await open({
          multiple: false,
          filters: [{ name: "OpenReturn library", extensions: ["db"] }],
        });
        if (typeof sourcePath !== "string") return false;
        await invoke("corpus_install_library", { library, sourcePath });
        return true;
      },
      async removeLibrary(library: CorpusLibrary): Promise<void> {
        await invoke("corpus_remove_library", { library });
      },
    },

    llm: {
      async streamRequest(
        request: LlmProxyRequest,
        onChunk: (event: LlmStreamChunk) => void,
        signal?: AbortSignal,
      ): Promise<void> {
        /*
         * The command returns when Rust has sent the last chunk, and the chunks reach the
         * page on a channel of their own, some of them after that return. So the request
         * is over when the channel delivers its last message ("done" or "error"), not
         * when the command returns: a caller that stopped at the return lost the end of
         * a long answer.
         */
        const channel = new Channel<LlmStreamChunk>();
        const lastChunkArrived = new Promise<void>((resolve) => {
          channel.onmessage = (event) => {
            if (!signal?.aborted) onChunk(event);
            if (event.type === "done" || event.type === "error") resolve();
          };
        });
        await cancellable(signal, (requestId) =>
          invoke("llm_stream_request", { request, requestId, onEvent: channel }),
        );
        await lastChunkArrived;
      },
      async jsonRequest(request: LlmProxyRequest, signal?: AbortSignal) {
        return cancellable(signal, (requestId) =>
          invoke<{ status: number; body: string }>("llm_json_request", { request, requestId }),
        );
      },
    },

    keychain: {
      async hasKey(provider: ProviderId): Promise<boolean> {
        return invoke<boolean>("keychain_has_key", { provider });
      },
      async keySource(provider: ProviderId) {
        return invoke<KeySource>("keychain_key_source", { provider });
      },
      async setKey(provider: ProviderId, apiKey: string): Promise<void> {
        await invoke("keychain_set_key", { provider, apiKey });
      },
      async deleteKey(provider: ProviderId): Promise<void> {
        await invoke("keychain_delete_key", { provider });
      },
    },
  };
}
