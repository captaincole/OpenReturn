/*
 * Local API key storage for LLM providers.
 *
 * Keys never enter WebView JavaScript memory — only the Rust kernel reads them and attaches
 * them to outbound provider requests in llm_proxy.rs.
 *
 * Precedence for reading a provider's key:
 *   1. Process environment variable (e.g. GOOGLE_GENERATIVE_AI_API_KEY, or via `op run`) -> "environment"
 *   2. Session-only key kept in Rust memory (forgotten when the app quits)              -> "session"
 *   3. Private 0o600 JSON file (`keys.json`) inside the 0o700 app data directory        -> "file"
 */

use crate::KernelState;
use std::collections::HashMap;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::Path;
use std::sync::Mutex;
use tauri::State;

fn validate_provider(provider: &str) -> Result<&str, String> {
    match provider {
        "anthropic" | "openai" | "google" | "ollama" | "custom" => Ok(provider),
        other => Err(format!("Unknown provider: {other}")),
    }
}

/// The environment variable that names a provider's key. A key set there takes precedence
/// over any stored or session key.
fn env_name(provider: &str) -> Option<&'static str> {
    match provider {
        "anthropic" => Some("ANTHROPIC_API_KEY"),
        "openai" => Some("OPENAI_API_KEY"),
        "google" => Some("GOOGLE_GENERATIVE_AI_API_KEY"),
        "custom" => Some("OPENRETURN_CUSTOM_API_KEY"),
        _ => None,
    }
}

fn env_secret(provider: &str) -> Option<String> {
    let value = std::env::var(env_name(provider)?).ok()?;
    let trimmed = value.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(trimmed.to_string())
    }
}

fn read_file_map(path: &Path) -> Result<HashMap<String, String>, String> {
    if !path.exists() {
        return Ok(HashMap::new());
    }
    let raw = fs::read_to_string(path).map_err(|e| format!("failed to read keys file: {e}"))?;
    if raw.trim().is_empty() {
        return Ok(HashMap::new());
    }
    serde_json::from_str(&raw).map_err(|e| format!("failed to parse keys file: {e}"))
}

fn write_file_map(path: &Path, keys: &HashMap<String, String>) -> Result<(), String> {
    if keys.is_empty() {
        if path.exists() {
            fs::remove_file(path).map_err(|e| format!("failed to remove empty keys file: {e}"))?;
        }
        return Ok(());
    }
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("failed to create keys folder: {e}"))?;
    }
    let json = serde_json::to_string_pretty(keys)
        .map_err(|e| format!("failed to encode keys file: {e}"))?;
    let tmp = path.with_extension(format!("json.tmp.{}", std::process::id()));
    {
        let mut opts = OpenOptions::new();
        opts.write(true).create(true).truncate(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            opts.mode(0o600);
        }
        let mut file = opts
            .open(&tmp)
            .map_err(|e| format!("failed to create keys temp file: {e}"))?;
        file.write_all(json.as_bytes())
            .and_then(|()| file.sync_all())
            .map_err(|e| format!("failed to write keys file: {e}"))?;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&tmp, fs::Permissions::from_mode(0o600))
            .map_err(|e| format!("failed to restrict keys file permissions: {e}"))?;
    }
    fs::rename(&tmp, path).map_err(|e| format!("failed to save keys file: {e}"))?;
    Ok(())
}

fn read_secret_from(
    keys_path: &Path,
    session_keys: &Mutex<HashMap<String, String>>,
    provider: &str,
) -> Result<Option<(String, &'static str)>, String> {
    validate_provider(provider)?;
    if let Some(secret) = env_secret(provider) {
        return Ok(Some((secret, "environment")));
    }
    if let Ok(session) = session_keys.lock() {
        if let Some(secret) = session.get(provider) {
            let trimmed = secret.trim();
            if !trimmed.is_empty() {
                return Ok(Some((trimmed.to_string(), "session")));
            }
        }
    }
    let stored = read_file_map(keys_path)?;
    if let Some(secret) = stored.get(provider) {
        let trimmed = secret.trim();
        if !trimmed.is_empty() {
            return Ok(Some((trimmed.to_string(), "file")));
        }
    }
    Ok(None)
}

fn set_secret_in(
    keys_path: &Path,
    session_keys: &Mutex<HashMap<String, String>>,
    provider: &str,
    api_key: &str,
    persist: bool,
) -> Result<(), String> {
    validate_provider(provider)?;
    let trimmed = api_key.trim();
    if trimmed.is_empty() {
        return delete_secret_in(keys_path, session_keys, provider);
    }
    if persist {
        if let Ok(mut session) = session_keys.lock() {
            session.remove(provider);
        }
        let mut stored = read_file_map(keys_path)?;
        stored.insert(provider.to_string(), trimmed.to_string());
        write_file_map(keys_path, &stored)?;
    } else {
        if let Ok(mut session) = session_keys.lock() {
            session.insert(provider.to_string(), trimmed.to_string());
        }
        let mut stored = read_file_map(keys_path)?;
        if stored.remove(provider).is_some() {
            write_file_map(keys_path, &stored)?;
        }
    }
    Ok(())
}

fn delete_secret_in(
    keys_path: &Path,
    session_keys: &Mutex<HashMap<String, String>>,
    provider: &str,
) -> Result<(), String> {
    validate_provider(provider)?;
    if let Ok(mut session) = session_keys.lock() {
        session.remove(provider);
    }
    let mut stored = read_file_map(keys_path)?;
    if stored.remove(provider).is_some() {
        write_file_map(keys_path, &stored)?;
    }
    Ok(())
}

/// Where this run takes a provider's key from: "environment", "session", "file", or "none".
pub fn key_source(state: &KernelState, provider: &str) -> Result<&'static str, String> {
    Ok(read_secret_from(&state.keys_path, &state.session_keys, provider)?
        .map(|(_, source)| source)
        .unwrap_or("none"))
}

pub fn read_secret(state: &KernelState, provider: &str) -> Result<Option<String>, String> {
    Ok(read_secret_from(&state.keys_path, &state.session_keys, provider)?
        .map(|(secret, _)| secret))
}

#[tauri::command]
pub fn keychain_key_source(
    state: State<'_, KernelState>,
    provider: String,
) -> Result<String, String> {
    key_source(&state, &provider).map(str::to_string)
}

#[tauri::command]
pub fn keychain_has_key(state: State<'_, KernelState>, provider: String) -> Result<bool, String> {
    Ok(read_secret(&state, &provider)?.is_some())
}

#[tauri::command]
pub fn keychain_set_key(
    state: State<'_, KernelState>,
    provider: String,
    api_key: String,
    persist: Option<bool>,
) -> Result<(), String> {
    set_secret_in(
        &state.keys_path,
        &state.session_keys,
        &provider,
        &api_key,
        persist.unwrap_or(true),
    )
}

#[tauri::command]
pub fn keychain_delete_key(
    state: State<'_, KernelState>,
    provider: String,
) -> Result<(), String> {
    delete_secret_in(&state.keys_path, &state.session_keys, &provider)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    fn temp_keys_path(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "openreturn-keys-{label}-{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir.join("keys.json")
    }

    #[test]
    fn persisted_key_is_saved_privately_and_deleted_cleanly() {
        let path = temp_keys_path("persist");
        let session = Mutex::new(HashMap::new());

        set_secret_in(&path, &session, "ollama", "  tok-123  ", true).unwrap();
        assert_eq!(
            read_secret_from(&path, &session, "ollama").unwrap(),
            Some(("tok-123".to_string(), "file"))
        );

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = fs::metadata(&path).unwrap().permissions().mode();
            assert_eq!(mode & 0o777, 0o600);
        }

        delete_secret_in(&path, &session, "ollama").unwrap();
        assert_eq!(read_secret_from(&path, &session, "ollama").unwrap(), None);
        assert!(!path.exists());
        let _ = fs::remove_dir_all(path.parent().unwrap());
    }

    #[test]
    fn session_key_stays_in_memory_and_clears_prior_file_entry() {
        let path = temp_keys_path("session");
        let session = Mutex::new(HashMap::new());

        set_secret_in(&path, &session, "ollama", "disk-key", true).unwrap();
        assert!(path.exists());

        set_secret_in(&path, &session, "ollama", "ram-key", false).unwrap();
        assert_eq!(
            read_secret_from(&path, &session, "ollama").unwrap(),
            Some(("ram-key".to_string(), "session"))
        );
        // Switching to session-only removes the on-disk copy.
        assert!(!path.exists());

        delete_secret_in(&path, &session, "ollama").unwrap();
        assert_eq!(read_secret_from(&path, &session, "ollama").unwrap(), None);
        let _ = fs::remove_dir_all(path.parent().unwrap());
    }

    #[test]
    fn unknown_provider_is_rejected() {
        let path = temp_keys_path("invalid");
        let session = Mutex::new(HashMap::new());
        assert!(set_secret_in(&path, &session, "mystery", "abc", true).is_err());
        let _ = fs::remove_dir_all(path.parent().unwrap());
    }
}
