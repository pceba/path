"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { Button } from "./Button";
import { StickyActions } from "./StickyActions";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * The primary action of a page when it lives in a client component that owns the state (the
 * tracker's "add", the practice composer's "send"). The component calls `usePageAction(name, …)`
 * while the action makes sense; the page renders `<PageActionSlot name="…" />` once, outside
 * `Page`, and the sticky bar appears on phones only while an action is registered. No provider:
 * a tiny module-level store, like `toast()`.
 */
type PageActionSpec = {
  label: string;
  onAction: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
};
type Entry = Omit<PageActionSpec, "onAction"> & { run: () => void };

const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/** Registers (or, with `null`, withdraws) the action called `name` for as long as the caller is mounted. */
export function usePageAction(name: string, action: PageActionSpec | null) {
  const handler = useRef<(() => void) | undefined>(undefined);
  useIsomorphicLayoutEffect(() => {
    handler.current = action?.onAction;
  });
  const active = action !== null;
  const label = action?.label;
  const disabled = action?.disabled;
  const variant = action?.variant;
  // Flush prop updates in layout so the slot keeps DOM identity and re-enables before passive
  // focus-restoration effects run (e.g. closing an inline form on mobile).
  useIsomorphicLayoutEffect(() => {
    if (!active || label === undefined) return;
    entries.set(name, { label, disabled, variant, run: () => handler.current?.() });
    emit();
  }, [name, active, label, disabled, variant]);
  useIsomorphicLayoutEffect(() => {
    if (!active) return;
    return () => {
      entries.delete(name);
      emit();
    };
  }, [name, active]);
}

/** Renders the sticky bar (phones only) for the action registered under `name`, if any. */
export function PageActionSlot({ name, label }: { name: string; label?: string }) {
  const entry = useSyncExternalStore(
    subscribe,
    () => entries.get(name) ?? null,
    () => null,
  );
  if (!entry) return null;
  return (
    <StickyActions phoneOnly label={label}>
      <Button size="lg" variant={entry.variant} disabled={entry.disabled} onClick={entry.run}>
        {entry.label}
      </Button>
    </StickyActions>
  );
}
