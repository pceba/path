//! Shared PostgREST client for Supabase service-role access (ADR-002).
//!
//! Both `cw-pipeline` and `cw-alerts` talk to Supabase through PostgREST with `SUPABASE_URL`
//! and `SUPABASE_SERVICE_ROLE_KEY`. Keeping client setup, URL normalization, credential
//! redaction, and HTTP error checking in one place ensures the service-role key never leaks
//! into `Debug` output or error messages.

use std::time::Duration;

use serde::de::DeserializeOwned;

use crate::install_tls_provider;

const TIMEOUT: Duration = Duration::from_secs(60);
const MAX_ERROR_BODY_CHARS: usize = 300;

/// Errors returned by [`PostgrestClient`].
#[derive(Debug, thiserror::Error)]
pub enum PostgrestError {
    /// Failed to build the HTTP client, send a request, or decode a JSON response.
    /// The underlying `reqwest::Error` is stripped with `without_url()` so query parameters
    /// and credentials never leak into logs.
    #[error("{0}")]
    Transport(#[source] reqwest::Error),
    /// PostgREST returned a non-2xx HTTP status. The body is truncated to 300 characters.
    #[error("HTTP {status}: {body}")]
    Status {
        status: reqwest::StatusCode,
        body: String,
    },
}

impl PostgrestError {
    fn transport(err: reqwest::Error) -> Self {
        Self::Transport(err.without_url())
    }
}

/// Authenticated HTTP client for Supabase's PostgREST `/rest/v1` endpoint.
#[derive(Clone)]
pub struct PostgrestClient {
    client: reqwest::Client,
    base: String,
    key: String,
}

impl std::fmt::Debug for PostgrestClient {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("PostgrestClient")
            .field("base", &self.base)
            .finish_non_exhaustive()
    }
}

impl PostgrestClient {
    /// Builds a PostgREST client with a 60-second timeout and normalized `/rest/v1` base URL.
    pub fn new(supabase_url: &str, service_role_key: &str) -> Result<Self, PostgrestError> {
        install_tls_provider();
        let client = reqwest::Client::builder()
            .timeout(TIMEOUT)
            .build()
            .map_err(PostgrestError::transport)?;
        Ok(Self {
            client,
            base: format!("{}/rest/v1", project_root(supabase_url)),
            key: service_role_key.to_owned(),
        })
    }

    /// Starts an authenticated `GET` request relative to `/rest/v1`.
    pub fn get(&self, path: &str) -> reqwest::RequestBuilder {
        self.authenticate(self.client.get(self.url(path)))
    }

    /// Starts an authenticated `POST` request relative to `/rest/v1`.
    pub fn post(&self, path: &str) -> reqwest::RequestBuilder {
        self.authenticate(self.client.post(self.url(path)))
    }

    /// Starts an authenticated `PATCH` request relative to `/rest/v1`.
    pub fn patch(&self, path: &str) -> reqwest::RequestBuilder {
        self.authenticate(self.client.patch(self.url(path)))
    }

    /// Sends a request, stripping URLs from transport errors and converting non-2xx responses
    /// into [`PostgrestError::Status`] with bodies truncated to 300 characters.
    pub async fn send(
        &self,
        request: reqwest::RequestBuilder,
    ) -> Result<reqwest::Response, PostgrestError> {
        let response = request.send().await.map_err(PostgrestError::transport)?;
        check(response).await
    }

    /// Decodes a JSON response body, stripping the URL from any transport or decode error.
    pub async fn json<T: DeserializeOwned>(
        response: reqwest::Response,
    ) -> Result<T, PostgrestError> {
        response.json().await.map_err(PostgrestError::transport)
    }

    fn url(&self, path: &str) -> String {
        format!("{}/{}", self.base, path.trim_start_matches('/'))
    }

    fn authenticate(&self, builder: reqwest::RequestBuilder) -> reqwest::RequestBuilder {
        builder.header("apikey", &self.key).bearer_auth(&self.key)
    }
}

/// Turn a non-2xx answer into an error that includes PostgREST's own explanation (truncated to
/// 300 characters; PostgREST never echoes our key).
async fn check(response: reqwest::Response) -> Result<reqwest::Response, PostgrestError> {
    let status = response.status();
    if status.is_success() {
        return Ok(response);
    }
    let body = response.text().await.unwrap_or_default();
    let body: String = body.chars().take(MAX_ERROR_BODY_CHARS).collect();
    Err(PostgrestError::Status { status, body })
}

/// Accepts the project URL with or without a trailing `/` or `/rest/v1` (the dashboard shows both
/// forms), so a secret pasted either way reaches the same PostgREST base.
fn project_root(url: &str) -> &str {
    let url = url.trim().trim_end_matches('/');
    url.strip_suffix("/rest/v1")
        .unwrap_or(url)
        .trim_end_matches('/')
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::Value;
    use wiremock::matchers::{header, method, path};
    use wiremock::{Mock, MockServer, ResponseTemplate};

    #[test]
    fn project_root_accepts_rest_suffix() {
        for url in [
            "https://x.supabase.co",
            "https://x.supabase.co/",
            "https://x.supabase.co/rest/v1",
            "https://x.supabase.co/rest/v1/",
            "  https://x.supabase.co/rest/v1/  ",
        ] {
            assert_eq!(project_root(url), "https://x.supabase.co");
        }
    }

    #[test]
    fn debug_output_hides_the_key() {
        let client = PostgrestClient::new("https://p.supabase.co", "super-secret").unwrap();
        let debug = format!("{client:?}");
        assert!(debug.contains("https://p.supabase.co/rest/v1"));
        assert!(!debug.contains("super-secret"));
    }

    #[tokio::test]
    async fn attaches_apikey_and_bearer_auth_headers() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/rest/v1/postings"))
            .and(header("apikey", "service-key"))
            .and(header("authorization", "Bearer service-key"))
            .respond_with(ResponseTemplate::new(200).set_body_json(serde_json::json!({"ok": true})))
            .expect(1)
            .mount(&server)
            .await;

        let client = PostgrestClient::new(&server.uri(), "service-key").unwrap();
        let response = client.send(client.get("postings")).await.unwrap();
        let value: Value = PostgrestClient::json(response).await.unwrap();
        assert_eq!(value["ok"], true);
    }

    #[tokio::test]
    async fn non_2xx_error_is_truncated_and_hides_the_key() {
        let server = MockServer::start().await;
        let long_body = "é".repeat(450);
        Mock::given(method("POST"))
            .and(path("/rest/v1/postings"))
            .respond_with(ResponseTemplate::new(401).set_body_string(long_body))
            .mount(&server)
            .await;

        let client = PostgrestClient::new(&server.uri(), "service-key").unwrap();
        let error = client.send(client.post("postings")).await.unwrap_err();
        match &error {
            PostgrestError::Status { status, body } => {
                assert_eq!(*status, reqwest::StatusCode::UNAUTHORIZED);
                assert_eq!(body.chars().count(), MAX_ERROR_BODY_CHARS);
            }
            other => panic!("expected Status error, got {other:?}"),
        }
        let text = error.to_string();
        assert!(text.contains("401"));
        assert!(!text.contains("service-key"));
    }

    #[tokio::test]
    async fn transport_and_decode_errors_hide_url_and_key() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/rest/v1/postings"))
            .respond_with(ResponseTemplate::new(200).set_body_string("not-json"))
            .mount(&server)
            .await;

        let client = PostgrestClient::new(&server.uri(), "service-key").unwrap();
        let response = client
            .send(client.get("postings").query(&[("secret", "hidden-token")]))
            .await
            .unwrap();
        let error = PostgrestClient::json::<Value>(response).await.unwrap_err();
        assert!(matches!(error, PostgrestError::Transport(_)));
        let text = error.to_string();
        assert!(!text.contains("service-key"));
        assert!(!text.contains("hidden-token"));
    }
}
