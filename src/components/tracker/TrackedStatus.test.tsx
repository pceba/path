import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { STAGE_LABELS, STAGE_SLUGS } from "@/lib/tracker/types";
import { TrackedStatus } from "./TrackedStatus";

describe("TrackedStatus", () => {
  it("renders the Spanish stage label and a link to /candidaturas for every stage", () => {
    for (const stage of STAGE_SLUGS) {
      const html = renderToStaticMarkup(
        <TrackedStatus stage={stage} contextLabel="Analista, Acme" />,
      );
      expect(html).toContain(`En candidaturas: ${STAGE_LABELS[stage]}`);
      expect(html).toContain('href="/candidaturas"');
      expect(html).toContain("Ver candidaturas");
      expect(html).toContain("(Analista, Acme)");
    }
  });

  it("renders a shorter visible link label in compact mode while keeping accessible context", () => {
    const html = renderToStaticMarkup(
      <TrackedStatus stage="entrevista" compact contextLabel="Analista, Acme" />,
    );
    expect(html).toContain("En candidaturas: Entrevista");
    expect(html).toContain('>Ver<span class="sr-only"> en candidaturas (Analista, Acme)</span>');
  });
});
