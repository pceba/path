"use client";

import { useCallback, useEffect, useState } from "react";

export type DynamicModuleStatus = "idle" | "loading" | "ready" | "error";

export interface DynamicModuleOptions {
  /** When false, defers calling `loader` until `enabled` becomes true. Defaults to true. */
  enabled?: boolean;
}

export interface DynamicModuleState<T> {
  status: DynamicModuleStatus;
  value: T | null;
  error: unknown;
  retry: () => void;
}

interface SettledState<T> {
  loader: () => Promise<T>;
  attempt: number;
  status: "ready" | "error";
  value: T | null;
  error: unknown;
}

/**
 * Loads an async module (e.g. a dynamic `import()`) with loading, ready, and retryable error
 * states. Stale resolutions/rejections are ignored on unmount, retry, or when `loader` changes.
 *
 * Pass a stable function reference for `loader` (such as a module-level function or lookup table
 * entry); changing `loader` resets the state cleanly for the new module.
 */
export function useDynamicModule<T>(
  loader: () => Promise<T>,
  options: DynamicModuleOptions = {},
): DynamicModuleState<T> {
  const enabled = options.enabled ?? true;
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<SettledState<T> | null>(null);

  const isCurrent = settled !== null && settled.loader === loader && settled.attempt === attempt;

  const status: DynamicModuleStatus = isCurrent ? settled.status : enabled ? "loading" : "idle";
  const value: T | null = isCurrent ? settled.value : null;
  const error: unknown = isCurrent ? settled.error : null;

  useEffect(() => {
    if (!enabled || isCurrent) return;
    let active = true;

    Promise.resolve()
      .then(() => loader())
      .then(
        (loaded) => {
          if (!active) return;
          setSettled({ loader, attempt, status: "ready", value: loaded, error: null });
        },
        (err: unknown) => {
          if (!active) return;
          setSettled({ loader, attempt, status: "error", value: null, error: err });
        },
      );

    return () => {
      active = false;
    };
  }, [loader, enabled, attempt, isCurrent]);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  return { status, value, error, retry };
}
