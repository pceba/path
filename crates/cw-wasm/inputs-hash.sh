#!/usr/bin/env sh
# Prints a hash of every committed file the WASM bundle is built from (the crates it links,
# `Cargo.toml`, the three `config/` files they `include_str!`, and only the WASM-reachable
# `[[package]]` entries from `Cargo.lock` in the Git index). Other YAML in `config/` (skills,
# logos) and native-only `Cargo.lock` packages must not invalidate the bundle.
# `src/lib/wasm/INPUTS.sha256` stores it when the bundle is built; CI recomputes it and fails
# if they differ, i.e. if the Rust changed but the bundle was not rebuilt. We hash inputs
# instead of comparing .wasm bytes because the binary is not guaranteed to be byte-identical
# across operating systems (paths end up in it).
#
# Rebuild: `sh crates/cw-wasm/build.sh` (stage the Rust/config changes first: the hash reads the git index).
set -eu
cd "$(dirname "$0")/../.."
exec node scripts/wasm-inputs-hash.mjs
