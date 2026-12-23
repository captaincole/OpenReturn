use openreturn_desktop_lib::{assets, corpus, db, llm_proxy};
use serde_json::json;
use std::path::PathBuf;

fn worktree_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .to_path_buf()
}

fn data_repo_root() -> PathBuf {
    let wt = worktree_root();
    wt.ancestors()
        .find(|dir| dir.join("canon/.data/corpus.db").exists())
        .map(PathBuf::from)
        .unwrap_or(wt)
}

#[test]
fn proves_unified_app_db_without_mastra_db() {
    let tmp = std::env::temp_dir().join(format!(
        "openreturn-desktop-test-{}.db",
        std::process::id()
    ));
    let _ = std::fs::remove_file(&tmp);

    let conn = db::open_and_migrate(&tmp).expect("migrate app.db");
    conn.execute(
        "INSERT INTO desktop_threads (id, filing_id, conversation, loaded_tools_json, working_memory_json)
         VALUES (?1, ?2, 'return', '[\"ingestW2\"]', '{\"plan\":[{\"id\":\"p1\",\"title\":\"Capture W-2\",\"status\":\"doing\"}]}')",
        rusqlite::params!["user::2025", "filing-2025"],
    )
    .expect("insert thread");

    conn.execute(
        "INSERT INTO desktop_messages (id, thread_id, role, content) VALUES ('m1', 'user::2025', 'user', 'Here is my W-2')",
        [],
    )
    .expect("insert message");

    let rows = db::run_query(
        &conn,
        "SELECT id, loaded_tools_json, working_memory_json FROM desktop_threads WHERE id = ?",
        &[json!("user::2025")],
    )
    .expect("query thread");

    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0]["loaded_tools_json"], json!("[\"ingestW2\"]"));

    let _ = std::fs::remove_file(&tmp);
}

/* The vector query of canon/src/db/corpusSearch.ts, without its filters. */
const VECTOR_SQL: &str = "SELECT block_id, vector_distance_cos(embedding, vector32(?)) AS distance
     FROM ref_blocks WHERE embedding IS NOT NULL ORDER BY distance ASC LIMIT ?";

fn blob_of(values: &[f32]) -> Vec<u8> {
    values.iter().flat_map(|v| v.to_le_bytes()).collect()
}

/* A small library file, so this runs where no corpus.db is installed (GitHub's runners). */
#[test]
fn runs_canons_vector_sql_on_a_library_file_and_refuses_a_write() {
    let path = std::env::temp_dir().join(format!("openreturn-library-{}.db", std::process::id()));
    let _ = std::fs::remove_file(&path);
    let conn = rusqlite::Connection::open(&path).expect("create library");
    conn.execute_batch("CREATE TABLE ref_blocks (block_id TEXT, embedding BLOB)").unwrap();
    for (id, vector) in [("same", [2.0, 0.0]), ("across", [0.0, 1.0]), ("opposite", [-1.0, 0.0])] {
        conn.execute(
            "INSERT INTO ref_blocks VALUES (?1, ?2)",
            rusqlite::params![id, blob_of(&vector)],
        )
        .unwrap();
    }
    drop(conn);

    let rows = corpus::query_library_file(&path, VECTOR_SQL, &[json!("[1,0]"), json!(3)])
        .expect("vector query");
    let found: Vec<(&str, f64)> = rows
        .iter()
        .map(|row| (row["block_id"].as_str().unwrap(), row["distance"].as_f64().unwrap()))
        .collect();
    assert_eq!(found, vec![("same", 0.0), ("across", 1.0), ("opposite", 2.0)]);

    assert!(corpus::query_library_file(&path, "DELETE FROM ref_blocks", &[]).is_err());
    let _ = std::fs::remove_file(&path);
}

#[test]
fn finds_a_stored_block_by_its_own_vector_on_the_real_corpus_db() {
    let corpus_path = data_repo_root().join("canon/.data/corpus.db");
    if !corpus_path.exists() {
        eprintln!("Skipping: corpus.db is not installed here.");
        return;
    }
    let conn = rusqlite::Connection::open_with_flags(
        &corpus_path,
        rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
    )
    .expect("open corpus.db");
    let (block_id, blob): (String, Vec<u8>) = conn
        .query_row(
            "SELECT block_id, embedding FROM ref_blocks WHERE embedding IS NOT NULL LIMIT 1",
            [],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .expect("read one stored vector");
    let vector: Vec<f32> = blob
        .chunks_exact(4)
        .map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]]))
        .collect();

    let started = std::time::Instant::now();
    let rows = corpus::query_library_file(
        &corpus_path,
        VECTOR_SQL,
        &[json!(serde_json::to_string(&vector).unwrap()), json!(5)],
    )
    .expect("vector query");
    println!("[PROOF] vector scan of corpus.db: {:?}", started.elapsed());
    assert_eq!(rows[0]["block_id"], json!(block_id));
    assert!(rows[0]["distance"].as_f64().unwrap().abs() < 1e-4);
}

#[test]
fn proves_blank_pdf_asset_loader_and_proxy_url_guard() {
    let sources = worktree_root().join("sources");
    if sources.exists() {
        let pdf = assets::read_blank_pdf_from(&sources, 2025, "federal/1040")
            .expect("read 2025 Form 1040 blank.pdf");
        assert!(pdf.starts_with(b"%PDF-"), "expected valid PDF header");
        assert!(
            assets::read_blank_pdf_from(&sources, 2025, "../../etc/passwd").is_err(),
            "path traversal must be rejected"
        );
        println!("[PROOF] Blank 2025 Form 1040 PDF loaded cleanly ({} bytes)", pdf.len());
    }

    assert!(llm_proxy::validate_target_url("https://api.anthropic.com/v1/messages").is_ok());
    assert!(llm_proxy::validate_target_url("http://127.0.0.1:11434/v1/chat/completions").is_ok());
    assert!(llm_proxy::validate_target_url("https://evil.example.com/steal").is_err());

    /* A server from Settings is allowed; a look-alike host that only shares its prefix is not. */
    let configured = vec!["http://192.0.2.10:11434/v1/".to_string()];
    let allowed = |url: &str| llm_proxy::validate_target_url_with(url, &configured);
    assert!(allowed("http://192.0.2.10:11434/v1/chat/completions").is_ok());
    assert!(allowed("http://192.0.2.10:11434/v1.evil.example/x").is_err());
    assert!(allowed("http://192.0.2.99:11434/v1/chat/completions").is_err());
}

#[test]
fn proves_native_rust_library_browsing_and_embedded_pdf_read() {
    let corpus_path = data_repo_root().join("canon/.data/corpus.db");
    if !corpus_path.exists() {
        return;
    }

    let docs = corpus::list_library_documents_file(&corpus_path).expect("list corpus documents");
    assert!(docs.len() > 20, "expected full IRS/FTB corpus document list");

    let pdf_doc = docs
        .iter()
        .find(|d| d.format == "pdf" && d.has_source_blob)
        .expect("expected at least one embedded PDF in corpus.db");

    let sections = corpus::list_document_sections_file(&corpus_path, &pdf_doc.doc_id, 50)
        .expect("list sections");
    assert!(!sections.is_empty());

    let blocks = corpus::read_section_blocks_file(
        &corpus_path,
        &pdf_doc.doc_id,
        Some(&sections[0].section_id),
        20,
    )
    .expect("read section blocks");
    assert!(!blocks.is_empty());

    let source = corpus::read_document_source_file(&corpus_path, &pdf_doc.doc_id)
        .expect("read embedded source PDF blob");
    assert!(source.bytes.starts_with(b"%PDF-"), "expected valid embedded PDF blob");
    println!(
        "[PROOF] Library browser: {} docs in corpus.db; opened embedded PDF '{}' ({} bytes, {} sections)",
        docs.len(),
        pdf_doc.title,
        source.bytes.len(),
        sections.len()
    );
}
