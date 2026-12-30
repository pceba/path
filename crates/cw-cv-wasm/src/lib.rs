//! Browser-facing CV-parsing surface of the engine, compiled to WebAssembly with `wasm-pack`.
//!
//! Deliberately thin and isolated from posting ranking: only loaded when a user uploads or pastes
//! a CV on `/encaje` (`parse_cv`) or `/preparacion/cv/revisar` (`cv_sections`).
//!
//! Privacy: nothing here touches the network or storage. The CV bytes stay in WASM memory for the
//! duration of the call.

use cw_cv::CvKind;
use cw_lexicon::Lexicon;
use std::sync::OnceLock;
use wasm_bindgen::prelude::*;

/// The dictionaries are parsed once per worker lifetime, not once per call.
fn lexicon() -> &'static Lexicon {
    static LEXICON: OnceLock<Lexicon> = OnceLock::new();
    LEXICON.get_or_init(Lexicon::bundled)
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

#[cfg(test)]
mod tests {
    use super::*;

    const CV: &str = "Grado en Economia. SQL y Python. Ingles C1. Madrid.";

    #[test]
    fn parse_cv_produces_profile_json() {
        let profile = run_parse_cv(CV.as_bytes(), "txt").unwrap();
        assert!(profile.contains("\"SQL\"") && profile.contains("\"Madrid\""));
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
    }
}
