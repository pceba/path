# F4 handover: Practice 2.0 (`/practica`)

Branch `claude/w6-f4-practice-282a04`, not pushed, 2026-11-29. Tested with a mocked provider only.

- **Cases**: 6 modes in 3 families (`modes.ts`): free, market sizing, profitability, M&A, technical,
  behavioural. New prompts are `prompts/{mercado,rentabilidad,fusiones}.v1.ts`: all figures are
  fictional, no real-world claims, one guide link per mode.
- **History** `path.practice.history.v1` (`history.ts` pure + tests, `use-history.ts` store): scores,
  duration, answer count; max 60; never text or key. `HistoryPanel`: trend per criterion
  (`StatBar`), last sessions, delete one / all (inline confirm), `EmptyState` + `EmptyArt`.
- **Timer** (`SessionClock`): pausable, from `Date.now()`; polite status every 5 min and on pause.
- **Voice** (`Voice.tsx`, `voice.ts`): dictation is click-to-start / click-to-stop (hold is poor on
  touch and keyboard), text lands in the editable box, never auto-sent; optional read-aloud, off by
  default; hidden when unsupported. Copy warns the browser may send audio to its vendor.
- **P2-4**: provider, practice type and case type all use `Segmented`; one panel style. Provider
  labels are short ("Gemini", "Claude"); the key field keeps the full name.
- Outside owned: one line in `e2e/security.spec.ts:226` (radio is now "Claude"). `src/lib/byok/`
  untouched.
- Port 4400 was held by another session's stale server; I used 4420.
- Request: `/legal/privacidad` should mention `path.practice.history.v1` (not my folder).
- Not done: real provider keys / microphone untried (speech is faked in e2e); no screenshots committed.
