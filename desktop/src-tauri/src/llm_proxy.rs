/*
 * CORS-free streaming HTTP/SSE proxy inside the Rust kernel.
 *
 * Injects the provider's API key directly from the OS Keychain (falling back to
 * ANTHROPIC_API_KEY / OPENAI_API_KEY env vars in dev) so secrets stay out of WebView JS,
 * and streams chunks directly to the UI over Tauri v2's zero-HTTP native Channel.
 */

use crate::{keychain, KernelState};
use futures_util::future::{AbortHandle, Abortable};
use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::future::Future;
use std::sync::{Mutex, OnceLock};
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
    keychain::read_secret(provider)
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

/// The requests in work, by the id the page gave each one.
fn in_work() -> &'static Mutex<HashMap<String, AbortHandle>> {
    static IN_WORK: OnceLock<Mutex<HashMap<String, AbortHandle>>> = OnceLock::new();
    IN_WORK.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Runs a request until it ends or the page cancels it. A cancelled request is dropped, which
/// closes its connection, so the provider stops writing the answer.
async fn cancellable<T>(
    request_id: Option<String>,
    work: impl Future<Output = Result<T, String>>,
) -> Result<T, String> {
    let Some(id) = request_id else {
        return work.await;
    };
    let (handle, registration) = AbortHandle::new_pair();
    if let Ok(mut requests) = in_work().lock() {
        requests.insert(id.clone(), handle);
    }
    let outcome = Abortable::new(work, registration).await;
    if let Ok(mut requests) = in_work().lock() {
        requests.remove(&id);
    }
    outcome.unwrap_or_else(|_| Err("The request was cancelled.".to_string()))
}

/// Stops a request. An id that is not in work is a request that has already ended.
#[tauri::command]
pub fn llm_cancel_request(request_id: String) {
    if let Ok(requests) = in_work().lock() {
        if let Some(handle) = requests.get(&request_id) {
            handle.abort();
        }
    }
}

#[tauri::command]
pub async fn llm_stream_request(
    state: State<'_, KernelState>,
    request: LlmProxyRequest,
    request_id: Option<String>,
    on_event: Channel<LlmStreamChunk>,
) -> Result<(), String> {
    let builder = build_request(&state, &request)?;
    cancellable(request_id, stream_answer(builder, on_event)).await
}

async fn stream_answer(
    builder: reqwest::RequestBuilder,
    on_event: Channel<LlmStreamChunk>,
) -> Result<(), String> {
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
    request_id: Option<String>,
) -> Result<LlmJsonResponse, String> {
    let builder = build_request(&state, &request)?;
    cancellable(request_id, whole_answer(builder)).await
}

async fn whole_answer(builder: reqwest::RequestBuilder) -> Result<LlmJsonResponse, String> {
    let response = builder.send().await.map_err(|e| e.to_string())?;
    let status = response.status().as_u16();
    let body = response.text().await.map_err(|e| e.to_string())?;
    Ok(LlmJsonResponse { status, body })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::future::{pending, ready};

    #[tokio::test]
    async fn a_cancelled_request_ends_and_is_forgotten() {
        let waiting = tokio::spawn(cancellable(Some("slow".into()), pending::<Result<(), String>>()));
        while !in_work().lock().unwrap().contains_key("slow") {
            tokio::task::yield_now().await;
        }
        llm_cancel_request("slow".into());
        assert_eq!(waiting.await.unwrap(), Err("The request was cancelled.".to_string()));
        assert!(!in_work().lock().unwrap().contains_key("slow"));
    }

    #[tokio::test]
    async fn a_request_that_ends_by_itself_gives_its_answer() {
        assert_eq!(cancellable(Some("quick".into()), ready(Ok(7))).await, Ok(7));
        llm_cancel_request("quick".into());
        assert_eq!(cancellable(None, ready(Ok(8))).await, Ok(8));
    }
}
