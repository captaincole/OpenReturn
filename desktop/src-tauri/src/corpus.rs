//! The library files (corpus.db and the law files): Canon's queries on them, document listing,
//! section browsing, and the embedded source files. The search itself is Canon's own code
//! (canon/src/db/corpusSearch.ts), which runs in the page and sends its SQL here.

use crate::db::run_query;
use crate::KernelState;
use rusqlite::functions::FunctionFlags;
use rusqlite::{Connection, OpenFlags};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value as JsonValue};
use std::path::{Path, PathBuf};
use tauri::State;

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CorpusStatus {
    pub corpus_path: String,
    pub corpus_exists: bool,
    pub corpus_doc_count: i64,
    pub corpus_block_count: i64,
    pub corpus_size_mb: f64,
    pub federal_law_exists: bool,
    pub federal_law_doc_count: i64,
    pub ca_law_exists: bool,
    pub ca_law_doc_count: i64,
    pub app_db_path: String,
    pub libraries: Vec<LibraryStatus>,
    /// True when the library files are the app's own (its data folder). False in a
    /// development run, which reads the repository's files and must not change them.
    pub managed: bool,
}

/// One library file: the reference corpus, or the law of one jurisdiction.
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryStatus {
    pub library: String,
    pub path: String,
    pub exists: bool,
    pub doc_count: i64,
    pub block_count: i64,
    pub size_bytes: u64,
    pub embedding_model: Option<String>,
    pub last_ingested: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryDocument {
    pub doc_id: String,
    pub title: String,
    pub publisher: String,
    pub tax_year: Option<i64>,
    pub format: String,
    pub published: Option<String>,
    pub total_pages: i64,
    pub total_chars: i64,
    pub source_url: Option<String>,
    pub has_source_blob: bool,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LibrarySection {
    pub section_id: String,
    pub doc_id: String,
    pub heading: String,
    pub ordinal: i64,
    pub first_page: i64,
    pub parent_section_id: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryBlock {
    pub block_id: String,
    pub page_num: i64,
    pub block_type: String,
    pub ordinal: i64,
    pub text: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentSourcePayload {
    pub doc_id: String,
    pub format: String,
    pub bytes: Vec<u8>,
}

/// Exact cosine distance (1 - cos_sim) between query f32 slice and raw little-endian F32_BLOB bytes.
pub fn cosine_distance_f32_blob(query: &[f32], query_norm: f32, blob: &[u8]) -> Option<f64> {
    if blob.len() != query.len() * 4 || query_norm == 0.0 {
        return None;
    }
    let mut dot = 0.0_f32;
    let mut norm_sq = 0.0_f32;
    for (q, chunk) in query.iter().zip(blob.chunks_exact(4)) {
        let val = f32::from_le_bytes([chunk[0], chunk[1], chunk[2], chunk[3]]);
        dot += q * val;
        norm_sq += val * val;
    }
    let denom = query_norm * norm_sq.sqrt();
    if denom == 0.0 {
        return None;
    }
    Some(1.0 - (dot / denom) as f64)
}

fn open_readonly(path: &Path) -> Result<Connection, String> {
    if !path.exists() {
        return Err(format!("Library database not found at {}", path.display()));
    }
    Connection::open_with_flags(
        path,
        OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
    )
    .map_err(|e| e.to_string())
}

fn count_table(path: &Path, table: &str) -> i64 {
    let Ok(conn) = open_readonly(path) else {
        return 0;
    };
    conn.query_row(&format!("SELECT count(*) FROM {table}"), [], |row| row.get(0))
        .unwrap_or(0)
}

/// The two vector functions of libSQL that Canon's SQL calls, so its queries run here
/// unchanged. `vector32('[1,2]')` is the text of a vector as little-endian f32 bytes, and
/// `vector_distance_cos(a, b)` is their cosine distance.
fn add_vector_functions(conn: &Connection) -> rusqlite::Result<()> {
    let flags = FunctionFlags::SQLITE_UTF8 | FunctionFlags::SQLITE_DETERMINISTIC;
    conn.create_scalar_function("vector32", 1, flags, |ctx| {
        let text = ctx.get_raw(0).as_str().map_err(user_error)?;
        let values: Vec<f32> = serde_json::from_str(text).map_err(user_error)?;
        Ok(values.iter().flat_map(|value| value.to_le_bytes()).collect::<Vec<u8>>())
    })?;
    conn.create_scalar_function("vector_distance_cos", 2, flags, |ctx| {
        let stored = ctx.get_raw(0).as_blob().map_err(user_error)?;
        /* The query vector is the same for each row: read its bytes and its length once. */
        let query = ctx.get_or_create_aux(1, |value| -> rusqlite::Result<QueryVector> {
            Ok(QueryVector::from_bytes(value.as_blob().map_err(user_error)?))
        })?;
        Ok(cosine_distance_f32_blob(&query.values, query.norm, stored))
    })
}

struct QueryVector {
    values: Vec<f32>,
    norm: f32,
}

impl QueryVector {
    fn from_bytes(bytes: &[u8]) -> Self {
        let values: Vec<f32> = bytes
            .chunks_exact(4)
            .map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]]))
            .collect();
        let norm = values.iter().map(|v| v * v).sum::<f32>().sqrt();
        Self { values, norm }
    }
}

fn user_error<E: std::error::Error + Send + Sync + 'static>(err: E) -> rusqlite::Error {
    rusqlite::Error::UserFunctionError(Box::new(err))
}

/// Runs one query of Canon's on a library file. The file is opened read-only, so a
/// statement that writes fails.
pub fn query_library_file(
    db_path: &Path,
    sql: &str,
    params: &[JsonValue],
) -> Result<Vec<Map<String, JsonValue>>, String> {
    let conn = open_readonly(db_path)?;
    add_vector_functions(&conn).map_err(|e| e.to_string())?;
    run_query(&conn, sql, params)
}

pub fn list_library_documents_file(db_path: &Path) -> Result<Vec<LibraryDocument>, String> {
    let conn = open_readonly(db_path)?;
    let mut stmt = conn
        .prepare(
            "SELECT d.doc_id, d.title, d.publisher, d.tax_year, d.format, d.published,
                    d.total_pages, d.total_chars, d.source_url,
                    EXISTS(SELECT 1 FROM ref_document_files f WHERE f.doc_id = d.doc_id) AS has_blob
             FROM ref_documents d
             ORDER BY d.publisher ASC, d.title ASC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(LibraryDocument {
                doc_id: row.get(0)?,
                title: row.get(1)?,
                publisher: row.get(2)?,
                tax_year: row.get(3)?,
                format: row.get(4)?,
                published: row.get(5)?,
                total_pages: row.get(6)?,
                total_chars: row.get(7)?,
                source_url: row.get(8)?,
                has_source_blob: row.get::<_, i64>(9)? != 0,
            })
        })
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for row in rows {
        out.push(row.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

pub fn list_document_sections_file(
    db_path: &Path,
    doc_id: &str,
    limit: usize,
) -> Result<Vec<LibrarySection>, String> {
    let conn = open_readonly(db_path)?;
    let mut stmt = conn
        .prepare(
            "SELECT section_id, doc_id, heading, ordinal, first_page, parent_section_id
             FROM ref_sections
             WHERE doc_id = ?
             ORDER BY ordinal ASC
             LIMIT ?",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(rusqlite::params![doc_id, limit as i64], |row| {
            Ok(LibrarySection {
                section_id: row.get(0)?,
                doc_id: row.get(1)?,
                heading: row.get(2)?,
                ordinal: row.get(3)?,
                first_page: row.get(4)?,
                parent_section_id: row.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for row in rows {
        out.push(row.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

pub fn read_section_blocks_file(
    db_path: &Path,
    doc_id: &str,
    section_id: Option<&str>,
    limit: usize,
) -> Result<Vec<LibraryBlock>, String> {
    let conn = open_readonly(db_path)?;
    let mut out = Vec::new();
    if let Some(sec_id) = section_id {
        let mut stmt = conn
            .prepare(
                "SELECT block_id, page_num, block_type, ordinal, text
                 FROM ref_blocks
                 WHERE doc_id = ? AND section_id = ?
                 ORDER BY ordinal ASC
                 LIMIT ?",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map(rusqlite::params![doc_id, sec_id, limit as i64], |row| {
                Ok(LibraryBlock {
                    block_id: row.get(0)?,
                    page_num: row.get(1)?,
                    block_type: row.get(2)?,
                    ordinal: row.get(3)?,
                    text: row.get(4)?,
                })
            })
            .map_err(|e| e.to_string())?;
        for row in rows {
            out.push(row.map_err(|e| e.to_string())?);
        }
    } else {
        let mut stmt = conn
            .prepare(
                "SELECT block_id, page_num, block_type, ordinal, text
                 FROM ref_blocks
                 WHERE doc_id = ?
                 ORDER BY ordinal ASC
                 LIMIT ?",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map(rusqlite::params![doc_id, limit as i64], |row| {
                Ok(LibraryBlock {
                    block_id: row.get(0)?,
                    page_num: row.get(1)?,
                    block_type: row.get(2)?,
                    ordinal: row.get(3)?,
                    text: row.get(4)?,
                })
            })
            .map_err(|e| e.to_string())?;
        for row in rows {
            out.push(row.map_err(|e| e.to_string())?);
        }
    }
    Ok(out)
}

pub fn read_document_source_file(
    db_path: &Path,
    doc_id: &str,
) -> Result<DocumentSourcePayload, String> {
    let conn = open_readonly(db_path)?;
    let (format, bytes): (String, Vec<u8>) = conn
        .query_row(
            "SELECT d.format, f.source
             FROM ref_documents d
             JOIN ref_document_files f ON f.doc_id = d.doc_id
             WHERE d.doc_id = ? LIMIT 1",
            [doc_id],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .map_err(|e| format!("Source file not found for {doc_id}: {e}"))?;
    Ok(DocumentSourcePayload {
        doc_id: doc_id.to_string(),
        format,
        bytes,
    })
}

fn read_text(path: &Path, sql: &str) -> Option<String> {
    let conn = open_readonly(path).ok()?;
    conn.query_row(sql, [], |row| row.get::<_, Option<String>>(0))
        .ok()
        .flatten()
}

fn library_status(state: &KernelState, library: &str) -> LibraryStatus {
    let path = resolve_library_path(state, library);
    let exists = path.exists();
    LibraryStatus {
        library: library.to_string(),
        path: path.display().to_string(),
        exists,
        doc_count: if exists { count_table(&path, "ref_documents") } else { 0 },
        block_count: if exists { count_table(&path, "ref_blocks") } else { 0 },
        size_bytes: std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0),
        embedding_model: read_text(
            &path,
            "SELECT value FROM ref_meta WHERE key = 'embedding_model'",
        ),
        last_ingested: read_text(&path, "SELECT max(ingested_at) FROM ref_documents"),
    }
}

fn known_library(library: &str) -> Result<(), String> {
    match library {
        "corpus" | "law:federal" | "law:CA" => Ok(()),
        other => Err(format!("Unknown library: {other}")),
    }
}

fn require_managed(state: &KernelState) -> Result<(), String> {
    if state.libraries_managed {
        Ok(())
    } else {
        Err("This run reads the repository's library files. Change them with `npm run corpus`.".to_string())
    }
}

/// Copies a library file the person chose into the app's data folder.
#[tauri::command]
pub fn corpus_install_library(
    state: State<'_, KernelState>,
    library: String,
    source_path: String,
) -> Result<(), String> {
    known_library(&library)?;
    require_managed(&state)?;
    let source = PathBuf::from(&source_path);
    let docs: i64 = open_readonly(&source)?
        .query_row("SELECT count(*) FROM ref_documents", [], |row| row.get(0))
        .map_err(|_| "That file is not an OpenReturn library (no ref_documents table).".to_string())?;
    if docs == 0 {
        return Err("That library file holds no documents.".to_string());
    }
    let target = resolve_library_path(&state, &library);
    if let Some(parent) = target.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let partial = target.with_extension("db.partial");
    std::fs::copy(&source, &partial).map_err(|e| e.to_string())?;
    std::fs::rename(&partial, &target).map_err(|e| e.to_string())
}

/// Deletes a library file from the app's data folder.
#[tauri::command]
pub fn corpus_remove_library(state: State<'_, KernelState>, library: String) -> Result<(), String> {
    known_library(&library)?;
    require_managed(&state)?;
    let target = resolve_library_path(&state, &library);
    match std::fs::remove_file(&target) {
        Ok(()) => Ok(()),
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(err) => Err(err.to_string()),
    }
}

fn resolve_library_path(state: &KernelState, library: &str) -> PathBuf {
    match library {
        "law:federal" => state.law_dir.join("federal.db"),
        "law:CA" => state.law_dir.join("ca.db"),
        _ => state.corpus_db_path.clone(),
    }
}

#[tauri::command]
pub fn corpus_status(state: State<'_, KernelState>) -> CorpusStatus {
    let corpus_exists = state.corpus_db_path.exists();
    let corpus_size_mb = std::fs::metadata(&state.corpus_db_path)
        .map(|m| (m.len() as f64 / (1024.0 * 1024.0) * 10.0).round() / 10.0)
        .unwrap_or(0.0);
    let fed_path = state.law_dir.join("federal.db");
    let ca_path = state.law_dir.join("ca.db");

    CorpusStatus {
        corpus_path: state.corpus_db_path.display().to_string(),
        corpus_exists,
        corpus_doc_count: if corpus_exists {
            count_table(&state.corpus_db_path, "ref_documents")
        } else {
            0
        },
        corpus_block_count: if corpus_exists {
            count_table(&state.corpus_db_path, "ref_blocks")
        } else {
            0
        },
        corpus_size_mb,
        federal_law_exists: fed_path.exists(),
        federal_law_doc_count: if fed_path.exists() {
            count_table(&fed_path, "ref_documents")
        } else {
            0
        },
        ca_law_exists: ca_path.exists(),
        ca_law_doc_count: if ca_path.exists() {
            count_table(&ca_path, "ref_documents")
        } else {
            0
        },
        app_db_path: state.app_db_path.display().to_string(),
        libraries: ["corpus", "law:federal", "law:CA"]
            .iter()
            .map(|library| library_status(&state, library))
            .collect(),
        managed: state.libraries_managed,
    }
}

/// Off the main thread: a vector scan takes a few hundred milliseconds.
#[tauri::command(async)]
pub fn corpus_query(
    state: State<'_, KernelState>,
    library: String,
    sql: String,
    params: Vec<JsonValue>,
) -> Result<Vec<Map<String, JsonValue>>, String> {
    known_library(&library)?;
    query_library_file(&resolve_library_path(&state, &library), &sql, &params)
}

#[tauri::command]
pub fn corpus_list_documents(
    state: State<'_, KernelState>,
    library: Option<String>,
) -> Result<Vec<LibraryDocument>, String> {
    let lib = library.unwrap_or_else(|| "corpus".to_string());
    list_library_documents_file(&resolve_library_path(&state, &lib))
}

#[tauri::command]
pub fn corpus_get_sections(
    state: State<'_, KernelState>,
    library: Option<String>,
    doc_id: String,
    limit: Option<usize>,
) -> Result<Vec<LibrarySection>, String> {
    let lib = library.unwrap_or_else(|| "corpus".to_string());
    list_document_sections_file(
        &resolve_library_path(&state, &lib),
        &doc_id,
        limit.unwrap_or(300).min(1000),
    )
}

#[tauri::command]
pub fn corpus_get_blocks(
    state: State<'_, KernelState>,
    library: Option<String>,
    doc_id: String,
    section_id: Option<String>,
    limit: Option<usize>,
) -> Result<Vec<LibraryBlock>, String> {
    let lib = library.unwrap_or_else(|| "corpus".to_string());
    read_section_blocks_file(
        &resolve_library_path(&state, &lib),
        &doc_id,
        section_id.as_deref(),
        limit.unwrap_or(120).min(500),
    )
}

#[tauri::command]
pub fn corpus_get_source(
    state: State<'_, KernelState>,
    library: Option<String>,
    doc_id: String,
) -> Result<DocumentSourcePayload, String> {
    let lib = library.unwrap_or_else(|| "corpus".to_string());
    read_document_source_file(&resolve_library_path(&state, &lib), &doc_id)
}
