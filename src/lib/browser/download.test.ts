import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadBlobFile } from "./download";

type MockAnchor = {
  href: string;
  download: string;
  style: { display: string };
  click: ReturnType<typeof vi.fn>;
};

function setupBrowserEnv() {
  const appended: MockAnchor[] = [];
  const createElement = vi.fn((tag: string): MockAnchor => {
    expect(tag).toBe("a");
    return {
      href: "",
      download: "",
      style: { display: "" },
      click: vi.fn(),
    };
  });
  const appendChild = vi.fn((node: MockAnchor) => {
    appended.push(node);
    return node;
  });
  const removeChild = vi.fn((node: MockAnchor) => {
    const idx = appended.indexOf(node);
    if (idx !== -1) appended.splice(idx, 1);
    return node;
  });

  vi.stubGlobal("window", {
    setTimeout: globalThis.setTimeout.bind(globalThis),
  });
  vi.stubGlobal("document", {
    createElement,
    body: { appendChild, removeChild },
  });

  return { appended, createElement, appendChild, removeChild };
}

describe("downloadBlobFile", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("is a no-op during SSR / Node when window or document is undefined", () => {
    const createObjectURL = vi.spyOn(URL, "createObjectURL");
    expect(() => downloadBlobFile("notes.txt", "hello")).not.toThrow();
    expect(createObjectURL).not.toHaveBeenCalled();

    vi.stubGlobal("window", {});
    expect(() => downloadBlobFile("notes.txt", "hello")).not.toThrow();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("creates a hidden anchor, triggers download, removes it, and revokes the URL after 1000 ms", async () => {
    const { appended, createElement, appendChild, removeChild } = setupBrowserEnv();
    let capturedBlob: Blob | null = null;
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockImplementation((obj) => {
      capturedBlob = obj as Blob;
      return "blob:mock-url-1";
    });
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    downloadBlobFile("plantilla.txt", "contenido de prueba");

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(capturedBlob).toBeInstanceOf(Blob);
    expect(capturedBlob!.type).toBe("text/plain;charset=utf-8");
    expect(await capturedBlob!.text()).toBe("contenido de prueba");

    expect(createElement).toHaveBeenCalledWith("a");
    const link = createElement.mock.results[0]?.value as MockAnchor;
    expect(link.href).toBe("blob:mock-url-1");
    expect(link.download).toBe("plantilla.txt");
    expect(link.style.display).toBe("none");

    expect(appendChild).toHaveBeenCalledWith(link);
    expect(link.click).toHaveBeenCalledTimes(1);
    expect(removeChild).toHaveBeenCalledWith(link);
    expect(appended).toHaveLength(0);

    // Revocation is deferred by 1000 ms, not synchronous.
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(999);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url-1");
  });

  it("passes a custom MIME type to the Blob", () => {
    setupBrowserEnv();
    let capturedBlob: Blob | null = null;
    vi.spyOn(URL, "createObjectURL").mockImplementation((obj) => {
      capturedBlob = obj as Blob;
      return "blob:mock-url-ics";
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    downloadBlobFile("eventos.ics", "BEGIN:VCALENDAR", "text/calendar;charset=utf-8");

    expect(capturedBlob).toBeInstanceOf(Blob);
    expect(capturedBlob!.type).toBe("text/calendar;charset=utf-8");
  });

  it("suppresses errors when URL.createObjectURL throws", () => {
    const { appendChild, removeChild } = setupBrowserEnv();
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
      throw new Error("Blob URLs restricted");
    });
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    expect(() => downloadBlobFile("restricted.txt", "data")).not.toThrow();
    expect(appendChild).not.toHaveBeenCalled();
    expect(removeChild).not.toHaveBeenCalled();

    vi.advanceTimersByTime(2000);
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  it("suppresses errors and still cleans up the anchor and revokes the URL if link.click() throws", () => {
    const { appended, createElement, appendChild, removeChild } = setupBrowserEnv();
    createElement.mockImplementationOnce(() => ({
      href: "",
      download: "",
      style: { display: "" },
      click: vi.fn(() => {
        throw new Error("Click blocked");
      }),
    }));
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url-fail");
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    expect(() => downloadBlobFile("blocked.txt", "data")).not.toThrow();
    expect(appendChild).toHaveBeenCalledTimes(1);
    expect(removeChild).toHaveBeenCalledTimes(1);
    expect(appended).toHaveLength(0);

    vi.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url-fail");
  });
});
