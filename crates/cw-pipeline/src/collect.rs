//! Collect from every source, classify, and keep count of what happened to each one.

use std::collections::{BTreeMap, HashSet};
use std::future::Future;

use cw_classify::Rules;
use cw_domain::{Posting, RawPosting, Source};
use cw_sources::{
    AdzunaCredentials, FetchError, HttpClient, fetch_adzuna, fetch_board, fetch_jobicy,
    fetch_remotive,
};
use futures::StreamExt;
use serde::Serialize;

use crate::config::Company;

/// Search terms sent to Adzuna (Spanish on-site jobs).
const ADZUNA_QUERIES: [&str; 7] = [
    "junior",
    "becario",
    "prácticas",
    "trainee",
    "graduate",
    "analista junior",
    "programa de graduados",
];

/// How many company boards are downloaded at the same time.
const BOARD_CONCURRENCY: usize = 6;

/// What happened to one source in this run.
#[derive(Debug, Default, Clone, PartialEq, Eq, Serialize)]
pub struct SourceStats {
    pub fetched: usize,
    pub kept: usize,
    pub errors: Vec<String>,
    /// Why the source was not even tried (e.g. missing API key).
    pub skipped: Option<String>,
}

pub type Stats = BTreeMap<Source, SourceStats>;

pub struct Collected {
    pub raw: Vec<RawPosting>,
    pub stats: Stats,
}

/// Fetch every source concurrently. One failing source or board never stops the rest: its error is
/// recorded in the stats and the run continues.
pub async fn collect_raw(
    client: &HttpClient,
    companies: &[Company],
    only: Option<&HashSet<Source>>,
    adzuna: Option<&AdzunaCredentials>,
) -> Collected {
    collect_raw_with(
        companies,
        only,
        adzuna,
        |company| fetch_board(client, company.ats, &company.name, &company.slug),
        || fetch_remotive(client),
        || fetch_jobicy(client),
        |credentials| fetch_adzuna(client, credentials, &ADZUNA_QUERIES),
    )
    .await
}

async fn collect_raw_with<'a, FB, BFut, FR, RFut, FJ, JFut, FA, AFut>(
    companies: &'a [Company],
    only: Option<&HashSet<Source>>,
    adzuna: Option<&'a AdzunaCredentials>,
    fetch_board_fn: FB,
    fetch_remotive_fn: FR,
    fetch_jobicy_fn: FJ,
    fetch_adzuna_fn: FA,
) -> Collected
where
    FB: Fn(&'a Company) -> BFut,
    BFut: Future<Output = Result<Vec<RawPosting>, FetchError>>,
    FR: FnOnce() -> RFut,
    RFut: Future<Output = Result<Vec<RawPosting>, FetchError>>,
    FJ: FnOnce() -> JFut,
    JFut: Future<Output = Result<Vec<RawPosting>, FetchError>>,
    FA: FnOnce(&'a AdzunaCredentials) -> AFut,
    AFut: Future<Output = Result<Vec<RawPosting>, FetchError>>,
{
    let wanted = |source: Source| only.is_none_or(|set| set.contains(&source));

    let boards_fut = async {
        // `buffer_unordered` prevents slow multi-page boards from head-of-line blocking faster
        // single-request boards; sorting by the original YAML index preserves deterministic order.
        let boards: Vec<_> = companies
            .iter()
            .filter(|c| wanted(c.ats))
            .enumerate()
            .collect();
        let mut results: Vec<_> = futures::stream::iter(boards)
            .map(|(index, company)| {
                let fut = fetch_board_fn(company);
                async move { (index, company, fut.await) }
            })
            .buffer_unordered(BOARD_CONCURRENCY)
            .collect()
            .await;
        results.sort_by_key(|(index, _, _)| *index);
        results
    };

    let remotive_fut = async {
        if wanted(Source::Remotive) {
            Some(fetch_remotive_fn().await)
        } else {
            None
        }
    };

    let jobicy_fut = async {
        if wanted(Source::Jobicy) {
            Some(fetch_jobicy_fn().await)
        } else {
            None
        }
    };

    let adzuna_fut = async {
        if wanted(Source::Adzuna) {
            match adzuna {
                Some(credentials) => Some(Ok(fetch_adzuna_fn(credentials).await)),
                None => Some(Err("ADZUNA_APP_ID / ADZUNA_APP_KEY not set")),
            }
        } else {
            None
        }
    };

    let (board_results, remotive_result, jobicy_result, adzuna_result) =
        tokio::join!(boards_fut, remotive_fut, jobicy_fut, adzuna_fut);

    let mut raw = Vec::new();
    let mut stats = Stats::new();

    for (_, company, result) in board_results {
        let entry = stats.entry(company.ats).or_default();
        match result {
            Ok(items) => {
                entry.fetched += items.len();
                raw.extend(items);
            }
            Err(error) => entry.errors.push(format!("{}: {error}", company.name)),
        }
    }

    if let Some(result) = remotive_result {
        record(&mut stats, &mut raw, Source::Remotive, result);
    }
    if let Some(result) = jobicy_result {
        record(&mut stats, &mut raw, Source::Jobicy, result);
    }
    if let Some(outcome) = adzuna_result {
        match outcome {
            Ok(result) => record(&mut stats, &mut raw, Source::Adzuna, result),
            Err(reason) => {
                stats.entry(Source::Adzuna).or_default().skipped = Some(reason.to_owned());
            }
        }
    }

    Collected { raw, stats }
}

fn record(
    stats: &mut Stats,
    raw: &mut Vec<RawPosting>,
    source: Source,
    result: Result<Vec<RawPosting>, cw_sources::FetchError>,
) {
    let entry = stats.entry(source).or_default();
    match result {
        Ok(items) => {
            entry.fetched += items.len();
            raw.extend(items);
        }
        Err(error) => entry.errors.push(error.to_string()),
    }
}

/// Keep the junior-in-Spain postings and count them per source. A posting seen twice (same
/// source and external id) is kept once, the first time.
pub fn classify_all(raw: &[RawPosting], rules: &Rules, stats: &mut Stats) -> Vec<Posting> {
    let mut seen = HashSet::new();
    let mut kept = Vec::new();
    for item in raw {
        if let Some(posting) = rules.classify(item)
            && seen.insert((posting.source, posting.external_id.clone()))
        {
            stats.entry(posting.source).or_default().kept += 1;
            kept.push(posting);
        }
    }
    kept
}

#[cfg(test)]
mod tests {
    use super::*;

    fn raw(id: &str, title: &str) -> RawPosting {
        RawPosting {
            source: Source::Lever,
            external_id: id.into(),
            company: "Acme".into(),
            title: title.into(),
            url: "https://example.com".into(),
            location: Some("Madrid, Spain".into()),
            department: None,
            employment_type: None,
            workplace_type: None,
            posted_at: None,
        }
    }

    #[test]
    fn counts_kept_postings_and_drops_duplicates() {
        let items = [
            raw("1", "Junior Data Analyst"),
            raw("1", "Junior Data Analyst (copy)"),
            raw("2", "Senior Analyst"),
            raw("3", "Data Science Intern"),
        ];
        let mut stats = Stats::new();
        let kept = classify_all(&items, &Rules::bundled(), &mut stats);
        assert_eq!(kept.len(), 2);
        assert_eq!(kept[0].title, "Junior Data Analyst");
        assert_eq!(stats[&Source::Lever].kept, 2);
    }

    #[tokio::test]
    async fn collect_raw_overlaps_top_level_sources_and_preserves_order() {
        use std::sync::{Arc, Mutex};
        use std::time::{Duration, Instant};

        use cw_sources::{
            fetch_adzuna_from, fetch_jobicy_from, fetch_remotive_from, fetch_smartrecruiters,
        };
        use serde_json::json;
        use wiremock::matchers::{method, path};
        use wiremock::{Mock, MockServer, Request, Respond, ResponseTemplate};

        struct RecordingResponder {
            group: &'static str,
            arrivals: Arc<Mutex<Vec<(&'static str, Instant)>>>,
            delay: Duration,
            body: serde_json::Value,
        }

        impl Respond for RecordingResponder {
            fn respond(&self, _request: &Request) -> ResponseTemplate {
                self.arrivals
                    .lock()
                    .unwrap()
                    .push((self.group, Instant::now()));
                ResponseTemplate::new(200)
                    .set_delay(self.delay)
                    .set_body_json(self.body.clone())
            }
        }

        let server = MockServer::start().await;
        let arrivals = Arc::new(Mutex::new(Vec::new()));
        let delay = Duration::from_millis(150);

        // Make board-a slower than board-b and aggregators to verify YAML order is preserved.
        Mock::given(method("GET"))
            .and(path("/v1/companies/alpha/postings"))
            .respond_with(RecordingResponder {
                group: "board",
                arrivals: Arc::clone(&arrivals),
                delay: delay + Duration::from_millis(40),
                body: json!({
                    "totalFound": 1,
                    "content": [{"id": "b1", "name": "Junior Alpha"}]
                }),
            })
            .expect(1)
            .mount(&server)
            .await;

        Mock::given(method("GET"))
            .and(path("/v1/companies/beta/postings"))
            .respond_with(RecordingResponder {
                group: "board",
                arrivals: Arc::clone(&arrivals),
                delay,
                body: json!({
                    "totalFound": 1,
                    "content": [{"id": "b2", "name": "Junior Beta"}]
                }),
            })
            .expect(1)
            .mount(&server)
            .await;

        Mock::given(method("GET"))
            .and(path("/remotive"))
            .respond_with(RecordingResponder {
                group: "remotive",
                arrivals: Arc::clone(&arrivals),
                delay,
                body: json!({
                    "jobs": [{"id": "r1", "company_name": "RemCo", "title": "Junior Remote", "url": "https://example.com/r1"}]
                }),
            })
            .expect(1)
            .mount(&server)
            .await;

        Mock::given(method("GET"))
            .and(path("/jobicy"))
            .respond_with(RecordingResponder {
                group: "jobicy",
                arrivals: Arc::clone(&arrivals),
                delay,
                body: json!({
                    "jobs": [{"id": "j1", "companyName": "JobCo", "jobTitle": "Junior Jobicy", "url": "https://example.com/j1"}]
                }),
            })
            .expect(1)
            .mount(&server)
            .await;

        Mock::given(method("GET"))
            .and(path("/adzuna/1"))
            .respond_with(RecordingResponder {
                group: "adzuna",
                arrivals: Arc::clone(&arrivals),
                delay,
                body: json!({
                    "results": [{"id": "a1", "title": "Junior Adzuna", "redirect_url": "https://example.com/a1"}]
                }),
            })
            .expect(2)
            .mount(&server)
            .await;

        let companies = vec![
            Company {
                name: "Alpha".into(),
                ats: Source::SmartRecruiters,
                slug: "alpha".into(),
            },
            Company {
                name: "Beta".into(),
                ats: Source::SmartRecruiters,
                slug: "beta".into(),
            },
        ];
        let client = HttpClient::new()
            .unwrap()
            .with_backoff(Duration::from_millis(1));
        let credentials = AdzunaCredentials::new("id", "key");
        let base = server.uri();
        let remotive_url = format!("{base}/remotive");
        let jobicy_url = format!("{base}/jobicy");
        let adzuna_base = format!("{base}/adzuna");

        let started = Instant::now();
        let collected = collect_raw_with(
            &companies,
            None,
            Some(&credentials),
            |company| fetch_smartrecruiters(&client, &base, &company.name, &company.slug),
            || fetch_remotive_from(&client, &remotive_url),
            || fetch_jobicy_from(&client, &jobicy_url),
            |creds| fetch_adzuna_from(&client, &adzuna_base, creds, &["junior", "becario"]),
        )
        .await;
        let elapsed = started.elapsed();

        // Serial execution of 4 groups at 150ms+ each would take >= 640ms.
        assert!(
            elapsed < Duration::from_millis(500),
            "expected top-level sources to run concurrently, took {elapsed:?}"
        );

        // Verify all 4 top-level source groups started before any 150ms response returned.
        let recorded = arrivals.lock().unwrap();
        let earliest = recorded.iter().map(|(_, t)| *t).min().unwrap();
        for group in ["board", "remotive", "jobicy", "adzuna"] {
            let first_for_group = recorded
                .iter()
                .filter(|(g, _)| *g == group)
                .map(|(_, t)| *t)
                .min()
                .unwrap_or_else(|| panic!("missing arrival for {group}"));
            assert!(
                first_for_group.duration_since(earliest) < Duration::from_millis(120),
                "expected {group} to overlap in flight, started after {:?}",
                first_for_group.duration_since(earliest)
            );
        }

        // Fixed output order: boards in YAML order, then Remotive, then Jobicy, then Adzuna.
        let order: Vec<(Source, &str)> = collected
            .raw
            .iter()
            .map(|p| (p.source, p.external_id.as_str()))
            .collect();
        assert_eq!(
            order,
            vec![
                (Source::SmartRecruiters, "b1"),
                (Source::SmartRecruiters, "b2"),
                (Source::Remotive, "r1"),
                (Source::Jobicy, "j1"),
                (Source::Adzuna, "a1"),
            ]
        );
        assert_eq!(collected.stats[&Source::SmartRecruiters].fetched, 2);
        assert_eq!(collected.stats[&Source::Remotive].fetched, 1);
        assert_eq!(collected.stats[&Source::Jobicy].fetched, 1);
        assert_eq!(collected.stats[&Source::Adzuna].fetched, 1);
        assert!(collected.stats.values().all(|s| s.errors.is_empty()));
        assert!(collected.stats.values().all(|s| s.skipped.is_none()));
    }

    #[tokio::test]
    async fn collect_raw_respects_only_filter_and_missing_adzuna_credentials() {
        use std::time::Duration;

        use cw_sources::{
            fetch_adzuna_from, fetch_jobicy_from, fetch_remotive_from, fetch_smartrecruiters,
        };
        use serde_json::json;
        use wiremock::matchers::{method, path};
        use wiremock::{Mock, MockServer, ResponseTemplate};

        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .and(path("/v1/companies/alpha/postings"))
            .respond_with(ResponseTemplate::new(200))
            .expect(0)
            .mount(&server)
            .await;
        Mock::given(method("GET"))
            .and(path("/remotive"))
            .respond_with(ResponseTemplate::new(200).set_body_json(json!({
                "jobs": [{"id": "r1", "company_name": "RemCo", "title": "Junior Remote", "url": "https://example.com/r1"}]
            })))
            .expect(1)
            .mount(&server)
            .await;
        Mock::given(method("GET"))
            .and(path("/jobicy"))
            .respond_with(ResponseTemplate::new(200))
            .expect(0)
            .mount(&server)
            .await;
        Mock::given(method("GET"))
            .and(path("/adzuna/1"))
            .respond_with(ResponseTemplate::new(200))
            .expect(0)
            .mount(&server)
            .await;

        let companies = vec![Company {
            name: "Alpha".into(),
            ats: Source::SmartRecruiters,
            slug: "alpha".into(),
        }];
        let only = HashSet::from([Source::Remotive, Source::Adzuna]);
        let client = HttpClient::new()
            .unwrap()
            .with_backoff(Duration::from_millis(1));
        let base = server.uri();
        let remotive_url = format!("{base}/remotive");
        let jobicy_url = format!("{base}/jobicy");
        let adzuna_base = format!("{base}/adzuna");

        let collected = collect_raw_with(
            &companies,
            Some(&only),
            None,
            |company| fetch_smartrecruiters(&client, &base, &company.name, &company.slug),
            || fetch_remotive_from(&client, &remotive_url),
            || fetch_jobicy_from(&client, &jobicy_url),
            |creds| fetch_adzuna_from(&client, &adzuna_base, creds, &["junior"]),
        )
        .await;

        assert_eq!(collected.raw.len(), 1);
        assert_eq!(collected.raw[0].source, Source::Remotive);
        assert_eq!(collected.stats.len(), 2);
        assert_eq!(collected.stats[&Source::Remotive].fetched, 1);
        assert_eq!(
            collected.stats[&Source::Adzuna].skipped.as_deref(),
            Some("ADZUNA_APP_ID / ADZUNA_APP_KEY not set")
        );
        assert_eq!(collected.stats[&Source::Adzuna].fetched, 0);
    }

    #[tokio::test]
    async fn collect_raw_unblocks_fast_boards_behind_slow_leader_and_preserves_order() {
        use std::sync::{Arc, Mutex};
        use std::time::{Duration, Instant};

        use cw_sources::{
            fetch_adzuna_from, fetch_jobicy_from, fetch_remotive_from, fetch_smartrecruiters,
        };
        use serde_json::json;
        use wiremock::matchers::{method, path};
        use wiremock::{Mock, MockServer, Request, Respond, ResponseTemplate};

        struct BoardResponder {
            slug: String,
            arrivals: Arc<Mutex<Vec<(String, Instant)>>>,
            delay: Duration,
            body: serde_json::Value,
        }

        impl Respond for BoardResponder {
            fn respond(&self, _request: &Request) -> ResponseTemplate {
                self.arrivals
                    .lock()
                    .unwrap()
                    .push((self.slug.clone(), Instant::now()));
                ResponseTemplate::new(200)
                    .set_delay(self.delay)
                    .set_body_json(self.body.clone())
            }
        }

        let server = MockServer::start().await;
        let arrivals = Arc::new(Mutex::new(Vec::new()));
        let slow_delay = Duration::from_millis(350);
        let fast_delay = Duration::from_millis(20);
        let total_boards = BOARD_CONCURRENCY + 3;

        let mut companies = Vec::with_capacity(total_boards);
        for idx in 0..total_boards {
            let slug = format!("co-{idx}");
            let delay = if idx == 0 { slow_delay } else { fast_delay };
            Mock::given(method("GET"))
                .and(path(format!("/v1/companies/{slug}/postings")))
                .respond_with(BoardResponder {
                    slug: slug.clone(),
                    arrivals: Arc::clone(&arrivals),
                    delay,
                    body: json!({
                        "totalFound": 1,
                        "content": [{"id": format!("job-{idx}"), "name": format!("Junior {idx}")}]
                    }),
                })
                .expect(1)
                .mount(&server)
                .await;
            companies.push(Company {
                name: format!("Company {idx}"),
                ats: Source::SmartRecruiters,
                slug,
            });
        }

        let only = HashSet::from([Source::SmartRecruiters]);
        let client = HttpClient::new()
            .unwrap()
            .with_backoff(Duration::from_millis(1));
        let base = server.uri();
        let remotive_url = format!("{base}/remotive");
        let jobicy_url = format!("{base}/jobicy");
        let adzuna_base = format!("{base}/adzuna");

        let started = Instant::now();
        let collected = collect_raw_with(
            &companies,
            Some(&only),
            None,
            |company| fetch_smartrecruiters(&client, &base, &company.name, &company.slug),
            || fetch_remotive_from(&client, &remotive_url),
            || fetch_jobicy_from(&client, &jobicy_url),
            |creds| fetch_adzuna_from(&client, &adzuna_base, creds, &["junior"]),
        )
        .await;
        let elapsed = started.elapsed();

        // With `buffered(6)`, board 6+ could not start until the 350ms leader finished.
        // With `buffer_unordered(6)`, fast boards finish at ~20ms and immediately pull boards 6..9.
        let recorded = arrivals.lock().unwrap();
        assert_eq!(recorded.len(), total_boards);
        let tail_start = recorded
            .iter()
            .filter(|(slug, _)| slug != "co-0")
            .map(|(_, at)| *at)
            .max()
            .unwrap();
        assert!(
            tail_start.duration_since(started) < Duration::from_millis(250),
            "expected fast boards beyond BOARD_CONCURRENCY to start before slow leader finished, last started at {:?}",
            tail_start.duration_since(started)
        );
        assert!(
            elapsed < Duration::from_millis(600),
            "expected collection to complete near slow leader duration, took {elapsed:?}"
        );

        let ids: Vec<&str> = collected
            .raw
            .iter()
            .map(|p| p.external_id.as_str())
            .collect();
        let expected_ids: Vec<String> = (0..total_boards).map(|i| format!("job-{i}")).collect();
        assert_eq!(ids, expected_ids);
        assert_eq!(
            collected.stats[&Source::SmartRecruiters].fetched,
            total_boards
        );
        assert!(collected.stats[&Source::SmartRecruiters].errors.is_empty());
    }
}
