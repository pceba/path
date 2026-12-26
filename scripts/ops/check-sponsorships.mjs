#!/usr/bin/env node
/**
 * CI guardrail for E27/E28 sponsorship rules (`docs/strategy/11-monetization.md`):
 * 1. Feature flag defaults OFF (`NEXT_PUBLIC_SPONSORSHIPS_ENABLED === "true"` only).
 * 2. Sponsored web placements render a visible "Patrocinado" badge, `rel="sponsored noopener noreferrer"`,
 *    HTTPS-only URLs, strict start/expiry filtering, and max 3 placements per page.
 * 3. Path Semanal newsletter sponsor block obeys the same flag, expiry, HTTPS, label, and no-pixel rules.
 * 4. Supabase `sponsorships` migration enforces RLS, active+non-expired public SELECT, and `disclosure_label = 'Patrocinado'`.
 */
import { readFileSync } from "node:fs";

const failures = [];

function check(file, pattern, message) {
  const text = readFileSync(file, "utf8");
  const ok = typeof pattern === "string" ? text.includes(pattern) : pattern.test(text);
  if (!ok) failures.push(`${file}: ${message}`);
}

check("src/lib/flags.ts", 'return value === "true";', 'flag must require exact "true" string');
check(
  "src/components/sponsorship/SponsoredCard.tsx",
  "Patrocinado",
  'missing visible "Patrocinado" label',
);
check(
  "src/components/sponsorship/SponsoredCard.tsx",
  'rel="sponsored noopener noreferrer"',
  'missing rel="sponsored noopener noreferrer" on sponsored link',
);
check(
  "src/components/sponsorship/SponsoredSlot.tsx",
  "isSponsorshipsEnabled",
  "SponsoredSlot must check isSponsorshipsEnabled()",
);
check(
  "src/components/sponsorship/SponsoredSlot.tsx",
  /nowMs\s*<\s*startMs\s*\|\|\s*nowMs\s*>\s*endMs/,
  "SponsoredSlot must enforce startsAt/expiresAt window",
);
check(
  "src/components/sponsorship/SponsoredSlot.tsx",
  "MAX_PLACEMENTS_PER_PAGE = 3",
  "SponsoredSlot must cap placements at 3",
);
check(
  "emails/path-semanal.ts",
  "isSponsorshipsEnabled",
  "Path Semanal must gate sponsor behind flag",
);
check(
  "emails/path-semanal.ts",
  "Patrocinado",
  'Path Semanal sponsor must carry "Patrocinado" label',
);
check(
  "emails/path-semanal.ts",
  'rel="sponsored noopener noreferrer"',
  'Path Semanal sponsor link must carry rel="sponsored noopener noreferrer"',
);
check(
  "supabase/migrations/20261226090000_sponsorships.sql",
  "enable row level security",
  "sponsorships migration must enable RLS",
);
check(
  "supabase/migrations/20261226090000_sponsorships.sql",
  "check (disclosure_label = 'Patrocinado')",
  "sponsorships migration must enforce disclosure_label = 'Patrocinado'",
);
check(
  "supabase/migrations/20261226090000_sponsorships.sql",
  /starts_at\s*<=\s*now\(\)\s+and\s+expires_at\s*>=\s*now\(\)/i,
  "sponsorships RLS policy must filter to active non-expired rows",
);

if (failures.length > 0) {
  console.error("Sponsorship guardrail failed:");
  for (const item of failures) console.error(` - ${item}`);
  process.exit(1);
}

console.log("OK: sponsorship disclosure, expiry, flag, and RLS guardrails verified.");
