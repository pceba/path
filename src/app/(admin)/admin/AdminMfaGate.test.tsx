import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { AdminMfaGate } from "./AdminMfaGate";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("AdminMfaGate static markup", () => {
  it("renders verification mode in plain Spanish with zero internal jargon and proper form labels", () => {
    const out = html(
      <AdminMfaGate initialMode="verify" initialFactorId="00000000-0000-4000-8000-000000000042" />,
    );

    const visibleText = out.replace(/<[^>]+>/g, " ").toLowerCase();
    expect(out).toContain("código de 6 dígitos");
    expect(out).toContain('for="admin-totp-code"');
    expect(out).toContain('id="admin-totp-code"');
    expect(out).toContain('aria-describedby="admin-totp-code-hint"');
    expect(out).toContain("Verificar y entrar");
    expect(visibleText).not.toContain("aal2");
    expect(visibleText).not.toContain("mfa");
    expect(visibleText).not.toContain("totp");
    expect(visibleText).not.toContain("base de datos");
    expect(visibleText).not.toContain("revisar mi cuenta");
    expect(out).not.toContain('role="status"');
    expect(out).not.toContain('role="alert"');
  });

  it("renders enrollment mode in plain Spanish with a loading state before QR fetch completes", () => {
    const out = html(<AdminMfaGate initialMode="enroll" initialFactorId={null} />);

    expect(out).toContain("verificación en dos pasos");
    expect(out).toContain("Preparando el código QR y la clave manual");
    expect(out.toLowerCase()).not.toContain("aal2");
    expect(out.toLowerCase()).not.toContain("base de datos");
    expect(out).not.toContain('role="status"');
    expect(out).not.toContain('role="alert"');
  });
});
