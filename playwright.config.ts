import { defineConfig, devices } from "@playwright/test";

// BASE_URL lets CI point the smoke test at a Vercel preview; locally it starts the built app.
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

function parseEnvFlag(name: string, defaultValue: boolean): boolean {
  const raw = process.env[name];
  if (raw === "1" || raw === "true") return true;
  if (raw === "0" || raw === "false") return false;
  return defaultValue;
}

// E2E_SMOKE=1 runs only the core desktop specs against the single production server on port 3000,
// skipping `next dev` (3100), mock-postgrest (3259), and the fixture server (3250) for fast PRs.
// E2E_INCLUDE_MOBILE, E2E_INCLUDE_DEV, and E2E_INCLUDE_FIXTURE allow selective overrides (used by
// scripts/e2e-changed.mjs so PR changed specs run on desktop + mobile-375 and start optional
// servers only when at least one changed spec requires them).
const isSmoke = process.env.E2E_SMOKE === "1";
const includeMobile = parseEnvFlag("E2E_INCLUDE_MOBILE", !isSmoke);
const includeDevServer = parseEnvFlag("E2E_INCLUDE_DEV", !isSmoke);
const includeFixtureServer = parseEnvFlag("E2E_INCLUDE_FIXTURE", !isSmoke);

// `/dev/*` routes only exist outside production, so their specs run against `next dev` on its own
// port (see e2e/encaje.spec.ts). Against a deployed BASE_URL those specs are skipped.
const DEV_URL = "http://localhost:3100";

// CI has no Supabase rows. A second `next start` reads fictional postings from a local PostgREST
// stand-in (e2e/mock-postgrest.mjs) so the real data path (fetch -> page -> WASM) is tested before
// deploy; see e2e/data-path.spec.ts. Other specs keep the empty-state server on 3000.
const FIXTURE_URL = "http://localhost:3250";
const MOCK_POSTGREST = "http://127.0.0.1:3259";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Visual baselines (e2e/visual.spec.ts, opt-in with VISUAL=1) are per platform: font rendering
  // differs between Windows, macOS and Linux.
  snapshotPathTemplate: "{testDir}/{testFileName}-snapshots/{platform}/{arg}{ext}",
  expect: { toHaveScreenshot: { animations: "disabled", scale: "css" } },
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    ...(includeMobile
      ? [
          {
            name: "mobile-375",
            use: { ...devices["Pixel 5"], viewport: { width: 375, height: 812 } },
          },
        ]
      : []),
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : [
        { command: "npm run start", url: baseURL, reuseExistingServer: !process.env.CI },
        ...(includeFixtureServer
          ? [
              {
                command: "node e2e/mock-postgrest.mjs",
                url: `${MOCK_POSTGREST}/health`,
                reuseExistingServer: !process.env.CI,
              },
              {
                command: "npx next start -p 3250",
                url: FIXTURE_URL,
                reuseExistingServer: !process.env.CI,
                env: { E2E_POSTGREST_URL: MOCK_POSTGREST },
              },
            ]
          : []),
        ...(includeDevServer
          ? [
              {
                command: "npx next dev -p 3100",
                url: DEV_URL,
                reuseExistingServer: !process.env.CI,
                timeout: 120_000,
              },
            ]
          : []),
      ],
});
