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
use reqwest::Url;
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

/// The one address that gets each provider's key.
fn home_of(provider: &str) -> Option<&'static str> {
    match provider {
        "anthropic" => Some("api.anthropic.com"),
        "openai" => Some("api.openai.com"),
        "google" => Some("generativelanguage.googleapis.com"),
        _ => None,
    }
}

/// A web address with no name or password in it: `http://localhost:@evil.example` is a request
/// to evil.example, although it starts like one to this computer.
fn parse_address(text: &str) -> Option<Url> {
    let url = Url::parse(text.trim()).ok()?;
    let is_web = matches!(url.scheme(), "http" | "https") && url.has_host();
    let is_plain = url.username().is_empty() && url.password().is_none();
    (is_web && is_plain).then_some(url)
}

fn is_provider(url: &Url, provider: &str) -> bool {
    let default_port = url.port().is_none();
    url.scheme() == "https" && default_port && url.host_str() == home_of(provider)
}

fn is_this_computer(url: &Url) -> bool {
    url.scheme() == "http" && matches!(url.host_str(), Some("127.0.0.1" | "localhost"))
}

/// True when the address is on the server the person entered, below the path they entered.
fn is_under(url: &Url, base: &str) -> bool {
    let Some(base) = parse_address(base) else {
        return false;
    };
    let folder = format!("{}/", base.path().trim_end_matches('/'));
    url.origin() == base.origin() && url.path().starts_with(&folder)
}

/// The model servers the person entered in Settings.
#[derive(Debug, Default)]
pub struct OwnServers {
    pub ollama: Option<String>,
    pub custom: Option<String>,
}

/// Checks where a request goes, and gives the address to use. A request goes to a built-in
/// provider, to this computer, or to a server from Settings.
pub fn checked_address(text: &str, own: &OwnServers) -> Result<Url, String> {
    let blocked = || {
        format!("Blocked LLM proxy URL: {text}. Add the server's address in Settings first.")
    };
    let url = parse_address(text).ok_or_else(blocked)?;
    let built_in = ["anthropic", "openai", "google"].iter().any(|provider| is_provider(&url, provider));
    let from_settings = [&own.ollama, &own.custom]
        .into_iter()
        .flatten()
        .any(|base| is_under(&url, base));
    if built_in || from_settings || is_this_computer(&url) {
        Ok(url)
    } else {
        Err(blocked())
    }
}

/// A key goes only to the server it belongs to, whatever address the page gives with it.
pub fn check_key_address(key_of: &str, url: &Url, own: &OwnServers) -> Result<(), String> {
    let belongs = match key_of {
        "custom" => own.custom.as_deref().is_some_and(|base| is_under(url, base)),
        provider => is_provider(url, provider),
    };
    if belongs {
        Ok(())
    } else {
        let host = url.host_str().unwrap_or("this address");
        Err(format!("The key of \"{key_of}\" is not sent to {host}."))
    }
}

/// The model server addresses saved in Settings (desktop_settings in app.db).
fn own_servers(state: &KernelState) -> OwnServers {
    let Ok(conn) = state.app_db.lock() else {
        return OwnServers::default();
    };
    let saved = |key: &str| {
        conn.query_row("SELECT value FROM desktop_settings WHERE key = ?1", [key], |row| {
            row.get::<_, String>(0)
        })
        .ok()
        .filter(|address| !address.trim().is_empty())
    };
    OwnServers {
        ollama: saved("ollamaUrl"),
        custom: saved("customUrl"),
    }
}

fn resolve_api_key(state: &KernelState, provider: &str) -> Result<Option<String>, String> {
    keychain::read_secret(state, provider)
}

fn build_request(
    state: &KernelState,
    req: &LlmProxyRequest,
) -> Result<reqwest::RequestBuilder, String> {
    let own = own_servers(state);
    let url = checked_address(&req.url, &own)?;
    if let Some(key_of) = &req.keychain_provider {
        check_key_address(key_of, &url, &own)?;
    }
    let client = &state.http;
    let method = req.method.as_deref().unwrap_or("POST");
    let mut builder = match method {
        "GET" => client.get(url),
        _ => client.post(url).body(req.body.clone()),
    };

    for (key, value) in &req.headers {
        builder = builder.header(key, value);
    }

    if let Some(kc_provider) = &req.keychain_provider {
        if let Some(secret) = resolve_api_key(state, kc_provider)? {
            match kc_provider.as_str() {
                "anthropic" => builder = builder.header("x-api-key", secret),
                "openai" => builder = builder.header("authorization", format!("Bearer {secret}")),
                "google" => builder = builder.header("x-goog-api-key", secret),
                "custom" => builder = builder.header("authorization", format!("Bearer {secret}")),
                _ => {}
            }
        } else if kc_provider != "custom" {
            return Err(format!(
                "No API key configured for provider \"{kc_provider}\". Add one in Settings or set its environment variable."
            ));
        }
    }

    Ok(builder)
}

fn first_chars(text: &str, count: usize) -> String {
    text.chars().take(count).collect()
}

/// Turns the pieces of an answer into text. A letter such as "é" is two bytes, and the network
/// can cut between them: the first byte then waits for the next piece.
#[derive(Default)]
struct Utf8Stream {
    waiting: Vec<u8>,
}

impl Utf8Stream {
    fn push(&mut self, bytes: &[u8]) -> String {
        self.waiting.extend_from_slice(bytes);
        let ready = match std::str::from_utf8(&self.waiting) {
            Err(err) if err.error_len().is_none() => err.valid_up_to(),
            _ => self.waiting.len(),
        };
        let rest = self.waiting.split_off(ready);
        let text = String::from_utf8_lossy(&self.waiting).into_owned();
        self.waiting = rest;
        text
    }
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
            message: format!("Provider returned HTTP {status}: {}", first_chars(&err_body, 400)),
        });
        return Ok(());
    }

    let mut stream = response.bytes_stream();
    let mut text = Utf8Stream::default();
    while let Some(item) = stream.next().await {
        match item {
            Ok(bytes) => {
                let chunk = text.push(&bytes);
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

    fn own() -> OwnServers {
        OwnServers {
            ollama: Some("http://192.0.2.10:11434/v1/".into()),
            custom: Some("https://models.example/v1".into()),
        }
    }

    fn goes(text: &str) -> bool {
        checked_address(text, &own()).is_ok()
    }

    #[test]
    fn a_request_goes_to_a_provider_this_computer_or_a_server_from_settings() {
        assert!(goes("https://api.anthropic.com/v1/messages"));
        assert!(goes("http://127.0.0.1:11434/v1/chat/completions"));
        assert!(goes("http://192.0.2.10:11434/v1/chat/completions"));
        assert!(goes("https://models.example/v1/models"));
    }

    #[test]
    fn a_request_goes_nowhere_that_only_looks_like_one_of_them() {
        for address in [
            "https://evil.example/steal",
            "http://localhost:@evil.example/v1",
            "https://api.anthropic.com@evil.example/v1",
            "https://api.anthropic.com.evil.example/v1",
            "http://api.anthropic.com/v1/messages",
            "https://api.anthropic.com:8443/v1/messages",
            "http://192.0.2.10:11434/v1.evil.example/x",
            "http://192.0.2.10:11434/v1/../admin",
            "http://192.0.2.99:11434/v1/chat/completions",
            "file:///etc/passwd",
        ] {
            assert!(!goes(address), "{address}");
        }
    }

    #[test]
    fn a_key_goes_only_to_its_own_server() {
        let sent = |key_of: &str, address: &str| {
            let url = checked_address(address, &own()).unwrap();
            check_key_address(key_of, &url, &own()).is_ok()
        };
        assert!(sent("anthropic", "https://api.anthropic.com/v1/messages"));
        assert!(sent("custom", "https://models.example/v1/chat/completions"));
        assert!(!sent("anthropic", "http://127.0.0.1:11434/v1/messages"));
        assert!(!sent("anthropic", "https://models.example/v1/messages"));
        assert!(!sent("openai", "https://api.anthropic.com/v1/messages"));
        assert!(!sent("custom", "http://192.0.2.10:11434/v1/chat/completions"));
        assert!(!sent("ollama", "http://192.0.2.10:11434/v1/chat/completions"));
    }

    #[test]
    fn a_letter_cut_in_two_arrives_whole() {
        let mut text = Utf8Stream::default();
        let bytes = "José §".as_bytes();
        let pieces: String = bytes.chunks(1).map(|piece| text.push(piece)).collect();
        assert_eq!(pieces, "José §");
        assert_eq!(text.push(&[0xff, b'a']), "\u{fffd}a");
    }

    #[test]
    fn a_long_error_is_cut_between_letters() {
        assert_eq!(first_chars(&"é".repeat(500), 400), "é".repeat(400));
    }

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
