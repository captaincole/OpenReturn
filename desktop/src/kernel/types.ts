/*
 * The Kernel Adapter contract between Layer 3 (Customizable TS App & Agent Core)
 * and Layer 2 (Native Desktop Kernel in Rust / Tauri v2, or Node/Memory for tests).
 */

export type SqlValue = string | number | boolean | null;

export interface SqlResult {
  rows: Record<string, unknown>[];
  rowsAffected: number;
}

export interface DbAdapter {
  query(sql: string, params?: SqlValue[]): Promise<Record<string, unknown>[]>;
  execute(sql: string, params?: SqlValue[]): Promise<SqlResult>;
  /** Any statement: the rows of a SELECT or RETURNING, and the change count. */
  run(sql: string, params?: SqlValue[]): Promise<SqlResult>;
  /** The statements in one transaction: all or none. */
  batch(statements: Array<{ sql: string; params?: SqlValue[] }>): Promise<SqlResult[]>;
  exportBackup?(defaultFilename: string): Promise<string | null>;
}

export interface BlobAdapter {
  saveBlob(relativePath: string, bytes: Uint8Array): Promise<string>;
  readBlob(relativePath: string): Promise<Uint8Array>;
  /** A document, or a filing's whole folder; a missing path is not an error. */
  deleteBlob(relativePath: string): Promise<void>;
  loadBlankPdf(taxYear: number, relativeDir: string): Promise<Uint8Array>;
  saveExportPdf?(defaultFilename: string, bytes: Uint8Array): Promise<string | null>;
  /**
   * Opens the computer's own file dialog and returns the chosen files, or every file of
   * the chosen folder and its subfolders. Null when the person cancels. `skipped` counts
   * the files whose extension is not in the list.
   */
  pickFiles?(choice: { folder: boolean; extensions: string[] }): Promise<PickedFiles | null>;
}

export interface PickedFiles {
  files: { name: string; bytes: Uint8Array }[];
  skipped: number;
}

export type CorpusLibrary = "corpus" | "law:federal" | "law:CA";
export type Jurisdiction = "federal" | "CA";

export interface CorpusSearchHit {
  blockId: string;
  docId: string;
  documentTitle: string;
  publisher: string;
  format: string;
  published: string | null;
  sectionHeading: string | null;
  pageNum: number;
  blockType: string;
  text: string;
  snippet: string;
  score: number;
  ftsRank: number | null;
  vectorDistance: number | null;
  citation: string;
}

export interface CorpusSearchResponse {
  hits: CorpusSearchHit[];
  elapsedMs: number;
  ftsElapsedMs: number;
  vectorElapsedMs: number;
  scannedVectors: number;
  library: CorpusLibrary;
}

export interface CorpusStatus {
  corpusPath: string;
  corpusExists: boolean;
  corpusDocCount: number;
  corpusBlockCount: number;
  corpusSizeMb: number;
  federalLawExists: boolean;
  federalLawDocCount: number;
  caLawExists: boolean;
  caLawDocCount: number;
  appDbPath: string;
  /** One entry per library file. Missing from a kernel that has no library files. */
  libraries?: LibraryStatus[];
  /** True when the app owns the library files and may install or remove them. */
  managed?: boolean;
}

export interface LibraryStatus {
  library: CorpusLibrary;
  path: string;
  exists: boolean;
  docCount: number;
  blockCount: number;
  sizeBytes: number;
  embeddingModel: string | null;
  lastIngested: string | null;
}

export interface LibraryDocument {
  docId: string;
  title: string;
  publisher: string;
  taxYear: number | null;
  format: string;
  published: string | null;
  totalPages: number;
  totalChars: number;
  sourceUrl: string | null;
  hasSourceBlob: boolean;
}

export interface LibrarySection {
  sectionId: string;
  docId: string;
  heading: string;
  ordinal: number;
  firstPage: number;
  parentSectionId: string | null;
}

export interface LibraryBlock {
  blockId: string;
  pageNum: number;
  blockType: string;
  ordinal: number;
  text: string;
}

export interface DocumentSourcePayload {
  docId: string;
  format: string;
  bytes: Uint8Array;
}

export interface CorpusAdapter {
  status(): Promise<CorpusStatus>;
  search(args: {
    query: string;
    library?: CorpusLibrary;
    jurisdictions?: Jurisdiction[];
    queryEmbedding?: number[];
    limit?: number;
  }): Promise<CorpusSearchResponse>;
  listDocuments(library?: CorpusLibrary): Promise<LibraryDocument[]>;
  getSections(docId: string, library?: CorpusLibrary, limit?: number): Promise<LibrarySection[]>;
  getBlocks(
    docId: string,
    sectionId?: string | null,
    library?: CorpusLibrary,
    limit?: number,
  ): Promise<LibraryBlock[]>;
  getSource(docId: string, library?: CorpusLibrary): Promise<DocumentSourcePayload>;
  /** Asks for a library file and copies it in. Resolves false when the person cancels. */
  installLibrary?(library: CorpusLibrary): Promise<boolean>;
  removeLibrary?(library: CorpusLibrary): Promise<void>;
}

/** "custom" is any server that speaks the OpenAI chat completions API. */
export type ProviderId = "anthropic" | "openai" | "google" | "ollama" | "custom";

export interface LlmProxyRequest {
  provider: ProviderId;
  url: string;
  method?: "POST" | "GET";
  headers: Record<string, string>;
  body: string;
  keychainProvider?: ProviderId;
}

export type LlmStreamChunk =
  | { type: "data"; chunk: string }
  | { type: "status"; status: number }
  | { type: "done" }
  | { type: "error"; message: string };

export interface LlmTransport {
  streamRequest(
    request: LlmProxyRequest,
    onChunk: (event: LlmStreamChunk) => void,
    signal?: AbortSignal,
  ): Promise<void>;
  jsonRequest(
    request: LlmProxyRequest,
    signal?: AbortSignal,
  ): Promise<{ status: number; body: string }>;
}

export type KeySource = "environment" | "keychain" | "none";

export interface KeychainAdapter {
  hasKey(provider: ProviderId): Promise<boolean>;
  /** Where this run takes the key from. Absent in a kernel that only knows saved keys. */
  keySource?(provider: ProviderId): Promise<KeySource>;
  setKey(provider: ProviderId, apiKey: string): Promise<void>;
  deleteKey(provider: ProviderId): Promise<void>;
}

export interface DesktopKernel {
  readonly mode: "tauri" | "node" | "memory";
  db: DbAdapter;
  blobs: BlobAdapter;
  corpus: CorpusAdapter;
  llm: LlmTransport;
  keychain: KeychainAdapter;
}
