//! Single-user unified app.db schema and query commands.
//! A private database for one person on this computer: no logins.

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
    // The domain tables (filings, tax_facts, ai_decisions, ask_threads, ...) are Cade's:
    // the WebView runs cade/src/db and its ensureAppSchema() creates them.
    // Only the desktop's own conversation and settings tables live here.
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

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
        CREATE TABLE IF NOT EXISTS desktop_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
        ",
    )
    .map_err(|e| e.to_string())?;
    Ok(conn)
}

/// Opens the evals' own database under the name `evals`, next to the returns: a test run is
/// never in the database, or the backup, of a person's returns. A debug build only.
pub fn attach_evals(conn: &Connection, returns: &Path) -> Result<(), String> {
    let file = returns.with_file_name("evals.db");
    conn.execute("ATTACH DATABASE ?1 AS evals", [file.to_string_lossy()])
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// Marks first-run setup as already completed when unset (used by debug sandbox runs unless
/// first-run setup is explicitly requested for testing).
#[cfg(debug_assertions)]
pub fn mark_setup_done_if_unset(conn: &Connection) -> Result<(), String> {
    conn.execute(
        "INSERT OR IGNORE INTO desktop_settings (key, value) VALUES ('setupDone', 'true')",
        [],
    )
    .map(|_| ())
    .map_err(|e| e.to_string())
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

/// Runs one statement of any kind: rows for a SELECT or RETURNING, and the change count.
pub fn run_statement(conn: &Connection, sql: &str, params: &[JsonValue]) -> Result<SqlResult, String> {
    let mut stmt = conn.prepare(sql).map_err(|e| e.to_string())?;
    let sql_params: Vec<Value> = params.iter().map(json_to_sql_value).collect();
    if stmt.column_count() == 0 {
        let rows_affected = stmt
            .execute(rusqlite::params_from_iter(sql_params))
            .map_err(|e| e.to_string())?;
        return Ok(SqlResult { rows: Vec::new(), rows_affected });
    }
    drop(stmt);
    let rows = run_query(conn, sql, params)?;
    Ok(SqlResult { rows, rows_affected: conn.changes() as usize })
}

#[derive(Debug, Deserialize)]
pub struct BatchStatement {
    pub sql: String,
    #[serde(default)]
    pub params: Vec<JsonValue>,
}

#[tauri::command]
pub fn db_run(
    state: State<'_, KernelState>,
    sql: String,
    params: Vec<JsonValue>,
) -> Result<SqlResult, String> {
    let conn = state.app_db.lock().map_err(|e| e.to_string())?;
    run_statement(&conn, &sql, &params)
}

/// Runs the statements in one transaction, as libsql's batch() does: all or none.
#[tauri::command]
pub fn db_batch(
    state: State<'_, KernelState>,
    statements: Vec<BatchStatement>,
) -> Result<Vec<SqlResult>, String> {
    let mut conn = state.app_db.lock().map_err(|e| e.to_string())?;
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    let mut out = Vec::with_capacity(statements.len());
    for statement in &statements {
        out.push(run_statement(&tx, &statement.sql, &statement.params)?);
    }
    tx.commit().map_err(|e| e.to_string())?;
    Ok(out)
}
