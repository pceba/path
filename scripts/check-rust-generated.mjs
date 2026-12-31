// Local twin of the CI "Generated TypeScript is up to date" step: fails if
// `git status --porcelain -- src/lib/generated` reports uncommitted changes.
// Written in Node instead of sh so `npm run verify:rust` works on Windows too.
import { execFileSync } from "node:child_process";

const status = execFileSync("git", ["status", "--porcelain", "--", "src/lib/generated"], {
  encoding: "utf8",
});

if (status.trim().length > 0) {
  console.error("src/lib/generated is stale. Run 'cargo test --workspace' and commit the result.");
  console.error(status.trimEnd());
  const diff = execFileSync("git", ["diff", "--", "src/lib/generated"], {
    encoding: "utf8",
  });
  if (diff.trim().length > 0) {
    console.error(diff.trimEnd());
  }
  process.exit(1);
}

console.log("Generated TypeScript is up to date.");
