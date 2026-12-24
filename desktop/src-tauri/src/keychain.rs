/*
 * OS Keychain storage for LLM provider API keys.
 * macOS Keychain / Windows Credential Manager / Linux Secret Service.
 * Keys never enter .env files and never enter WebView JavaScript memory.
 */

use keyring::Entry;
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};

const SERVICE_NAME: &str = "org.openreturn.desktop";

fn entry_for(provider: &str) -> Result<Entry, String> {
    let normalized = match provider {
        "anthropic" | "openai" | "google" | "ollama" | "custom" => provider,
        other => return Err(format!("Unknown keychain provider: {other}")),
    };
    Entry::new(SERVICE_NAME, normalized).map_err(|e| e.to_string())
}

/// The keys this run has already read. The system asks the user for access on
/// each Keychain read of an unsigned build, so each key is read once per run.
fn cache() -> &'static Mutex<HashMap<String, Option<String>>> {
    static CACHE: OnceLock<Mutex<HashMap<String, Option<String>>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

fn remember(provider: &str, secret: Option<String>) {
    if let Ok(mut known) = cache().lock() {
        known.insert(provider.to_string(), secret);
    }
}

/// The environment variable that names a provider's key. A key set there is
/// used as it is, and the Keychain is not read for that provider.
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

/// `OPENRETURN_KEYCHAIN=off` keeps this run away from the system's key store: no read,
/// so no password prompt. Keys then come from the environment only. A test run and a
/// developer's run set it; an unsigned debug build gets a prompt on each Keychain read.
fn keychain_is_off() -> bool {
    std::env::var("OPENRETURN_KEYCHAIN").is_ok_and(|value| value.trim().eq_ignore_ascii_case("off"))
}

const KEYCHAIN_OFF: &str =
    "This run does not use the system's key store (OPENRETURN_KEYCHAIN=off). Set the key in the environment.";

/// Where this run takes a provider's key from: "environment", "keychain" or "none".
pub fn key_source(provider: &str) -> Result<&'static str, String> {
    if env_secret(provider).is_some() {
        return Ok("environment");
    }
    Ok(if read_secret(provider)?.is_some() { "keychain" } else { "none" })
}

pub fn read_secret(provider: &str) -> Result<Option<String>, String> {
    if let Some(secret) = env_secret(provider) {
        return Ok(Some(secret));
    }
    if keychain_is_off() {
        return Ok(None);
    }
    if let Ok(known) = cache().lock() {
        if let Some(secret) = known.get(provider) {
            return Ok(secret.clone());
        }
    }
    let entry = entry_for(provider)?;
    let secret = match entry.get_password() {
        Ok(val) if !val.trim().is_empty() => Some(val),
        Ok(_) => None,
        Err(keyring::Error::NoEntry) => None,
        Err(err) => return Err(err.to_string()),
    };
    remember(provider, secret.clone());
    Ok(secret)
}

#[tauri::command]
pub fn keychain_key_source(provider: String) -> Result<String, String> {
    key_source(&provider).map(str::to_string)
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
    if keychain_is_off() {
        return Err(KEYCHAIN_OFF.to_string());
    }
    let entry = entry_for(&provider)?;
    entry.set_password(trimmed).map_err(|e| e.to_string())?;
    remember(&provider, Some(trimmed.to_string()));
    Ok(())
}

#[tauri::command]
pub fn keychain_delete_key(provider: String) -> Result<(), String> {
    if keychain_is_off() {
        return Err(KEYCHAIN_OFF.to_string());
    }
    let entry = entry_for(&provider)?;
    match entry.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => {
            remember(&provider, None);
            Ok(())
        }
        Err(err) => Err(err.to_string()),
    }
}
