/*
 * CORS-free streaming HTTP/SSE proxy inside the Rust kernel.
 *
 * Injects the provider's API key directly from the OS Keychain (falling back to
 * ANTHROPIC_API_KEY / OPENAI_API_KEY env vars in dev) so secrets stay out of WebView JS,
 * and streams chunks directly to the UI over Tauri v2's zero-HTTP native Channel.
 */

use crate::{keychain, KernelState};
use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tauri::{ipc::Channel, State};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LlmProxyRequest {
    pub provider: String,
    pub url: String,
    pub method: Option<String>,
    pub headers: HashMap<String, String>,
    pub body: String,
    pub keychain_provider: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum LlmStreamChunk {
    Status { status: u16 },
    Data { chunk: String },
    Done,
    Error { message: String },
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LlmJsonResponse {
    pub status: u16,
    pub body: String,
}

const BUILT_IN_PREFIXES: [&str; 5] = [
    "https://api.anthropic.com/",
    "https://api.openai.com/",
    "https://generativelanguage.googleapis.com/",
    "http://127.0.0.1:",
    "http://localhost:",
];

/// Validates target URLs so the proxy cannot be abused for arbitrary local network SSRF.
pub fn validate_target_url(url: &str) -> Result<(), String> {
    validate_target_url_with(url, &[])
}

/// The built-in providers, plus the model servers the person entered in Settings
/// (an Ollama server on the network, an OpenAI-compatible host).
pub fn validate_target_url_with(url: &str, configured: &[String]) -> Result<(), String> {
    let built_in = BUILT_IN_PREFIXES.iter().any(|prefix| url.starts_with(prefix));
    let from_settings = configured.iter().any(|base| {
        let base = base.trim().trim_end_matches('/');
        let is_http = base.starts_with("http://") || base.starts_with("https://");
        is_http && url.starts_with(&format!("{base}/"))
    });
    if built_in || from_settings {
        Ok(())
    } else {
        Err(format!(
            "Blocked LLM proxy URL: {url}. Add the server's address in Settings first."
        ))
    }
}

/// The model server addresses saved in Settings (desktop_settings in app.db).
fn configured_endpoints(state: &KernelState) -> Vec<String> {
    let Ok(conn) = state.app_db.lock() else {
        return Vec::new();
    };
    let Ok(mut stmt) = conn
        .prepare("SELECT value FROM desktop_settings WHERE key IN ('ollamaUrl', 'customUrl')")
    else {
        return Vec::new();
    };
    let rows = stmt.query_map([], |row| row.get::<_, String>(0));
    match rows {
        Ok(found) => found.flatten().filter(|v| !v.trim().is_empty()).collect(),
        Err(_) => Vec::new(),
    }
}

fn resolve_api_key(provider: &str) -> Result<Option<String>, String> {
    if let Ok(Some(secret)) = keychain::read_secret(provider) {
        return Ok(Some(secret));
    }
    let env_name = match provider {
        "anthropic" => "ANTHROPIC_API_KEY",
        "openai" => "OPENAI_API_KEY",
        "google" => "GOOGLE_GENERATIVE_AI_API_KEY",
        _ => return Ok(None),
    };
    Ok(std::env::var(env_name).ok().filter(|v| !v.trim().is_empty()))
}

fn build_request(
    state: &KernelState,
    req: &LlmProxyRequest,
) -> Result<reqwest::RequestBuilder, String> {
    validate_target_url_with(&req.url, &configured_endpoints(state))?;
    let client = &state.http;
    let method = req.method.as_deref().unwrap_or("POST");
    let mut builder = match method {
        "GET" => client.get(&req.url),
        _ => client.post(&req.url).body(req.body.clone()),
    };

    for (key, value) in &req.headers {
        builder = builder.header(key, value);
    }

    if let Some(kc_provider) = &req.keychain_provider {
        if let Some(secret) = resolve_api_key(kc_provider)? {
            match kc_provider.as_str() {
                "anthropic" => builder = builder.header("x-api-key", secret),
                "openai" => builder = builder.header("authorization", format!("Bearer {secret}")),
                "google" => builder = builder.header("x-goog-api-key", secret),
                "custom" => builder = builder.header("authorization", format!("Bearer {secret}")),
                _ => {}
            }
        } else if kc_provider != "custom" {
            return Err(format!(
                "No API key saved in OS Keychain for provider \"{kc_provider}\". Add one in Settings."
            ));
        }
    }

    Ok(builder)
}

#[tauri::command]
pub async fn llm_stream_request(
    state: State<'_, KernelState>,
    request: LlmProxyRequest,
    on_event: Channel<LlmStreamChunk>,
) -> Result<(), String> {
    let builder = build_request(&state, &request)?;
    let response = builder.send().await.map_err(|e| e.to_string())?;
    let status = response.status().as_u16();
    let _ = on_event.send(LlmStreamChunk::Status { status });

    if !response.status().is_success() {
        let err_body = response.text().await.unwrap_or_default();
        let _ = on_event.send(LlmStreamChunk::Error {
            message: format!("Provider returned HTTP {status}: {}", &err_body[..err_body.len().min(400)]),
        });
        return Ok(());
    }

    let mut stream = response.bytes_stream();
    while let Some(item) = stream.next().await {
        match item {
            Ok(bytes) => {
                let chunk = String::from_utf8_lossy(&bytes).into_owned();
                let _ = on_event.send(LlmStreamChunk::Data { chunk });
            }
            Err(err) => {
                let _ = on_event.send(LlmStreamChunk::Error {
                    message: err.to_string(),
                });
                return Ok(());
            }
        }
    }
    let _ = on_event.send(LlmStreamChunk::Done);
    Ok(())
}

#[tauri::command]
pub async fn llm_json_request(
    state: State<'_, KernelState>,
    request: LlmProxyRequest,
) -> Result<LlmJsonResponse, String> {
    let builder = build_request(&state, &request)?;
    let response = builder.send().await.map_err(|e| e.to_string())?;
    let status = response.status().as_u16();
    let body = response.text().await.map_err(|e| e.to_string())?;
    Ok(LlmJsonResponse { status, body })
}
