//! Read subscribers and new postings, and mark digests as sent, through PostgREST with the
//! service-role key (same approach as `cw-pipeline`, ADR-002). Addresses come from the
//! `alert_recipients()` SQL function because `auth.users` is not exposed by the REST API.

use anyhow::Context;
use cw_sources::postgrest::PostgrestClient;
use jiff::Timestamp;

use crate::model::{Candidate, Recipient};

/// Safety cap on postings read in one run.
const POSTINGS_LIMIT: usize = 2000;
const POSTING_COLUMNS: &str = "source,external_id,source_url,company,title,location,city,remote,level,industry,posted_at,first_seen_at";

#[derive(Debug)]
pub struct Store {
    client: PostgrestClient,
}

impl Store {
    pub fn new(supabase_url: &str, service_role_key: &str) -> anyhow::Result<Self> {
        Ok(Self {
            client: PostgrestClient::new(supabase_url, service_role_key)?,
        })
    }

    /// Active subscribers, longest-waiting first, so a daily cap on emails is fair.
    pub async fn recipients(&self) -> anyhow::Result<Vec<Recipient>> {
        let response = self
            .client
            .send(
                self.client
                    .post("rpc/alert_recipients")
                    .json(&serde_json::json!({})),
            )
            .await
            .context("reading recipients")?;
        PostgrestClient::json(response)
            .await
            .context("parsing recipients")
    }

    /// Active postings first seen at or after `since`, newest first.
    pub async fn candidates(&self, since: Timestamp) -> anyhow::Result<Vec<Candidate>> {
        let since_rfc3339 = Timestamp::from_second(since.as_second())
            .expect("timestamp seconds are in range")
            .to_string();
        let response = self
            .client
            .send(self.client.get("postings").query(&[
                ("select", POSTING_COLUMNS.to_owned()),
                ("active", "eq.true".to_owned()),
                ("first_seen_at", format!("gte.{since_rfc3339}")),
                ("order", "first_seen_at.desc".to_owned()),
                ("limit", POSTINGS_LIMIT.to_string()),
            ]))
            .await
            .context("reading postings")?;
        PostgrestClient::json(response)
            .await
            .context("parsing postings")
    }

    /// Move the window forward once an email has really gone out.
    pub async fn mark_sent(&self, subscription_id: &str, now: Timestamp) -> anyhow::Result<()> {
        let sent_at = Timestamp::from_second(now.as_second())
            .expect("timestamp seconds are in range")
            .to_string();
        self.client
            .send(
                self.client
                    .patch("alert_subscriptions")
                    .query(&[("id", format!("eq.{subscription_id}"))])
                    .header("Prefer", "return=minimal")
                    .json(&serde_json::json!({
                        "last_sent_at": sent_at
                    })),
            )
            .await
            .context("marking digest as sent")?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use jiff::SignedDuration;
    use serde_json::json;
    use wiremock::matchers::{body_json, header, method, path, query_param};
    use wiremock::{Mock, MockServer, ResponseTemplate};

    fn now() -> Timestamp {
        "2026-11-27T08:00:00Z".parse().unwrap()
    }

    #[tokio::test]
    async fn reads_recipients_and_postings_and_marks_sent() {
        let server = MockServer::start().await;
        Mock::given(method("POST"))
            .and(path("/rest/v1/rpc/alert_recipients"))
            .and(header("apikey", "svc"))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!([{
                "subscription_id": "s1", "email": "a@example.com", "industries": ["ai"],
                "roles": [], "skills": [], "locations": [], "remote": "any",
                "last_sent_at": null, "unsubscribe_token": "t"
            }])))
            .mount(&server)
            .await;
        Mock::given(method("GET"))
            .and(path("/rest/v1/postings"))
            .and(query_param("first_seen_at", "gte.2026-11-26T08:00:00Z"))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!([{
                "source": "greenhouse", "external_id": "1", "source_url": "https://example.com/1",
                "company": "Empresa Ficticia", "title": "Analista", "location": null,
                "city": null, "remote": false, "level": "junior", "industry": "ai",
                "posted_at": null, "first_seen_at": "2026-11-27T01:00:00Z"
            }])))
            .mount(&server)
            .await;
        Mock::given(method("PATCH"))
            .and(path("/rest/v1/alert_subscriptions"))
            .and(query_param("id", "eq.s1"))
            .and(body_json(json!({"last_sent_at": "2026-11-27T08:00:00Z"})))
            .respond_with(ResponseTemplate::new(204))
            .expect(1)
            .mount(&server)
            .await;

        let store = Store::new(&server.uri(), "svc").unwrap();
        let recipients = store.recipients().await.unwrap();
        assert_eq!(recipients.len(), 1);
        let since = now() - SignedDuration::from_hours(24);
        let candidates = store.candidates(since).await.unwrap();
        assert_eq!(candidates[0].posting.title, "Analista");
        store.mark_sent("s1", now()).await.unwrap();
    }
}
