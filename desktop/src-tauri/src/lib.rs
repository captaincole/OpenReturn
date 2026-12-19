pub mod assets;
pub mod corpus;
pub mod db;
pub mod keychain;
pub mod llm_proxy;
pub mod picked_files;

use std::path::PathBuf;
use std::sync::Mutex;
use tauri::Manager;

/// Shared application paths resolved once at startup (dev workspace or OS app data dir).
pub struct KernelState {
    pub app_db: Mutex<rusqlite::Connection>,
    pub app_db_path: PathBuf,
    pub corpus_db_path: PathBuf,
    pub law_dir: PathBuf,
    pub sources_dir: PathBuf,
    pub blobs_dir: PathBuf,
    /// The library files are the app's own, so the app may install and remove them.
    pub libraries_managed: bool,
    pub http: reqwest::Client,
}

/// Resolves workspace data paths in dev mode so the desktop spike immediately uses
/// the existing repo's corpus.db, law/*.db, and sources/ (even inside a git worktree!)
/// without duplicating 1.5 GB.
pub fn resolve_data_paths(fallback_app_dir: PathBuf) -> (PathBuf, PathBuf, PathBuf, PathBuf, PathBuf) {
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let worktree_root = manifest_dir
        .parent()
        .and_then(|p| p.parent())
        .map(PathBuf::from);

    if let Some(root) = worktree_root {
        let sources = root.join("sources");
        // Look in the current checkout first, then walk ancestors (e.g. .claude/worktrees/<name> -> repo root)
        // for gitignored canon/.data/corpus.db and canon/.data/law.
        let data_root = root
            .ancestors()
            .find(|dir| dir.join("canon/.data/corpus.db").exists())
            .map(PathBuf::from)
            .unwrap_or_else(|| root.clone());

        let corpus = data_root.join("canon/.data/corpus.db");
        if corpus.exists() || sources.exists() {
            /* A test run names its own data folder, so it never writes to the developer's data. */
            let desktop_data = std::env::var_os("OPENRETURN_DESKTOP_DATA_DIR")
                .map(PathBuf::from)
                .unwrap_or_else(|| root.join("desktop/.data"));
            let _ = std::fs::create_dir_all(&desktop_data);
            return (
                desktop_data.join("openreturn.db"),
                corpus,
                data_root.join("canon/.data/law"),
                sources,
                desktop_data.join("documents"),
            );
        }
    }

    let _ = std::fs::create_dir_all(&fallback_app_dir);
    (
        fallback_app_dir.join("openreturn.db"),
        fallback_app_dir.join("corpus.db"),
        fallback_app_dir.join("law"),
        fallback_app_dir.join("sources"),
        fallback_app_dir.join("documents"),
    )
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
/// The plugins that let a test or a coding agent drive the window. A debug build only:
/// a release build has no such door.
///
/// - `wdio` and `wdio-webdriver`: WebdriverIO tests. The WebDriver server starts only
///   when the test runner sets `TAURI_WEBDRIVER_PORT`.
/// - `mcp-bridge`: screenshots, clicks and logs for an agent. Its socket has no
///   password, so it listens on this computer only.
#[cfg(debug_assertions)]
fn with_automation(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    builder
        .plugin(tauri_plugin_wdio::init())
        .plugin(tauri_plugin_wdio_webdriver::init())
        .plugin(
            tauri_plugin_mcp_bridge::Builder::new()
                .bind_address("127.0.0.1")
                .build(),
        )
}

#[cfg(not(debug_assertions))]
fn with_automation(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    builder
}

pub fn run() {
    with_automation(tauri::Builder::default())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let app_data = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("openreturn-desktop"));
            let (app_db_path, corpus_db_path, law_dir, sources_dir, blobs_dir) =
                resolve_data_paths(app_data.clone());
            let libraries_managed = corpus_db_path.starts_with(&app_data);
            let _ = std::fs::create_dir_all(&blobs_dir);

            let conn = db::open_and_migrate(&app_db_path)
                .map_err(|err| format!("failed to open app.db: {err}"))?;
            let http = reqwest::Client::builder()
                .user_agent("OpenReturn-Desktop/0.1")
                .build()
                .map_err(|err| format!("failed to build http client: {err}"))?;

            app.manage(KernelState {
                app_db: Mutex::new(conn),
                app_db_path,
                corpus_db_path,
                law_dir,
                sources_dir,
                blobs_dir,
                libraries_managed,
                http,
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db::db_query,
            db::db_execute,
            db::db_run,
            db::db_batch,
            db::db_export_backup,
            corpus::corpus_status,
            corpus::corpus_search,
            corpus::corpus_list_documents,
            corpus::corpus_get_sections,
            corpus::corpus_get_blocks,
            corpus::corpus_get_source,
            corpus::corpus_install_library,
            corpus::corpus_remove_library,
            keychain::keychain_has_key,
            keychain::keychain_key_source,
            keychain::keychain_set_key,
            keychain::keychain_delete_key,
            llm_proxy::llm_stream_request,
            llm_proxy::llm_json_request,
            assets::load_blank_pdf,
            assets::save_blob,
            assets::read_blob,
            assets::delete_blob,
            assets::write_export_file,
            picked_files::read_picked_files,
        ])
        .run(tauri::generate_context!())
        .expect("error while running OpenReturn Desktop");
}
