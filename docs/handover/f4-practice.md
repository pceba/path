# F4 handover: Practice 2.0 (`/practica`)

Branch `claude/w6-f4-practice-282a04`, not pushed. 2026-11-29. Tested with a mocked provider only.

## What changed

- **Case types**: `modes.ts` now has 6 modes in 3 families (`FAMILIES`, `modesOf`): free case,
  market sizing, profitability, M&A (prompts `prompts/{mercado,rentabilidad,fusiones}.v1.ts`, each
  with a 4-criterion rubric, a demo and a `guide` link). Prompts make no real-world claims: every
  figure is fictional, so there is nothing to source beyond the guide link per mode.
- **History** `path.practice.history.v1` (`history.ts` pure parse/trend + tests, `use-history.ts`
  store): scores, duration and answer count per finished session, max 60, never text or key.
  `HistoryPanel`: trend per rubric (`StatBar` + mini bars, "+1 frente a la anterior"), last 6
  sessions, delete one, delete all (inline confirm), `EmptyState` + `EmptyArt`.
- **Timer** (`SessionClock`): pausable, recomputed from `Date.now()`, `role=timer` figure is not
  live; a polite status announces pause/resume and every 5 min.
- **Voice** (`Voice.tsx`, `voice.ts`): dictation (SpeechRecognition) is click-to-start,
  click-to-stop (not hold: hold is unusable on touch and for keyboard); text goes into the editable
  box and is never sent. Optional read-aloud (off by default). Both hidden when unsupported.
  Copy says the browser may send audio to its vendor's speech service; Path never receives it.
- **P2-4**: provider, practice type and case type all use `Segmented`; one panel style (the
  three promises, key, exercise, progress). Provider labels are now short ("Gemini", "Claude").

## Notes for the orchestrator

- `src/lib/byok/` untouched (public API unchanged).
- Port 4400 was held by a stale server of another session; I used 4410/4420 (my servers are still
  running: killing is blocked).
- The page copy changed from "la sesión no se guarda" to "la conversación no se guarda; solo
  puntuaciones, en este navegador". `/legal/privacidad` may need one line about
  `path.practice.history.v1` (not my folder).
- Not tried with real provider keys or a real microphone; speech is faked in e2e.
- Screenshots (375 + 1280, light) in the session scratchpad only; none committed.
