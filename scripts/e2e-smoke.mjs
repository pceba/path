import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SMOKE_SPECS = ["e2e/home.spec.ts", "e2e/plumbing.spec.ts", "e2e/security.spec.ts"];

function runSmoke() {
  const require = createRequire(import.meta.url);
  const playwrightCli = require.resolve("@playwright/test/cli");
  const extraArgs = process.argv.slice(2);

  const result = spawnSync(
    process.execPath,
    [playwrightCli, "test", ...SMOKE_SPECS, ...extraArgs],
    {
      stdio: "inherit",
      env: { ...process.env, E2E_SMOKE: "1" },
    },
  );

  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }

  process.exit(result.status ?? 1);
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  runSmoke();
}
