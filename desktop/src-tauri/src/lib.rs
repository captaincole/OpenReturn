pub mod assets;
pub mod corpus;
pub mod db;
pub mod keychain;
pub mod llm_proxy;
pub mod picked_files;

use std::collections::HashMap;
use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::Manager;

/// Shared application paths resolved once at startup (dev workspace or OS app data dir).
pub struct KernelState {
    pub app_db: Mutex<rusqlite::Connection>,
    pub app_db_path: PathBuf,
    pub keys_path: PathBuf,
    pub session_keys: Mutex<HashMap<String, String>>,
    pub corpus_db_path: PathBuf,
    pub law_dir: PathBuf,
    pub sources_dir: PathBuf,
    pub blobs_dir: PathBuf,
    /// The library files are the app's own, so the app may install and remove them.
    pub libraries_managed: bool,
    pub http: reqwest::Client,
}

/// The folder of the returns: the system's folder for this app's data, whichever checkout or
/// build runs. So deleting a code folder deletes no return. A test run names its own folder in
/// `OPENRETURN_DESKTOP_DATA_DIR`, so it never writes to a person's returns.
fn returns_folder(app_dir: &Path, named: Option<OsString>) -> PathBuf {
    match named {
        Some(folder) if !folder.is_empty() => PathBuf::from(folder),
        _ => app_dir.to_path_buf(),
    }
}

/// Creates the folder. On a Mac and on Linux only the person who runs the app can open it.
fn create_private_folder(folder: &Path) -> std::io::Result<()> {
    let mut builder = std::fs::DirBuilder::new();
    builder.recursive(true);
    #[cfg(unix)]
    std::os::unix::fs::DirBuilderExt::mode(&mut builder, 0o700);
    builder.create(folder)
}

/// Where the app reads and writes: the database, the corpus, the law files, the blank forms and
/// the documents. In a checkout, the library and the forms are the repository's (a git worktree
/// uses the main checkout's library, so 1.5 GB is not there twice).
pub fn resolve_data_paths(fallback_app_dir: PathBuf) -> (PathBuf, PathBuf, PathBuf, PathBuf, PathBuf) {
    let returns = returns_folder(&fallback_app_dir, std::env::var_os("OPENRETURN_DESKTOP_DATA_DIR"));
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
            return (
                returns.join("openreturn.db"),
                corpus,
                data_root.join("canon/.data/law"),
                sources,
                returns.join("documents"),
            );
        }
    }

    (
        returns.join("openreturn.db"),
        fallback_app_dir.join("corpus.db"),
        fallback_app_dir.join("law"),
        fallback_app_dir.join("sources"),
        returns.join("documents"),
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

#[cfg(debug_assertions)]
fn env_flag_on(name: &str) -> bool {
    std::env::var(name).is_ok_and(|value| {
        let trimmed = value.trim();
        trimmed == "1" || trimmed.eq_ignore_ascii_case("true")
    })
}

/// Sandbox and e2e runs skip first-run setup by default so tests and dev sessions open straight
/// into the app. Pass `--setup` (or `OPENRETURN_SHOW_SETUP=1`) to test the setup screen.
/// Production builds never compile this path.
#[cfg(debug_assertions)]
fn skip_setup_enabled() -> bool {
    env_flag_on("OPENRETURN_SKIP_SETUP") && !env_flag_on("OPENRETURN_SHOW_SETUP")
}

pub fn run() {
    with_automation(tauri::Builder::default())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let app_data = app
                .path()
                .app_data_dir()
                .map_err(|err| format!("the system names no folder for the app's data: {err}"))?;
            let (app_db_path, corpus_db_path, law_dir, sources_dir, blobs_dir) =
                resolve_data_paths(app_data.clone());
            let libraries_managed = corpus_db_path.starts_with(&app_data);
            if let Some(returns) = app_db_path.parent() {
                create_private_folder(returns)
                    .map_err(|err| format!("cannot create {}: {err}", returns.display()))?;
            }
            let _ = std::fs::create_dir_all(&blobs_dir);

            let conn = db::open_and_migrate(&app_db_path)
                .map_err(|err| format!("failed to open app.db: {err}"))?;
            #[cfg(debug_assertions)]
            db::attach_evals(&conn, &app_db_path)
                .map_err(|err| format!("failed to open evals.db: {err}"))?;
            #[cfg(debug_assertions)]
            if skip_setup_enabled() {
                db::mark_setup_done_if_unset(&conn)
                    .map_err(|err| format!("failed to skip first-run setup: {err}"))?;
            }
            let keys_path = app_db_path.with_file_name("keys.json");
            let http = reqwest::Client::builder()
                .user_agent("OpenReturn-Desktop/0.1")
                // A redirect would take the request, and its key, to a server nobody checked.
                .redirect(reqwest::redirect::Policy::none())
                .build()
                .map_err(|err| format!("failed to build http client: {err}"))?;

            app.manage(KernelState {
                app_db: Mutex::new(conn),
                app_db_path,
                keys_path,
                session_keys: Mutex::new(HashMap::new()),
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
            corpus::corpus_query,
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
            llm_proxy::llm_cancel_request,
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_are_in_the_systems_folder_for_the_app() {
        let app_dir = Path::new("/home/ana/data/org.openreturn.desktop");
        assert_eq!(returns_folder(app_dir, None), app_dir);
        assert_eq!(returns_folder(app_dir, Some(OsString::new())), app_dir);
        assert_eq!(returns_folder(app_dir, Some("/tmp/test".into())), Path::new("/tmp/test"));
    }

    #[test]
    fn a_checkout_holds_no_return() {
        let app_dir = std::env::temp_dir().join("openreturn-path-test");
        let (database, _, _, _, documents) = resolve_data_paths(app_dir.clone());
        assert_eq!(database, app_dir.join("openreturn.db"));
        assert_eq!(documents, app_dir.join("documents"));
    }

    #[cfg(unix)]
    #[test]
    fn only_the_person_can_open_the_folder() {
        use std::os::unix::fs::PermissionsExt;
        let folder = std::env::temp_dir().join(format!("openreturn-private-{}", std::process::id()));
        create_private_folder(&folder).unwrap();
        create_private_folder(&folder).unwrap();
        let mode = std::fs::metadata(&folder).unwrap().permissions().mode();
        std::fs::remove_dir(&folder).unwrap();
        assert_eq!(mode & 0o777, 0o700);
    }
}
