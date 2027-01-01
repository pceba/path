// Local twin of the CI "Committed WASM bundle is up to date" step: recomputes the hash of the
// WASM inputs using the shared routine in `scripts/wasm-inputs-hash.mjs` (also invoked by
// `crates/cw-wasm/inputs-hash.sh`) and fails if it differs from `src/lib/wasm/INPUTS.sha256`.
// Node built-ins only so it runs on Linux, macOS, and Windows.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { computeWasmInputsHash } from "./wasm-inputs-hash.mjs";

const REQUIRED_ARTIFACTS = [
  "src/lib/wasm/cw_match_wasm.js",
  "src/lib/wasm/cw_match_wasm.d.ts",
  "src/lib/wasm/cw_match_wasm_bg.wasm",
  "src/lib/wasm/cw_cv_wasm.js",
  "src/lib/wasm/cw_cv_wasm.d.ts",
  "src/lib/wasm/cw_cv_wasm_bg.wasm",
  "src/lib/wasm/cw_pdf_wasm.js",
  "src/lib/wasm/cw_pdf_wasm.d.ts",
  "src/lib/wasm/cw_pdf_wasm_bg.wasm",
];

for (const artifact of REQUIRED_ARTIFACTS) {
  if (!existsSync(artifact)) {
    console.error(
      `Missing WASM artifact ${artifact}. Run 'sh crates/cw-wasm/build.sh' and commit the result.`,
    );
    process.exit(1);
  }
}

const staged = process.argv.includes("--staged");

let actual;
try {
  actual = computeWasmInputsHash();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

let expected;
if (staged) {
  try {
    expected = execFileSync("git", ["show", ":src/lib/wasm/INPUTS.sha256"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch {
    console.error(
      "Missing staged src/lib/wasm/INPUTS.sha256 in the Git index. Stage your Rust/config inputs, run 'sh crates/cw-wasm/build.sh', and stage 'src/lib/wasm/'.",
    );
    process.exit(1);
  }
} else {
  if (!existsSync("src/lib/wasm/INPUTS.sha256")) {
    console.error(
      "Missing src/lib/wasm/INPUTS.sha256. Run 'sh crates/cw-wasm/build.sh' and commit the result.",
    );
    process.exit(1);
  }
  expected = readFileSync("src/lib/wasm/INPUTS.sha256", "utf8").trim();
}

if (actual !== expected) {
  if (staged) {
    console.error(
      "Staged src/lib/wasm/INPUTS.sha256 is stale: the staged Rust or engine config inputs do not match the staged stamp. Stage your Rust/config inputs, run 'sh crates/cw-wasm/build.sh', and stage 'src/lib/wasm/' (including 'src/lib/wasm/INPUTS.sha256').",
    );
  } else {
    console.error(
      "src/lib/wasm is stale: the Rust or engine config changed. Run 'sh crates/cw-wasm/build.sh' and commit the result.",
    );
  }
  process.exit(1);
}
console.log("WASM stamp up to date.");
