import * as fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const readFileSyncMock = vi.hoisted(() => vi.fn());

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return {
    ...actual,
    readFileSync: (...args: Parameters<typeof fs.readFileSync>) => {
      readFileSyncMock(...args);
      return actual.readFileSync(...args);
    },
  };
});

import { loadEvents, resetEventsCache } from "./load";

describe("loadEvents", () => {
  beforeEach(() => {
    resetEventsCache();
    readFileSyncMock.mockClear();
  });

  it("reads and parses content/eventos/eventos.yaml only once per process", () => {
    const first = loadEvents();
    const second = loadEvents();

    expect(readFileSyncMock).toHaveBeenCalledTimes(1);
    expect(second).toBe(first);
    expect(first.events.length).toBeGreaterThanOrEqual(8);
  });
});
