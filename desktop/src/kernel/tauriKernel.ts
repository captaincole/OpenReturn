/*
 * Tauri v2 IPC implementation of DesktopKernel.
 * Talks directly to the Rust native kernel (src-tauri/src/*) with zero localhost HTTP hops
 * and zero API keys exposed to WebView JavaScript.
 */

import { Channel, invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import type {
  CorpusLibrary,
  CorpusSearchResponse,
  CorpusStatus,
  DesktopKernel,
  DocumentSourcePayload,
  KeySource,
  LibraryBlock,
  LibraryDocument,
  LibrarySection,
  LlmProxyRequest,
  LlmStreamChunk,
  ProviderId,
  SqlResult,
  SqlValue,
} from "./types";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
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
          statements: statements.map((s) => ({ sql: s.sql, params: s.params ?? [] })),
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
          filters: [{ name: "PDF Document", extensions: ["pdf"] }],
        });
        if (!target) return null;
        await invoke("write_export_file", { path: target, bytes: Array.from(bytes) });
        return target;
      },
    },

    corpus: {
      async status(): Promise<CorpusStatus> {
        return invoke<CorpusStatus>("corpus_status");
      },
      async search(args): Promise<CorpusSearchResponse> {
        return invoke<CorpusSearchResponse>("corpus_search", {
          query: args.query,
          library: args.library ?? "corpus",
          jurisdictions: args.jurisdictions ?? null,
          queryEmbedding: args.queryEmbedding ?? null,
          limit: args.limit ?? 10,
        });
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
        const channel = new Channel<LlmStreamChunk>();
        channel.onmessage = (event) => {
          if (signal?.aborted) return;
          onChunk(event);
        };
        await invoke("llm_stream_request", { request, onEvent: channel });
      },
      async jsonRequest(request: LlmProxyRequest): Promise<{ status: number; body: string }> {
        return invoke<{ status: number; body: string }>("llm_json_request", { request });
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
