import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useHydrated } from "./use-hydrated";

function Probe() {
  const hydrated = useHydrated();
  return createElement("span", null, hydrated ? "hydrated" : "server");
}

describe("useHydrated", () => {
  it("returns false during server-side rendering", () => {
    const html = renderToString(createElement(Probe));
    expect(html).toBe("<span>server</span>");
  });
});
