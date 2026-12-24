/*
 * The document shelf: the files a person adds (a W-2, a 1099, a folder of them)
 * belong to the person, not to one return. A document is analyzed once; its
 * readings stay on the shelf, and each return or estimate takes the readings of
 * its tax year. Deleting a return leaves the shelf as it is.
 */
import type { DesktopKernel } from "../kernel/types";

/** Whose shelf: the person's own, or the demo user's. */
/*
 * Whose documents these are. "study" holds the returns a person looks at in "Analyze a
 * Return": they belong to nobody's return, so no return is ever offered their readings.
 */
export type ShelfProfile = "you" | "demo" | "study";

export type ShelfStatus = "new" | "reading" | "read" | "failed";

export interface ShelfDocument {
  id: string;
  profile: ShelfProfile;
  filename: string;
  storagePath: string;
  sha256: string;
  sizeBytes: number;
  mimeType: string;
  status: ShelfStatus;
  error: string | null;
  analyzedAt: string | null;
  createdAt: string;
}

/** One form found in a document. A file from a broker can hold several. */
export interface ShelfReading {
  id: string;
  documentId: string;
  position: number;
  /** Cade's reader for this form; null when the app has none or could not tell. */
  toolName: string | null;
  label: string;
  issuer: string;
  taxYear: number | null;
  /** The values read, in the shape the reader records; null with `problem` set. */
  input: Record<string, unknown> | null;
  problem: string | null;
}

export type NewReading = Omit<ShelfReading, "id" | "documentId" | "position">;

export interface ShelfUse {
  readingId: string;
  documentId: string;
  filingId: string;
}

export const READABLE_EXTENSIONS = ["pdf", "png", "jpg", "jpeg", "webp"];

const MIME_OF: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

export function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot > 0 ? filename.slice(dot + 1).toLowerCase() : "";
}

/** A PDF or a picture that is not a hidden system file. */
export function isReadableFile(filename: string): boolean {
  const hidden = filename.startsWith(".");
  return !hidden && READABLE_EXTENSIONS.includes(extensionOf(filename));
}

/** The reader of a whole filed return (Form 1040 or Form 540 with its schedules). */
export const FILED_RETURN_READER = "filed-return";

/**
 * The tax year whose return uses a reading. A W-2 serves its own year. A filed
 * return serves the next one, as "last year's return".
 */
export function yearServed(reading: ShelfReading): number | null {
  if (reading.taxYear === null) return null;
  return reading.toolName === FILED_RETURN_READER ? reading.taxYear + 1 : reading.taxYear;
}

/** The readings a return of this tax year has not taken yet. */
export function readingsToUse(
  readings: ShelfReading[],
  uses: ShelfUse[],
  taxYear: number,
): ShelfReading[] {
  const usedIds = new Set(uses.map((use) => use.readingId));
  return readings.filter(
    (reading) =>
      reading.toolName !== null &&
      reading.input !== null &&
      yearServed(reading) === taxYear &&
      !usedIds.has(reading.id),
  );
}

/** The tax years a document's readings name, newest first; empty when none is known. */
/**
 * A file that is a filed return is one reading. A model sometimes also lists the return's
 * own pages (worksheets, an extension form) as forms with no reader. Those entries are
 * pages of the return, so they go. A form in the file that has a reader of its own stays.
 */
export function withoutPagesOfFiledReturn<Form extends { reader: string }>(
  forms: Form[],
  readerNames: string[],
): Form[] {
  const filedReturn = forms.find((form) => form.reader === FILED_RETURN_READER);
  if (!filedReturn) return forms;
  const withOwnReader = forms.filter((form) => readerNames.includes(form.reader));
  return [filedReturn, ...withOwnReader];
}

export function yearsOf(readings: ShelfReading[]): number[] {
  const years = new Set<number>();
  for (const reading of readings) {
    if (reading.taxYear !== null) years.add(reading.taxYear);
  }
  return [...years].sort((left, right) => right - left);
}

export function readingTitle(reading: ShelfReading): string {
  return reading.issuer ? `${reading.label} · ${reading.issuer}` : reading.label;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes.slice().buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS shelf_documents (
     id           TEXT PRIMARY KEY,
     profile      TEXT NOT NULL,
     filename     TEXT NOT NULL,
     storage_path TEXT NOT NULL,
     sha256       TEXT NOT NULL,
     size_bytes   INTEGER NOT NULL,
     mime_type    TEXT NOT NULL,
     status       TEXT NOT NULL DEFAULT 'new',
     error        TEXT,
     analyzed_at  TEXT,
     created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
   )`,
  `CREATE TABLE IF NOT EXISTS shelf_readings (
     id          TEXT PRIMARY KEY,
     document_id TEXT NOT NULL,
     position    INTEGER NOT NULL,
     tool_name   TEXT,
     label       TEXT NOT NULL,
     issuer      TEXT NOT NULL DEFAULT '',
     tax_year    INTEGER,
     input_json  TEXT,
     problem     TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS shelf_uses (
     reading_id  TEXT NOT NULL,
     document_id TEXT NOT NULL,
     filing_id   TEXT NOT NULL,
     used_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
     PRIMARY KEY (reading_id, filing_id)
   )`,
  /*
   * Which document each fact came from. A fact row keeps its source as words only, so
   * this table is the link: one row per fact that a reading recorded in a return. A
   * fact a person entered or corrected has no row here, and so it is never removed
   * with a document.
   */
  `CREATE TABLE IF NOT EXISTS shelf_fact_sources (
     fact_id     TEXT PRIMARY KEY,
     reading_id  TEXT NOT NULL,
     document_id TEXT NOT NULL,
     filing_id   TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_shelf_fact_sources_document ON shelf_fact_sources(document_id)`,
];

function documentOf(row: Record<string, unknown>): ShelfDocument {
  return {
    id: String(row.id),
    profile: String(row.profile) as ShelfProfile,
    filename: String(row.filename),
    storagePath: String(row.storage_path),
    sha256: String(row.sha256),
    sizeBytes: Number(row.size_bytes ?? 0),
    mimeType: String(row.mime_type),
    status: String(row.status) as ShelfStatus,
    error: row.error == null ? null : String(row.error),
    analyzedAt: row.analyzed_at == null ? null : String(row.analyzed_at),
    createdAt: String(row.created_at ?? ""),
  };
}

function readingOf(row: Record<string, unknown>): ShelfReading {
  return {
    id: String(row.id),
    documentId: String(row.document_id),
    position: Number(row.position ?? 0),
    toolName: row.tool_name == null ? null : String(row.tool_name),
    label: String(row.label),
    issuer: String(row.issuer ?? ""),
    taxYear: row.tax_year == null ? null : Number(row.tax_year),
    input:
      row.input_json == null
        ? null
        : (JSON.parse(String(row.input_json)) as Record<string, unknown>),
    problem: row.problem == null ? null : String(row.problem),
  };
}

export class DocumentShelf {
  private ready: Promise<void> | null = null;

  constructor(private readonly kernel: DesktopKernel) {}

  private ensureSchema(): Promise<void> {
    if (!this.ready) {
      this.ready = (async () => {
        for (const statement of SCHEMA) await this.kernel.db.execute(statement);
      })();
    }
    return this.ready;
  }

  /** Copies a file onto the shelf. The same bytes twice give the document already there. */
  async addFile(args: {
    profile: ShelfProfile;
    filename: string;
    bytes: Uint8Array;
  }): Promise<{ document: ShelfDocument; duplicate: boolean }> {
    await this.ensureSchema();
    const sha256 = await sha256Hex(args.bytes);
    const existing = await this.kernel.db.query(
      `SELECT * FROM shelf_documents WHERE profile = ? AND sha256 = ?`,
      [args.profile, sha256],
    );
    if (existing.length > 0) return { document: documentOf(existing[0]), duplicate: true };

    const id = crypto.randomUUID();
    const extension = extensionOf(args.filename);
    const storagePath = `shelf/${args.profile}/${id}.${extension}`;
    await this.kernel.blobs.saveBlob(storagePath, args.bytes);
    await this.kernel.db.execute(
      `INSERT INTO shelf_documents (id, profile, filename, storage_path, sha256, size_bytes, mime_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        args.profile,
        args.filename,
        storagePath,
        sha256,
        args.bytes.length,
        MIME_OF[extension] ?? "application/octet-stream",
      ],
    );
    const rows = await this.kernel.db.query(`SELECT * FROM shelf_documents WHERE id = ?`, [id]);
    return { document: documentOf(rows[0]), duplicate: false };
  }

  async listDocuments(profile: ShelfProfile): Promise<ShelfDocument[]> {
    await this.ensureSchema();
    const rows = await this.kernel.db.query(
      `SELECT * FROM shelf_documents WHERE profile = ? ORDER BY created_at DESC`,
      [profile],
    );
    return rows.map(documentOf);
  }

  async listReadings(profile: ShelfProfile): Promise<ShelfReading[]> {
    await this.ensureSchema();
    const rows = await this.kernel.db.query(
      `SELECT r.* FROM shelf_readings r
       JOIN shelf_documents d ON d.id = r.document_id
       WHERE d.profile = ? ORDER BY r.document_id, r.position`,
      [profile],
    );
    return rows.map(readingOf);
  }

  async listUses(filingId: string): Promise<ShelfUse[]> {
    await this.ensureSchema();
    const rows = await this.kernel.db.query(
      `SELECT reading_id, document_id, filing_id FROM shelf_uses WHERE filing_id = ?`,
      [filingId],
    );
    return rows.map((row) => ({
      readingId: String(row.reading_id),
      documentId: String(row.document_id),
      filingId: String(row.filing_id),
    }));
  }

  readBytes(document: ShelfDocument): Promise<Uint8Array> {
    return this.kernel.blobs.readBlob(document.storagePath);
  }

  /** Moves a document to another owner: a studied return that the person marks as their own. */
  async setProfile(documentId: string, profile: ShelfProfile): Promise<void> {
    await this.kernel.db.execute(`UPDATE shelf_documents SET profile = ? WHERE id = ?`, [
      profile,
      documentId,
    ]);
  }

  async setStatus(documentId: string, status: ShelfStatus, error: string | null): Promise<void> {
    await this.kernel.db.execute(`UPDATE shelf_documents SET status = ?, error = ? WHERE id = ?`, [
      status,
      error,
      documentId,
    ]);
  }

  /**
   * The result of an analysis. The earlier readings go, with the record of the
   * returns that took them, so each return is offered the new readings.
   */
  /** Records that these facts of a return came from this reading. */
  async linkFacts(reading: ShelfReading, filingId: string, factIds: string[]): Promise<void> {
    for (const factId of factIds) {
      await this.kernel.db.execute(
        `INSERT OR IGNORE INTO shelf_fact_sources (fact_id, reading_id, document_id, filing_id) VALUES (?, ?, ?, ?)`,
        [factId, reading.id, reading.documentId, filingId],
      );
    }
  }

  /** How many facts, in all returns, came from each document and are still there. */
  async factCounts(): Promise<Map<string, number>> {
    await this.ensureSchema();
    const rows = await this.kernel.db.query(
      `SELECT source.document_id AS document_id, COUNT(*) AS facts
         FROM shelf_fact_sources source JOIN tax_facts fact ON fact.id = source.fact_id
        GROUP BY source.document_id`,
      [],
    );
    return new Map(rows.map((row) => [String(row.document_id), Number(row.facts)]));
  }

  /** Removes the facts that came from a document, in every return, and their links. */
  private async removeFactsOf(documentId: string): Promise<void> {
    await this.kernel.db.execute(
      `DELETE FROM tax_facts WHERE id IN (SELECT fact_id FROM shelf_fact_sources WHERE document_id = ?)`,
      [documentId],
    );
    await this.kernel.db.execute(`DELETE FROM shelf_fact_sources WHERE document_id = ?`, [
      documentId,
    ]);
  }

  /**
   * A new analysis replaces the earlier one: its readings, and the facts that the
   * earlier readings recorded in a return. Each return is then offered the new reading.
   */
  async replaceReadings(documentId: string, readings: NewReading[]): Promise<void> {
    await this.removeFactsOf(documentId);
    await this.kernel.db.execute(`DELETE FROM shelf_uses WHERE document_id = ?`, [documentId]);
    await this.kernel.db.execute(`DELETE FROM shelf_readings WHERE document_id = ?`, [documentId]);
    for (const [position, reading] of readings.entries()) {
      await this.kernel.db.execute(
        `INSERT INTO shelf_readings (id, document_id, position, tool_name, label, issuer, tax_year, input_json, problem)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          documentId,
          position,
          reading.toolName,
          reading.label,
          reading.issuer,
          reading.taxYear,
          reading.input === null ? null : JSON.stringify(reading.input),
          reading.problem,
        ],
      );
    }
    await this.kernel.db.execute(
      `UPDATE shelf_documents SET status = 'read', error = NULL,
         analyzed_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`,
      [documentId],
    );
  }

  async markUsed(reading: ShelfReading, filingId: string): Promise<void> {
    await this.kernel.db.execute(
      `INSERT OR IGNORE INTO shelf_uses (reading_id, document_id, filing_id) VALUES (?, ?, ?)`,
      [reading.id, reading.documentId, filingId],
    );
  }

  /** A deleted return: drops its links to the shelf. The documents and their readings stay. */
  async forgetReturn(filingId: string): Promise<void> {
    await this.ensureSchema();
    await this.kernel.db.execute(`DELETE FROM shelf_uses WHERE filing_id = ?`, [filingId]);
    await this.kernel.db.execute(`DELETE FROM shelf_fact_sources WHERE filing_id = ?`, [filingId]);
  }

  /** Removes a document: its file, its readings, and the facts they recorded in a return. */
  async remove(document: ShelfDocument): Promise<void> {
    await this.removeFactsOf(document.id);
    await this.kernel.blobs.deleteBlob(document.storagePath);
    await this.kernel.db.execute(`DELETE FROM shelf_uses WHERE document_id = ?`, [document.id]);
    await this.kernel.db.execute(`DELETE FROM shelf_readings WHERE document_id = ?`, [document.id]);
    await this.kernel.db.execute(`DELETE FROM shelf_documents WHERE id = ?`, [document.id]);
  }
}
