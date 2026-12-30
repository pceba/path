//! Browser-facing posting-ranking surface of the engine, compiled to WebAssembly with `wasm-pack`.
//!
//! Deliberately thin and isolated from PDF/DOCX parsing: routes that only rank postings (`/ofertas`
//! and `/encaje` without CV upload) download only this module.
//!
//! Privacy: nothing here touches the network or storage.

use cw_domain::{Posting, Profile};
use cw_lexicon::Lexicon;
use std::sync::OnceLock;
use wasm_bindgen::prelude::*;

/// The dictionaries are parsed once per worker lifetime, not once per call.
fn lexicon() -> &'static Lexicon {
    static LEXICON: OnceLock<Lexicon> = OnceLock::new();
    LEXICON.get_or_init(Lexicon::bundled)
}

/// Rank postings (JSON array of `Posting`) for a profile (JSON `Profile`). Returns a JSON array
/// of `Ranked`, best first, each pointing at its posting by `index`.
#[wasm_bindgen]
pub fn rank(profile_json: &str, postings_json: &str) -> Result<String, String> {
    run_rank(profile_json, postings_json)
}

fn run_rank(profile_json: &str, postings_json: &str) -> Result<String, String> {
    let profile: Profile =
        serde_json::from_str(profile_json).map_err(|e| format!("invalid profile: {e}"))?;
    let postings: Vec<Posting> =
        serde_json::from_str(postings_json).map_err(|e| format!("invalid postings: {e}"))?;
    let ranked = cw_match::rank(&profile, &postings, lexicon());
    serde_json::to_string(&ranked).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    const POSTING: &str = r#"[{"source":"greenhouse","external_id":"1","source_url":"https://e.com",
        "company":"Acme","title":"Data Analyst - SQL","location":"Madrid","city":"Madrid",
        "remote":false,"level":"analyst","industry":"data-science","posted_at":null,
        "id":"ignored-extra-field"}]"#;

    #[test]
    fn ranks_postings_from_json_and_explains_match() {
        let profile = r#"{"skills":["SQL"],"locations":["Madrid"]}"#;
        let ranked = run_rank(profile, POSTING).unwrap();
        assert!(ranked.starts_with(r#"[{"index":0,"score":"#), "{ranked}");
        assert!(ranked.contains("coincide: SQL"), "{ranked}");
    }

    #[test]
    fn ties_break_by_rfc3339_posted_at_with_timezone_offsets() {
        let postings = r#"[
            {"source":"greenhouse","external_id":"0","source_url":"https://e.com","company":"Acme","title":"Analyst","location":"Madrid","city":"Madrid","remote":false,"level":"analyst","industry":"consulting","posted_at":null},
            {"source":"greenhouse","external_id":"1","source_url":"https://e.com","company":"Acme","title":"Analyst","location":"Madrid","city":"Madrid","remote":false,"level":"analyst","industry":"consulting","posted_at":"2026-04-01T10:00:00Z"},
            {"source":"greenhouse","external_id":"2","source_url":"https://e.com","company":"Acme","title":"Analyst","location":"Madrid","city":"Madrid","remote":false,"level":"analyst","industry":"consulting","posted_at":"2026-04-05T12:00:00Z"},
            {"source":"greenhouse","external_id":"3","source_url":"https://e.com","company":"Acme","title":"Analyst","location":"Madrid","city":"Madrid","remote":false,"level":"analyst","industry":"consulting","posted_at":"2026-04-10T08:00:00+02:00"},
            {"source":"greenhouse","external_id":"4","source_url":"https://e.com","company":"Acme","title":"Analyst","location":"Madrid","city":"Madrid","remote":false,"level":"analyst","industry":"consulting","posted_at":"2026-04-05T14:00:00+02:00"}
        ]"#;
        let ranked: Vec<serde_json::Value> =
            serde_json::from_str(&run_rank("{}", postings).unwrap()).unwrap();
        let indices: Vec<u64> = ranked
            .iter()
            .map(|r| r["index"].as_u64().unwrap())
            .collect();
        assert_eq!(indices, [3, 2, 4, 1, 0]);
    }

    #[test]
    fn errors_are_readable_strings() {
        assert!(run_rank("{", "[]").unwrap_err().contains("invalid profile"));
        assert!(
            run_rank("{}", "{")
                .unwrap_err()
                .contains("invalid postings")
        );
    }
}
