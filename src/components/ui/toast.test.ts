import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dismissToast, getToasts, pauseToasts, resumeToasts, toast } from "./Toast";

describe("Toast timer store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resumeToasts();
    for (const item of [...getToasts()]) dismissToast(item.id);
  });

  afterEach(() => {
    resumeToasts();
    for (const item of [...getToasts()]) dismissToast(item.id);
    vi.useRealTimers();
  });

  it("auto-dismisses a toast after 6000ms", () => {
    toast("Enlace copiado");
    expect(getToasts()).toHaveLength(1);

    vi.advanceTimersByTime(5999);
    expect(getToasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(getToasts()).toHaveLength(0);
  });

  it("freezes remaining time while paused and resumes from the remaining duration", () => {
    toast("Primero");
    vi.advanceTimersByTime(2500);
    expect(getToasts()).toHaveLength(1);

    pauseToasts();
    vi.advanceTimersByTime(15000);
    expect(getToasts()).toHaveLength(1);

    resumeToasts();
    vi.advanceTimersByTime(3499);
    expect(getToasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(getToasts()).toHaveLength(0);
  });

  it("tracks independent remaining durations across stacked toasts and pauses them together", () => {
    toast("Uno");
    vi.advanceTimersByTime(2000);
    toast("Dos");
    vi.advanceTimersByTime(1000);
    toast("Tres");

    // Remaining: Uno = 3000ms, Dos = 5000ms, Tres = 6000ms.
    pauseToasts();
    vi.advanceTimersByTime(20000);
    expect(getToasts().map((t) => t.message)).toEqual(["Uno", "Dos", "Tres"]);

    resumeToasts();
    vi.advanceTimersByTime(3000);
    expect(getToasts().map((t) => t.message)).toEqual(["Dos", "Tres"]);

    vi.advanceTimersByTime(2000);
    expect(getToasts().map((t) => t.message)).toEqual(["Tres"]);

    vi.advanceTimersByTime(1000);
    expect(getToasts()).toHaveLength(0);
  });

  it("does not start counting down a toast added while paused until resumed", () => {
    pauseToasts();
    toast("En pausa");
    vi.advanceTimersByTime(10000);
    expect(getToasts()).toHaveLength(1);

    resumeToasts();
    vi.advanceTimersByTime(5999);
    expect(getToasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(getToasts()).toHaveLength(0);
  });

  it("supports manual dismissal while paused and caps the stack at three toasts", () => {
    const id1 = toast("Uno");
    const id2 = toast("Dos");
    toast("Tres");
    toast("Cuatro");
    expect(getToasts().map((t) => t.message)).toEqual(["Dos", "Tres", "Cuatro"]);

    pauseToasts();
    dismissToast(id1); // already evicted, no-op
    dismissToast(id2);
    expect(getToasts().map((t) => t.message)).toEqual(["Tres", "Cuatro"]);
  });
});
