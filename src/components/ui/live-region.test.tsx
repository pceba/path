import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Bubbles } from "@/components/practice/ChatPanel";
import { announce, clearAnnouncements, LiveRegionHost } from "./LiveRegion";
import { Notice } from "./Notice";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("LiveRegion", () => {
  afterEach(() => {
    clearAnnouncements();
    vi.unstubAllGlobals();
  });

  it("renders persistent visually hidden polite and assertive regions empty on SSR", () => {
    announce("Mensaje previo", "polite");
    announce("Error previo", "assertive");
    const out = html(<LiveRegionHost />);
    expect(out).toContain('role="status"');
    expect(out).toContain('aria-live="polite"');
    expect(out).toContain('aria-atomic="true"');
    expect(out).toContain('role="alert"');
    expect(out).toContain('aria-live="assertive"');
    expect(out).toContain('class="sr-only"');
    // Server snapshot must stay empty so initial SSR/hydration never announces stale text.
    expect(out).not.toContain("Mensaje previo");
    expect(out).not.toContain("Error previo");
  });

  it("clears and re-applies identical repeated messages across animation frames", () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    announce("No hemos podido importarlas.", "assertive");
    expect(frames).toHaveLength(0);

    // Repeating the same error clears first and schedules re-application on the next frame.
    announce("No hemos podido importarlas.", "assertive");
    expect(frames).toHaveLength(1);
    frames[0]!(16);

    // Repeating again schedules a new frame cleanly.
    announce("No hemos podido importarlas.", "assertive");
    expect(frames).toHaveLength(2);
  });

  it("Notice does not render a duplicate local live-region role", () => {
    const statusOut = html(<Notice tone="status">Guardado.</Notice>);
    expect(statusOut).not.toContain('role="status"');
    expect(statusOut).not.toContain('role="alert"');
    expect(statusOut).not.toContain("aria-live");
    expect(statusOut).toContain("Guardado.");

    const alertOut = html(<Notice tone="alert">Error.</Notice>);
    expect(alertOut).not.toContain('role="alert"');
    expect(alertOut).not.toContain('role="status"');
    expect(alertOut).not.toContain("aria-live");
    expect(alertOut).toContain("Error.");
  });

  it("ChatPanel Bubbles toggles aria-busy based on streaming state", () => {
    const idle = html(<Bubbles messages={[{ role: "assistant", content: "Hola" }]} />);
    expect(idle).toContain('role="log"');
    expect(idle).toContain('aria-live="polite"');
    expect(idle).toContain('aria-busy="false"');

    const active = html(
      <Bubbles messages={[{ role: "user", content: "Hola" }]} streaming="Pensando..." />,
    );
    expect(active).toContain('aria-busy="true"');
  });
});
