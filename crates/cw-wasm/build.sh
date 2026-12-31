#!/usr/bin/env sh
# Rebuilds all browser WASM packages in `src/lib/wasm/` and records the hash of their inputs.
# Needs: rustup target add wasm32-unknown-unknown, and wasm-pack.
set -eu
cd "$(dirname "$0")/../.."

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

wasm-pack build crates/cw-match-wasm --release --target web --out-dir "$tmp_dir/match" --out-name cw_match_wasm
wasm-pack build crates/cw-cv-wasm --release --target web --out-dir "$tmp_dir/cv" --out-name cw_cv_wasm
wasm-pack build crates/cw-pdf-wasm --release --target web --out-dir "$tmp_dir/pdf" --out-name cw_pdf_wasm

# wasm-pack writes a `.gitignore` containing `*` and a package.json we do not need to publish.
rm -f "$tmp_dir/match/.gitignore" "$tmp_dir/match/package.json"
rm -f "$tmp_dir/cv/.gitignore" "$tmp_dir/cv/package.json"
rm -f "$tmp_dir/pdf/.gitignore" "$tmp_dir/pdf/package.json"

rm -f src/lib/wasm/cw_wasm* src/lib/wasm/cw_match_wasm* src/lib/wasm/cw_cv_wasm* src/lib/wasm/cw_pdf_wasm* src/lib/wasm/package.json
cp "$tmp_dir/match/"* src/lib/wasm/
cp "$tmp_dir/cv/"* src/lib/wasm/
cp "$tmp_dir/pdf/"* src/lib/wasm/

sh crates/cw-wasm/inputs-hash.sh > src/lib/wasm/INPUTS.sha256

echo "cw_match_wasm: $(wc -c < src/lib/wasm/cw_match_wasm_bg.wasm) bytes, $(gzip -9 -c src/lib/wasm/cw_match_wasm_bg.wasm | wc -c) gzipped"
echo "cw_cv_wasm:    $(wc -c < src/lib/wasm/cw_cv_wasm_bg.wasm) bytes, $(gzip -9 -c src/lib/wasm/cw_cv_wasm_bg.wasm | wc -c) gzipped"
echo "cw_pdf_wasm:   $(wc -c < src/lib/wasm/cw_pdf_wasm_bg.wasm) bytes, $(gzip -9 -c src/lib/wasm/cw_pdf_wasm_bg.wasm | wc -c) gzipped"
echo "Reminder: stage your Rust/config inputs first, then run this script and stage src/lib/wasm/."
