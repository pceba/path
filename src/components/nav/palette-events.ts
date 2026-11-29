/**
 * The command palette lives in `Header`; other controls (the phone bottom bar) open it through a
 * window event so there is only ever one palette instance and no shared store.
 */
export const OPEN_PALETTE_EVENT = "path:open-palette";

export function requestPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}
