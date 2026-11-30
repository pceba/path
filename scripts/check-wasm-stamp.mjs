// Local twin of the CI "Committed WASM bundle is up to date" step: recomputes the hash of the
// WASM inputs exactly like `crates/cw-wasm/inputs-hash.sh` (git index listing, sha256) and fails
// if it differs from `src/lib/wasm/INPUTS.sha256`. Node instead of sh so it runs on Windows too.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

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

const actual = createHash("sha256").update(listing).digest("hex");
const expected = readFileSync("src/lib/wasm/INPUTS.sha256", "utf8").trim();

if (actual !== expected) {
  console.error(
    "src/lib/wasm is stale: the Rust or engine config changed. Run 'sh crates/cw-wasm/build.sh' and commit the result.",
  );
  process.exit(1);
}
console.log("WASM stamp up to date.");
