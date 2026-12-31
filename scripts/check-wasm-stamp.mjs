// Local twin of the CI "Committed WASM bundle is up to date" step: recomputes the hash of the
// WASM inputs exactly like `crates/cw-wasm/inputs-hash.sh` (git index listing, sha256) and fails
// if it differs from `src/lib/wasm/INPUTS.sha256`. Node instead of sh so it runs on Windows too.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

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

const script = readFileSync("crates/cw-wasm/inputs-hash.sh", "utf8");
// The path list is the `git ls-files -s -- ...` command, continued over backslash-newlines.
const command = script
  .slice(script.indexOf("git ls-files -s --"))
  .split("|")[0]
  .replace(/\\\r?\n/g, " ");
const paths = command.replace("git ls-files -s --", "").trim().split(/\s+/);

const listing = execFileSync("git", ["ls-files", "-s", "--", ...paths], { encoding: "utf8" })
  .split("\n")
  .filter(
    (l) =>
      l !== "" &&
      !l.includes("/tests/") &&
      !l.includes("inputs-hash.sh") &&
      !l.includes("build.sh"),
  )
  .map((l) => `${l}\n`)
  .join("");

const staged = process.argv.includes("--staged");

const actual = createHash("sha256").update(listing).digest("hex");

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
