//! The browser-facing surface of the engine, compiled to WebAssembly with `wasm-pack`.
//!
//! Deliberately thin: every export takes and returns **JSON strings** (and the CV as raw bytes).
//! That keeps the boundary trivial to reason about (the TypeScript types in `src/lib/generated/`
//! describe the JSON) and avoids an extra serialisation dependency. The logic lives in `cw-cv`
//! and `cw-match`, which are tested natively; this crate only converts and forwards.
//!
//! Privacy: nothing here touches the network or storage. The CV bytes stay in WASM memory for the
//! duration of the call.

use cw_cv::CvKind;
use cw_domain::{Posting, Profile};
use cw_lexicon::Lexicon;
use cw_match::RankIndex;
use std::cell::RefCell;
use std::sync::OnceLock;
use wasm_bindgen::prelude::*;

/// The dictionaries are parsed once per page load, not once per call.
fn lexicon() -> &'static Lexicon {
    static LEXICON: OnceLock<Lexicon> = OnceLock::new();
    LEXICON.get_or_init(Lexicon::bundled)
}

thread_local! {
    /// Cached pre-normalised postings for repeated `rank_cached` calls in the same worker/tab.
    static CACHED_INDEX: RefCell<Option<RankIndex>> = const { RefCell::new(None) };
}

/// Draft a profile from a CV. `kind` is `"txt"`, `"docx"` or `"pdf"`. Returns the `Profile` as
/// JSON; throws a `string` error if the file cannot be read.
#[wasm_bindgen]
pub fn parse_cv(bytes: &[u8], kind: &str) -> Result<String, String> {
    run_parse_cv(bytes, kind)
}

/// Split a CV into plain-text sections. `kind` is as in `parse_cv`. Returns JSON
/// `{"education","experience","skills","languages","other"}` (each a string, empty when the CV
/// has no such section); throws a `string` error if the file cannot be read.
#[wasm_bindgen]
pub fn cv_sections(bytes: &[u8], kind: &str) -> Result<String, String> {
    run_cv_sections(bytes, kind)
}

/// Rank postings (JSON array of `Posting`) for a profile (JSON `Profile`). Returns a JSON array
/// of `Ranked`, best first, each pointing at its posting by `index`.
#[wasm_bindgen]
pub fn rank(profile_json: &str, postings_json: &str) -> Result<String, String> {
    run_rank(profile_json, postings_json)
}

/// Parse and pre-normalise postings (JSON array of `Posting`) into module-local WASM state for
/// subsequent [`rank_cached`] calls. Returns the number of indexed postings.
#[wasm_bindgen]
pub fn set_postings(postings_json: &str) -> Result<usize, String> {
    run_set_postings(postings_json)
}

/// Rank the postings previously loaded via [`set_postings`] for a profile (JSON `Profile`).
/// Returns a JSON array of `Ranked`, best first, or an error string if no postings are loaded.
#[wasm_bindgen]
pub fn rank_cached(profile_json: &str) -> Result<String, String> {
    run_rank_cached(profile_json)
}

// The real work sits in plain functions so unit tests can call them on the native target
// (`#[wasm_bindgen]` functions returning `Result<_, String>` also work natively, but keeping a
// seam makes the intent clear).

fn run_parse_cv(bytes: &[u8], kind: &str) -> Result<String, String> {
    let kind = CvKind::parse(kind).ok_or_else(|| format!("unknown CV file kind `{kind}`"))?;
    let profile = cw_cv::parse_cv(bytes, kind, lexicon()).map_err(|e| e.to_string())?;
    serde_json::to_string(&profile).map_err(|e| e.to_string())
}

fn run_cv_sections(bytes: &[u8], kind: &str) -> Result<String, String> {
    let kind = CvKind::parse(kind).ok_or_else(|| format!("unknown CV file kind `{kind}`"))?;
    let s = cw_cv::parse_cv_sections(bytes, kind).map_err(|e| e.to_string())?;
    // Built by hand: `cw-cv` has no serde, and five string fields are not worth a dependency.
    serde_json::to_string(&serde_json::json!({
        "education": s.education,
        "experience": s.experience,
        "skills": s.skills,
        "languages": s.languages,
        "other": s.other,
    }))
    .map_err(|e| e.to_string())
}

fn run_rank(profile_json: &str, postings_json: &str) -> Result<String, String> {
    let profile: Profile =
        serde_json::from_str(profile_json).map_err(|e| format!("invalid profile: {e}"))?;
    let postings: Vec<Posting> =
        serde_json::from_str(postings_json).map_err(|e| format!("invalid postings: {e}"))?;
    let ranked = cw_match::rank(&profile, &postings, lexicon());
    serde_json::to_string(&ranked).map_err(|e| e.to_string())
}

fn run_set_postings(postings_json: &str) -> Result<usize, String> {
    let postings: Vec<Posting> =
        serde_json::from_str(postings_json).map_err(|e| format!("invalid postings: {e}"))?;
    let count = postings.len();
    let index = RankIndex::new(&postings);
    CACHED_INDEX.with(|cell| {
        *cell.borrow_mut() = Some(index);
    });
    Ok(count)
}

fn run_rank_cached(profile_json: &str) -> Result<String, String> {
    let profile: Profile =
        serde_json::from_str(profile_json).map_err(|e| format!("invalid profile: {e}"))?;
    let ranked = CACHED_INDEX.with(|cell| {
        let borrow = cell.borrow();
        let index = borrow
            .as_ref()
            .ok_or_else(|| "no postings loaded; call set_postings first".to_owned())?;
        Ok::<_, String>(index.rank(&profile, lexicon()))
    })?;
    serde_json::to_string(&ranked).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    const CV: &str = "Grado en Economia. SQL y Python. Ingles C1. Madrid.";
    const POSTING: &str = r#"[{"source":"greenhouse","external_id":"1","source_url":"https://e.com",
        "company":"Acme","title":"Data Analyst - SQL","location":"Madrid","city":"Madrid",
        "remote":false,"level":"analyst","industry":"data-science","posted_at":null,
        "id":"ignored-extra-field"}]"#;
    const TWO_POSTINGS: &str = r#"[
        {"source":"greenhouse","external_id":"1","source_url":"https://e.com/1",
         "company":"Acme","title":"Paralegal","location":"Barcelona","city":"Barcelona",
         "remote":false,"level":"analyst","industry":"big-law","posted_at":null},
        {"source":"greenhouse","external_id":"2","source_url":"https://e.com/2",
         "company":"Beta","title":"Data Analyst - SQL, Python","location":"Madrid","city":"Madrid",
         "remote":false,"level":"analyst","industry":"data-science","posted_at":null}
    ]"#;

    fn clear_cache() {
        CACHED_INDEX.with(|cell| {
            *cell.borrow_mut() = None;
        });
    }

    #[test]
    fn parse_then_rank_round_trip_through_json() {
        let profile = run_parse_cv(CV.as_bytes(), "txt").unwrap();
        assert!(profile.contains("\"SQL\"") && profile.contains("\"Madrid\""));
        let ranked = run_rank(&profile, POSTING).unwrap();
        assert!(ranked.starts_with(r#"[{"index":0,"score":"#), "{ranked}");
        assert!(ranked.contains("coincide: SQL"), "{ranked}");
    }

    #[test]
    fn sections_come_out_as_json_with_all_five_keys() {
        let json =
            run_cv_sections(b"FORMACION\nGrado en Economia\nIDIOMAS\nIngles C1", "txt").unwrap();
        let v: serde_json::Value = serde_json::from_str(&json).unwrap();
        assert_eq!(v["education"], "Grado en Economia");
        assert_eq!(v["languages"], "Ingles C1");
        for key in ["experience", "skills", "other"] {
            assert_eq!(v[key], "", "{key}");
        }
    }

    #[test]
    fn errors_are_readable_strings() {
        assert!(run_cv_sections(b"x", "rtf").unwrap_err().contains("rtf"));
        assert!(run_parse_cv(b"x", "rtf").unwrap_err().contains("rtf"));
        assert!(run_rank("{", "[]").unwrap_err().contains("invalid profile"));
        assert!(
            run_rank("{}", "{")
                .unwrap_err()
                .contains("invalid postings")
        );
        assert!(
            run_set_postings("{")
                .unwrap_err()
                .contains("invalid postings")
        );
        assert!(
            run_rank_cached("{")
                .unwrap_err()
                .contains("invalid profile")
        );
    }

    #[test]
    fn rank_cached_errors_when_no_postings_loaded() {
        clear_cache();
        let err = run_rank_cached("{}").unwrap_err();
        assert!(err.contains("no postings loaded"), "{err}");
    }

    #[test]
    fn set_postings_and_rank_cached_match_stateless_rank_and_support_replacement() {
        clear_cache();
        let profile = run_parse_cv(CV.as_bytes(), "txt").unwrap();

        assert_eq!(run_set_postings(POSTING).unwrap(), 1);
        let cached_one = run_rank_cached(&profile).unwrap();
        let stateless_one = run_rank(&profile, POSTING).unwrap();
        assert_eq!(cached_one, stateless_one);

        // Replacing the cached dataset updates subsequent rank_cached calls.
        assert_eq!(run_set_postings(TWO_POSTINGS).unwrap(), 2);
        let cached_two = run_rank_cached(&profile).unwrap();
        let stateless_two = run_rank(&profile, TWO_POSTINGS).unwrap();
        assert_eq!(cached_two, stateless_two);
        assert!(
            cached_two.starts_with(r#"[{"index":1,"score":"#),
            "{cached_two}"
        );
    }
}
