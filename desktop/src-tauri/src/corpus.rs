//! Native Rust hybrid search, document listing, section browsing, and embedded PDF/HTML serving
//! over OpenReturn's prebuilt corpus.db and law DB files.

use crate::KernelState;
use rusqlite::{Connection, OpenFlags};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::time::Instant;
use tauri::State;

const RRF_K: f64 = 60.0;

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct CorpusSearchHit {
    pub block_id: String,
    pub doc_id: String,
    pub document_title: String,
    pub publisher: String,
    pub format: String,
    pub published: Option<String>,
    pub section_heading: Option<String>,
    pub page_num: i64,
    pub block_type: String,
    pub text: String,
    pub snippet: String,
    pub score: f64,
    pub fts_rank: Option<f64>,
    pub vector_distance: Option<f64>,
    pub citation: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CorpusSearchResponse {
    pub hits: Vec<CorpusSearchHit>,
    pub elapsed_ms: f64,
    pub fts_elapsed_ms: f64,
    pub vector_elapsed_ms: f64,
    pub scanned_vectors: usize,
    pub library: String,
}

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

/// Mirrors canon/src/jurisdiction.ts publisher table.
fn publishers_for_jurisdictions(jurisdictions: Option<&[String]>) -> Option<Vec<&'static str>> {
    let list = jurisdictions?;
    if list.is_empty() {
        return None;
    }
    let has_fed = list.iter().any(|j| j.eq_ignore_ascii_case("federal"));
    let has_ca = list.iter().any(|j| j.eq_ignore_ascii_case("CA"));
    if has_fed && has_ca {
        return None;
    }
    let mut out = Vec::new();
    if has_fed {
        out.extend(["IRS", "OLRC", "OFR"]);
    }
    if has_ca {
        out.extend(["FTB", "Legislative Counsel of California"]);
    }
    Some(out)
}

/// Mirrors canon/src/db/corpusSearch.ts `toFtsMatchQuery`: quotes alphanumeric tokens joined with OR.
fn to_fts_match_query(raw: &str) -> Option<String> {
    let mut tokens = Vec::new();
    let mut current = String::new();
    for ch in raw.chars() {
        if ch.is_ascii_alphanumeric() {
            current.push(ch.to_ascii_lowercase());
        } else if !current.is_empty() {
            tokens.push(std::mem::take(&mut current));
        }
    }
    if !current.is_empty() {
        tokens.push(current);
    }
    if tokens.is_empty() {
        return None;
    }
    Some(
        tokens
            .into_iter()
            .map(|tok| format!("\"{tok}\""))
            .collect::<Vec<_>>()
            .join(" OR "),
    )
}

fn build_citation(title: &str, section: Option<&str>, page_num: i64, format: &str) -> String {
    let mut parts = vec![title.to_string()];
    if let Some(heading) = section {
        if !heading.is_empty() && heading != "(Preamble)" {
            parts.push(format!("§ {heading}"));
        }
    }
    if format == "pdf" {
        parts.push(format!("p. {page_num}"));
    }
    parts.join(", ")
}

fn make_snippet(text: &str, max_chars: usize) -> String {
    let collapsed: String = text.split_whitespace().collect::<Vec<_>>().join(" ");
    if collapsed.chars().count() <= max_chars {
        collapsed
    } else {
        let mut s: String = collapsed.chars().take(max_chars).collect();
        s.push('…');
        s
    }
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

pub fn search_library_file(
    db_path: &Path,
    library_name: &str,
    query: &str,
    jurisdictions: Option<&[String]>,
    query_embedding: Option<&[f32]>,
    limit: usize,
) -> Result<CorpusSearchResponse, String> {
    let t_total = Instant::now();
    let conn = open_readonly(db_path)?;
    let match_count = (limit * 3).max(20);
    let publishers = publishers_for_jurisdictions(jurisdictions);

    // 1. FTS5 leg (BM25)
    let t_fts = Instant::now();
    let mut fts_ranks: Vec<(String, f64)> = Vec::new();
    if let Some(fts_query) = to_fts_match_query(query) {
        let (sql, pub_filter) = match &publishers {
            Some(pubs) => {
                let placeholders = vec!["?"; pubs.len()].join(",");
                (
                    format!(
                        "SELECT f.block_id, -bm25(ref_blocks_fts) AS rank
                         FROM ref_blocks_fts f
                         JOIN ref_documents d ON d.doc_id = f.doc_id
                         WHERE ref_blocks_fts MATCH ?
                           AND d.publisher IN ({placeholders})
                         ORDER BY rank DESC
                         LIMIT ?"
                    ),
                    Some(pubs.clone()),
                )
            }
            None => (
                "SELECT block_id, -bm25(ref_blocks_fts) AS rank
                 FROM ref_blocks_fts
                 WHERE ref_blocks_fts MATCH ?
                 ORDER BY rank DESC
                 LIMIT ?"
                    .to_string(),
                None,
            ),
        };

        let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
        let mut params: Vec<rusqlite::types::Value> = vec![fts_query.into()];
        if let Some(pubs) = pub_filter {
            for p in pubs {
                params.push(p.to_string().into());
            }
        }
        params.push((match_count as i64).into());

        let rows = stmt
            .query_map(rusqlite::params_from_iter(params), |row| {
                Ok((row.get::<_, String>(0)?, row.get::<_, f64>(1)?))
            })
            .map_err(|e| e.to_string())?;
        for row in rows {
            fts_ranks.push(row.map_err(|e| e.to_string())?);
        }
    }
    let fts_elapsed_ms = t_fts.elapsed().as_secs_f64() * 1000.0;

    // 2. Brute-force F32_BLOB cosine leg in Rust
    let t_vec = Instant::now();
    let mut vec_distances: Vec<(String, f64)> = Vec::new();
    let mut scanned_vectors: usize = 0;

    if let Some(q_vec) = query_embedding {
        let q_norm: f32 = q_vec.iter().map(|v| v * v).sum::<f32>().sqrt();
        if q_norm > 0.0 {
            let (sql, pub_filter) = match &publishers {
                Some(pubs) => {
                    let placeholders = vec!["?"; pubs.len()].join(",");
                    (
                        format!(
                            "SELECT b.block_id, b.embedding
                             FROM ref_blocks b
                             JOIN ref_documents d ON d.doc_id = b.doc_id
                             WHERE b.embedding IS NOT NULL
                               AND d.publisher IN ({placeholders})"
                        ),
                        Some(pubs.clone()),
                    )
                }
                None => (
                    "SELECT block_id, embedding FROM ref_blocks WHERE embedding IS NOT NULL"
                        .to_string(),
                    None,
                ),
            };
            let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
            let params: Vec<rusqlite::types::Value> = pub_filter
                .unwrap_or_default()
                .into_iter()
                .map(|p| p.to_string().into())
                .collect();

            let mut rows = stmt
                .query(rusqlite::params_from_iter(params))
                .map_err(|e| e.to_string())?;
            while let Some(row) = rows.next().map_err(|e| e.to_string())? {
                let block_id: String = row.get(0).map_err(|e| e.to_string())?;
                let blob: &[u8] = row
                    .get_ref(1)
                    .map_err(|e| e.to_string())?
                    .as_blob()
                    .unwrap_or(&[]);
                scanned_vectors += 1;
                if let Some(dist) = cosine_distance_f32_blob(q_vec, q_norm, blob) {
                    vec_distances.push((block_id, dist));
                }
            }
            vec_distances.sort_by(|a, b| a.1.total_cmp(&b.1));
            vec_distances.truncate(match_count);
        }
    }
    let vector_elapsed_ms = t_vec.elapsed().as_secs_f64() * 1000.0;

    // 3. Reciprocal Rank Fusion (RRF)
    let mut scores: HashMap<String, f64> = HashMap::new();
    let mut fts_map: HashMap<String, f64> = HashMap::new();
    let mut vec_map: HashMap<String, f64> = HashMap::new();
    let mut candidate_ids: HashSet<String> = HashSet::new();

    for (rank_idx, (id, rank_val)) in fts_ranks.iter().enumerate() {
        *scores.entry(id.clone()).or_insert(0.0) += 1.0 / (RRF_K + (rank_idx + 1) as f64);
        fts_map.insert(id.clone(), *rank_val);
        candidate_ids.insert(id.clone());
    }
    for (rank_idx, (id, dist_val)) in vec_distances.iter().enumerate() {
        *scores.entry(id.clone()).or_insert(0.0) += 1.0 / (RRF_K + (rank_idx + 1) as f64);
        vec_map.insert(id.clone(), *dist_val);
        candidate_ids.insert(id.clone());
    }

    let mut ranked: Vec<(String, f64)> = scores.into_iter().collect();
    ranked.sort_by(|a, b| b.1.total_cmp(&a.1));
    ranked.truncate(limit);

    // 4. Hydrate winning blocks
    let mut hits = Vec::with_capacity(ranked.len());
    if !ranked.is_empty() {
        let mut stmt = conn
            .prepare(
                "SELECT b.block_id, b.doc_id, b.page_num, b.block_type, b.text,
                        d.title, d.publisher, d.format, d.published, s.heading
                 FROM ref_blocks b
                 JOIN ref_documents d ON d.doc_id = b.doc_id
                 LEFT JOIN ref_sections s ON s.section_id = b.section_id
                 WHERE b.block_id = ? LIMIT 1",
            )
            .map_err(|e| e.to_string())?;

        for (block_id, score) in ranked {
            if let Ok(hit) = stmt.query_row([&block_id], |row| {
                let title: String = row.get(5)?;
                let publisher: String = row.get(6)?;
                let format: String = row.get(7)?;
                let published: Option<String> = row.get(8)?;
                let section_heading: Option<String> = row.get(9)?;
                let page_num: i64 = row.get(2)?;
                let text: String = row.get(4)?;
                let citation = build_citation(&title, section_heading.as_deref(), page_num, &format);
                let snippet = make_snippet(&text, 280);
                Ok(CorpusSearchHit {
                    block_id: row.get(0)?,
                    doc_id: row.get(1)?,
                    document_title: title,
                    publisher,
                    format,
                    published,
                    section_heading,
                    page_num,
                    block_type: row.get(3)?,
                    text,
                    snippet,
                    score,
                    fts_rank: fts_map.get(&block_id).copied(),
                    vector_distance: vec_map.get(&block_id).copied(),
                    citation,
                })
            }) {
                hits.push(hit);
            }
        }
    }

    Ok(CorpusSearchResponse {
        hits,
        elapsed_ms: (t_total.elapsed().as_secs_f64() * 10000.0).round() / 10.0,
        fts_elapsed_ms: (fts_elapsed_ms * 10.0).round() / 10.0,
        vector_elapsed_ms: (vector_elapsed_ms * 10.0).round() / 10.0,
        scanned_vectors,
        library: library_name.to_string(),
    })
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

#[tauri::command]
pub fn corpus_search(
    state: State<'_, KernelState>,
    query: String,
    library: Option<String>,
    jurisdictions: Option<Vec<String>>,
    query_embedding: Option<Vec<f32>>,
    limit: Option<usize>,
) -> Result<CorpusSearchResponse, String> {
    let lib = library.unwrap_or_else(|| "corpus".to_string());
    let db_path = resolve_library_path(&state, &lib);
    search_library_file(
        &db_path,
        &lib,
        &query,
        jurisdictions.as_deref(),
        query_embedding.as_deref(),
        limit.unwrap_or(10).min(40),
    )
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
