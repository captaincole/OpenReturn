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
        "INSERT INTO filings (id, tax_year, status) VALUES (?1, ?2, 'draft')",
        rusqlite::params!["filing-2025", 2025],
    )
    .expect("insert filing");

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

#[test]
fn proves_native_rust_fts5_and_f32_blob_vector_search_on_real_corpus_db() {
    let corpus_path = data_repo_root().join("canon/.data/corpus.db");
    if !corpus_path.exists() {
        eprintln!("Skipping real corpus.db proof (file not present locally).");
        return;
    }

    // 1. FTS5 search filtered to federal only
    let fed_res = corpus::search_library_file(
        &corpus_path,
        "corpus",
        "standard deduction filing status single 2025",
        Some(&["federal".to_string()]),
        None,
        5,
    )
    .expect("federal FTS5 search");

    assert!(!fed_res.hits.is_empty(), "expected IRS hits for standard deduction");
    for hit in &fed_res.hits {
        assert_eq!(hit.publisher, "IRS", "federal filter must exclude FTB docs");
    }
    println!(
        "[PROOF] Real 501MB corpus.db FTS5 (federal): {} hits in {:.1} ms (top: {})",
        fed_res.hits.len(),
        fed_res.elapsed_ms,
        fed_res.hits[0].citation
    );

    // 2. FTS5 search filtered to CA only
    let ca_res = corpus::search_library_file(
        &corpus_path,
        "corpus",
        "California Form 540 renter credit AGI limit",
        Some(&["CA".to_string()]),
        None,
        5,
    )
    .expect("CA FTS5 search");

    assert!(!ca_res.hits.is_empty(), "expected FTB hits for CA renter credit");
    for hit in &ca_res.hits {
        assert_eq!(hit.publisher, "FTB", "CA filter must exclude IRS docs");
    }
    println!(
        "[PROOF] Real 501MB corpus.db FTS5 (CA): {} hits in {:.1} ms (top: {})",
        ca_res.hits.len(),
        ca_res.elapsed_ms,
        ca_res.hits[0].citation
    );

    // 3. Hybrid FTS5 + brute-force F32_BLOB(768) cosine scan directly in Rust!
    // Read one real stored 768-dim embedding from corpus.db and verify exact self-match (distance ~0.0).
    let conn = rusqlite::Connection::open_with_flags(
        &corpus_path,
        rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
    )
    .expect("open corpus.db");
    let (sample_block_id, sample_blob): (String, Vec<u8>) = conn
        .query_row(
            "SELECT block_id, embedding FROM ref_blocks WHERE embedding IS NOT NULL LIMIT 1",
            [],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .expect("read one real F32_BLOB(768) embedding");

    assert_eq!(
        sample_blob.len() % 4,
        0,
        "expected IEEE-754 f32 little-endian bytes"
    );
    let dim = sample_blob.len() / 4;
    let query_vec: Vec<f32> = sample_blob
        .chunks_exact(4)
        .map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]]))
        .collect();

    let hybrid = corpus::search_library_file(
        &corpus_path,
        "corpus",
        "taxable income",
        None,
        Some(&query_vec),
        5,
    )
    .expect("hybrid FTS5 + F32_BLOB cosine search");

    assert!(hybrid.scanned_vectors > 1000, "expected thousands of real embeddings scanned");
    let self_hit = hybrid
        .hits
        .iter()
        .find(|h| h.block_id == sample_block_id)
        .expect("exact self-embedding should appear in top hits");
    let dist = self_hit.vector_distance.expect("vector distance present");
    assert!(dist.abs() < 1e-4, "expected ~0.0 cosine distance for self-match, got {dist}");

    println!(
        "[PROOF] Real corpus.db HYBRID (FTS5 + brute-force {dim}-dim cosine over {} vectors): total {:.1} ms (FTS5: {:.1} ms, Vector: {:.1} ms, self-dist: {:.6})",
        hybrid.scanned_vectors,
        hybrid.elapsed_ms,
        hybrid.fts_elapsed_ms,
        hybrid.vector_elapsed_ms,
        dist
    );
}

#[test]
fn proves_native_rust_search_on_real_law_dbs() {
    let law_dir = data_repo_root().join("canon/.data/law");
    let fed_law = law_dir.join("federal.db");
    if fed_law.exists() {
        let res = corpus::search_library_file(
            &fed_law,
            "law:federal",
            "section 121 exclusion gain sale principal residence",
            Some(&["federal".to_string()]),
            None,
            5,
        )
        .expect("federal law search");
        assert!(!res.hits.is_empty());
        println!(
            "[PROOF] Real 906MB law/federal.db FTS5: {} hits in {:.1} ms (top: {})",
            res.hits.len(),
            res.elapsed_ms,
            res.hits[0].citation
        );
    }

    let ca_law = law_dir.join("ca.db");
    if ca_law.exists() {
        let res = corpus::search_library_file(
            &ca_law,
            "law:CA",
            "revenue taxation code 17041 california",
            Some(&["CA".to_string()]),
            None,
            5,
        )
        .expect("CA law search");
        assert!(!res.hits.is_empty());
        println!(
            "[PROOF] Real 57MB law/ca.db FTS5: {} hits in {:.1} ms (top: {})",
            res.hits.len(),
            res.elapsed_ms,
            res.hits[0].citation
        );
    }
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
