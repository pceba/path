# Handover: E14 — Path Semanal Newsletter

## Summary

Built **Path Semanal** (`/semanal`), Path's privacy-first weekly newsletter infrastructure:

- **Feature gate**: Gated behind `NEXT_PUBLIC_NEWSLETTER_ENABLED` (default off; `isNewsletterEnabled()` checks `=== "true"`). While disabled, `/semanal` renders the 5-block format, privacy guarantees, honest empty archive, and a clear notice pointing active visitors to `/alertas`.
- **Zero tracking**: No open-tracking or click-tracking pixels; `/semanal` states explicitly: «Sin píxeles de apertura ni rastreo de clics.»
- **Database & RLS (`supabase/migrations/20261203150000_newsletter_subscribers.sql`)**:
  - `public.newsletter_subscribers` stores normalized email, 1–7 validated Path industry slugs, GDPR `consent_version`, `consented_at`, nullable `confirmed_at`, and unique `confirm_token` / `unsubscribe_token` UUIDs.
  - RLS is enabled and all privileges on the table are revoked from `public`, `anon`, and `authenticated`.
  - All web operations run through `security definer` RPCs (`set search_path = public, pg_temp`):
    - `subscribe_newsletter(p_email, p_industries, p_consent_version)` → `void` (non-enumerating; rotates `confirm_token` while unconfirmed, preserves `confirmed_at` once confirmed).
    - `confirm_newsletter(p_token)` → `boolean`.
    - `unsubscribe_newsletter(p_token)` → `boolean` (deletes the row for full GDPR erasure).
    - `newsletter_industry_counts()` → `table (industry text, confirmed_subscribers bigint)` granted **only** to `service_role`.
- **API Route Handlers (`src/app/api/newsletter/{subscribe,confirm,baja}/route.ts`)**:
  - Use only `getSupabaseEnv()` + `publicRestHeaders(env.anonKey)` (no service-role key in the web app).
  - Return `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.
  - `/api/newsletter/baja` supports both `GET` (one-click email link redirect) and `POST` (RFC 8058 `List-Unsubscribe=One-Click`).

## Owned Files Created

- `supabase/migrations/20261203150000_newsletter_subscribers.sql`
- `supabase/tests/database/newsletter.test.sql`
- `src/lib/newsletter/validation.ts`
- `src/lib/newsletter/validation.test.ts`
- `content/semanal/issues.ts`
- `src/components/newsletter/NewsletterForm.tsx`
- `src/components/newsletter/newsletter.module.css`
- `src/app/api/newsletter/subscribe/route.ts`
- `src/app/api/newsletter/confirm/route.ts`
- `src/app/api/newsletter/baja/route.ts`
- `src/app/(public)/semanal/page.tsx`
- `src/app/(public)/semanal/semanal.module.css`
- `e2e/semanal.spec.ts`
- `docs/handover/newsletter-path-semanal.md`

## Requests for Unowned / Shared Files (Follow-up)

- **`src/components/ui/site-data.ts`**: Add `semanal: "/semanal"` to `ROUTES`, and when `NEXT_PUBLIC_NEWSLETTER_ENABLED === "true"`, expose «Path Semanal» in `NAV_PILLARS` (`oportunidades`) and `FOOTER_GROUPS`.
- **`.env.example`**: Document `NEXT_PUBLIC_NEWSLETTER_ENABLED=false` (name only, default off).
- **`e2e/a11y.spec.ts`**: Optionally add `"/semanal"` to the global public route list once navigation exposes it.
- **Email provider integration (Resend)**: Sending the double opt-in verification email and Sunday issues with open/click tracking disabled in Resend settings will be wired in the email delivery stream using a separate edge/worker script (never exposing `service_role` to the Next.js app).
