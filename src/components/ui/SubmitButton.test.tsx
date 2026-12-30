import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const useFormStatusMock = vi.fn(() => ({
  pending: false,
  data: null,
  method: null,
  action: null,
}));

vi.mock("react-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-dom")>();
  return {
    ...actual,
    useFormStatus: () => useFormStatusMock(),
  };
});

import { SubmitButton } from "./SubmitButton";

describe("SubmitButton", () => {
  beforeEach(() => {
    useFormStatusMock.mockReturnValue({
      pending: false,
      data: null,
      method: null,
      action: null,
    });
  });

  it("renders a submit button with its idle label when not pending", () => {
    const out = renderToStaticMarkup(
      <SubmitButton pendingLabel="Enviando…">Enviarme el enlace</SubmitButton>,
    );
    expect(out).toContain('type="submit"');
    expect(out).toContain('aria-busy="false"');
    expect(out).not.toContain("disabled");
    expect(out).toContain("Enviarme el enlace");
    expect(out).not.toContain("Enviando…");
  });

  it("disables itself, sets aria-busy, and swaps to pendingLabel while submitting", () => {
    useFormStatusMock.mockReturnValue({
      pending: true,
      data: null,
      method: null,
      action: null,
    });
    const out = renderToStaticMarkup(
      <SubmitButton variant="danger" pendingLabel="Eliminando…">
        Eliminar cuenta
      </SubmitButton>,
    );
    expect(out).toContain('type="submit"');
    expect(out).toContain("disabled");
    expect(out).toContain('aria-busy="true"');
    expect(out).toContain("Eliminando…");
    expect(out).not.toContain("Eliminar cuenta");
  });

  it("respects an explicit disabled prop even when not pending", () => {
    const out = renderToStaticMarkup(
      <SubmitButton pendingLabel="Guardando…" disabled>
        Guardar
      </SubmitButton>,
    );
    expect(out).toContain("disabled");
    expect(out).toContain('aria-busy="false"');
    expect(out).toContain("Guardar");
  });
});
