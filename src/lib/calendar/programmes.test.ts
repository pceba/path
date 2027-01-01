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

import { loadProgrammes, resetProgrammesCache } from "./programmes";

describe("loadProgrammes", () => {
  beforeEach(() => {
    resetProgrammesCache();
    readFileSyncMock.mockReset();
  });

  it("reads and parses content/calendario/programas.yaml only once per process", () => {
    const first = loadProgrammes();
    const second = loadProgrammes();

    expect(readFileSyncMock).toHaveBeenCalledTimes(1);
    expect(second).toBe(first);
    expect(first.programmes.length).toBeGreaterThan(0);
  });

  it("forces a fresh read after resetProgrammesCache()", () => {
    const first = loadProgrammes();
    resetProgrammesCache();
    const second = loadProgrammes();

    expect(readFileSyncMock).toHaveBeenCalledTimes(2);
    expect(second).not.toBe(first);
    expect(second).toEqual(first);
  });

  it("does not cache failed reads", () => {
    readFileSyncMock.mockImplementationOnce(() => {
      throw new Error("simulated read failure");
    });

    expect(() => loadProgrammes()).toThrow("simulated read failure");

    const loaded = loadProgrammes();
    expect(readFileSyncMock).toHaveBeenCalledTimes(2);
    expect(loaded.programmes.length).toBeGreaterThan(0);
  });
});
