//! One digest per person: new postings only, best first, at most ten, never empty.

use cw_domain::Posting;
use cw_lexicon::Lexicon;
use cw_match::PreparedPosting;
use jiff::{SignedDuration, Timestamp};

use crate::companies::FollowedMatcher;
use crate::model::{Candidate, Recipient};

/// Postings per email.
pub const MAX_ITEMS: usize = 10;
/// A first digest (no `last_sent_at`) looks back this far, not at the whole table.
pub const FIRST_WINDOW_DAYS: i64 = 7;
/// Below this `cw-match` score a posting is noise for that person. An empty profile scores 51
/// (every signal neutral) so it still receives everything; a person who picked industries does
/// not receive postings from the others unless role, skills and place all line up.
pub const MIN_SCORE: u8 = 50;

#[derive(Debug)]
pub struct Item<'a> {
    pub posting: &'a Posting,
    pub score: u8,
    pub reasons: Vec<String>,
}

#[derive(Debug)]
pub struct Digest<'a> {
    pub recipient: &'a Recipient,
    pub items: Vec<Item<'a>>,
}

/// Only postings first seen after this moment are new for the person.
pub fn since(recipient: &Recipient, now: Timestamp) -> Timestamp {
    recipient
        .last_sent_at
        .unwrap_or_else(|| now - SignedDuration::from_hours(FIRST_WINDOW_DAYS * 24))
}

/// Build the digests that have something to say. Recipients with nothing new are skipped, so
/// the caller never sends an empty email. Output order follows the input order.
pub fn build<'a>(
    recipients: &'a [Recipient],
    candidates: &'a [Candidate],
    lexicon: &Lexicon,
    now: Timestamp,
) -> Vec<Digest<'a>> {
    if recipients.is_empty() || candidates.is_empty() {
        return Vec::new();
    }
    let prepared: Vec<PreparedPosting<'a>> = candidates
        .iter()
        .map(|c| PreparedPosting::new(&c.posting))
        .collect();
    let mut fresh: Vec<&PreparedPosting<'a>> = Vec::with_capacity(candidates.len());

    recipients
        .iter()
        .filter_map(|recipient| {
            let cutoff = since(recipient, now);
            fresh.clear();
            for (candidate, prepared_posting) in candidates.iter().zip(&prepared) {
                if candidate.first_seen_at.unwrap_or(now) > cutoff {
                    fresh.push(prepared_posting);
                }
            }
            if fresh.is_empty() {
                return None;
            }
            let items: Vec<Item<'a>> =
                if let Some(followed) = FollowedMatcher::new(&recipient.followed_companies) {
                    let mut scored: Vec<Item<'a>> = cw_match::rank_top_k_prepared(
                        recipient.profile_ref(),
                        &fresh,
                        lexicon,
                        0,
                        fresh.len(),
                    )
                    .into_iter()
                    .filter_map(|r| {
                        let posting = fresh[r.index].posting();
                        let is_followed = followed.matches(&posting.company);
                        if r.score < MIN_SCORE && !is_followed {
                            return None;
                        }
                        let mut reasons = r.reasons;
                        let score = if is_followed {
                            reasons.insert(0, "Empresa que sigues".to_owned());
                            r.score.max(MIN_SCORE)
                        } else {
                            r.score
                        };
                        Some(Item {
                            posting,
                            score,
                            reasons,
                        })
                    })
                    .collect();
                    scored.sort_by_key(|a| std::cmp::Reverse(a.score));
                    scored.truncate(MAX_ITEMS);
                    scored
                } else {
                    cw_match::rank_top_k_prepared(
                        recipient.profile_ref(),
                        &fresh,
                        lexicon,
                        MIN_SCORE,
                        MAX_ITEMS,
                    )
                    .into_iter()
                    .map(|r| Item {
                        posting: fresh[r.index].posting(),
                        score: r.score,
                        reasons: r.reasons,
                    })
                    .collect()
                };
            (!items.is_empty()).then_some(Digest { recipient, items })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use cw_domain::{Industry, Level, Source};
    use serde_json::json;

    fn now() -> Timestamp {
        "2026-11-27T08:00:00Z".parse().unwrap()
    }

    fn recipient(industries: &[&str], last_sent_days_ago: Option<i64>) -> Recipient {
        serde_json::from_value(json!({
            "subscription_id": "s1",
            "email": "persona@example.com",
            "industries": industries,
            "roles": [], "skills": [], "locations": [],
            "last_sent_at": last_sent_days_ago
                .map(|d| (now() - SignedDuration::from_hours(d * 24)).to_string()),
            "unsubscribe_token": "tok"
        }))
        .unwrap()
    }

    fn candidate(id: &str, title: &str, industry: Industry, hours_ago: i64) -> Candidate {
        Candidate {
            posting: Posting {
                source: Source::Greenhouse,
                external_id: id.into(),
                source_url: format!("https://example.com/{id}"),
                company: "Empresa Ficticia".into(),
                title: title.into(),
                location: None,
                city: None,
                remote: false,
                level: Level::Junior,
                industry,
                posted_at: None,
            },
            first_seen_at: Some(now() - SignedDuration::from_hours(hours_ago)),
        }
    }

    fn lexicon() -> Lexicon {
        Lexicon::bundled()
    }

    #[test]
    fn only_postings_newer_than_last_sent_count() {
        let recipients = [recipient(&["consulting"], Some(1))];
        let candidates = [
            candidate("new", "Analista", Industry::Consulting, 5),
            candidate("old", "Analista", Industry::Consulting, 30),
        ];
        let digests = build(&recipients, &candidates, &lexicon(), now());
        assert_eq!(digests.len(), 1);
        assert_eq!(digests[0].items.len(), 1);
        assert_eq!(digests[0].items[0].posting.external_id, "new");
    }

    #[test]
    fn a_first_digest_looks_back_seven_days() {
        let recipients = [recipient(&["consulting"], None)];
        let candidates = [
            candidate("six-days", "Analista", Industry::Consulting, 6 * 24),
            candidate("eight-days", "Analista", Industry::Consulting, 8 * 24),
        ];
        let digests = build(&recipients, &candidates, &lexicon(), now());
        assert_eq!(digests[0].items.len(), 1);
        assert_eq!(digests[0].items[0].posting.external_id, "six-days");
    }

    #[test]
    fn nothing_new_means_no_digest() {
        let recipients = [recipient(&["consulting"], Some(1))];
        let candidates = [candidate("old", "Analista", Industry::Consulting, 48)];
        assert!(build(&recipients, &candidates, &lexicon(), now()).is_empty());
        assert!(build(&recipients, &[], &lexicon(), now()).is_empty());
    }

    #[test]
    fn other_industries_are_left_out() {
        let recipients = [recipient(&["consulting"], Some(1))];
        let candidates = [candidate("law", "Abogado junior", Industry::BigLaw, 2)];
        assert!(build(&recipients, &candidates, &lexicon(), now()).is_empty());
    }

    #[test]
    fn an_empty_profile_still_gets_everything_new() {
        let recipients = [recipient(&[], Some(1))];
        let candidates = [candidate("law", "Abogado junior", Industry::BigLaw, 2)];
        assert_eq!(build(&recipients, &candidates, &lexicon(), now()).len(), 1);
    }

    #[test]
    fn at_most_ten_and_best_first() {
        let recipients = [recipient(&["consulting", "ai"], Some(1))];
        let mut candidates: Vec<Candidate> = (0..12)
            .map(|i| candidate(&format!("c{i}"), "Analista", Industry::Consulting, 2))
            .collect();
        // The second-choice industry scores lower, so it must come after every consulting one.
        candidates.insert(0, candidate("ai", "Analista", Industry::Ai, 2));
        let digests = build(&recipients, &candidates, &lexicon(), now());
        let items = &digests[0].items;
        assert_eq!(items.len(), MAX_ITEMS);
        assert!(items.windows(2).all(|w| w[0].score >= w[1].score));
        assert!(items.iter().all(|i| i.posting.external_id != "ai"));
    }

    #[test]
    fn each_person_gets_their_own_digest() {
        let recipients = [
            recipient(&["consulting"], Some(1)),
            recipient(&["big-law"], Some(1)),
        ];
        let candidates = [candidate("c", "Analista", Industry::Consulting, 2)];
        let digests = build(&recipients, &candidates, &lexicon(), now());
        assert_eq!(digests.len(), 1);
        assert_eq!(digests[0].recipient.industries, vec![Industry::Consulting]);
    }

    #[test]
    fn followed_company_qualifies_outside_selected_industries_and_matches_aliases() {
        let mut r = recipient(&["consulting"], Some(1));
        r.followed_companies = vec![
            "garrigues".into(),
            "Garrigues".into(),
            "bcg".into(),
            "pwc".into(),
        ];

        let mut law_posting = candidate("law-1", "Abogado junior", Industry::BigLaw, 2);
        law_posting.posting.company = "Garrigues".into();

        let mut alias_posting = candidate("pwc-1", "Tax Associate", Industry::BigLaw, 3);
        alias_posting.posting.company = "PricewaterhouseCoopers".into();

        let mut old_followed = candidate("law-old", "Abogado junior", Industry::BigLaw, 48);
        old_followed.posting.company = "Garrigues".into();

        let mut unrelated = candidate("other", "Abogado junior", Industry::BigLaw, 2);
        unrelated.posting.company = "Despacho Desconocido".into();

        let recipients = [r];
        let candidates = [law_posting, alias_posting, old_followed, unrelated];
        let digests = build(&recipients, &candidates, &lexicon(), now());
        assert_eq!(digests.len(), 1);
        let ids: Vec<&str> = digests[0]
            .items
            .iter()
            .map(|i| i.posting.external_id.as_str())
            .collect();
        assert_eq!(ids.len(), 2);
        assert!(ids.contains(&"law-1"));
        assert!(ids.contains(&"pwc-1"));
        assert!(
            digests[0]
                .items
                .iter()
                .all(|i| i.reasons.first().map(String::as_str) == Some("Empresa que sigues"))
        );
    }

    /// Reference implementation mirroring the previous clone + `cw_match::rank` path.
    fn legacy_build<'a>(
        recipients: &'a [Recipient],
        candidates: &'a [Candidate],
        lexicon: &Lexicon,
        now: Timestamp,
    ) -> Vec<Digest<'a>> {
        recipients
            .iter()
            .filter_map(|recipient| {
                let cutoff = since(recipient, now);
                let fresh: Vec<&Candidate> = candidates
                    .iter()
                    .filter(|c| c.first_seen_at.unwrap_or(now) > cutoff)
                    .collect();
                let postings: Vec<Posting> = fresh.iter().map(|c| c.posting.clone()).collect();
                let items: Vec<Item<'a>> = cw_match::rank(&recipient.profile(), &postings, lexicon)
                    .into_iter()
                    .filter(|r| r.score >= MIN_SCORE)
                    .take(MAX_ITEMS)
                    .map(|r| Item {
                        posting: &fresh[r.index].posting,
                        score: r.score,
                        reasons: r.reasons,
                    })
                    .collect();
                (!items.is_empty()).then_some(Digest { recipient, items })
            })
            .collect()
    }

    type ItemSnapshot = (String, u8, Vec<String>);
    type DigestSnapshot = (String, Vec<ItemSnapshot>);

    fn digest_snapshot(digests: &[Digest<'_>]) -> Vec<DigestSnapshot> {
        digests
            .iter()
            .map(|d| {
                (
                    d.recipient.subscription_id.clone(),
                    d.items
                        .iter()
                        .map(|i| (i.posting.external_id.clone(), i.score, i.reasons.clone()))
                        .collect(),
                )
            })
            .collect()
    }

    fn make_synthetic_batch(
        num_recipients: usize,
        num_candidates: usize,
        now: Timestamp,
    ) -> (Vec<Recipient>, Vec<Candidate>) {
        let industries = [
            "consulting",
            "ai",
            "data-science",
            "private-equity",
            "investment-banking",
            "big-law",
            "entrepreneurship",
        ];
        let roles = [
            "Analista de Inversión",
            "Data Scientist",
            "Junior Consultant",
            "Abogado Junior",
            "Venture Builder",
            "Analista Financiero Inversiones",
        ];
        let skills = [
            "SQL",
            "Python",
            "Estadística",
            "DCF",
            "SAP",
            "R",
            "Cobol",
            "Power BI",
        ];
        let cities = [
            "Madrid",
            "Barcelona",
            "A Coruña",
            "Málaga",
            "San Sebastián",
            "Valencia",
        ];
        let remotes = ["any", "remote", "onsite"];

        let recipients: Vec<Recipient> = (0..num_recipients)
            .map(|i| {
                let is_empty = i % 17 == 0;
                let ind = if is_empty {
                    vec![]
                } else {
                    vec![
                        industries[i % industries.len()],
                        industries[(i + 2) % industries.len()],
                    ]
                };
                let r = if is_empty {
                    vec![]
                } else {
                    vec![roles[i % roles.len()]]
                };
                let sk = if is_empty {
                    vec![]
                } else {
                    vec![skills[i % skills.len()], skills[(i + 3) % skills.len()]]
                };
                let loc = if is_empty {
                    vec![]
                } else {
                    vec![cities[i % cities.len()]]
                };
                let last_sent = if i % 5 == 0 {
                    None
                } else {
                    Some((now - SignedDuration::from_hours(((i % 6) as i64 + 1) * 24)).to_string())
                };
                serde_json::from_value(json!({
                    "subscription_id": format!("sub-{i}"),
                    "email": format!("user{i}@example.com"),
                    "industries": ind,
                    "roles": r,
                    "skills": sk,
                    "locations": loc,
                    "remote": remotes[i % remotes.len()],
                    "last_sent_at": last_sent,
                    "unsubscribe_token": format!("tok-{i}"),
                }))
                .unwrap()
            })
            .collect();

        let titles = [
            "Junior Data Analyst - SQL, Python",
            "ANALISTA DE INVERSION (DCF, Excel)",
            "Senior R & Cobol Developer - Estadística",
            "Junior Consultant - SAP, SQL, SAS",
            "Abogado Junior Mercantil",
            "Junior Venture Builder",
            "Analista Financiero (Python, Power BI)",
            "Graduate Programme Strategy",
        ];
        let domain_industries = [
            Industry::Consulting,
            Industry::Ai,
            Industry::DataScience,
            Industry::PrivateEquity,
            Industry::InvestmentBanking,
            Industry::BigLaw,
            Industry::Entrepreneurship,
        ];

        let candidates: Vec<Candidate> = (0..num_candidates)
            .map(|i| {
                let city = if i % 9 == 0 {
                    None
                } else {
                    Some(cities[i % cities.len()].to_owned())
                };
                let location = if i % 11 == 0 {
                    None
                } else {
                    Some(format!("{}, España", cities[i % cities.len()]))
                };
                let posted_at = if i % 4 == 0 {
                    None
                } else {
                    Some(now - SignedDuration::from_hours(((i % 120) as i64) + 1))
                };
                Candidate {
                    posting: Posting {
                        source: Source::Greenhouse,
                        external_id: format!("p-{i}"),
                        source_url: format!("https://example.com/p-{i}"),
                        company: format!("Empresa {}", i % 50),
                        title: titles[i % titles.len()].to_owned(),
                        location,
                        city,
                        remote: i % 3 == 0,
                        level: Level::Junior,
                        industry: domain_industries[i % domain_industries.len()],
                        posted_at,
                    },
                    first_seen_at: Some(now - SignedDuration::from_hours(((i % 180) as i64) + 1)),
                }
            })
            .collect();

        (recipients, candidates)
    }

    #[test]
    fn build_matches_legacy_rank_across_ties_accents_and_profiles() {
        let now = now();
        let lexicon = lexicon();
        let (recipients, candidates) = make_synthetic_batch(25, 120, now);

        let actual = build(&recipients, &candidates, &lexicon, now);
        let expected = legacy_build(&recipients, &candidates, &lexicon, now);

        assert!(!actual.is_empty());
        assert_eq!(digest_snapshot(&actual), digest_snapshot(&expected));
    }

    #[test]
    #[ignore = "benchmark: run with `cargo test --release -p cw-alerts bench_digest_build -- --ignored --nocapture`"]
    fn bench_digest_build_200_recipients_2000_postings() {
        use std::time::Instant;

        let now = now();
        let lexicon = lexicon();
        let (recipients, candidates) = make_synthetic_batch(200, 2000, now);

        let t0 = Instant::now();
        let legacy = legacy_build(&recipients, &candidates, &lexicon, now);
        let legacy_elapsed = t0.elapsed();

        let t1 = Instant::now();
        let optimized = build(&recipients, &candidates, &lexicon, now);
        let optimized_elapsed = t1.elapsed();

        assert_eq!(digest_snapshot(&optimized), digest_snapshot(&legacy));

        let speedup = legacy_elapsed.as_secs_f64() / optimized_elapsed.as_secs_f64();
        println!(
            "digest::build (200 recipients x 2000 postings): legacy={legacy_elapsed:?}, optimized={optimized_elapsed:?}, speedup={speedup:.2}x, digests={}",
            optimized.len()
        );
        assert!(
            optimized_elapsed < legacy_elapsed,
            "expected optimized ({optimized_elapsed:?}) to be faster than legacy ({legacy_elapsed:?})"
        );
    }
}
