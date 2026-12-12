//! Single-user unified app.db schema and query commands.
//! Auth tables (users, local_logins, filing_members, data_notices) and mastra.db
//! are completely removed — this is a private single-user desktop database.

use crate::KernelState;
use rusqlite::{types::Value, Connection};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value as JsonValue};
use std::path::Path;
use tauri::State;

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SqlResult {
    pub rows: Vec<Map<String, JsonValue>>,
    pub rows_affected: usize,
}

/// Opens app.db and ensures all single-user domain, review, ask, thread, and settings tables exist.
pub fn open_and_migrate(path: &Path) -> Result<Connection, String> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let conn = Connection::open(path).map_err(|e| e.to_string())?;
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS filings (
            id TEXT PRIMARY KEY,
            tax_year INTEGER NOT NULL,
            title TEXT NOT NULL DEFAULT '2025 Return',
            status TEXT NOT NULL DEFAULT 'draft',
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        );

        CREATE TABLE IF NOT EXISTS tax_facts (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            tax_year INTEGER NOT NULL,
            category TEXT NOT NULL,
            fact_key TEXT NOT NULL,
            fact_value TEXT,
            source_note TEXT,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        );
        CREATE INDEX IF NOT EXISTS idx_tax_facts_filing ON tax_facts(filing_id, created_at);
        CREATE INDEX IF NOT EXISTS idx_tax_facts_key ON tax_facts(filing_id, fact_key);

        CREATE TABLE IF NOT EXISTS assumptions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            tax_year INTEGER NOT NULL,
            category TEXT NOT NULL,
            fact_key TEXT NOT NULL,
            fact_value TEXT,
            source_note TEXT,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        );
        CREATE INDEX IF NOT EXISTS idx_assumptions_filing ON assumptions(filing_id, created_at);

        CREATE TABLE IF NOT EXISTS open_questions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            status TEXT NOT NULL DEFAULT 'open',
            question TEXT NOT NULL,
            context TEXT,
            decision_id TEXT,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
            resolved_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_open_questions_filing ON open_questions(filing_id, status);

        CREATE TABLE IF NOT EXISTS ai_decisions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            tax_year INTEGER NOT NULL,
            decision_key TEXT NOT NULL,
            decision TEXT,
            rationale TEXT NOT NULL,
            supporting_fact_keys TEXT,
            confidence TEXT NOT NULL DEFAULT 'high',
            dissenting_considerations TEXT,
            authority_citations TEXT,
            source_note TEXT,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
            verdict TEXT,
            verdict_reason TEXT,
            verdict_at TEXT,
            latest_review_run_id TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_ai_decisions_filing ON ai_decisions(filing_id, created_at);

        CREATE TABLE IF NOT EXISTS user_documents (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            category TEXT NOT NULL CHECK (category IN ('drafts','finals','uploads')),
            scenario TEXT,
            filename TEXT NOT NULL,
            storage_path TEXT NOT NULL,
            size_bytes INTEGER,
            mime_type TEXT,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
            metadata TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_user_documents_filing
            ON user_documents(filing_id, category, created_at);

        CREATE TABLE IF NOT EXISTS requested_actions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            tax_year INTEGER NOT NULL,
            conversation TEXT NOT NULL CHECK (conversation IN ('return','deductions')),
            kind TEXT NOT NULL CHECK (kind IN ('upload','confirm','decide')),
            title TEXT NOT NULL,
            detail TEXT,
            document_type TEXT,
            accept_pattern TEXT,
            status TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open','processing','resolved','skipped','dismissed')),
            resolved_document_id TEXT,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
            resolved_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_requested_actions_filing
            ON requested_actions(filing_id, status, created_at);

        CREATE TABLE IF NOT EXISTS review_runs (
            id TEXT PRIMARY KEY,
            decision_id TEXT NOT NULL,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            status TEXT NOT NULL CHECK (status IN ('running','completed','failed')),
            final_verdict TEXT,
            iteration_count INTEGER,
            error TEXT,
            started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
            completed_at TEXT,
            duration_ms INTEGER
        );
        CREATE INDEX IF NOT EXISTS idx_review_runs_decision ON review_runs(decision_id);

        CREATE TABLE IF NOT EXISTS review_run_steps (
            id TEXT PRIMARY KEY,
            run_id TEXT NOT NULL,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            iteration INTEGER NOT NULL,
            step_kind TEXT NOT NULL,
            input_json TEXT,
            output_json TEXT,
            duration_ms INTEGER,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        );
        CREATE INDEX IF NOT EXISTS idx_review_run_steps_run ON review_run_steps(run_id, iteration);

        CREATE TABLE IF NOT EXISTS ask_threads (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT 'local',
            title TEXT NOT NULL,
            jurisdictions_json TEXT NOT NULL DEFAULT '[\"federal\",\"CA\"]',
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        );

        CREATE TABLE IF NOT EXISTS ask_turns (
            id TEXT PRIMARY KEY,
            thread_id TEXT NOT NULL REFERENCES ask_threads(id) ON DELETE CASCADE,
            user_id TEXT NOT NULL DEFAULT 'local',
            turn_index INTEGER NOT NULL,
            question TEXT NOT NULL,
            status TEXT NOT NULL CHECK (status IN ('running','completed','failed')),
            answer TEXT,
            coverage TEXT CHECK (coverage IN ('covered','partial','not_covered')),
            citations_json TEXT,
            jurisdictions_json TEXT,
            log_json TEXT,
            error TEXT,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
            completed_at TEXT,
            duration_ms INTEGER
        );
        CREATE INDEX IF NOT EXISTS idx_ask_turns_thread ON ask_turns(thread_id, turn_index);

        CREATE TABLE IF NOT EXISTS desktop_threads (
            id TEXT PRIMARY KEY,
            filing_id TEXT NOT NULL,
            conversation TEXT NOT NULL,
            loaded_tools_json TEXT NOT NULL DEFAULT '[]',
            working_memory_json TEXT NOT NULL DEFAULT '{\"plan\":[]}',
            updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        );

        CREATE TABLE IF NOT EXISTS desktop_messages (
            id TEXT PRIMARY KEY,
            thread_id TEXT NOT NULL REFERENCES desktop_threads(id) ON DELETE CASCADE,
            role TEXT NOT NULL CHECK (role IN ('user','assistant','tool')),
            content TEXT NOT NULL,
            tool_calls_json TEXT,
            tool_call_id TEXT,
            tool_name TEXT,
            attachment_name TEXT,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
        );
        CREATE INDEX IF NOT EXISTS idx_desktop_messages_thread
            ON desktop_messages(thread_id, created_at);

        CREATE TABLE IF NOT EXISTS desktop_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS prior_year_ingest_runs (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT 'local',
            filing_id TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
            document_id TEXT NOT NULL,
            filename TEXT NOT NULL,
            status TEXT NOT NULL CHECK (status IN ('running','completed','failed')),
            stage TEXT,
            page_count INTEGER,
            forms_detected_json TEXT,
            facts_written_json TEXT,
            warnings_json TEXT,
            error TEXT,
            started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
            completed_at TEXT,
            duration_ms INTEGER
        );
        CREATE INDEX IF NOT EXISTS idx_prior_year_runs_filing
            ON prior_year_ingest_runs(filing_id, started_at);
        ",
    )
    .map_err(|e| e.to_string())?;

    // Safe additive migrations for older desktop/.data/app.db files
    ensure_column(&conn, "filings", "title", "TEXT NOT NULL DEFAULT '2025 Return'")?;
    ensure_column(&conn, "desktop_messages", "attachment_name", "TEXT")?;
    ensure_column(&conn, "ai_decisions", "dissenting_considerations", "TEXT")?;
    ensure_column(&conn, "ai_decisions", "authority_citations", "TEXT")?;
    ensure_column(&conn, "ai_decisions", "verdict_at", "TEXT")?;
    ensure_column(&conn, "ai_decisions", "latest_review_run_id", "TEXT")?;

    Ok(conn)
}

fn ensure_column(conn: &Connection, table: &str, col: &str, def: &str) -> Result<(), String> {
    let mut stmt = conn
        .prepare(&format!("PRAGMA table_info({table})"))
        .map_err(|e| e.to_string())?;
    let exists = stmt
        .query_map([], |row| row.get::<_, String>(1))
        .map_err(|e| e.to_string())?
        .filter_map(Result::ok)
        .any(|name| name == col);
    if !exists {
        conn.execute(&format!("ALTER TABLE {table} ADD COLUMN {col} {def}"), [])
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn json_to_sql_value(val: &JsonValue) -> Value {
    match val {
        JsonValue::Null => Value::Null,
        JsonValue::Bool(b) => Value::Integer(if *b { 1 } else { 0 }),
        JsonValue::Number(n) => {
            if let Some(i) = n.as_i64() {
                Value::Integer(i)
            } else {
                Value::Real(n.as_f64().unwrap_or(0.0))
            }
        }
        JsonValue::String(s) => Value::Text(s.clone()),
        other => Value::Text(other.to_string()),
    }
}

fn sql_to_json_value(val: rusqlite::types::ValueRef<'_>) -> JsonValue {
    match val {
        rusqlite::types::ValueRef::Null => JsonValue::Null,
        rusqlite::types::ValueRef::Integer(i) => JsonValue::from(i),
        rusqlite::types::ValueRef::Real(f) => JsonValue::from(f),
        rusqlite::types::ValueRef::Text(bytes) => {
            JsonValue::String(String::from_utf8_lossy(bytes).into_owned())
        }
        rusqlite::types::ValueRef::Blob(bytes) => {
            JsonValue::Array(bytes.iter().map(|b| JsonValue::from(*b)).collect())
        }
    }
}

pub fn run_query(
    conn: &Connection,
    sql: &str,
    params: &[JsonValue],
) -> Result<Vec<Map<String, JsonValue>>, String> {
    let mut stmt = conn.prepare(sql).map_err(|e| e.to_string())?;
    let col_names: Vec<String> = stmt.column_names().iter().map(|s| s.to_string()).collect();
    let sql_params: Vec<Value> = params.iter().map(json_to_sql_value).collect();
    let rows = stmt
        .query_map(rusqlite::params_from_iter(sql_params), |row| {
            let mut obj = Map::with_capacity(col_names.len());
            for (idx, name) in col_names.iter().enumerate() {
                obj.insert(name.clone(), sql_to_json_value(row.get_ref(idx)?));
            }
            Ok(obj)
        })
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for row in rows {
        out.push(row.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

#[tauri::command]
pub fn db_query(
    state: State<'_, KernelState>,
    sql: String,
    params: Vec<JsonValue>,
) -> Result<Vec<Map<String, JsonValue>>, String> {
    let conn = state.app_db.lock().map_err(|e| e.to_string())?;
    run_query(&conn, &sql, &params)
}

#[tauri::command]
pub fn db_execute(
    state: State<'_, KernelState>,
    sql: String,
    params: Vec<JsonValue>,
) -> Result<SqlResult, String> {
    let conn = state.app_db.lock().map_err(|e| e.to_string())?;
    let sql_params: Vec<Value> = params.iter().map(json_to_sql_value).collect();
    let rows_affected = conn
        .execute(&sql, rusqlite::params_from_iter(sql_params))
        .map_err(|e| e.to_string())?;
    Ok(SqlResult {
        rows: Vec::new(),
        rows_affected,
    })
}

#[tauri::command]
pub fn db_export_backup(state: State<'_, KernelState>, target_path: String) -> Result<(), String> {
    let conn = state.app_db.lock().map_err(|e| e.to_string())?;
    let _ = conn.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);");
    std::fs::copy(&state.app_db_path, &target_path).map_err(|e| e.to_string())?;
    Ok(())
}
