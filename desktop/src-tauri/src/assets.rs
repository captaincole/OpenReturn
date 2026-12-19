/*
 * Blank PDF loader & local document vault inside the Rust kernel.
 * Prevents path traversal while giving the isolated @openreturn/engine Worker
 * clean Uint8Array access to sources/<year>/forms/<relativeDir>/blank.pdf.
 */

use crate::KernelState;
use std::path::{Component, Path, PathBuf};
use tauri::State;

pub fn sanitize_relative_path(rel: &str) -> Result<PathBuf, String> {
    let path = Path::new(rel);
    let mut clean = PathBuf::new();
    for comp in path.components() {
        match comp {
            Component::Normal(part) => clean.push(part),
            Component::CurDir => {}
            _ => return Err(format!("Invalid relative path: {rel}")),
        }
    }
    if clean.as_os_str().is_empty() {
        return Err("Empty relative path".to_string());
    }
    Ok(clean)
}

pub fn read_blank_pdf_from(sources_dir: &Path, tax_year: u32, relative_dir: &str) -> Result<Vec<u8>, String> {
    let clean_dir = sanitize_relative_path(relative_dir)?;
    let pdf_path = sources_dir
        .join(tax_year.to_string())
        .join("forms")
        .join(clean_dir)
        .join("blank.pdf");
    std::fs::read(&pdf_path)
        .map_err(|err| format!("Failed to read blank PDF {}: {err}", pdf_path.display()))
}

#[tauri::command]
pub fn load_blank_pdf(
    state: State<'_, KernelState>,
    tax_year: u32,
    relative_dir: String,
) -> Result<Vec<u8>, String> {
    read_blank_pdf_from(&state.sources_dir, tax_year, &relative_dir)
}

#[tauri::command]
pub fn save_blob(
    state: State<'_, KernelState>,
    relative_path: String,
    bytes: Vec<u8>,
) -> Result<String, String> {
    let clean = sanitize_relative_path(&relative_path)?;
    let full = state.blobs_dir.join(&clean);
    if let Some(parent) = full.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::write(&full, bytes).map_err(|e| e.to_string())?;
    Ok(full.display().to_string())
}

#[tauri::command]
pub fn read_blob(state: State<'_, KernelState>, relative_path: String) -> Result<Vec<u8>, String> {
    let clean = sanitize_relative_path(&relative_path)?;
    let full = state.blobs_dir.join(&clean);
    std::fs::read(&full).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn write_export_file(path: String, bytes: Vec<u8>) -> Result<(), String> {
    std::fs::write(&path, bytes).map_err(|e| e.to_string())
}

/// Deletes one stored document, or a filing's whole folder; a missing path is not an error.
#[tauri::command]
pub fn delete_blob(state: State<'_, KernelState>, relative_path: String) -> Result<(), String> {
    let clean = sanitize_relative_path(&relative_path)?;
    let full = state.blobs_dir.join(&clean);
    if full.is_dir() {
        std::fs::remove_dir_all(&full).map_err(|e| e.to_string())
    } else if full.exists() {
        std::fs::remove_file(&full).map_err(|e| e.to_string())
    } else {
        Ok(())
    }
}
