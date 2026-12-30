//! One run of the job: build the digests, then send them (or only count them).

use std::sync::Arc;
use std::time::Duration;

use cw_lexicon::Lexicon;
use jiff::Timestamp;
use tokio::sync::Semaphore;
use tokio::task::JoinSet;
use tokio::time::MissedTickBehavior;

use crate::digest::{self, Digest};
use crate::model::{Candidate, Recipient};
use crate::render::{self, Email};
use crate::resend::Resend;
use crate::store::Store;

/// Resend's free tier allows 100 emails a day, shared with auth magic links. Cap each weekday
/// digest run at 80 so magic links keep at least 20/day of headroom; anyone over the cap keeps
/// their `last_sent_at` and is picked up on their next weekday run without losing postings.
pub const DEFAULT_MAX_EMAILS: usize = 80;

/// Maximum concurrent in-flight `POST /emails` requests to Resend so one slow response does not
/// stall other recipients.
pub const DEFAULT_MAX_IN_FLIGHT: usize = 4;

/// Minimum delay between outbound Resend requests to stay within Resend Free's 2 req/s limit.
pub const DEFAULT_MIN_SEND_INTERVAL: Duration = Duration::from_millis(500);

/// Counts only: this is what ends up in the CI log. No addresses, no names, no postings.
#[derive(Debug, Default, PartialEq, Eq)]
pub struct Report {
    pub recipients: usize,
    pub candidates: usize,
    pub digests: usize,
    pub skipped_empty: usize,
    pub over_cap: usize,
    pub sent: usize,
    pub would_send: usize,
    pub failed: usize,
}

impl std::fmt::Display for Report {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(
            f,
            "recipients={} candidates={} digests={} skipped_empty={} over_cap={} sent={} would_send={} failed={}",
            self.recipients,
            self.candidates,
            self.digests,
            self.skipped_empty,
            self.over_cap,
            self.sent,
            self.would_send,
            self.failed
        )
    }
}

/// How emails leave. `None` for the mailer is the dry run.
pub struct Delivery<'a> {
    pub mailer: Option<&'a Resend>,
    /// Needed to move `last_sent_at` after a real send.
    pub store: Option<&'a Store>,
}

pub struct Settings<'a> {
    pub site_url: &'a str,
    pub max_emails: usize,
}

/// Build every digest and render it. Pure: the I/O lives in [`run`].
pub fn prepare<'a>(
    recipients: &'a [Recipient],
    candidates: &'a [Candidate],
    now: Timestamp,
) -> Vec<Digest<'a>> {
    digest::build(recipients, candidates, &Lexicon::bundled(), now)
}

struct PreparedSend {
    index: usize,
    subscription_id: String,
    to: String,
    email: Email,
}

pub async fn run(
    recipients: &[Recipient],
    candidates: &[Candidate],
    delivery: &Delivery<'_>,
    settings: &Settings<'_>,
    now: Timestamp,
) -> Report {
    run_with_pacing(
        recipients,
        candidates,
        delivery,
        settings,
        now,
        DEFAULT_MAX_IN_FLIGHT,
        DEFAULT_MIN_SEND_INTERVAL,
    )
    .await
}

async fn run_with_pacing(
    recipients: &[Recipient],
    candidates: &[Candidate],
    delivery: &Delivery<'_>,
    settings: &Settings<'_>,
    now: Timestamp,
    max_in_flight: usize,
    min_send_interval: Duration,
) -> Report {
    let digests = prepare(recipients, candidates, now);
    let to_send_count = digests.len().min(settings.max_emails);
    let mut report = Report {
        recipients: recipients.len(),
        candidates: candidates.len(),
        digests: digests.len(),
        skipped_empty: recipients.len() - digests.len(),
        over_cap: digests.len().saturating_sub(settings.max_emails),
        ..Report::default()
    };

    let prepared: Vec<PreparedSend> = digests
        .iter()
        .take(to_send_count)
        .enumerate()
        .map(|(index, digest)| PreparedSend {
            index,
            subscription_id: digest.recipient.subscription_id.clone(),
            to: digest.recipient.email.clone(),
            email: render::render(digest, settings.site_url),
        })
        .collect();

    let Some(mailer) = delivery.mailer else {
        report.would_send = prepared.len();
        return report;
    };

    if prepared.is_empty() {
        return report;
    }

    let semaphore = Arc::new(Semaphore::new(max_in_flight.max(1)));
    let mut pacer = if min_send_interval.is_zero() {
        None
    } else {
        let mut interval = tokio::time::interval(min_send_interval);
        // Never burst after a slow response or concurrency stall; always keep at least
        // `min_send_interval` between consecutive outbound dispatches.
        interval.set_missed_tick_behavior(MissedTickBehavior::Delay);
        Some(interval)
    };

    let mut join_set = JoinSet::new();
    for item in prepared {
        let permit = semaphore
            .clone()
            .acquire_owned()
            .await
            .expect("send semaphore is never closed");
        if let Some(interval) = pacer.as_mut() {
            interval.tick().await;
        }
        let mailer = mailer.clone();
        join_set.spawn(async move {
            let _permit = permit;
            let result = mailer.send(&item.to, &item.email).await;
            (item.index, item.subscription_id, result)
        });
    }

    let mut sent_ids: Vec<(usize, String)> = Vec::new();
    while let Some(joined) = join_set.join_next().await {
        match joined {
            Ok((index, subscription_id, Ok(()))) => {
                report.sent += 1;
                sent_ids.push((index, subscription_id));
            }
            Ok((_, _, Err(error))) => {
                report.failed += 1;
                eprintln!("warning: a digest was not sent: {error:#}");
            }
            Err(error) => {
                report.failed += 1;
                eprintln!("warning: a digest send task failed: {error}");
            }
        }
    }

    sent_ids.sort_by_key(|(index, _)| *index);
    let sent_ids: Vec<String> = sent_ids.into_iter().map(|(_, id)| id).collect();

    if let Some(store) = delivery.store
        && !sent_ids.is_empty()
        && let Err(error) = store.mark_sent_batch(&sent_ids, now).await
    {
        // The emails are out; failing to move the window means a repeat on the next run.
        // Log the error text only (it carries no address).
        eprintln!("warning: could not mark digests as sent: {error:#}");
    }

    report
}

#[cfg(test)]
mod tests {
    use std::sync::Mutex;
    use std::time::Instant;

    use super::*;
    use crate::demo;
    use serde_json::json;
    use wiremock::matchers::{body_json, header, method, path, query_param};
    use wiremock::{Mock, MockServer, Request, Respond, ResponseTemplate};

    const SETTINGS: Settings<'static> = Settings {
        site_url: "https://site.example",
        max_emails: DEFAULT_MAX_EMAILS,
    };

    fn eligible_recipients(count: usize, now: Timestamp) -> Vec<Recipient> {
        let base = demo::recipients(now).remove(0);
        (1..=count)
            .map(|i| {
                let mut r = base.clone();
                r.subscription_id = format!("sub-{i}");
                r.email = format!("user{i}@example.com");
                r.unsubscribe_token = format!("tok-{i}");
                r
            })
            .collect()
    }

    #[tokio::test]
    async fn dry_run_counts_and_sends_nothing() {
        let now = Timestamp::now();
        let report = run(
            &demo::recipients(now),
            &demo::candidates(now),
            &Delivery {
                mailer: None,
                store: None,
            },
            &SETTINGS,
            now,
        )
        .await;
        // Ana has new matches; Luis (big law) has nothing new that fits.
        assert_eq!(
            report,
            Report {
                recipients: 2,
                candidates: 3,
                digests: 1,
                skipped_empty: 1,
                would_send: 1,
                ..Report::default()
            }
        );
    }

    #[tokio::test]
    async fn sends_one_email_per_person_through_resend() {
        let server = MockServer::start().await;
        Mock::given(method("POST"))
            .and(path("/emails"))
            .and(header("authorization", "Bearer re_test"))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({"id": "x"})))
            .expect(1)
            .mount(&server)
            .await;
        let mailer = Resend::new(
            &format!("{}/emails", server.uri()),
            "re_test",
            "Alertas <a@site.example>",
        )
        .unwrap();
        let now = Timestamp::now();
        let report = run(
            &demo::recipients(now),
            &demo::candidates(now),
            &Delivery {
                mailer: Some(&mailer),
                store: None,
            },
            &SETTINGS,
            now,
        )
        .await;
        assert_eq!((report.sent, report.failed, report.would_send), (1, 0, 0));
    }

    #[tokio::test]
    async fn a_failed_send_does_not_leak_the_key_or_the_address() {
        let server = MockServer::start().await;
        Mock::given(method("POST"))
            .respond_with(ResponseTemplate::new(403).set_body_string("forbidden"))
            .mount(&server)
            .await;
        let mailer = Resend::new(&server.uri(), "re_secret", "a@site.example").unwrap();
        let email = Email {
            subject: "s".into(),
            text: "t".into(),
            html: "h".into(),
            unsubscribe_url: "u".into(),
        };
        let error = mailer.send("p@example.com", &email).await.unwrap_err();
        let shown = format!("{error:#} {mailer:?}");
        assert!(shown.contains("403"));
        assert!(!shown.contains("re_secret") && !shown.contains("p@example.com"));
    }

    #[tokio::test]
    async fn rate_limit_429_error_does_not_leak_the_key_or_the_address() {
        let server = MockServer::start().await;
        Mock::given(method("POST"))
            .respond_with(ResponseTemplate::new(429).set_body_string("rate limit exceeded"))
            .mount(&server)
            .await;
        let mailer = Resend::new(&server.uri(), "re_secret_429", "a@site.example").unwrap();
        let email = Email {
            subject: "s".into(),
            text: "t".into(),
            html: "h".into(),
            unsubscribe_url: "https://site.example/alertas/baja?token=tok_secret".into(),
        };
        let error = mailer.send("person@example.com", &email).await.unwrap_err();
        let shown = format!("{error:#} {mailer:?}");
        assert!(shown.contains("429"));
        assert!(
            !shown.contains("re_secret_429")
                && !shown.contains("person@example.com")
                && !shown.contains("tok_secret")
        );
    }

    #[tokio::test]
    async fn the_daily_cap_defers_the_rest() {
        assert_eq!(DEFAULT_MAX_EMAILS, 80);
        let now = Timestamp::now();
        let mut recipients = demo::recipients(now);
        recipients.truncate(1);
        recipients.push(recipients[0].clone());
        let report = run(
            &recipients,
            &demo::candidates(now),
            &Delivery {
                mailer: None,
                store: None,
            },
            &Settings {
                site_url: "https://site.example",
                max_emails: 1,
            },
            now,
        )
        .await;
        assert_eq!(
            (report.digests, report.would_send, report.over_cap),
            (2, 1, 1)
        );
    }

    #[tokio::test]
    async fn live_run_batches_status_updates_into_one_patch() {
        let resend_server = MockServer::start().await;
        let supabase_server = MockServer::start().await;
        let now = Timestamp::now();
        let expected_sent_at = Timestamp::from_second(now.as_second())
            .expect("timestamp seconds are in range")
            .to_string();
        let recipients = eligible_recipients(5, now);

        Mock::given(method("POST"))
            .and(path("/emails"))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({"id": "ok"})))
            .expect(5)
            .mount(&resend_server)
            .await;

        Mock::given(method("PATCH"))
            .and(path("/rest/v1/alert_subscriptions"))
            .and(query_param("id", "in.(sub-1,sub-2,sub-3,sub-4,sub-5)"))
            .and(body_json(json!({"last_sent_at": expected_sent_at})))
            .respond_with(ResponseTemplate::new(204))
            .expect(1)
            .mount(&supabase_server)
            .await;

        let mailer = Resend::new(
            &format!("{}/emails", resend_server.uri()),
            "re_test",
            "Alertas <a@site.example>",
        )
        .unwrap();
        let store = Store::new(&supabase_server.uri(), "svc").unwrap();

        let report = run_with_pacing(
            &recipients,
            &demo::candidates(now),
            &Delivery {
                mailer: Some(&mailer),
                store: Some(&store),
            },
            &SETTINGS,
            now,
            DEFAULT_MAX_IN_FLIGHT,
            Duration::ZERO,
        )
        .await;

        assert_eq!(report.sent, 5);
        assert_eq!(report.failed, 0);
        assert_eq!(report.over_cap, 0);
    }

    #[tokio::test]
    async fn partial_failure_marks_only_succeeded_subscriptions() {
        struct FailOneResponder;

        impl Respond for FailOneResponder {
            fn respond(&self, request: &Request) -> ResponseTemplate {
                let body: serde_json::Value =
                    serde_json::from_slice(&request.body).expect("valid json payload");
                let to = body["to"][0].as_str().unwrap_or_default();
                if to == "user2@example.com" {
                    ResponseTemplate::new(500).set_body_string("upstream error")
                } else {
                    ResponseTemplate::new(200).set_body_json(json!({"id": "ok"}))
                }
            }
        }

        let resend_server = MockServer::start().await;
        let supabase_server = MockServer::start().await;
        let now = Timestamp::now();
        let expected_sent_at = Timestamp::from_second(now.as_second())
            .expect("timestamp seconds are in range")
            .to_string();
        let recipients = eligible_recipients(3, now);

        Mock::given(method("POST"))
            .and(path("/emails"))
            .respond_with(FailOneResponder)
            .expect(3)
            .mount(&resend_server)
            .await;

        Mock::given(method("PATCH"))
            .and(path("/rest/v1/alert_subscriptions"))
            .and(query_param("id", "in.(sub-1,sub-3)"))
            .and(body_json(json!({"last_sent_at": expected_sent_at})))
            .respond_with(ResponseTemplate::new(204))
            .expect(1)
            .mount(&supabase_server)
            .await;

        let mailer = Resend::new(
            &format!("{}/emails", resend_server.uri()),
            "re_test",
            "Alertas <a@site.example>",
        )
        .unwrap();
        let store = Store::new(&supabase_server.uri(), "svc").unwrap();

        let report = run_with_pacing(
            &recipients,
            &demo::candidates(now),
            &Delivery {
                mailer: Some(&mailer),
                store: Some(&store),
            },
            &SETTINGS,
            now,
            DEFAULT_MAX_IN_FLIGHT,
            Duration::ZERO,
        )
        .await;

        assert_eq!(report.sent, 2);
        assert_eq!(report.failed, 1);
    }

    #[tokio::test]
    async fn live_run_respects_max_emails_cap_and_only_marks_sent_subset() {
        let resend_server = MockServer::start().await;
        let supabase_server = MockServer::start().await;
        let now = Timestamp::now();
        let recipients = eligible_recipients(4, now);

        Mock::given(method("POST"))
            .and(path("/emails"))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({"id": "ok"})))
            .expect(2)
            .mount(&resend_server)
            .await;

        Mock::given(method("PATCH"))
            .and(path("/rest/v1/alert_subscriptions"))
            .and(query_param("id", "in.(sub-1,sub-2)"))
            .respond_with(ResponseTemplate::new(204))
            .expect(1)
            .mount(&supabase_server)
            .await;

        let mailer = Resend::new(
            &format!("{}/emails", resend_server.uri()),
            "re_test",
            "Alertas <a@site.example>",
        )
        .unwrap();
        let store = Store::new(&supabase_server.uri(), "svc").unwrap();

        let report = run_with_pacing(
            &recipients,
            &demo::candidates(now),
            &Delivery {
                mailer: Some(&mailer),
                store: Some(&store),
            },
            &Settings {
                site_url: "https://site.example",
                max_emails: 2,
            },
            now,
            DEFAULT_MAX_IN_FLIGHT,
            Duration::ZERO,
        )
        .await;

        assert_eq!(
            (report.digests, report.sent, report.over_cap, report.failed),
            (4, 2, 2, 0)
        );
    }

    #[tokio::test]
    async fn sends_run_concurrently_up_to_bound_and_respect_rate_pace() {
        assert!((2..=4).contains(&DEFAULT_MAX_IN_FLIGHT));
        assert_eq!(DEFAULT_MIN_SEND_INTERVAL, Duration::from_millis(500));

        struct RecordingResponder {
            arrivals: Arc<Mutex<Vec<Instant>>>,
            delay: Duration,
        }

        impl Respond for RecordingResponder {
            fn respond(&self, _request: &Request) -> ResponseTemplate {
                self.arrivals.lock().unwrap().push(Instant::now());
                ResponseTemplate::new(200)
                    .set_body_json(json!({"id": "ok"}))
                    .set_delay(self.delay)
            }
        }

        let resend_server = MockServer::start().await;
        let arrivals = Arc::new(Mutex::new(Vec::new()));
        let response_delay = Duration::from_millis(200);
        let min_interval = Duration::from_millis(40);
        let max_in_flight = 3;

        Mock::given(method("POST"))
            .and(path("/emails"))
            .respond_with(RecordingResponder {
                arrivals: Arc::clone(&arrivals),
                delay: response_delay,
            })
            .expect(6)
            .mount(&resend_server)
            .await;

        let mailer = Resend::new(
            &format!("{}/emails", resend_server.uri()),
            "re_test",
            "Alertas <a@site.example>",
        )
        .unwrap();
        let now = Timestamp::now();
        let recipients = eligible_recipients(6, now);

        let started = Instant::now();
        let report = run_with_pacing(
            &recipients,
            &demo::candidates(now),
            &Delivery {
                mailer: Some(&mailer),
                store: None,
            },
            &SETTINGS,
            now,
            max_in_flight,
            min_interval,
        )
        .await;
        let elapsed = started.elapsed();

        assert_eq!((report.sent, report.failed), (6, 0));

        let mut times = arrivals.lock().unwrap().clone();
        times.sort();
        assert_eq!(times.len(), 6);

        // Concurrency: requests 1..=3 must all arrive before request 1's 200ms response completes.
        assert!(
            times[2].duration_since(times[0]) < response_delay,
            "expected at least 3 requests in flight concurrently, got gap {:?}",
            times[2].duration_since(times[0])
        );

        // Concurrency bound: request 4 must wait until request 1 finishes (~200ms).
        assert!(
            times[3].duration_since(times[0]) >= response_delay - Duration::from_millis(20),
            "4th request arrived before concurrency bound freed: {:?}",
            times[3].duration_since(times[0])
        );

        // Rate-limit pace: consecutive requests never arrive faster than min_interval (with small
        // scheduler jitter tolerance).
        for pair in times.windows(2) {
            let gap = pair[1].duration_since(pair[0]);
            assert!(
                gap >= min_interval - Duration::from_millis(12),
                "requests arrived faster than pace: gap={gap:?}, min_interval={min_interval:?}"
            );
        }

        // Wall-clock time must be significantly faster than serial execution (6 * 200ms = 1200ms).
        assert!(
            elapsed < response_delay * 4,
            "expected bounded concurrent run faster than serial, elapsed={elapsed:?}"
        );
    }
}
