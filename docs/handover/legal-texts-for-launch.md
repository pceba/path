# Handover: Legal texts for launch (Brief 04 + Editorial Firewall)

## Summary of changes

- Created `content/legal/controller.ts` exporting `CONTROLLER_NAME`, `CONTROLLER_ID`,
  `CONTROLLER_ADDRESS`, `CONTACT_EMAIL` (with `NEXT_PUBLIC_*` env overrides and `{{...}}` fallbacks),
  `BACKUP_RETENTION_DAYS = "30"`, `isPlaceholder()`, and `hasUnresolvedPlaceholders()`.
- Updated the four existing legal texts (`content/legal/privacy.tsx`, `content/legal/legal-notice.tsx`,
  `content/legal/terms.tsx`, `content/legal/cookies.tsx`):
  - Removed all `"sin ánimo de lucro"` claims, removed stale `"curso (1 a 8)"` (dropped study year),
    removed stale `"lo marcado en Mi semana"` (retired `/semana` route), and removed the unresolved
    `{{COMMUNITY_RULES_URL}}` placeholder.
  - Added full current processing-activity table in `privacy.tsx` (accounts/auth, consent records,
    saved items & tracker, alert digests, security logs, server-side aggregate counters, client-only
    BYOK AI, and "Comunicaciones con nosotros"), added **GitHub (Microsoft)** as a processor, added
    24-month inactive account deletion commitment, 30-day encrypted backup window, AI Act art. 50
    transparency, and EEA Gemini paid-key recommendation (D16).
  - Added DSA arts. 11 and 12 single point of contact and `#seguridad` vulnerability disclosure
    section in `legal-notice.tsx`.
  - Added sponsorship & editorial firewall summary in `terms.tsx` linking to `/legal/patrocinio` and
    kept limitation of liability `"en la medida permitida por la ley"`.
  - Clarified zero-cookie, zero-tracking, zero-device-storage server-side aggregate counters in
    `cookies.tsx`.
- Added `/legal/accesibilidad` (`content/legal/accessibility.tsx`,
  `src/app/(public)/legal/accesibilidad/page.tsx`): WCAG 2.2 AA target, honest disclosure of the
  Decision 011 rotating hero headline moving-content limitation (hover/focus pause +
  `prefers-reduced-motion`, no separate pause button yet), contact channel, statement date
  `2026-12-03`.
- Added `/legal/patrocinio` (`content/legal/sponsorship.tsx`,
  `src/app/(public)/legal/patrocinio/page.tsx`): full Editorial Firewall policy (D14, `11-monetization.md`
  section 3).
- Added `public/.well-known/security.txt` (RFC 9116 compliant, using
  `https://pathcareers.app/legal/aviso-legal#seguridad` as `Contact:` and `Policy:` until D12 email
  is live, `Expires: 2027-12-03T00:00:00.000Z`).
- Bumped all versions and dates in `src/app/(public)/legal/versions.ts` to `"2026-12-03"` (adding
  `accessibility` and `sponsorship`), updated `src/app/(public)/legal/LegalDoc.tsx` so the draft
  warning banner automatically hides once placeholders are filled, and expanded
  `src/app/(public)/legal/versions.test.ts`.
- Updated `e2e/legal.spec.ts` to test all 6 legal pages at 1280 px and 375 px with axe, check
  `#seguridad` on `/legal/aviso-legal`, and fail on any `{{` placeholder when `LAUNCH_CHECK=1`.

## Items marked `[pendiente de revisión legal]` (for Pablo's lawyer session)

Every item below has a matching `[pendiente de revisión legal]` code comment in the source file:

1. **Controller identity & address pre-revenue vs post-revenue (LSSI art. 10, D4)**
   - Files: `content/legal/controller.ts`, `content/legal/privacy.tsx` (§1), `content/legal/legal-notice.tsx` (§1).
   - Verify whether a pre-revenue natural person must publish a physical address, how to use a
     non-residential contact address (e.g. university incubator/coworking), and updates required
     once sole-trader/SL sponsorship revenue starts.
2. **DSA single point of contact (arts. 11 and 12, D12)**
   - Files: `content/legal/controller.ts`, `content/legal/legal-notice.tsx` (§2).
   - Validate wording for the single contact point for users and authorities and confirm the final
     designated Spanish Digital Services Coordinator (CNMC expected).
3. **Server-side aggregate counters exemption (LSSI art. 22.2 & AEPD cookies guide)**
   - Files: `content/legal/privacy.tsx` (§2, §4), `content/legal/cookies.tsx` (§3).
   - Confirm that server-side aggregate counters with zero cookies, zero IP storage, and zero
     terminal device access do not require consent or constitute personal-data processing.
4. **Processing legal bases and retention nuances**
   - File: `content/legal/privacy.tsx` (§4).
   - Verify: (a) legal basis (arts. 6.1.c / 6.1.f RGPD) for the voluntary 16+ age threshold above
     Spain's statutory age of 14 (art. 7 LOPDGDD); (b) whether consent records should be kept
     blocked during statutory limitation periods after account erasure; (c) whether posting alert
     digests are service emails (contract, art. 6.1.b) or commercial communications (consent,
     art. 6.1.a RGPD + art. 21 LSSI).
5. **Minors (16-17) age verification & DPIA (EIPD) trigger**
   - File: `content/legal/privacy.tsx` (§5).
   - Confirm whether birth-year + declaration remains proportionate and whether serving 16-17 year
     olds requires a mandatory DPIA today.
6. **Processors, DPAs, international transfers, and GitHub Actions alert job**
   - File: `content/legal/privacy.tsx` (§6).
   - Confirm formal DPA acceptance and exact verified international transfer mechanism (EU-US Data
     Privacy Framework or current SCCs) plus sub-processor links for Supabase, Vercel, Resend, and
     GitHub (Microsoft); check whether Resend offers an EU sending region; verify which GitHub DPA
     covers a personal account or migrate the alert job to an EU Supabase scheduled function.
7. **Google Gemini API terms for EEA BYOK users (D16)**
   - Files: `content/legal/privacy.tsx` (§7), `content/legal/terms.tsx` (§4).
   - Confirm with lawyer or Google what Path must disclose or require when EEA users supply a
     free-tier Gemini API key in a client-side BYOK tool, and validate BYOK liability boundaries.
8. **AI Act classification of Encaje & contextual sponsorship on industry pages**
   - Files: `content/legal/privacy.tsx` (§7), `content/legal/sponsorship.tsx` (§4).
   - Confirm that Encaje (deterministic rules on user's device) is not an "AI system" under the EU
     AI Act, and that showing a purely contextual sponsored item on an industry page where Encaje
     also runs does not trigger Annex III point 4 high-risk duties.
9. **«Patrocinado» labelling under Ley General de Publicidad & LSSI art. 20**
   - Files: `content/legal/terms.tsx` (§5), `content/legal/sponsorship.tsx` (§3).
   - Confirm exact wording and visual prominence required for sponsored items.
10. **Intellectual property & licences (transition from CC BY-SA / MIT to private repo)**
    - Files: `content/legal/legal-notice.tsx` (§4), `content/legal/terms.tsx` (§6).
    - Confirm final IP clause preserving prior CC BY-SA 4.0 / MIT grants while covering new private
      content and written contributor agreements.
11. **Future community/mentoring moderation terms (DSA arts. 14-17)**
    - File: `content/legal/terms.tsx` (§2).
    - Expand moderation, notice-and-action, statement-of-reasons, and Spanish defamation clauses
      before launching Phase 4 community or mentoring features.
12. **Limitation of liability under Spanish consumer law (TRLGDCU)**
    - File: `content/legal/terms.tsx` (§7).
    - Confirm enforceability of `"en la medida permitida por la ley"` and consumer-rights carve-out.
13. **Accessibility law microenterprise exemption (Ley 11/2023)**
    - File: `content/legal/accessibility.tsx` (§1).
    - Confirm whether the microenterprise exemption still applies once employers pay for sponsored
      placements, and check any formal Spanish accessibility statement requirements.

## Requests for files I do not own

1. **Footer / navigation links (`src/lib/site-data.ts` and Footer component)**:
   - Add `/legal/accesibilidad` ("Accesibilidad") and `/legal/patrocinio` ("Patrocinio") to the
     footer's legal column.
2. **Environment variables & `.env.example` (before launch / `LAUNCH_CHECK=1`)**:
   - Add `NEXT_PUBLIC_CONTROLLER_NAME`, `NEXT_PUBLIC_CONTROLLER_ID`, `NEXT_PUBLIC_CONTROLLER_ADDRESS`,
     and `NEXT_PUBLIC_CONTACT_EMAIL` to `.env.example` and Vercel project env once D4 & D12 are
     decided.
3. **`public/.well-known/security.txt` (once D12 email is active)**:
   - Add `Contact: mailto:<email>` above the HTTPS contact URL.
4. **Consent versions sync (`src/lib/supabase/env.ts` or `cuenta/actions.ts`, if still using a duplicate copy)**:
   - Ensure consent recording imports `LEGAL_VERSIONS` (`"2026-12-03"`) from
     `src/app/(public)/legal/versions.ts`.
