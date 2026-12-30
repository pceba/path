//! Converts `config/lexicon.yaml` into compact JSON at build time so WASM targets can parse the
//! bundled lexicon with `serde_json` without linking `serde_yaml_ng` (`unsafe-libyaml`).

use std::env;
use std::fs;
use std::path::PathBuf;

fn main() {
    let manifest_dir = PathBuf::from(env::var("CARGO_MANIFEST_DIR").expect("CARGO_MANIFEST_DIR"));
    let yaml_path = manifest_dir.join("../../config/lexicon.yaml");
    println!("cargo:rerun-if-changed={}", yaml_path.display());

    let yaml = fs::read_to_string(&yaml_path)
        .unwrap_or_else(|e| panic!("failed to read {}: {e}", yaml_path.display()));
    let value: serde_json::Value = serde_yaml_ng::from_str(&yaml)
        .unwrap_or_else(|e| panic!("failed to parse {}: {e}", yaml_path.display()));
    let json = serde_json::to_string(&value).expect("failed to serialize lexicon JSON");

    let out_dir = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR"));
    fs::write(out_dir.join("lexicon.json"), json).expect("failed to write lexicon.json");
}
