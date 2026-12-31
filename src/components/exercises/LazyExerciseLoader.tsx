"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { useDynamicModule } from "@/components/ui/useDynamicModule";

const LOADING_SHELL_STYLE: CSSProperties = {
  padding: "var(--space-6)",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius-lg)",
  background: "var(--color-surface)",
  color: "var(--color-text-muted)",
  font: "400 var(--text-sm) / 1.5 var(--font-sans)",
};

export interface ExerciseLoadingShellProps {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
  style?: CSSProperties;
}

/**
 * Shared status placeholder box rendered while an interactive exercise or simulator chunk loads.
 */
export function ExerciseLoadingShell({ children, ref, style }: ExerciseLoadingShellProps) {
  return (
    <div
      ref={ref}
      role="status"
      style={style ? { ...LOADING_SHELL_STYLE, ...style } : LOADING_SHELL_STYLE}
    >
      {children}
    </div>
  );
}

export interface LazyExerciseLoaderProps {
  loader: () => Promise<ComponentType>;
  loadingMessage: string;
  errorMessage: string;
  deferUntilVisible?: boolean;
}

/**
 * Shared client-side dynamic exercise loader supporting optional IntersectionObserver deferral,
 * retryable alert error notice, and status placeholder shell.
 */
export function LazyExerciseLoader({
  loader,
  loadingMessage,
  errorMessage,
  deferUntilVisible = false,
}: LazyExerciseLoaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(!deferUntilVisible);

  useEffect(() => {
    if (!deferUntilVisible || shouldLoad) return;
    let active = true;
    const el = containerRef.current;
    if (!el || typeof window === "undefined" || !("IntersectionObserver" in window)) {
      Promise.resolve().then(() => {
        if (active) setShouldLoad(true);
      });
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setShouldLoad(true);
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(el);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [deferUntilVisible, shouldLoad]);

  const {
    value: Component,
    status,
    retry,
  } = useDynamicModule(loader, deferUntilVisible ? { enabled: shouldLoad } : undefined);

  if (status === "error") {
    return (
      <div style={{ display: "grid", gap: "var(--space-3)", justifyItems: "start" }}>
        <Notice tone="alert">{errorMessage}</Notice>
        <Button variant="secondary" onClick={retry}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (!Component) {
    return (
      <ExerciseLoadingShell ref={deferUntilVisible ? containerRef : undefined}>
        {loadingMessage}
      </ExerciseLoadingShell>
    );
  }

  return <Component />;
}
