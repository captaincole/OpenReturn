/*
 * OS Keychain storage for LLM provider API keys.
 * macOS Keychain / Windows Credential Manager / Linux Secret Service.
 * Keys never enter .env files and never enter WebView JavaScript memory.
 */

use keyring::Entry;

const SERVICE_NAME: &str = "org.openreturn.desktop";

fn entry_for(provider: &str) -> Result<Entry, String> {
    let normalized = match provider {
        "anthropic" | "openai" | "google" | "ollama" | "custom" => provider,
        other => return Err(format!("Unknown keychain provider: {other}")),
    };
    Entry::new(SERVICE_NAME, normalized).map_err(|e| e.to_string())
}

pub fn read_secret(provider: &str) -> Result<Option<String>, String> {
    let entry = entry_for(provider)?;
    match entry.get_password() {
        Ok(val) if !val.trim().is_empty() => Ok(Some(val)),
        Ok(_) => Ok(None),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(err) => Err(err.to_string()),
    }
}

#[tauri::command]
pub fn keychain_has_key(provider: String) -> Result<bool, String> {
    Ok(read_secret(&provider)?.is_some())
}

#[tauri::command]
pub fn keychain_set_key(provider: String, api_key: String) -> Result<(), String> {
    let trimmed = api_key.trim();
    if trimmed.is_empty() {
        return keychain_delete_key(provider);
    }
    let entry = entry_for(&provider)?;
    entry.set_password(trimmed).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn keychain_delete_key(provider: String) -> Result<(), String> {
    let entry = entry_for(&provider)?;
    match entry.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(err) => Err(err.to_string()),
    }
}
