//! Reads the files a person chose in the native file dialog.
//!
//! The page opens the dialog and gets paths; this command returns the bytes. A chosen
//! folder is read with its subfolders. Hidden entries are never read.

use serde::Serialize;
use std::path::{Path, PathBuf};

#[derive(Serialize)]
pub struct PickedFile {
    pub name: String,
    pub bytes: Vec<u8>,
}

#[derive(Serialize)]
pub struct PickedFiles {
    pub files: Vec<PickedFile>,
    /// Files that were not read: their extension is not in the list.
    pub skipped: usize,
}

fn is_hidden(path: &Path) -> bool {
    path.file_name()
        .and_then(|name| name.to_str())
        .is_some_and(|name| name.starts_with('.'))
}

fn has_extension(path: &Path, extensions: &[String]) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(str::to_lowercase)
        .is_some_and(|ext| extensions.contains(&ext))
}

/// Lists the files under a path: the path itself, or every file of a folder and its subfolders.
fn files_under(path: &Path, found: &mut Vec<PathBuf>) -> Result<(), String> {
    if is_hidden(path) {
        return Ok(());
    }
    if !path.is_dir() {
        found.push(path.to_path_buf());
        return Ok(());
    }
    let entries = std::fs::read_dir(path).map_err(|e| e.to_string())?;
    for entry in entries {
        files_under(&entry.map_err(|e| e.to_string())?.path(), found)?;
    }
    Ok(())
}

#[tauri::command]
pub fn read_picked_files(paths: Vec<String>, extensions: Vec<String>) -> Result<PickedFiles, String> {
    let mut found = Vec::new();
    for path in &paths {
        files_under(Path::new(path), &mut found)?;
    }
    found.sort();

    let mut files = Vec::new();
    let mut skipped = 0;
    for path in found {
        if !has_extension(&path, &extensions) {
            skipped += 1;
            continue;
        }
        let name = path
            .file_name()
            .and_then(|name| name.to_str())
            .unwrap_or("document")
            .to_string();
        let bytes = std::fs::read(&path).map_err(|e| format!("{name}: {e}"))?;
        files.push(PickedFile { name, bytes });
    }
    Ok(PickedFiles { files, skipped })
}
